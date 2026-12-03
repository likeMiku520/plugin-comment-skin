package run.halo.commentskin;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.time.Instant;
import java.util.regex.Pattern;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.ReactiveSecurityContextHolder;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import run.halo.app.core.extension.User;
import run.halo.app.core.extension.content.Comment;
import run.halo.app.core.extension.content.Reply;
import run.halo.app.extension.ListOptions;
import run.halo.app.extension.MetadataUtil;
import run.halo.app.extension.ReactiveExtensionClient;
import run.halo.app.infra.AnonymousUserConst;

import static run.halo.app.extension.index.query.Queries.equal;

/**
 * Ownership lookup and pseudo deletion for comments posted through Comment Next.
 *
 * <p>A commenter is either a Halo user ({@code spec.owner = User#username}) or an
 * email guest ({@code spec.owner = Email#email}). Both kinds are stored in the
 * indexed composite field {@code spec.owner}, so a single indexed query returns
 * the comment names owned by the viewer.
 *
 * <p>Pseudo deletion only flips {@code spec.approved} to {@code false}. Unlike a
 * real delete the content and its replies survive, the comment disappears from
 * the public list, and the console shows it as pending review so the site owner
 * can approve it again.
 *
 * <p>The endpoint never returns a comment body, an email address, an IP, or any
 * other extension field, and it never creates or updates anything but the
 * {@code approved} flag of a comment the caller already owns.
 */
@Component
public class CommentSkinRetractService {

    private static final String RETRACTED_AT_ANNOTATION = "run.halo.commentskin/retracted-at";

    private static final Pattern NAME_PATTERN = Pattern.compile("[A-Za-z0-9][A-Za-z0-9._-]{0,127}");

    private static final int MAX_EMAIL_LENGTH = 320;

    private static final int MAX_TARGETS = 200;

    private final ReactiveExtensionClient client;

    public CommentSkinRetractService(ReactiveExtensionClient client) {
        this.client = client;
    }

    Mono<CommentSkinModels.OwnershipResponse> ownership(CommentSkinModels.OwnershipRequest request) {
        var email = normalizeEmail(request == null ? null : request.email());
        var requested = normalizeTargets(request == null ? null : request.names());
        return currentUsername().flatMap(username -> {
            var identities = ownerIdentities(username, email);
            return Mono.zip(ownedCommentNames(identities), ownedReplyNames(identities))
                .map(tuple -> new CommentSkinModels.OwnershipResponse(
                    intersect(tuple.getT1(), requested),
                    intersect(tuple.getT2(), requested)
                ));
        });
    }

    Mono<CommentSkinModels.RetractResponse> retract(CommentSkinModels.RetractRequest request) {
        var type = normalizeType(request == null ? null : request.type());
        var name = validateName(request == null ? null : request.name());
        var email = normalizeEmail(request == null ? null : request.email());
        return currentUsername().flatMap(username -> "reply".equals(type)
            ? retractReply(name, username, email)
            : retractComment(name, username, email));
    }

    private Mono<CommentSkinModels.RetractResponse> retractComment(String name, String username, String email) {
        return client.fetch(Comment.class, name)
            .switchIfEmpty(notFound())
            .flatMap(comment -> {
                var spec = comment.getSpec();
                if (spec == null || !isOwner(spec.getOwner(), username, email)) {
                    return Mono.error(new ResponseStatusException(HttpStatus.FORBIDDEN,
                        "Only the comment owner can retract this comment"));
                }
                if (Boolean.FALSE.equals(spec.getApproved())) {
                    return Mono.just(comment);
                }
                spec.setApproved(false);
                spec.setApprovedTime(null);
                MetadataUtil.nullSafeAnnotations(comment)
                    .put(RETRACTED_AT_ANNOTATION, Instant.now().toString());
                return client.update(comment);
            })
            .map(comment -> new CommentSkinModels.RetractResponse("comment", name, false));
    }

    private Mono<CommentSkinModels.RetractResponse> retractReply(String name, String username, String email) {
        return client.fetch(Reply.class, name)
            .switchIfEmpty(notFound())
            .flatMap(reply -> {
                var spec = reply.getSpec();
                if (spec == null || !isOwner(spec.getOwner(), username, email)) {
                    return Mono.error(new ResponseStatusException(HttpStatus.FORBIDDEN,
                        "Only the reply owner can retract this reply"));
                }
                if (Boolean.FALSE.equals(spec.getApproved())) {
                    return Mono.just(reply);
                }
                spec.setApproved(false);
                spec.setApprovedTime(null);
                MetadataUtil.nullSafeAnnotations(reply)
                    .put(RETRACTED_AT_ANNOTATION, Instant.now().toString());
                return client.update(reply);
            })
            .map(reply -> new CommentSkinModels.RetractResponse("reply", name, false));
    }

    private Mono<List<String>> ownedCommentNames(List<String> identities) {
        if (identities.isEmpty()) {
            return Mono.just(List.of());
        }
        return Flux.fromIterable(identities)
            .concatMap(identity -> client.listAllNames(Comment.class, ownerOptions(identity),
                Sort.by("metadata.name")))
            .distinct()
            .collectList();
    }

    private Mono<List<String>> ownedReplyNames(List<String> identities) {
        if (identities.isEmpty()) {
            return Mono.just(List.of());
        }
        return Flux.fromIterable(identities)
            .concatMap(identity -> client.listAllNames(Reply.class, ownerOptions(identity),
                Sort.by("metadata.name")))
            .distinct()
            .collectList();
    }

    private ListOptions ownerOptions(String identity) {
        return ListOptions.builder()
            .andQuery(equal("spec.owner", identity))
            .build();
    }

    private List<String> ownerIdentities(String username, String email) {
        var identities = new ArrayList<String>();
        if (StringUtils.hasText(username) && !AnonymousUserConst.isAnonymousUser(username)) {
            identities.add(Comment.CommentOwner.ownerIdentity(User.KIND, username));
        }
        if (email != null) {
            identities.add(Comment.CommentOwner.ownerIdentity(Comment.CommentOwner.KIND_EMAIL, email));
            var lower = email.toLowerCase(Locale.ROOT);
            if (!lower.equals(email)) {
                identities.add(Comment.CommentOwner.ownerIdentity(Comment.CommentOwner.KIND_EMAIL, lower));
            }
        }
        return identities;
    }

    /**
     * Keeps the response bounded by the names the page actually rendered. When
     * the caller sends no names the full owned list is returned; the front end
     * then filters it against its own anchors.
     */
    private List<String> intersect(List<String> owned, List<String> requested) {
        if (requested == null || requested.isEmpty()) {
            return owned;
        }
        var wanted = new HashSet<>(requested);
        var result = new ArrayList<String>();
        for (var name : owned) {
            if (wanted.contains(name)) {
                result.add(name);
            }
        }
        return result;
    }

    private List<String> normalizeTargets(List<String> names) {
        if (names == null || names.isEmpty()) {
            return List.of();
        }
        if (names.size() > MAX_TARGETS) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Too many targets");
        }
        var cleaned = new ArrayList<String>(names.size());
        for (var name : names) {
            if (name != null && NAME_PATTERN.matcher(name).matches()) {
                cleaned.add(name);
            }
        }
        return cleaned;
    }

    private boolean isOwner(Comment.CommentOwner owner, String username, String email) {
        if (owner == null || !StringUtils.hasText(owner.getName())) {
            return false;
        }
        var name = owner.getName().trim();
        if (User.KIND.equals(owner.getKind())) {
            return StringUtils.hasText(username)
                && !AnonymousUserConst.isAnonymousUser(username)
                && username.equals(name);
        }
        if (Comment.CommentOwner.KIND_EMAIL.equals(owner.getKind())) {
            return email != null && email.equalsIgnoreCase(name);
        }
        return false;
    }

    private Mono<String> currentUsername() {
        return ReactiveSecurityContextHolder.getContext()
            .map(SecurityContext::getAuthentication)
            .filter(Authentication::isAuthenticated)
            .map(Authentication::getName)
            .defaultIfEmpty(AnonymousUserConst.PRINCIPAL)
            .onErrorReturn(AnonymousUserConst.PRINCIPAL);
    }

    private String normalizeType(String type) {
        if ("comment".equalsIgnoreCase(type)) {
            return "comment";
        }
        if ("reply".equalsIgnoreCase(type)) {
            return "reply";
        }
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown comment type");
    }

    private String validateName(String name) {
        if (name == null || !NAME_PATTERN.matcher(name).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid comment name");
        }
        return name;
    }

    private String normalizeEmail(String email) {
        if (!StringUtils.hasText(email)) {
            return null;
        }
        var normalized = email.trim();
        if (normalized.length() > MAX_EMAIL_LENGTH) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Email is too long");
        }
        return normalized;
    }

    private <T> Mono<T> notFound() {
        return Mono.error(new ResponseStatusException(HttpStatus.NOT_FOUND, "Comment does not exist"));
    }
}