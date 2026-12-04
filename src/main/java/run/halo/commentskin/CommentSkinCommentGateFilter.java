package run.halo.commentskin;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.core.io.buffer.DataBufferUtils;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.http.server.reactive.ServerHttpRequestDecorator;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilterChain;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import run.halo.app.security.AdditionalWebFilter;

/**
 * Refuses guest comments whose email address has not been verified.
 *
 * <p>Comment Next posts to Halo's own comment API, so nothing in the widget can
 * be trusted: a script can call the same endpoint directly. This filter is the
 * actual gate.
 *
 * <p>A guest submission carries {@code owner.email} in its JSON body; a signed-in
 * submission carries no owner at all, because Halo derives the user from the
 * session. Gating on the presence of that field therefore leaves signed-in
 * users, the console and any server-side automation untouched.
 *
 * <p>The body is read once and replayed to the handler through a decorator. A
 * body larger than {@link #MAX_BODY_BYTES} is passed through untouched, which
 * keeps a malformed or hostile payload from being buffered in memory.
 */
@Component
public class CommentSkinCommentGateFilter implements AdditionalWebFilter {

    private static final String COMMENT_API_PREFIX = "/apis/api.halo.run/v1alpha1/comments";

    private static final int MAX_BODY_BYTES = 64 * 1024;

    private static final ObjectMapper MAPPER = new ObjectMapper();

    private final CommentSkinVerificationService verification;

    public CommentSkinCommentGateFilter(CommentSkinVerificationService verification) {
        this.verification = verification;
    }

    @Override
    public int getOrder() {
        // After Halo's security filters, before routing.
        return 0;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        final ServerHttpRequest request = exchange.getRequest();
        if (!HttpMethod.POST.equals(request.getMethod())
            || !request.getPath().value().startsWith(COMMENT_API_PREFIX)) {
            return chain.filter(exchange);
        }
        final long declaredLength = request.getHeaders().getContentLength();
        if (declaredLength > MAX_BODY_BYTES) {
            return chain.filter(exchange);
        }
        // The gate flag is read reactively: on this thread the blocking
        // SettingFetcher would throw and silently disable the whole gate.
        return verification.active().flatMap(active -> {
            if (!Boolean.TRUE.equals(active)) {
                return chain.filter(exchange);
            }
            return DataBufferUtils.join(request.getBody())
                .flatMap(buffer -> {
                    final byte[] body = new byte[buffer.readableByteCount()];
                    buffer.read(body);
                    DataBufferUtils.release(buffer);
                    final String email = guestEmail(body);
                    if (email == null) {
                        return chain.filter(withBody(exchange, body));
                    }
                    return verification.mayComment(email)
                        .flatMap(allowed -> Boolean.TRUE.equals(allowed)
                            ? chain.filter(withBody(exchange, body))
                            : reject(exchange));
                })
                .switchIfEmpty(Mono.defer(() -> chain.filter(exchange)));
        });
    }

    /** Reads {@code owner.email} from the spec-shaped body the widget sends. */
    static String guestEmail(byte[] body) {
        if (body.length == 0) {
            return null;
        }
        try {
            final var root = MAPPER.readTree(body);
            final var owner = root.path("owner");
            if (owner.isMissingNode() || owner.isNull()) {
                return null;
            }
            final var email = owner.path("email");
            if (!email.isTextual() || email.asText().isBlank()) {
                return null;
            }
            return email.asText();
        } catch (Exception e) {
            return null;
        }
    }

    private ServerWebExchange withBody(ServerWebExchange exchange, byte[] body) {
        final ServerHttpRequest decorated = new ServerHttpRequestDecorator(exchange.getRequest()) {
            @Override
            public Flux<DataBuffer> getBody() {
                return Flux.defer(() -> Flux.just(
                    exchange.getResponse().bufferFactory().wrap(body)));
            }
        };
        return exchange.mutate().request(decorated).build();
    }

    private Mono<Void> reject(ServerWebExchange exchange) {
        final ServerHttpResponse response = exchange.getResponse();
        response.setStatusCode(HttpStatus.FORBIDDEN);
        response.getHeaders().setContentType(MediaType.APPLICATION_JSON);
        final String payload = """
            {"type":"https://commentskin.halo.run/problems/email-not-verified",\
            "title":"邮箱未验证",\
            "status":403,\
            "detail":"请先打开左下角的评论身份，完成邮箱验证后再发布评论。"}
            """;
        final byte[] bytes = payload.getBytes(StandardCharsets.UTF_8);
        return response.writeWith(Mono.just(response.bufferFactory().wrap(bytes)));
    }
}