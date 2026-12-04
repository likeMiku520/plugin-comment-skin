package run.halo.commentskin;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import reactor.core.publisher.Mono;
import run.halo.app.extension.ConfigMap;
import run.halo.app.extension.Metadata;
import run.halo.app.extension.ReactiveExtensionClient;

/**
 * Storage for the email verification feature.
 *
 * <p>Two things live here:
 *
 * <ul>
 *   <li><b>Verified emails</b> - a ConfigMap keyed by the md5 of the normalised
 *       address, so the registry never holds a plaintext address. Halo has no
 *       hook that would let a plugin add a field to a comment, and a ConfigMap
 *       is the smallest durable store that survives restarts.</li>
 *   <li><b>Pending codes</b> - kept in memory only. A restart simply invalidates
 *       the codes that are in flight, which is the safe direction: the visitor
 *       asks for a new one.</li>
 * </ul>
 */
@Component
public class CommentSkinVerificationStore {

    static final String CONFIG_MAP_NAME = "plugin-comment-skin-verified-emails";

    static final Duration CODE_TTL = Duration.ofMinutes(5);

    static final Duration RESEND_COOLDOWN = Duration.ofSeconds(60);

    static final int MAX_ATTEMPTS = 5;

    private final ReactiveExtensionClient client;

    private final Map<String, Pending> pending = new ConcurrentHashMap<>();

    private final Object writeLock = new Object();

    private volatile Set<String> verifiedCache;

    /** When the cache was filled, in nanos; the registry is re-read after a TTL. */
    private volatile long verifiedCacheAt;

    private static final Duration CACHE_TTL = Duration.ofSeconds(15);

    public CommentSkinVerificationStore(ReactiveExtensionClient client) {
        this.client = client;
    }

    record Pending(String codeHash, Instant expiresAt, Instant sentAt, int attempts) {
    }

    static String hash(String value) {
        try {
            final byte[] digest = MessageDigest.getInstance("MD5")
                .digest(value.getBytes(StandardCharsets.UTF_8));
            final StringBuilder hex = new StringBuilder(32);
            for (byte b : digest) {
                hex.append(Character.forDigit((b >> 4) & 0xF, 16));
                hex.append(Character.forDigit(b & 0xF, 16));
            }
            return hex.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("MD5 unavailable", e);
        }
    }

    static String normalizeEmail(String email) {
        if (!StringUtils.hasText(email)) {
            return null;
        }
        final String trimmed = email.trim().toLowerCase();
        if (trimmed.length() > 320 || !trimmed.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")) {
            return null;
        }
        return trimmed;
    }

    Mono<Boolean> isVerified(String email) {
        final String normalized = normalizeEmail(email);
        if (normalized == null) {
            return Mono.just(false);
        }
        final String key = hash(normalized);
        return registry().map(set -> set.contains(key));
    }

    private Mono<Set<String>> registry() {
        final Set<String> cached = verifiedCache;
        if (cached != null
            && System.nanoTime() - verifiedCacheAt < CACHE_TTL.toNanos()) {
            return Mono.just(cached);
        }
        return client.fetch(ConfigMap.class, CONFIG_MAP_NAME)
            .map(this::read)
            .defaultIfEmpty(Set.of())
            .doOnNext(set -> {
                verifiedCache = set;
                verifiedCacheAt = System.nanoTime();
            });
    }

    private Set<String> read(ConfigMap configMap) {
        final Map<String, String> data = configMap.getData();
        if (data == null || data.isEmpty()) {
            return Set.of();
        }
        return Set.copyOf(data.keySet());
    }

    /** Records the address as verified, creating the ConfigMap when needed. */
    Mono<Void> markVerified(String email) {
        final String normalized = normalizeEmail(email);
        if (normalized == null) {
            return Mono.empty();
        }
        final String key = hash(normalized);
        return Mono.defer(() -> {
            synchronized (writeLock) {
                return client.fetch(ConfigMap.class, CONFIG_MAP_NAME)
                    .map(existing -> {
                        final Map<String, String> data = existing.getData() == null
                            ? new HashMap<>()
                            : new HashMap<>(existing.getData());
                        data.put(key, Instant.now().toString());
                        existing.setData(data);
                        return existing;
                    })
                    .flatMap(client::update)
                    .switchIfEmpty(Mono.defer(() -> {
                        final ConfigMap created = new ConfigMap();
                        final Metadata metadata = new Metadata();
                        metadata.setName(CONFIG_MAP_NAME);
                        created.setMetadata(metadata);
                        final Map<String, String> data = new HashMap<>();
                        data.put(key, Instant.now().toString());
                        created.setData(data);
                        return client.create(created);
                    }))
                    .doOnNext(saved -> {
                        final Set<String> next = new HashSet<>(saved.getData().keySet());
                        verifiedCache = Set.copyOf(next);
                        verifiedCacheAt = System.nanoTime();
                    })
                    .then();
            }
        });
    }

    Pending pending(String email) {
        return pending.get(hash(email));
    }

    void putPending(String email, String code, Instant now) {
        pending.put(hash(email), new Pending(
            hash(code),
            now.plus(CODE_TTL),
            now,
            MAX_ATTEMPTS
        ));
    }

    void clearPending(String email) {
        pending.remove(hash(email));
    }

    void recordAttempt(String email) {
        final String key = hash(email);
        pending.computeIfPresent(key, (ignored, entry) ->
            new Pending(entry.codeHash(), entry.expiresAt(), entry.sentAt(), entry.attempts() - 1));
    }
}