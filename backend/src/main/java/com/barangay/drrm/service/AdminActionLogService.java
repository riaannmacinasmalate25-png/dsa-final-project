package com.barangay.drrm.service;

import com.barangay.drrm.model.AdminActionLog;
import com.barangay.drrm.model.UserProfile;
import com.barangay.drrm.repository.AdminActionLogRepository;
import com.barangay.drrm.repository.UserProfileRepository;
import com.barangay.drrm.security.AuthenticatedUser;
import com.barangay.drrm.security.SecurityUtils;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * The record of what admins and the Mayor changed. Most entries are written automatically from the
 * request (see AdminActionLogFilter); services that know more, like the Account Editor, write their own
 * sentence with {@link #record} and the automatic entry for that request is skipped.
 */
@Service
public class AdminActionLogService {

    /** Request attribute set once an entry was written for this request, so the filter doesn't add a second. */
    static final String LOGGED_ATTRIBUTE = "adminActionLogged";

    private static final ObjectMapper JSON = new ObjectMapper();

    private static final Pattern ID_SEGMENT = Pattern.compile("^(\\d+|[0-9a-fA-F-]{36})$");

    /** Path prefix to what the thing is called in the log, longest prefix first. */
    private static final List<String[]> TARGETS = List.of(
            new String[] {"/api/admin/users", "Account"},
            new String[] {"/api/admin/relief", "Relief distribution"},
            new String[] {"/api/admin/sponsors", "Sponsor"},
            new String[] {"/api/v1/inventory/bundles", "Relief bundle"},
            new String[] {"/api/v1/inventory/items", "Inventory item"},
            new String[] {"/api/v1/inventory/categories", "Inventory category"},
            new String[] {"/api/v1/inventory", "Inventory"},
            new String[] {"/api/sponsors", "Sponsor"},
            new String[] {"/api/demographics", "Demographic record"},
            new String[] {"/api/hazard-map", "Hazard map"},
            new String[] {"/api/incidents", "Incident report"},
            new String[] {"/api/evacuation", "Evacuation center"},
            new String[] {"/api/relief", "Relief distribution"},
            new String[] {"/api/profile", "Own profile"},
            new String[] {"/api/info", "Information center"},
            new String[] {"/api/hotlines", "Hotline"});

    private final AdminActionLogRepository logs;
    private final UserProfileRepository users;

    public AdminActionLogService(AdminActionLogRepository logs, UserProfileRepository users) {
        this.logs = logs;
        this.users = users;
    }

    /** Writes an entry as the signed-in admin and marks this request as already logged. */
    @Transactional
    public void record(String action, String targetType, String targetId, String summary) {
        AuthenticatedUser actor = SecurityUtils.currentUser().orElse(null);
        save(actor, action, targetType, targetId, summary, null, null);
        RequestAttributes attributes = RequestContextHolder.getRequestAttributes();
        if (attributes != null) {
            attributes.setAttribute(LOGGED_ATTRIBUTE, Boolean.TRUE, RequestAttributes.SCOPE_REQUEST);
        }
    }

    /** Called by the filter for a finished admin write request that no service logged itself. */
    @Transactional
    public void recordRequest(HttpServletRequest request, AuthenticatedUser actor, byte[] body) {
        String method = request.getMethod().toUpperCase(Locale.ROOT);
        String path = request.getRequestURI();
        String action = switch (method) {
            case "POST" -> "Created";
            case "DELETE" -> "Deleted";
            default -> "Updated";
        };
        String targetType = "Record";
        String rest = "";
        for (String[] target : TARGETS) {
            if (path.startsWith(target[0])) {
                targetType = target[1];
                rest = path.substring(target[0].length());
                break;
            }
        }
        String targetId = null;
        StringBuilder detail = new StringBuilder();
        for (String segment : rest.split("/")) {
            if (segment.isBlank()) {
                continue;
            }
            if (targetId == null && ID_SEGMENT.matcher(segment).matches()) {
                targetId = segment;
            } else {
                detail.append(' ').append(segment.replace('-', ' '));
            }
        }
        String summary = action + " " + targetType.toLowerCase(Locale.ROOT)
                + (targetId != null ? " #" + targetId : "")
                + (detail.length() > 0 ? " (" + detail.toString().trim() + ")" : "");
        String changes = describeBody(request.getContentType(), body);
        if (!changes.isEmpty()) {
            summary += ": " + changes;
        }
        save(actor, action, targetType, targetId, summary, method, path);
    }

    /** Fields that never go into the log: secrets, and files or images sent as text. */
    private static final Pattern HIDDEN_FIELD = Pattern.compile("(?i).*(password|token|secret|file|image|photo|base64|document|signature).*");
    private static final int MAX_FIELDS = 10;
    private static final int MAX_VALUE = 60;

    /** "name: Rice 25kg; quantity: 40" from a JSON body, or "" when there is nothing readable to say. */
    static String describeBody(String contentType, byte[] body) {
        if (body == null || body.length == 0 || contentType == null || !contentType.toLowerCase(Locale.ROOT).contains("json")) {
            return "";
        }
        try {
            JsonNode root = JSON.readTree(body);
            if (!root.isObject()) {
                return "";
            }
            List<String> parts = new ArrayList<>();
            Iterator<Map.Entry<String, JsonNode>> fields = root.fields();
            int hidden = 0;
            while (fields.hasNext()) {
                Map.Entry<String, JsonNode> field = fields.next();
                JsonNode value = field.getValue();
                if (HIDDEN_FIELD.matcher(field.getKey()).matches() || value.isNull()) {
                    hidden += value.isNull() ? 0 : 1;
                    continue;
                }
                String text;
                if (value.isContainerNode()) {
                    text = value.isArray() ? value.size() + " item" + (value.size() == 1 ? "" : "s") : "updated";
                } else {
                    text = value.asText();
                    if (text.startsWith("data:")) {
                        continue;
                    }
                    text = text.length() > MAX_VALUE ? text.substring(0, MAX_VALUE) + "…" : text;
                }
                if (parts.size() < MAX_FIELDS) {
                    parts.add(humanize(field.getKey()) + ": " + text);
                }
            }
            if (parts.isEmpty() && hidden > 0) {
                return "files or private details";
            }
            return String.join("; ", parts);
        } catch (IOException | RuntimeException e) {
            return "";
        }
    }

    /** "contactNumber" -> "contact number". */
    private static String humanize(String key) {
        return key.replaceAll("([a-z0-9])([A-Z])", "$1 $2").replace('_', ' ').toLowerCase(Locale.ROOT);
    }

    private void save(AuthenticatedUser actor, String action, String targetType, String targetId, String summary,
                      String method, String path) {
        AdminActionLog entry = new AdminActionLog();
        if (actor != null) {
            entry.setActorId(actor.userId());
            entry.setActorEmail(actor.email());
            entry.setActorRole(actor.role().name());
            entry.setActorName(users.findById(actor.userId()).map(UserProfile::getFullName).orElse(actor.email()));
        }
        entry.setAction(action);
        entry.setTargetType(truncate(targetType, 80));
        entry.setTargetId(truncate(targetId, 80));
        entry.setSummary(truncate(summary, 500));
        entry.setHttpMethod(method);
        entry.setPath(truncate(path, 300));
        entry.setCreatedAt(OffsetDateTime.now());
        logs.save(entry);
    }

    @Transactional(readOnly = true)
    public Page<AdminActionLog> search(String text, String action, OffsetDateTime from, OffsetDateTime to, int page, int size) {
        String like = text == null || text.isBlank() ? "%" : "%" + text.trim().toLowerCase(Locale.ROOT) + "%";
        String actionFilter = action == null || action.isBlank() ? "" : action.trim();
        OffsetDateTime start = from == null ? OffsetDateTime.parse("1970-01-01T00:00:00Z") : from;
        OffsetDateTime end = to == null ? OffsetDateTime.parse("9999-01-01T00:00:00Z") : to;
        return logs.search(like, actionFilter, start, end, PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100)));
    }

    public static boolean alreadyLogged(HttpServletRequest request) {
        return request.getAttribute(LOGGED_ATTRIBUTE) != null;
    }

    private static String truncate(String value, int max) {
        return value == null || value.length() <= max ? value : value.substring(0, max);
    }
}
