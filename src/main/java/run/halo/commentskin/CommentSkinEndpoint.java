package run.halo.commentskin;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.server.RouterFunction;
import org.springframework.web.reactive.function.server.RouterFunctions;
import org.springframework.web.reactive.function.server.ServerRequest;
import org.springframework.web.reactive.function.server.ServerResponse;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Mono;
import run.halo.app.core.extension.endpoint.CustomEndpoint;
import run.halo.app.extension.GroupVersion;

/**
 * Front-of-site API used by the skin script so a commenter can retract their own
 * comment or reply.
 *
 * <p>Retraction is a pseudo delete: the comment is unapproved instead of removed,
 * so the comment stays in the console as a pending item and the site owner can
 * restore it. Ownership is proven by the guest email kept in the commenter's
 * browser, or by the authenticated Halo user when the comment was posted as a
 * user.
 *
 * <p>Both routes expect the skin script header. Requiring a custom header keeps
 * a cross-site form post from carrying the visitor's session cookie.
 */
@Component
public class CommentSkinEndpoint implements CustomEndpoint {

    static final String API_VERSION = "api.commentskin.halo.run/v1alpha1";

    private static final String SKIN_HEADER = "X-Comment-Skin";

    private final CommentSkinRetractService retractService;

    private final CommentSkinRateLimiter rateLimiter;

    private final CommentSkinRecentCommentsService recentCommentsService;

    private final CommentSkinVerificationService verificationService;

    public CommentSkinEndpoint(CommentSkinRetractService retractService,
                               CommentSkinRateLimiter rateLimiter,
                               CommentSkinRecentCommentsService recentCommentsService,
                               CommentSkinVerificationService verificationService) {
        this.retractService = retractService;
        this.rateLimiter = rateLimiter;
        this.recentCommentsService = recentCommentsService;
        this.verificationService = verificationService;
    }

    @Override
    public RouterFunction<ServerResponse> endpoint() {
        return RouterFunctions.route()
            .GET("recent-comments", this::recentComments)
            .POST("verify-email-send", this::verifySend)
            .POST("verify-email-check", this::verifyCheck)
            .GET("verify-email-status", this::verifyStatus)
            .POST("ownership", this::ownership)
            .POST("retract", this::retract)
            .build();
    }

    private Mono<ServerResponse> verifySend(ServerRequest request) {
        requireSkinCaller(request);
        rateLimiter.check(request, "verify-send", 60);
        // The address is accepted from the body or from the query string: some
        // reverse proxies drop POST bodies, and a lost body must not look like
        // a broken feature to the visitor.
        return request.bodyToMono(CommentSkinModels.VerifySendRequest.class)
            .map(CommentSkinModels.VerifySendRequest::email)
            .switchIfEmpty(Mono.justOrEmpty(request.queryParam("email").orElse(null)))
            .switchIfEmpty(Mono.error(new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "没有收到邮箱地址（请求体为空时可以改用 ?email= 传参）")))
            .flatMap(verificationService::send)
            .flatMap(result -> ServerResponse.ok().bodyValue(result));
    }

    private Mono<ServerResponse> verifyCheck(ServerRequest request) {
        requireSkinCaller(request);
        rateLimiter.check(request, "verify-check", 120);
        return request.bodyToMono(CommentSkinModels.VerifyCheckRequest.class)
            .switchIfEmpty(Mono.fromSupplier(() -> new CommentSkinModels.VerifyCheckRequest(
                request.queryParam("email").orElse(null),
                request.queryParam("code").orElse(null))))
            .flatMap(body -> verificationService.check(body.email(), body.code()))
            .flatMap(result -> ServerResponse.ok().bodyValue(result));
    }

    private Mono<ServerResponse> verifyStatus(ServerRequest request) {
        // Read-only booleans plus stored setting keys; open so the address can be
        // pasted into a browser when diagnosing a configuration problem.
        rateLimiter.check(request, "verify-status", 600);
        return verificationService.status(request.queryParam("email").orElse(null))
            .flatMap(result -> ServerResponse.ok().bodyValue(result));
    }

    /**
     * Newest public comments for a theme sidebar.
     *
     * <p>{@code limit} is optional: omit it to use the plugin setting, pass
     * {@code 0} for every comment, or a positive number for the newest N.
     */
    private Mono<ServerResponse> recentComments(ServerRequest request) {
        final Integer limit = parseLimit(request.queryParam("limit").orElse(null));
        return recentCommentsService.recent(limit)
            .flatMap(result -> ServerResponse.ok()
                .header("Cache-Control", "public, max-age=30")
                .bodyValue(result));
    }

    private static Integer parseLimit(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return Integer.parseInt(raw.trim());
        } catch (NumberFormatException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid limit");
        }
    }

    private Mono<ServerResponse> ownership(ServerRequest request) {
        requireSkinCaller(request);
        rateLimiter.check(request, "ownership", 300);
        return request.bodyToMono(CommentSkinModels.OwnershipRequest.class)
            .defaultIfEmpty(new CommentSkinModels.OwnershipRequest("", java.util.List.of()))
            .flatMap(retractService::ownership)
            .flatMap(result -> ServerResponse.ok().bodyValue(result));
    }

    private Mono<ServerResponse> retract(ServerRequest request) {
        requireSkinCaller(request);
        rateLimiter.check(request, "retract", 60);
        return request.bodyToMono(CommentSkinModels.RetractRequest.class)
            .switchIfEmpty(Mono.error(new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Missing retract request")))
            .flatMap(retractService::retract)
            .flatMap(result -> ServerResponse.ok().bodyValue(result));
    }

    private void requireSkinCaller(ServerRequest request) {
        var value = request.headers().firstHeader(SKIN_HEADER);
        if (!"1".equals(value)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Missing comment skin header");
        }
        var site = request.headers().firstHeader("Sec-Fetch-Site");
        if (site != null && !"same-origin".equals(site) && !"none".equals(site)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cross-site request rejected");
        }
    }

    @Override
    public GroupVersion groupVersion() {
        return GroupVersion.parseAPIVersion(API_VERSION);
    }
}