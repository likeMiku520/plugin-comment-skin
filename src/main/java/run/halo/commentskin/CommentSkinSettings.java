package run.halo.commentskin;

import java.util.List;
import java.util.Map;
import org.springframework.util.StringUtils;
import reactor.core.publisher.Mono;
import run.halo.app.plugin.ReactiveSettingFetcher;
import tools.jackson.databind.JsonNode;

/**
 * Read the plugin settings, reactively.
 *
 * <p>Halo stores a Setting's form under one ConfigMap key per <b>group</b>, so
 * {@code getSettingValue(name)} takes the group name and returns the whole group
 * object. Reading a field therefore means "group node, then field".
 *
 * <p>The reactive fetcher is used instead of {@link run.halo.app.plugin.SettingFetcher}
 * on purpose: the blocking variant calls {@code block()} internally, which throws
 * on the Netty event-loop threads that serve our endpoints and the comment gate.
 * Swallowing that exception turns every setting into "not configured", which is
 * exactly how a fully configured site ends up with email verification disabled.
 */
final class CommentSkinSettings {

    private CommentSkinSettings() {
    }

    /** The stored value of one field, or an empty Mono when it is not set. */
    static Mono<JsonNode> field(ReactiveSettingFetcher fetcher, String group, String field) {
        if (fetcher == null) {
            return Mono.empty();
        }
        return fetcher.getSettingValue(group)
            .filter(node -> node != null && node.isObject() && node.has(field))
            .map(node -> node.get(field))
            .onErrorResume(error -> Mono.empty());
    }

    static Mono<Boolean> has(ReactiveSettingFetcher fetcher, String group, String field) {
        return field(fetcher, group, field)
            .filter(node -> !node.isNull() && !node.isMissingNode())
            .hasElement();
    }

    static Mono<String> text(ReactiveSettingFetcher fetcher, String group, String field) {
        return field(fetcher, group, field)
            .filter(JsonNode::isTextual)
            .map(node -> node.asText(""))
            .filter(StringUtils::hasText)
            .map(String::trim);
    }

    static Mono<Boolean> flag(ReactiveSettingFetcher fetcher, String group, String field,
                              boolean fallback) {
        return field(fetcher, group, field)
            .map(node -> readFlag(node, fallback))
            .defaultIfEmpty(fallback);
    }

    static Mono<Integer> integer(ReactiveSettingFetcher fetcher, String group, String field) {
        return field(fetcher, group, field)
            .map(CommentSkinSettings::readInteger)
            .filter(java.util.Objects::nonNull);
    }

    /** Names of the setting groups Halo has stored for this plugin. */
    static Mono<List<String>> groups(ReactiveSettingFetcher fetcher) {
        if (fetcher == null) {
            return Mono.just(List.of());
        }
        return fetcher.getSettingValues()
            .map((Map<String, JsonNode> values) -> List.copyOf(values.keySet()))
            .defaultIfEmpty(List.of())
            .onErrorReturn(List.of());
    }

    private static boolean readFlag(JsonNode node, boolean fallback) {
        if (node == null || node.isNull() || node.isMissingNode()) {
            return fallback;
        }
        if (node.isBoolean()) {
            return node.asBoolean(fallback);
        }
        // A checkbox saved as the string "true" must not read as false:
        // TextNode.asBoolean(default) returns the default, not the text.
        if (node.isTextual()) {
            final String text = node.asText("").trim();
            if ("true".equalsIgnoreCase(text)) {
                return true;
            }
            if ("false".equalsIgnoreCase(text)) {
                return false;
            }
        }
        return node.asBoolean(fallback);
    }

    private static Integer readInteger(JsonNode node) {
        if (node == null || node.isNull() || node.isMissingNode()) {
            return null;
        }
        try {
            if (node.isNumber()) {
                return node.asInt();
            }
            final String text = node.asText("");
            return StringUtils.hasText(text) ? Integer.valueOf(text.trim()) : null;
        } catch (RuntimeException | LinkageError e) {
            return null;
        }
    }
}