package run.halo.commentskin;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import run.halo.app.core.extension.User;
import run.halo.app.core.extension.content.Comment;
import run.halo.app.core.extension.content.Post;
import run.halo.app.core.extension.content.SinglePage;
import run.halo.app.extension.ListOptions;
import run.halo.app.extension.ReactiveExtensionClient;
import run.halo.app.extension.Ref;
import run.halo.app.plugin.ReactiveSettingFetcher;

/**
 * Read-only feed of the newest public comments, used by theme sidebars.
 *
 * <p>Each entry carries what a "recent comments" card needs: a deep link that
 * opens the comment in the comment list, the commenter's avatar and display
 * name, the creation time and a short plain-text excerpt. The deep link is the
 * same permalink the comment widget itself uses, so clicking an entry lands on
 * the comment and scrolls to it.
 *
 * <p>Only approved, non-hidden comments are exposed. The owner's email address,
 * IP address and user agent never leave the server: for guest comments the
 * email is only hashed into an avatar URL.
 *
 * <p>Limits: {@code 0} means "everything"; a positive number takes the newest N.
 * When the caller omits the parameter the value from the plugin settings is
 * used. Results are cached for a short while because a sidebar is rendered on
 * every page view.
 */
@Component
public class CommentSkinRecentCommentsService {

    /** Settings field holding the default number of comments. */
    static final String GROUP = "recent-comments";

    static final String SETTING_FIELD = "recentCommentLimit";

    static final int FALLBACK_LIMIT = 10;

    /** Upper bound for a positive limit, so a hostile caller cannot ask for more. */
    static final int MAX_LIMIT = 500;

    private static final int EXCERPT_LENGTH = 140;

    private static final Duration CACHE_TTL = Duration.ofSeconds(30);

    private static final String COMMENT_ANCHOR = "#comment-next-comment-";

    private final ReactiveExtensionClient client;

    private final ReactiveSettingFetcher settingFetcher;

    private volatile Cached cached;

    public CommentSkinRecentCommentsService(ReactiveExtensionClient client,
                                            ReactiveSettingFetcher settingFetcher) {
        this.client = client;
        this.settingFetcher = settingFetcher;
    }

    Mono<CommentSkinModels.RecentCommentsResponse> recent(Integer requested) {
        return resolveLimit(requested).flatMap(limit -> {
            final Cached current = cached;
            if (current != null && current.limit == limit
                && current.expiresAt.isAfter(Instant.now())) {
                return Mono.just(current.response);
            }
            return load(limit)
                .doOnNext(response ->
                    cached = new Cached(limit, Instant.now().plus(CACHE_TTL), response));
        });
    }

    /**
     * {@code null} or a negative value falls back to the plugin setting; {@code 0}
     * keeps its "all" meaning; a positive value is clamped to {@link #MAX_LIMIT}.
     *
     * <p>The setting is read reactively; the blocking fetcher throws on the
     * event-loop thread and would silently pin every request to the fallback.
     */
    Mono<Integer> resolveLimit(Integer requested) {
        if (requested != null && requested >= 0) {
            return Mono.just(requested == 0 ? 0 : Math.min(requested, MAX_LIMIT));
        }
        return CommentSkinSettings.integer(settingFetcher, GROUP, SETTING_FIELD)
            .map(configured -> configured <= 0 ? 0 : Math.min(configured, MAX_LIMIT))
            .defaultIfEmpty(FALLBACK_LIMIT);
    }

    private Mono<CommentSkinModels.RecentCommentsResponse> load(int limit) {
        return client.listAll(Comment.class, new ListOptions(), Sort.unsorted())
            .filter(CommentSkinRecentCommentsService::isPublic)
            .collectList()
            .flatMap(all -> {
                all.sort(Comparator.comparing(
                    CommentSkinRecentCommentsService::createdAt,
                    Comparator.nullsLast(Comparator.reverseOrder())));
                final List<Comment> selected = limit > 0 && all.size() > limit
                    ? new ArrayList<>(all.subList(0, limit))
                    : all;

                final Set<String> userNames = new LinkedHashSet<>();
                for (Comment comment : selected) {
                    final var owner = comment.getSpec().getOwner();
                    if (owner != null && "User".equals(owner.getKind()) && owner.getName() != null) {
                        userNames.add(owner.getName());
                    }
                }
                final Map<String, Ref> subjects = new LinkedHashMap<>();
                for (Comment comment : selected) {
                    final Ref ref = comment.getSpec().getSubjectRef();
                    if (ref != null && ref.getKind() != null && ref.getName() != null) {
                        subjects.putIfAbsent(ref.getKind() + "/" + ref.getName(), ref);
                    }
                }

                final Mono<Map<String, User>> users = Flux.fromIterable(userNames)
                    .flatMap(name -> client.fetch(User.class, name)
                        .map(user -> Map.entry(name, user))
                        .onErrorResume(e -> Mono.empty()))
                    .collectMap(Map.Entry::getKey, Map.Entry::getValue);

                final Mono<Map<String, String>> links = Flux.fromIterable(subjects.values())
                    .flatMap(ref -> permalink(ref)
                        .map(link -> Map.entry(ref.getKind() + "/" + ref.getName(), link))
                        .onErrorResume(e -> Mono.empty()))
                    .collectMap(Map.Entry::getKey, Map.Entry::getValue);

                return Mono.zip(users, links)
                    .map(tuple -> assemble(selected, tuple.getT1(), tuple.getT2(), limit));
            });
    }

    private CommentSkinModels.RecentCommentsResponse assemble(List<Comment> comments,
                                                             Map<String, User> users,
                                                             Map<String, String> links,
                                                             int limit) {
        final List<CommentSkinModels.RecentComment> items = new ArrayList<>(comments.size());
        for (Comment comment : comments) {
            final Ref ref = comment.getSpec().getSubjectRef();
            final String link = ref == null
                ? null
                : links.get(ref.getKind() + "/" + ref.getName());
            if (!StringUtils.hasText(link)) {
                // The subject is gone (post deleted or never published); a sidebar
                // entry without a destination would be a dead link.
                continue;
            }
            final var owner = comment.getSpec().getOwner();
            final User user = owner != null && "User".equals(owner.getKind())
                ? users.get(owner.getName())
                : null;
            items.add(new CommentSkinModels.RecentComment(
                comment.getMetadata().getName(),
                link + COMMENT_ANCHOR + comment.getMetadata().getName(),
                avatar(owner, user),
                displayName(owner, user),
                createdAt(comment),
                excerpt(comment.getSpec().getContent())
            ));
        }
        return new CommentSkinModels.RecentCommentsResponse(items, items.size(), limit);
    }

    private Mono<String> permalink(Ref ref) {
        if ("Post".equals(ref.getKind())) {
            return client.fetch(Post.class, ref.getName()).map(post -> {
                final var status = post.getStatus();
                if (status != null && StringUtils.hasText(status.getPermalink())) {
                    return status.getPermalink();
                }
                final var spec = post.getSpec();
                return spec != null && StringUtils.hasText(spec.getSlug())
                    ? "/archives/" + spec.getSlug()
                    : null;
            }).onErrorResume(e -> Mono.empty());
        }
        if ("SinglePage".equals(ref.getKind())) {
            return client.fetch(SinglePage.class, ref.getName()).map(page -> {
                final var status = page.getStatus();
                if (status != null && StringUtils.hasText(status.getPermalink())) {
                    return status.getPermalink();
                }
                final var spec = page.getSpec();
                return spec != null && StringUtils.hasText(spec.getSlug())
                    ? "/p/" + spec.getSlug()
                    : null;
            }).onErrorResume(e -> Mono.empty());
        }
        return Mono.empty();
    }

    static boolean isPublic(Comment comment) {
        final var spec = comment.getSpec();
        if (spec == null) {
            return false;
        }
        if (Boolean.TRUE.equals(spec.getHidden())) {
            return false;
        }
        return !Boolean.FALSE.equals(spec.getApproved());
    }

    static Instant createdAt(Comment comment) {
        final var spec = comment.getSpec();
        if (spec != null && spec.getCreationTime() != null) {
            return spec.getCreationTime();
        }
        return comment.getMetadata() == null ? null : comment.getMetadata().getCreationTimestamp();
    }

    static String displayName(Comment.CommentOwner owner, User user) {
        if (user != null) {
            final var spec = user.getSpec();
            if (spec != null && StringUtils.hasText(spec.getDisplayName())) {
                return spec.getDisplayName();
            }
            return user.getMetadata() == null ? null : user.getMetadata().getName();
        }
        if (owner != null && StringUtils.hasText(owner.getDisplayName())) {
            return owner.getDisplayName();
        }
        return "匿名";
    }

    static String avatar(Comment.CommentOwner owner, User user) {
        if (user != null) {
            final var spec = user.getSpec();
            if (spec != null && StringUtils.hasText(spec.getAvatar())) {
                return spec.getAvatar();
            }
        }
        if (owner == null) {
            return "";
        }
        final String annotated = owner.getAnnotation(Comment.CommentOwner.AVATAR_ANNO);
        if (StringUtils.hasText(annotated)) {
            return annotated;
        }
        if ("Email".equals(owner.getKind()) && StringUtils.hasText(owner.getName())) {
            final String stored = owner.getAnnotation(Comment.CommentOwner.EMAIL_HASH_ANNO);
            final String hash = StringUtils.hasText(stored)
                ? stored
                : md5(owner.getName().trim().toLowerCase());
            if (hash != null) {
                return "https://cn.cravatar.com/avatar/" + hash + "?d=mp&s=96";
            }
        }
        return "";
    }

    private static String md5(String value) {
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
            return null;
        }
    }

    /** HTML to a single line of text, short enough for a two-line card. */
    static String excerpt(String html) {
        if (!StringUtils.hasText(html)) {
            return "";
        }
        String text = html.replaceAll("(?is)<(script|style)[^>]*>.*?</\\1>", " ")
            .replaceAll("(?s)<[^>]*>", " ")
            .replace("&nbsp;", " ")
            .replace("&amp;", "&")
            .replace("&lt;", "<")
            .replace("&gt;", ">")
            .replace("&quot;", "\"")
            .replace("&#39;", "'")
            .replaceAll("\\s+", " ")
            .trim();
        if (text.length() <= EXCERPT_LENGTH) {
            return text;
        }
        return text.substring(0, EXCERPT_LENGTH).trim() + "…";
    }

    private record Cached(int limit, Instant expiresAt,
                          CommentSkinModels.RecentCommentsResponse response) {
    }
}