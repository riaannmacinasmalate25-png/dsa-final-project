package com.barangay.drrm.config;

import com.barangay.drrm.security.AuthenticatedUser;
import com.barangay.drrm.security.SecurityUtils;
import com.barangay.drrm.service.AdminActionLogService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.util.ContentCachingRequestWrapper;

import java.io.IOException;
import java.util.Set;

/**
 * Writes an action-log entry for every change an admin or the Mayor makes through the API
 * (POST, PUT, PATCH, DELETE that succeeded). It runs after Spring Security, so the signed-in user is known.
 * A service that already wrote its own, more detailed entry for the request is not logged twice.
 */
@Component
public class AdminActionLogFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(AdminActionLogFilter.class);
    private static final Set<String> WRITE_METHODS = Set.of("POST", "PUT", "PATCH", "DELETE");

    /** Bytes of request body kept for the log; a bigger body (an upload) is not described. */
    private static final int BODY_LIMIT = 64 * 1024;

    private final AdminActionLogService service;

    public AdminActionLogFilter(AdminActionLogService service) {
        this.service = service;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        return !WRITE_METHODS.contains(request.getMethod()) || !path.startsWith("/api/") || path.startsWith("/api/auth/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        // Keeps a copy of the body as the controller reads it, so the entry can say what was sent.
        ContentCachingRequestWrapper wrapped = new ContentCachingRequestWrapper(request, BODY_LIMIT);
        chain.doFilter(wrapped, response);
        AuthenticatedUser actor = SecurityUtils.currentUser().filter(AuthenticatedUser::isAdminOrMayor).orElse(null);
        if (actor == null || response.getStatus() >= 400 || AdminActionLogService.alreadyLogged(request)) {
            return;
        }
        try {
            service.recordRequest(request, actor, wrapped.getContentAsByteArray());
        } catch (RuntimeException e) {
            // A failed log write must never turn a successful change into an error.
            log.warn("Could not write the admin action log entry for {} {}: {}", request.getMethod(), request.getRequestURI(), e.getMessage());
        }
    }
}
