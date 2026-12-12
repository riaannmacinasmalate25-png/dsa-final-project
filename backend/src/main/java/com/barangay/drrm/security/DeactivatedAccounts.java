package com.barangay.drrm.security;

import org.springframework.stereotype.Component;

import java.util.Collection;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Accounts an admin has deactivated. Tokens are stateless, so the JWT filter checks this set to stop an
 * already-signed-in person at once, without a database read on every request. Filled at startup and kept
 * up to date by UserProfileService.
 */
@Component
public class DeactivatedAccounts {

    private final Set<UUID> ids = ConcurrentHashMap.newKeySet();

    public boolean contains(UUID userId) {
        return ids.contains(userId);
    }

    public void replaceAll(Collection<UUID> deactivated) {
        ids.clear();
        ids.addAll(deactivated);
    }

    public void set(UUID userId, boolean deactivated) {
        if (deactivated) {
            ids.add(userId);
        } else {
            ids.remove(userId);
        }
    }
}
