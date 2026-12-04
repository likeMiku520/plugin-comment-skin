package run.halo.commentskin;

import java.time.Instant;
import java.util.List;

/**
 * Request and response payloads of the comment skin API.
 *
 * <p>The public payload is intentionally small: the front end only needs to know
 * which rendered comments belong to the current viewer, whether a retract call
 * succeeded, and what the newest public comments are for a sidebar card.
 */
public final class CommentSkinModels {

    private CommentSkinModels() {
    }

    public record OwnershipRequest(String email, List<String> names) {
    }

    public record OwnershipResponse(List<String> comments, List<String> replies) {
    }

    public record RetractRequest(String type, String name, String email) {
    }

    public record RetractResponse(String type, String name, boolean approved) {
    }

    /**
     * One entry of the recent-comments feed.
     *
     * <p>{@code url} is the comment permalink: the content page plus the same
     * {@code #comment-next-comment-<name>} anchor the comment widget links to,
     * so following it opens the page and scrolls to that comment.
     */
    public record RecentComment(String name, String url, String avatar, String author,
                                Instant createdAt, String content) {
    }

    public record RecentCommentsResponse(List<RecentComment> items, int total, int limit) {
    }

    public record VerifySendRequest(String email) {
    }

    public record VerifySendResponse(boolean sent, int expiresIn, int resendAfter) {
    }

    public record VerifyCheckRequest(String email, String code) {
    }

    public record VerifyCheckResponse(boolean verified) {
    }

    /* rulePresent = the mail center verification rule exists and can send codes */
    public record VerifyStatusResponse(boolean verified, boolean enabled, boolean rulePresent) {
    }
}