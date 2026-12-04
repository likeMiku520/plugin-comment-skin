package run.halo.commentskin;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Hashtable;
import java.util.List;
import java.util.Map;
import javax.naming.NamingEnumeration;
import javax.naming.directory.DirContext;
import javax.naming.directory.InitialDirContext;
import org.springframework.context.ApplicationContext;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;
import run.halo.app.extension.ConfigMap;
import run.halo.app.extension.GroupVersionKind;
import run.halo.app.extension.ReactiveExtensionClient;
import run.halo.app.extension.Secret;
import run.halo.app.infra.ExternalUrlSupplier;

/**
 * Issues and checks the email codes that let a guest comment.
 *
 * <p>Nothing is configured here. The mail center owns the SMTP account, the template and
 * the rule; this plugin only names the rule ({@code mail-trigger-email-verification}) and
 * reads the trigger key from the mail center's own secret, the same way two plugins on one
 * site share state. When the mail center is missing, or its rule was never created, the
 * gate stands down instead of locking the comment box.
 *
 * <p>Every method returns a {@link Mono}. Blocking calls on the Netty event loop throw, so
 * the reactive extension client is used throughout.
 *
 * <p>A best-effort MX lookup rejects addresses whose domain cannot receive mail. Any
 * failure other than "domain does not exist" counts as a pass.
 */
@Component
public class CommentSkinVerificationService {

    // ---------------------------------------------------------------- mail center
    static final String SECRET_NAME = "mail-center-secret";

    static final String SECRET_KEY = "channel";

    static final String RULE_NAME = "mail-trigger-email-verification";

    static final GroupVersionKind RULE_GVK =
        GroupVersionKind.fromAPIVersionAndKind("mail.fufu520.cn/v1alpha1", "MailTrigger");

    private static final String TRIGGER_PATH = "/apis/mail.fufu520.cn/v1alpha1/trigger";

    private static final ObjectMapper MAPPER = new ObjectMapper();

    private static final Duration MAIL_TIMEOUT = Duration.ofSeconds(12);

    private final CommentSkinVerificationStore store;

    private final ReactiveExtensionClient client;

    private final ExternalUrlSupplier externalUrlSupplier;

    private final Environment environment;

    private final ApplicationContext applicationContext;

    private final SecureRandom random = new SecureRandom();

    private final WebClient webClient = WebClient.builder().build();

    public CommentSkinVerificationService(CommentSkinVerificationStore store,
                                          ReactiveExtensionClient client,
                                          ExternalUrlSupplier externalUrlSupplier,
                                          Environment environment,
                                          ApplicationContext applicationContext) {
        this.store = store;
        this.client = client;
        this.externalUrlSupplier = externalUrlSupplier;
        this.environment = environment;
        this.applicationContext = applicationContext;
    }

    /** The parts of the mail center channel this plugin needs. */
    record MailConfig(String apiKey, boolean apiEnabled) {

        static MailConfig empty() {
            return new MailConfig(null, false);
        }

        boolean ready() {
            return apiEnabled && apiKey != null && !apiKey.isBlank();
        }
    }

    /** Whether the gate can run: a usable trigger key and the rule that sends the code. */
    Mono<Boolean> active() {
        return Mono.zip(mailConfig(), rulePresent())
            .map(values -> values.getT1().ready() && Boolean.TRUE.equals(values.getT2()))
            .onErrorReturn(false)
            .defaultIfEmpty(false);
    }

    private Mono<Boolean> rulePresent() {
        return client.fetch(RULE_GVK, RULE_NAME).hasElement().onErrorReturn(false);
    }

    /** Reads the trigger key straight from the mail center's secret. */
    private Mono<MailConfig> mailConfig() {
        return client.fetch(Secret.class, SECRET_NAME)
            .map(Secret::getStringData)
            .map(data -> data == null ? null : data.get(SECRET_KEY))
            .filter(value -> value != null && !value.isBlank())
            .map(this::parseMailConfig)
            .defaultIfEmpty(MailConfig.empty())
            .onErrorReturn(MailConfig.empty());
    }

    private MailConfig parseMailConfig(String json) {
        try {
            final var node = MAPPER.readTree(json);
            final var key = node.path("apiKey");
            final var enabled = node.path("apiEnabled");
            return new MailConfig(
                key.isTextual() ? key.asText() : null,
                enabled.isMissingNode() || enabled.isNull() || enabled.asBoolean(false));
        } catch (Exception e) {
            return MailConfig.empty();
        }
    }

    Mono<CommentSkinModels.VerifySendResponse> send(String rawEmail) {
        final String email = CommentSkinVerificationStore.normalizeEmail(rawEmail);
        if (email == null) {
            return Mono.error(new ResponseStatusException(HttpStatus.BAD_REQUEST, "邮箱格式不正确"));
        }
        return active().flatMap(on -> {
            if (!Boolean.TRUE.equals(on)) {
                return Mono.error(new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "邮箱验证暂不可用：邮件中心尚未启用触发接口，或缺少「邮箱验证码」触发规则"));
            }
            final var previous = store.pending(email);
            if (previous != null) {
                final long wait = Duration.between(Instant.now(), previous.sentAt().plus(
                    CommentSkinVerificationStore.RESEND_COOLDOWN)).toSeconds();
                if (wait > 0) {
                    return Mono.error(new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                        "请 " + wait + " 秒后再获取验证码"));
                }
            }
            final String code = String.format("%06d", random.nextInt(1_000_000));
            return domainAcceptsMail(email).flatMap(deliverable -> {
                if (!Boolean.TRUE.equals(deliverable)) {
                    return Mono.error(new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "该邮箱域名无法接收邮件，请换一个邮箱"));
                }
                store.putPending(email, code, Instant.now());
                return deliver(email, code)
                    .thenReturn(new CommentSkinModels.VerifySendResponse(
                        true,
                        (int) CommentSkinVerificationStore.CODE_TTL.toSeconds(),
                        (int) CommentSkinVerificationStore.RESEND_COOLDOWN.toSeconds()))
                    .onErrorResume(error -> {
                        store.clearPending(email);
                        return Mono.error(error instanceof ResponseStatusException statusException
                            ? statusException
                            : new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                                "验证码发送失败：" + error.getClass().getSimpleName()
                                    + (error.getMessage() == null ? "" : " " + error.getMessage())));
                    });
            });
        });
    }

    Mono<CommentSkinModels.VerifyCheckResponse> check(String rawEmail, String rawCode) {
        final String email = CommentSkinVerificationStore.normalizeEmail(rawEmail);
        final String code = rawCode == null ? "" : rawCode.trim();
        if (email == null) {
            return Mono.error(new ResponseStatusException(HttpStatus.BAD_REQUEST, "邮箱格式不正确"));
        }
        if (!code.matches("\\d{4,8}")) {
            return Mono.error(new ResponseStatusException(HttpStatus.BAD_REQUEST, "请输入验证码"));
        }
        final var pending = store.pending(email);
        if (pending == null) {
            return Mono.error(new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "验证码已失效，请重新获取"));
        }
        if (pending.expiresAt().isBefore(Instant.now())) {
            store.clearPending(email);
            return Mono.error(new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "验证码已过期，请重新获取"));
        }
        if (pending.attempts() <= 0) {
            store.clearPending(email);
            return Mono.error(new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                "尝试次数过多，请重新获取验证码"));
        }
        if (!pending.codeHash().equals(CommentSkinVerificationStore.hash(code))) {
            store.recordAttempt(email);
            return Mono.error(new ResponseStatusException(HttpStatus.BAD_REQUEST, "验证码不正确"));
        }
        store.clearPending(email);
        return store.markVerified(email)
            .thenReturn(new CommentSkinModels.VerifyCheckResponse(true));
    }

    Mono<CommentSkinModels.VerifyStatusResponse> status(String rawEmail) {
        return Mono.zip(store.isVerified(rawEmail), active(), rulePresent())
            .map(values -> new CommentSkinModels.VerifyStatusResponse(
                values.getT1(), values.getT2(), values.getT3()));
    }

    /** True when the address may post: either the gate is off, or it is known. */
    Mono<Boolean> mayComment(String email) {
        return active().flatMap(on -> Boolean.TRUE.equals(on)
            ? store.isVerified(email)
            : Mono.just(true));
    }

    /**
     * Asks the mail center to render its verification template. The rule name is the whole
     * contract: the template body and the sender stay editable there.
     */
    private Mono<Void> deliver(String email, String code) {
        return Mono.zip(mailConfig(), siteBaseUrl())
            .flatMap(values -> webClient.post()
                // The same values ride in the query string: a proxy that eats the
                // body still leaves the rule and the code intact.
                .uri(triggerUrl(values.getT2(), email, code))
                .contentType(MediaType.APPLICATION_JSON)
                .header("X-Mail-Key", values.getT1().apiKey())
                .bodyValue(Map.of(
                    "rule", RULE_NAME,
                    "to", List.of(email),
                    "variables", Map.of("code", code, "email", email)))
                .exchangeToMono(response -> response.bodyToMono(byte[].class)
                    .map(bytes -> new String(bytes, java.nio.charset.StandardCharsets.UTF_8))
                    .defaultIfEmpty("")
                    .flatMap(body -> {
                        // The mail center answers 200 with a per-recipient result, so
                        // a rejected send is only visible in the body. Passing its
                        // wording through is what makes a failure diagnosable instead
                        // of a generic "发送失败".
                        if (response.statusCode().is2xxSuccessful() && sentAtLeastOne(body)) {
                            return Mono.empty();
                        }
                        return Mono.error(new ResponseStatusException(
                            HttpStatus.BAD_GATEWAY, mailCenterMessage(body)));
                    }))
                .timeout(MAIL_TIMEOUT)
                .then());
    }

    private boolean sentAtLeastOne(String body) {
        if (body == null || body.isBlank()) {
            // Older mail centers answer with an empty body on success.
            return true;
        }
        try {
            final var node = MAPPER.readTree(body);
            if (node.has("success")) {
                return node.path("success").asInt(0) > 0 || node.path("failed").asInt(0) == 0;
            }
            return node.path("failed").asInt(0) == 0;
        } catch (Exception e) {
            return true;
        }
    }

    /** Pulls the first human readable reason out of the mail center's answer. */
    private String mailCenterMessage(String body) {
        if (body == null || body.isBlank()) {
            return "验证码发送失败：邮件中心没有返回结果";
        }
        try {
            final var node = MAPPER.readTree(body);
            final var results = node.path("results");
            if (results.isArray()) {
                for (var result : results) {
                    final var error = result.path("error");
                    if (error.isTextual() && !error.asText().isBlank()) {
                        return error.asText();
                    }
                }
            }
            final var message = node.path("message");
            if (message.isTextual() && !message.asText().isBlank()) {
                return message.asText();
            }
            final var detail = node.path("detail");
            if (detail.isTextual() && !detail.asText().isBlank()) {
                return detail.asText();
            }
            if (node.path("failed").asInt(0) > 0) {
                return "邮件中心未能发出验证码，请检查「发信设置」";
            }
        } catch (Exception e) {
            return body.length() > 200 ? body.substring(0, 200) : body;
        }
        return "验证码发送失败，请检查邮件中心的发信设置";
    }

    /**
     * The site address, read from the system config map.
     *
     * <p>{@code ExternalUrlSupplier} answers null inside a plugin context, so the
     * address is taken from the same place Halo stores it. A local port in that
     * address means the call can stay on the loopback interface; without one the
     * public address is used and the parameters ride in the query string, which
     * every proxy we have seen forwards intact.
     */
    private Mono<String> siteBaseUrl() {
        return client.fetch(ConfigMap.class, "system")
            .map(ConfigMap::getData)
            .map(data -> data == null ? null : data.get("basic"))
            .filter(value -> value != null && !value.isBlank())
            .map(this::externalUrlOf)
            .defaultIfEmpty("")
            .onErrorReturn("");
    }

    /** Fallback: walk up to the parent web context for the bound port. */
    String localPort() {
        ApplicationContext context = applicationContext;
        while (context != null) {
            try {
                final Object server = context.getClass().getMethod("getWebServer").invoke(context);
                if (server != null) {
                    final Object port = server.getClass().getMethod("getPort").invoke(server);
                    if (port instanceof Integer value && value > 0) {
                        return String.valueOf(value);
                    }
                }
            } catch (Exception | LinkageError ignored) {
                // not a web context, or not bound yet: keep walking up
            }
            context = context.getParent();
        }
        for (var key : new String[]{"local.server.port", "server.port"}) {
            try {
                final String value = environment.getProperty(key);
                if (value != null && !value.isBlank() && !"0".equals(value.trim())) {
                    return value.trim();
                }
            } catch (RuntimeException | LinkageError ignored) {
                // try the next source
            }
        }
        return null;
    }

    private String externalUrlOf(String basicJson) {
        try {
            final var node = MAPPER.readTree(basicJson);
            final var url = node.path("externalUrl");
            return url.isTextual() ? url.asText("").replaceAll("/+$", "") : "";
        } catch (Exception e) {
            return "";
        }
    }

    private String triggerUrl(String base, String email, String code) {
        final String query = "?rule=" + RULE_NAME
            + "&to=" + encode(email)
            + "&code=" + encode(code);
        if (!base.isEmpty()) {
            try {
                final URI uri = URI.create(base);
                if (uri.getPort() > 0) {
                    return "http://127.0.0.1:" + uri.getPort() + TRIGGER_PATH + query;
                }
            } catch (RuntimeException ignored) {
                // malformed base: fall back to the relative path below
            }
            return base + TRIGGER_PATH + query;
        }
        final String port = localPort();
        return (port == null ? "" : "http://127.0.0.1:" + port) + TRIGGER_PATH + query;
    }

    private static String encode(String value) {
        return java.net.URLEncoder.encode(value, java.nio.charset.StandardCharsets.UTF_8);
    }

    /**
     * Best-effort MX probe. True means "we have no reason to reject"; false is reserved for
     * a domain that definitively cannot receive mail.
     */
    private Mono<Boolean> domainAcceptsMail(String email) {
        final String domain = email.substring(email.indexOf('@') + 1);
        return Mono.fromCallable(() -> lookup(domain))
            .subscribeOn(Schedulers.boundedElastic())
            .timeout(Duration.ofSeconds(3), Mono.just(true))
            .onErrorReturn(true);
    }

    private boolean lookup(String domain) {
        final Hashtable<String, String> env = new Hashtable<>();
        env.put("java.naming.factory.initial", "com.sun.jndi.dns.DnsContextFactory");
        env.put("com.sun.jndi.dns.timeout.initial", "2000");
        env.put("com.sun.jndi.dns.timeout.retries", "1");
        DirContext context = null;
        try {
            context = new InitialDirContext(env);
            if (hasRecord(context, domain, "MX")) {
                return true;
            }
            return hasRecord(context, domain, "A") || hasRecord(context, domain, "AAAA");
        } catch (javax.naming.NameNotFoundException notFound) {
            return false;
        } catch (Exception e) {
            return true;
        } finally {
            if (context != null) {
                try {
                    context.close();
                } catch (Exception ignored) {
                    // closing a directory context cannot fail in a way we care about
                }
            }
        }
    }

    private boolean hasRecord(DirContext context, String domain, String type) throws Exception {
        final var attributes = context.getAttributes(domain, new String[]{type});
        final var attribute = attributes.get(type);
        if (attribute == null) {
            return false;
        }
        final NamingEnumeration<?> values = attribute.getAll();
        return values.hasMore();
    }
}