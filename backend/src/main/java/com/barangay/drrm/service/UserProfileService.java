package com.barangay.drrm.service;

import com.barangay.drrm.dto.AuthDtos.AuthResponse;
import com.barangay.drrm.dto.AuthDtos.ChangePasswordRequest;
import com.barangay.drrm.dto.AuthDtos.FamilyMemberRequest;
import com.barangay.drrm.dto.AuthDtos.FamilyMemberResponse;
import com.barangay.drrm.dto.AuthDtos.LoginRequest;
import com.barangay.drrm.dto.AuthDtos.ProfileUpdateRequest;
import com.barangay.drrm.dto.AuthDtos.RegisterRequest;
import com.barangay.drrm.dto.AuthDtos.UserProfileResponse;
import com.barangay.drrm.model.DisabilityType;
import com.barangay.drrm.security.DeactivatedAccounts;
import com.barangay.drrm.model.FamilyMember;
import com.barangay.drrm.model.UserProfile;
import com.barangay.drrm.model.UserRole;
import com.barangay.drrm.model.VulnerabilityCategory;
import com.barangay.drrm.repository.FamilyMemberRepository;
import com.barangay.drrm.repository.UserProfileRepository;
import com.barangay.drrm.security.JwtService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.Period;
import java.time.Year;
import com.barangay.drrm.util.FieldRules;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Pattern;

@Service
public class UserProfileService {

    private static final Logger log = LoggerFactory.getLogger(UserProfileService.class);
    private static final Pattern PH_MOBILE = Pattern.compile("^(09|\\+639)\\d{9}$");
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

    private final UserProfileRepository userProfileRepository;
    private final FamilyMemberRepository familyMemberRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final JdbcTemplate jdbcTemplate;
    private final DeactivatedAccounts deactivatedAccounts;
    private final SecureRandom secureRandom = new SecureRandom();

    @Value("${app.security.admin-bootstrap-email:}")
    private String adminBootstrapEmail;

    @Value("${app.security.admin-bootstrap-password:}")
    private String adminBootstrapPassword;

    public UserProfileService(UserProfileRepository userProfileRepository,
                              FamilyMemberRepository familyMemberRepository,
                              PasswordEncoder passwordEncoder,
                              JwtService jwtService,
                              JdbcTemplate jdbcTemplate,
                              DeactivatedAccounts deactivatedAccounts) {
        this.deactivatedAccounts = deactivatedAccounts;
        this.userProfileRepository = userProfileRepository;
        this.familyMemberRepository = familyMemberRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.jdbcTemplate = jdbcTemplate;
    }

    /**
     * Ensures PostgreSQL role check constraints include MAYOR and optionally bootstraps
     * an initial ADMIN user when ADMIN_BOOTSTRAP_EMAIL and ADMIN_BOOTSTRAP_PASSWORD are set.
     */
    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void bootstrapAdminIfConfigured() {
        syncRoleConstraintOnPostgres();
        String email = trimToNull(adminBootstrapEmail);
        String password = trimToNull(adminBootstrapPassword);
        if (email == null || password == null || password.startsWith("replace_with_")) {
            return;
        }
        if (userProfileRepository.existsByRole(UserRole.ADMIN)) {
            return;
        }
        String normalizedEmail = email.toLowerCase(Locale.ROOT);
        if (userProfileRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            return;
        }
        UserProfile admin = new UserProfile();
        admin.setEmail(normalizedEmail);
        admin.setUsername(normalizedEmail);
        admin.setPasswordHash(passwordEncoder.encode(password));
        admin.setFullName("Barangay DRRM Administrator");
        admin.setFirstName("Barangay");
        admin.setLastName("Administrator");
        admin.setAddress("Barangay DRRM Operations Center");
        admin.setContactNumber("09175160037");
        admin.setPrimaryCategory(VulnerabilityCategory.REGULAR);
        admin.setRole(UserRole.ADMIN);
        admin.setUrn(generateUniqueUrn("01"));
        userProfileRepository.save(admin);
        log.info("Bootstrapped initial ADMIN user profile for {}", normalizedEmail);
    }

    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void backfillMissingUrns() {
        List<UserProfile> missing = userProfileRepository.findByUrnIsNullOrUrn("");
        if (missing.isEmpty()) {
            return;
        }
        int updated = 0;
        for (UserProfile user : missing) {
            int year = user.getCreatedAt() != null ? user.getCreatedAt().getYear() : Year.now().getValue();
            String purokCode = resolvePurokCode(null, user.getAddress());
            user.setUrn(generateUniqueUrn(year, purokCode));
            userProfileRepository.saveAndFlush(user);
            updated++;
        }
        log.info("Backfilled URNs for {} existing user account(s).", updated);
    }

    private void syncRoleConstraintOnPostgres() {
        try {
            String product = jdbcTemplate.execute((java.sql.Connection conn) -> conn.getMetaData().getDatabaseProductName());
            if (product != null && "PostgreSQL".equalsIgnoreCase(product)) {
                jdbcTemplate.execute("ALTER TABLE user_profiles DROP CONSTRAINT IF EXISTS user_profiles_role_check");
                jdbcTemplate.execute("ALTER TABLE user_profiles ADD CONSTRAINT user_profiles_role_check CHECK (role IN ('CITIZEN', 'ADMIN', 'MAYOR'))");
            }
        } catch (Exception e) {
            log.debug("Skipping user_profiles_role_check sync: {}", e.getMessage());
        }
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        // Public registration always creates a CITIZEN account; never trust client-supplied role.
        UserProfile saved = createAccount(request, UserRole.CITIZEN, false);
        String token = jwtService.generateToken(saved);
        return new AuthResponse(token, "Bearer", UserProfileResponse.from(saved));
    }

    /** An account made by an admin in the Account Editor, with the role they chose. */
    @Transactional
    public UserProfileResponse createAccountForAdmin(RegisterRequest request, UserRole role) {
        return UserProfileResponse.from(createAccount(request, role == null ? UserRole.CITIZEN : role, true));
    }

    @Transactional
    public UserProfileResponse setActive(UUID userId, boolean active) {
        UserProfile user = getUserWithFamilyOrThrow(userId);
        user.setActive(active);
        UserProfile saved = userProfileRepository.saveAndFlush(user);
        deactivatedAccounts.set(userId, !active);
        return UserProfileResponse.from(saved);
    }

    /** Only a family head adds, edits or removes the members of a household. */
    @Transactional(readOnly = true)
    public void requireFamilyHead(UUID userId) {
        if (!getUserWithFamilyOrThrow(userId).isFamilyHead()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only a family head can manage family members.");
        }
    }

    @Transactional
    public UserProfileResponse setFamilyHead(UUID userId, boolean familyHead) {
        UserProfile user = getUserWithFamilyOrThrow(userId);
        user.setFamilyHead(familyHead);
        return UserProfileResponse.from(userProfileRepository.saveAndFlush(user));
    }

    @Transactional
    public UserProfileResponse setRole(UUID userId, UserRole role) {
        if (role == null) {
            throw badRequest("A role is required.");
        }
        UserProfile user = getUserWithFamilyOrThrow(userId);
        user.setRole(role);
        return UserProfileResponse.from(userProfileRepository.saveAndFlush(user));
    }

    @Transactional
    public void resetPassword(UUID userId, String newPassword) {
        validatePassword(newPassword);
        UserProfile user = getUserWithFamilyOrThrow(userId);
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userProfileRepository.save(user);
    }

    /** Refills the set of deactivated accounts, so their old tokens stop working after a restart too. */
    @EventListener(ApplicationReadyEvent.class)
    @Transactional(readOnly = true)
    public void loadDeactivatedAccounts() {
        deactivatedAccounts.replaceAll(userProfileRepository.findByActiveFalse().stream().map(UserProfile::getId).toList());
    }

    private UserProfile createAccount(RegisterRequest request, UserRole role, boolean byAdmin) {
        if (request == null) {
            throw badRequest("Registration payload is required.");
        }

        String rawEmail = trimToNull(request.email());
        String rawUsername = trimToNull(request.username());
        String identifier = rawEmail != null ? rawEmail : rawUsername;
        if (identifier == null) {
            throw badRequest("Email or username is required.");
        }
        String normalizedEmail = identifier.toLowerCase(Locale.ROOT);
        if (rawEmail != null && !EMAIL_PATTERN.matcher(normalizedEmail).matches()) {
            throw badRequest("Enter a valid email address.");
        }
        if (userProfileRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists.");
        }

        String normalizedUsername = rawUsername != null ? rawUsername.toLowerCase(Locale.ROOT) : normalizedEmail;
        if (userProfileRepository.existsByUsernameIgnoreCase(normalizedUsername)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This username is already taken.");
        }

        validatePassword(request.password());

        NameParts names = resolveNames(request.fullName(), request.firstName(), request.middleName(), request.middleInitial(), request.lastName(), "Full name");
        String address = requireAddress(request.address());
        String contact = normalizeAndValidatePhone(request.contactNumber());
        Integer age = resolveAndValidateAge(request.birthday(), request.age(), 1, 120, "Birthday");

        UserProfile user = new UserProfile();
        user.setEmail(normalizedEmail);
        user.setUsername(normalizedUsername);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        String recovery = trimToNull(request.recoveryCode());
        if (recovery != null) {
            user.setRecoveryCodeHash(passwordEncoder.encode(recovery));
        }

        user.setFullName(names.fullName());
        user.setFirstName(names.firstName());
        user.setMiddleName(names.middleName());
        user.setMiddleInitial(names.middleInitial());
        user.setLastName(names.lastName());
        user.setBirthday(request.birthday());
        user.setAge(age);
        user.setAddress(address);
        user.setContactNumber(contact);
        applyDemographics(user, request.birthday(), request.sex(), true, request.categories(),
                request.primaryCategory(), request.disabilityType(), request.disabilityOther());
        user.setRole(role);
        user.setUrn(generateUniqueUrn(resolvePurokCode(request.purok(), address)));
        java.util.Set<String> seen = new java.util.HashSet<>();
        // The account holder may be someone a family head already listed: they then belong to that family.
        claimPerson(user.getFirstName(), user.getLastName(), user.getBirthday(), seen, false);
        // Already listed by a family head? Then this account is a member of that family.
        if (user.getFirstName() != null && user.getLastName() != null && user.getBirthday() != null) {
            familyMemberRepository.findFirstByFirstNameIgnoreCaseAndLastNameIgnoreCaseAndBirthday(
                    user.getFirstName(), user.getLastName(), user.getBirthday())
                    .ifPresent(listed -> user.setHouseholdHeadId(listed.getUserProfile().getId()));
        }

        if (!byAdmin && request.familyMembers() != null && !request.familyMembers().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only a family head can add family members.");
        }
        if (request.familyMembers() != null) {
            for (FamilyMemberRequest memberReq : request.familyMembers()) {
                FamilyMember member = buildFamilyMember(memberReq);
                claimPerson(member.getFirstName(), member.getLastName(), member.getBirthday(), seen, true);
                user.addFamilyMember(member);
            }
        }

        return userProfileRepository.saveAndFlush(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        if (request == null || trimToNull(request.identifier()) == null || request.password() == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials.");
        }
        String identifier = request.identifier().trim().toLowerCase(Locale.ROOT);
        UserProfile user = userProfileRepository.findByEmailOrUsername(identifier)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email/username or password."));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email/username or password.");
        }
        if (!user.isActive()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This account has been deactivated. Contact the barangay office.");
        }

        String token = jwtService.generateToken(user);
        return new AuthResponse(token, "Bearer", UserProfileResponse.from(user));
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getProfile(UUID userId) {
        return UserProfileResponse.from(getUserWithFamilyOrThrow(userId));
    }

    @Transactional(readOnly = true)
    public UserProfile getUserWithFamilyOrThrow(UUID userId) {
        return userProfileRepository.findWithFamilyById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User profile not found."));
    }

    @Transactional
    public UserProfileResponse updateProfile(UUID userId, ProfileUpdateRequest request) {
        if (request == null) {
            throw badRequest("Profile update payload is required.");
        }
        UserProfile user = getUserWithFamilyOrThrow(userId);

        String requestedEmail = trimToNull(request.email());
        if (requestedEmail != null) {
            String normalizedEmail = requestedEmail.toLowerCase(Locale.ROOT);
            if (!EMAIL_PATTERN.matcher(normalizedEmail).matches()) {
                throw badRequest("Enter a valid email address.");
            }
            if (!normalizedEmail.equalsIgnoreCase(user.getEmail())) {
                if (userProfileRepository.existsByEmailIgnoreCase(normalizedEmail)) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists.");
                }
                if (user.getUsername() != null && user.getUsername().equalsIgnoreCase(user.getEmail())) {
                    user.setUsername(normalizedEmail);
                }
                user.setEmail(normalizedEmail);
            }
        }

        NameParts names = resolveNames(request.fullName(), request.firstName(), request.middleName(), request.middleInitial(), request.lastName(), "Full name");
        user.setFullName(names.fullName());
        user.setFirstName(names.firstName());
        user.setMiddleName(names.middleName());
        user.setMiddleInitial(names.middleInitial());
        user.setLastName(names.lastName());
        if (request.birthday() != null || request.age() != null) {
            user.setBirthday(request.birthday());
            user.setAge(resolveAndValidateAge(request.birthday(), request.age(), 1, 120, "Birthday"));
        }
        user.setAddress(requireAddress(request.address()));
        user.setContactNumber(normalizeAndValidatePhone(request.contactNumber()));
        List<VulnerabilityCategory> requested = request.categories() != null || request.primaryCategory() != null
                ? request.categories() : user.getCategories();
        applyDemographics(user, user.getBirthday(), request.sex() != null ? request.sex() : user.getSex(), false,
                requested, request.primaryCategory() != null ? request.primaryCategory() : user.getPrimaryCategory(),
                request.disabilityType(), request.disabilityOther());
        // Citizens cannot elevate or modify their role via profile update.

        UserProfile saved = userProfileRepository.saveAndFlush(user);
        return UserProfileResponse.from(saved);
    }

    @Transactional
    public void changePassword(UUID userId, ChangePasswordRequest request) {
        if (request == null || request.currentPassword() == null) {
            throw badRequest("Current password and new password are required.");
        }
        UserProfile user = getUserWithFamilyOrThrow(userId);
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password is incorrect.");
        }
        validatePassword(request.newPassword());
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userProfileRepository.save(user);
    }

    @Transactional
    public FamilyMemberResponse addFamilyMember(UUID userId, FamilyMemberRequest request) {
        UserProfile user = getUserWithFamilyOrThrow(userId);
        FamilyMember member = buildFamilyMember(request);
        member.setUserProfile(user);
        FamilyMember saved = familyMemberRepository.saveAndFlush(member);
        return FamilyMemberResponse.from(saved);
    }

    @Transactional
    public FamilyMemberResponse updateFamilyMember(UUID userId, UUID memberId, FamilyMemberRequest request) {
        FamilyMember member = familyMemberRepository.findByIdAndUserProfileId(memberId, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Family member not found."));
        applyFamilyMemberFields(member, request);
        FamilyMember saved = familyMemberRepository.saveAndFlush(member);
        return FamilyMemberResponse.from(saved);
    }

    @Transactional
    public void deleteFamilyMember(UUID userId, UUID memberId) {
        FamilyMember member = familyMemberRepository.findByIdAndUserProfileId(memberId, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Family member not found."));
        familyMemberRepository.delete(member);
    }

    @Transactional(readOnly = true)
    public List<UserProfileResponse> listAllUsersForAdmin() {
        return userProfileRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(UserProfileResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getUserForAdmin(UUID userId) {
        return UserProfileResponse.from(getUserWithFamilyOrThrow(userId));
    }

    public static String normalizeAndValidatePhone(String rawPhone) {
        String compact = rawPhone == null ? "" : rawPhone.replaceAll("[\\s-]", "");
        if (compact.isEmpty() || !PH_MOBILE.matcher(compact).matches()) {
            throw badRequest("Use a valid Philippine mobile number (09XXXXXXXXX or +639XXXXXXXXX).");
        }
        if (compact.startsWith("+63")) {
            return "0" + compact.substring(3);
        }
        return compact;
    }

    private String generateUniqueUrn(String purokCode) {
        return generateUniqueUrn(Year.now().getValue(), purokCode);
    }

    private String generateUniqueUrn(int year, String purokCode) {
        for (int attempt = 0; attempt < 100; attempt++) {
            String fiveDigits = String.format(Locale.ROOT, "%05d", secureRandom.nextInt(100_000));
            if (!userProfileRepository.existsByUrnEndingWith("-" + fiveDigits)) {
                return String.format(Locale.ROOT, "%04d-%s-%s", year, purokCode, fiveDigits);
            }
        }
        throw new IllegalStateException("Could not allocate a unique reference number.");
    }

    private static String resolvePurokCode(String purok, String address) {
        String source = trimToNull(purok);
        if (source != null) {
            String lower = source.toLowerCase(Locale.ROOT);
            if (lower.equals("01") || lower.equals("1") || lower.contains("purok 1")) return "01";
            if (lower.equals("02") || lower.equals("2") || lower.contains("purok 2")) return "02";
            if (lower.equals("03") || lower.equals("3") || lower.contains("purok 3")) return "03";
        }
        String addr = trimToNull(address);
        if (addr != null) {
            String lower = addr.toLowerCase(Locale.ROOT);
            if (lower.contains("purok 2")) return "02";
            if (lower.contains("purok 3")) return "03";
            if (lower.contains("purok 1")) return "01";
        }
        return "01";
    }

    private static void validatePassword(String password) {
        if (password == null || password.length() < 8) {
            throw badRequest("Password must be at least 8 characters long.");
        }
        if (password.length() > 128) {
            throw badRequest("Password must be 128 characters or fewer.");
        }
    }

    private static String requireAddress(String rawAddress) {
        String address = trimToNull(rawAddress);
        if (address == null) {
            throw badRequest("Address (barangay/purok/street details) is required.");
        }
        if (address.length() > 500) {
            throw badRequest("Address must be 500 characters or fewer.");
        }
        return address;
    }

    private static Integer resolveAndValidateAge(LocalDate birthday, Integer fallbackAge, int minAge, int maxAge, String label) {
        if (birthday != null) {
            LocalDate today = LocalDate.now();
            if (birthday.isAfter(today)) {
                throw badRequest(label + " cannot be in the future.");
            }
            int years = Period.between(birthday, today).getYears();
            if (years < minAge || years > maxAge) {
                throw badRequest(label + " results in an invalid age (" + years + ").");
            }
            return years;
        }
        if (fallbackAge == null) {
            return null;
        }
        if (fallbackAge < minAge || fallbackAge > maxAge) {
            throw badRequest("Age must be between " + minAge + " and " + maxAge + ".");
        }
        return fallbackAge;
    }

    private static FamilyMember buildFamilyMember(FamilyMemberRequest request) {
        FamilyMember member = new FamilyMember();
        applyFamilyMemberFields(member, request);
        return member;
    }

    private static void applyFamilyMemberFields(FamilyMember member, FamilyMemberRequest request) {
        if (request == null) {
            throw badRequest("Family member details are required.");
        }
        NameParts names = resolveNames(request.fullName(), request.firstName(), request.middleName(), null, request.lastName(), "Family member name");
        String relationship = trimToNull(request.relationship());
        if (relationship == null) {
            throw badRequest("Family member relationship is required.");
        }
        if (request.birthday() == null) {
            throw badRequest("Family member birthday is required.");
        }
        Integer age = resolveAndValidateAge(request.birthday(), request.age(), 0, 120, "Family member birthday");
        member.setFullName(names.fullName());
        member.setFirstName(names.firstName());
        member.setMiddleName(names.middleName());
        member.setLastName(names.lastName());
        member.setRelationship(relationship);
        member.setBirthday(request.birthday());
        member.setAge(age);
        List<VulnerabilityCategory> requested = request.categories() != null ? request.categories()
                : request.category() != null ? List.of(request.category()) : List.of();
        List<VulnerabilityCategory> categories = deriveCategories(request.birthday(), requested);
        member.setCategory(primaryOf(categories));
        member.setCategories(categories);
        member.setSex(normalizeSex(request.sex(), false));
        DisabilityDetail detail = disabilityDetail(categories, request.disabilityType(), request.disabilityOther());
        member.setDisabilityType(detail.type());
        member.setDisabilityOther(detail.other());
    }

    private static final int MINOR_BELOW_AGE = 18;
    private static final int SENIOR_FROM_AGE = 60;

    /**
     * Child and Senior come from the birthday, never from what the client ticked. Only PWD and
     * Pregnant are taken from the request. Highest priority first: PWD, Senior, Pregnant, Children.
     */
    static List<VulnerabilityCategory> deriveCategories(LocalDate birthday, List<VulnerabilityCategory> requested) {
        boolean pwd = requested != null && requested.contains(VulnerabilityCategory.PWD);
        boolean pregnant = requested != null && requested.contains(VulnerabilityCategory.PREGNANT);
        int age = birthday == null ? -1 : Period.between(birthday, LocalDate.now()).getYears();
        List<VulnerabilityCategory> out = new java.util.ArrayList<>();
        if (pwd) out.add(VulnerabilityCategory.PWD);
        if (age >= SENIOR_FROM_AGE) out.add(VulnerabilityCategory.SENIOR);
        if (pregnant) out.add(VulnerabilityCategory.PREGNANT);
        if (age >= 0 && age < MINOR_BELOW_AGE) out.add(VulnerabilityCategory.CHILDREN);
        return out;
    }

    private static VulnerabilityCategory primaryOf(List<VulnerabilityCategory> categories) {
        return categories.isEmpty() ? VulnerabilityCategory.REGULAR : categories.get(0);
    }

    private record DisabilityDetail(String type, String other) {
    }

    /** PWD needs a disability type (and text for OTHER); anyone else has none stored. */
    private static DisabilityDetail disabilityDetail(List<VulnerabilityCategory> categories, String type, String other) {
        if (!categories.contains(VulnerabilityCategory.PWD)) {
            return new DisabilityDetail(null, null);
        }
        DisabilityType parsed;
        try {
            parsed = DisabilityType.parse(type);
        } catch (IllegalArgumentException e) {
            throw badRequest("Unknown disability type.");
        }
        if (parsed == null) {
            throw badRequest("Choose the type of disability.");
        }
        String text = trimToNull(other);
        if (parsed == DisabilityType.OTHER) {
            if (text == null) {
                throw badRequest("Describe the disability when you choose Other.");
            }
            if (text.length() > 120) {
                throw badRequest("The disability description must be 120 characters or fewer.");
            }
            return new DisabilityDetail(parsed.name(), text);
        }
        return new DisabilityDetail(parsed.name(), null);
    }

    private static String normalizeSex(String sex, boolean required) {
        String value = trimToNull(sex);
        if (value == null) {
            if (required) {
                throw badRequest("Select your sex.");
            }
            return null;
        }
        String upper = value.toUpperCase(Locale.ROOT);
        if (!upper.equals("MALE") && !upper.equals("FEMALE")) {
            throw badRequest("Sex must be Male or Female.");
        }
        return upper;
    }

    /** Sets the sex, derived categories and disability detail shared by registering and editing a profile. */
    private static void applyDemographics(UserProfile user, LocalDate birthday, String sex, boolean sexRequired,
                                          List<VulnerabilityCategory> requested, VulnerabilityCategory primary,
                                          String disabilityType, String disabilityOther) {
        List<VulnerabilityCategory> base = requested != null ? requested
                : primary != null ? List.of(primary) : List.of();
        List<VulnerabilityCategory> categories = deriveCategories(birthday, base);
        user.setSex(normalizeSex(sex, sexRequired));
        user.setPrimaryCategory(primaryOf(categories));
        user.setCategories(categories);
        DisabilityDetail detail = disabilityDetail(categories, disabilityType, disabilityOther);
        user.setDisabilityType(detail.type());
        user.setDisabilityOther(detail.other());
    }

    private record NameParts(String firstName, String middleName, String middleInitial, String lastName, String fullName) {
    }

    /**
     * One person (same first name, last name and birthday) can be in the system once: as an account or as a
     * member of a household. A repeat is refused, whether it is saved already or listed twice in this form.
     */
    private void claimPerson(String first, String last, java.time.LocalDate birthday, java.util.Set<String> seen,
                             boolean alsoCheckHouseholds) {
        if (first == null || last == null || birthday == null) {
            return;
        }
        String key = (first + "|" + last + "|" + birthday).toLowerCase(Locale.ROOT);
        boolean taken = !seen.add(key)
                || userProfileRepository.existsByFirstNameIgnoreCaseAndLastNameIgnoreCaseAndBirthday(first, last, birthday)
                || (alsoCheckHouseholds
                && familyMemberRepository.existsByFirstNameIgnoreCaseAndLastNameIgnoreCaseAndBirthday(first, last, birthday));
        if (taken) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, first + " " + last + " (born " + birthday
                    + ") is already registered, either with their own account or in a household. Ask your family head to manage this household.");
        }
    }

    private static NameParts resolveNames(String fullName,
                                          String firstName,
                                          String middleName,
                                          String middleInitial,
                                          String lastName,
                                          String label) {
        String first = FieldRules.personName("First name", firstName, false, 60);
        String mid = FieldRules.personName("Middle name", middleName, false, 60);
        String midInit = trimToNull(middleInitial);
        String last = FieldRules.personName("Last name", lastName, false, 60);
        String cleanFull = trimToNull(fullName);

        if (first != null && last != null) {
            String composed = first
                    + (mid != null ? " " + mid : (midInit != null ? " " + midInit.substring(0, 1).toUpperCase(Locale.ROOT) + "." : ""))
                    + " " + last;
            String initial = mid != null
                    ? mid.substring(0, 1).toUpperCase(Locale.ROOT)
                    : (midInit != null ? midInit.replace(".", "").substring(0, 1).toUpperCase(Locale.ROOT) : null);
            return new NameParts(first, mid, initial, last, composed);
        }

        if (cleanFull == null) {
            throw badRequest("First name and last name are required.");
        }

        String[] parts = cleanFull.split("\\s+");
        if (parts.length == 1) {
            first = first != null ? first : parts[0];
            last = last != null ? last : parts[0];
        } else if (parts.length == 2) {
            first = first != null ? first : parts[0];
            last = last != null ? last : parts[1];
        } else {
            first = first != null ? first : parts[0];
            if (mid == null && parts.length >= 3) {
                String middlePart = String.join(" ", java.util.Arrays.copyOfRange(parts, 1, parts.length - 1));
                if (middlePart.replace(".", "").length() == 1) {
                    midInit = middlePart.replace(".", "").toUpperCase(Locale.ROOT);
                } else {
                    mid = middlePart;
                }
            }
            last = last != null ? last : parts[parts.length - 1];
        }
        String initial = mid != null
                ? mid.substring(0, 1).toUpperCase(Locale.ROOT)
                : (midInit != null ? midInit.replace(".", "").substring(0, 1).toUpperCase(Locale.ROOT) : null);
        return new NameParts(first, mid, initial, last, cleanFull);
    }

    private static String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
