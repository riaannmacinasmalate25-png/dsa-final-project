package com.barangay.drrm.repository;

import com.barangay.drrm.model.UserProfile;
import com.barangay.drrm.model.UserRole;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserProfileRepository extends JpaRepository<UserProfile, UUID> {

    @EntityGraph(attributePaths = "familyMembers")
    Optional<UserProfile> findWithFamilyById(UUID id);

    @EntityGraph(attributePaths = "familyMembers")
    Optional<UserProfile> findByEmailIgnoreCase(String email);

    @EntityGraph(attributePaths = "familyMembers")
    Optional<UserProfile> findByUsernameIgnoreCase(String username);

    @EntityGraph(attributePaths = "familyMembers")
    @Query("SELECT u FROM UserProfile u WHERE LOWER(u.email) = LOWER(:identifier) OR LOWER(u.username) = LOWER(:identifier)")
    Optional<UserProfile> findByEmailOrUsername(@Param("identifier") String identifier);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByUsernameIgnoreCase(String username);

    boolean existsByRole(UserRole role);

    boolean existsByFirstNameIgnoreCaseAndLastNameIgnoreCaseAndBirthday(String firstName, String lastName, java.time.LocalDate birthday);

    boolean existsByUrnEndingWith(String suffix);

    List<UserProfile> findByUrnIsNullOrUrn(String empty);

    /** Accounts an admin has deactivated, to refill the in-memory set at startup. */
    List<UserProfile> findByActiveFalse();

    @EntityGraph(attributePaths = "familyMembers")
    List<UserProfile> findAllByOrderByCreatedAtDesc();
}
