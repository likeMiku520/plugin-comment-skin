package run.halo.commentskin;

import java.util.List;

/**
 * Request and response payloads of the comment skin API.
 *
 * <p>The public payload is intentionally small: the front end only needs to know
 * which rendered comments belong to the current viewer, and whether a retract
 * call succeeded.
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
}