package com.barangay.drrm.model;

import com.barangay.drrm.repository.UserProfileRepository;
import com.barangay.drrm.security.SecurityUtils;
import jakarta.persistence.PrePersist;
import java.util.stream.Stream;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Component;

/**
 * Stamps each new stock transaction with the logged-in admin who made it (full name, else username or email).
 * Moves made with no login, such as scheduled jobs or other subsystems, keep performed_by empty.
 */
@Component
public class StockTransactionActorListener {

    // Looked up when first used: the repository needs the entity manager, which builds this listener.
    private final ObjectProvider<UserProfileRepository> userProfileRepository;

    public StockTransactionActorListener(ObjectProvider<UserProfileRepository> userProfileRepository) {
        this.userProfileRepository = userProfileRepository;
    }

    @PrePersist
    public void stampActor(StockTransaction tx) {
        if (tx.getPerformedBy() != null) {
            return;
        }
        SecurityUtils.currentUser().ifPresent(user -> tx.setPerformedBy(
                userProfileRepository.getObject().findById(user.userId())
                        .flatMap(profile -> Stream.of(profile.getFullName(), profile.getUsername(), profile.getEmail())
                                .filter(name -> name != null && !name.isBlank())
                                .findFirst())
                        .orElse(user.email())));
    }
}
