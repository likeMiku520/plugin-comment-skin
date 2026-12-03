package run.halo.commentskin;

import java.time.Duration;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.reactive.function.server.ServerRequest;
import org.springframework.web.server.ResponseStatusException;

/**
 * Small in-memory sliding window limiter for the skin API.
 *
 * <p>The retract endpoint can reveal whether a guessed email owns a comment, so
 * the number of attempts per client address is capped. Counters live in the
 * plugin instance and reset on restart, which is enough for a personal blog and
 * avoids a persistence dependency.
 */
@Component
public class CommentSkinRateLimiter {

    private static final long WINDOW_MILLIS = Duration.ofMinutes(10).toMillis();

    private static final int MAX_CLIENTS = 4096;

    private static final String[] FORWARDED_HEADERS = {
        "X-Forwarded-For",
        "X-Real-IP",
        "CF-Connecting-IP"
    };

    private final Map<String, Window> windows = new ConcurrentHashMap<>();

    void check(ServerRequest request, String bucket, int limit) {
        var key = bucket + '|' + clientId(request);
        var now = System.currentTimeMillis();
        var window = windows.computeIfAbsent(key, ignored -> new Window());
        if (!window.tryAcquire(now, limit)) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                "Too many comment skin requests, please retry later");
        }
        if (windows.size() > MAX_CLIENTS) {
            purge(now);
        }
    }

    private void purge(long now) {
        windows.entrySet().removeIf(entry -> entry.getValue().isExpired(now));
    }

    /**
     * Prefers the proxy forward headers, matching how the comment component
     * resolves the visitor address; a request without them falls back to the
     * socket address.
     */
    private String clientId(ServerRequest request) {
        var headers = request.headers();
        for (var name : FORWARDED_HEADERS) {
            var value = headers.firstHeader(name);
            if (!StringUtils.hasText(value)) {
                continue;
            }
            var comma = value.indexOf(',');
            var candidate = (comma >= 0 ? value.substring(0, comma) : value).trim();
            if (StringUtils.hasText(candidate)) {
                return candidate;
            }
        }
        var remote = request.exchange().getRequest().getRemoteAddress();
        if (remote != null && remote.getAddress() != null) {
            return remote.getAddress().getHostAddress();
        }
        return "unknown";
    }

    private static final class Window {

        private final Deque<Long> timestamps = new ArrayDeque<>();

        synchronized boolean tryAcquire(long now, int limit) {
            var cutoff = now - WINDOW_MILLIS;
            while (!timestamps.isEmpty() && timestamps.peekFirst() <= cutoff) {
                timestamps.pollFirst();
            }
            if (timestamps.size() >= limit) {
                return false;
            }
            timestamps.addLast(now);
            return true;
        }

        synchronized boolean isExpired(long now) {
            if (timestamps.isEmpty()) {
                return true;
            }
            return timestamps.peekLast() <= now - WINDOW_MILLIS;
        }
    }
}