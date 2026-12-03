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

    public CommentSkinEndpoint(CommentSkinRetractService retractService,
                               CommentSkinRateLimiter rateLimiter) {
        this.retractService = retractService;
        this.rateLimiter = rateLimiter;
    }

    @Override
    public RouterFunction<ServerResponse> endpoint() {
        return RouterFunctions.route()
            .POST("ownership", this::ownership)
            .POST("retract", this::retract)
            .build();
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