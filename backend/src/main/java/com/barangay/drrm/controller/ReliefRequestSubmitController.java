package com.barangay.drrm.controller;

import com.barangay.drrm.model.ReliefDistribution;
import com.barangay.drrm.model.ReliefRequest;
import com.barangay.drrm.model.UserProfile;
import com.barangay.drrm.model.UserRole;
import com.barangay.drrm.repository.ReliefRequestRepository;
import com.barangay.drrm.repository.UserProfileRepository;
import com.barangay.drrm.security.AuthenticatedUser;
import com.barangay.drrm.security.SecurityUtils;
import com.barangay.drrm.service.CurrentDistributionService;
import com.barangay.drrm.service.DuplicateRegistrationService;
import com.barangay.drrm.service.IdUploadStorage;
import com.barangay.drrm.service.QueueOrderService;
import com.barangay.drrm.service.ReliefBatchService;
import com.barangay.drrm.service.ReliefRequestService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.LocalDate;
import java.time.Period;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Pattern;

/**
 * "Request Relief Goods / Queue Number" form.
 * POST /api/relief-requests  (multipart/form-data)
 *
 * Fields: firstName, middleInitial (optional), lastName, age, contactNumber (optional), householdSize,
 *         pwd, seniorCitizen, singleParent, pregnantOrLactating ("true"/"false"),
 *         validId (file, required),
 *         pwdId, seniorCitizenId, singleParentId, pregnancyRecord (file, required when its box is ticked)
 *
 * 201 -> { referenceNumber, queueNumber, priorityLevel }
 *        queueNumber is the household's current place in line (priority first, then arrival),
 *        so it can move later if a higher-priority household joins.
 * 400 -> { message, errors: { field: message } }
 * 409 -> { code, message }  code = REGISTRATION_CLOSED (banner off), BATCH_FULL (capacity reached)
 *                            or NO_DISTRIBUTION (no relief distribution row exists)
 * 409 -> { code: DUPLICATE, message, errors }  same name + age, same contact number, or an ID file
 *                            already used (see DuplicateRegistrationService); errors.name = same full name
 */
@RestController
@RequestMapping("/api/relief-requests")
public class ReliefRequestSubmitController {

    private static final Logger log = LoggerFactory.getLogger(ReliefRequestSubmitController.class);

    // Letters (including ñ and accents), spaces, period, apostrophe, hyphen. Must start with a letter.
    private static final Pattern NAME = Pattern.compile("^\\p{L}[\\p{L} .'-]*$");
    // One letter, optionally followed by a period: "D" or "D."
    private static final Pattern INITIAL = Pattern.compile("^\\p{L}\\.?$");
    private static final Pattern WHOLE_NUMBER = Pattern.compile("^\\d{1,3}$");
    // 09XXXXXXXXX or +639XXXXXXXXX after removing spaces and dashes
    private static final Pattern PH_MOBILE = Pattern.compile("^(09|\\+639)\\d{9}$");

    private final ReliefRequestService reliefRequestService;
    private final ReliefRequestRepository reliefRequestRepository;
    private final CurrentDistributionService currentDistribution;
    private final IdUploadStorage storage;
    private final QueueOrderService queueOrder;
    private final ReliefBatchService batches;
    private final DuplicateRegistrationService duplicates;
    private final UserProfileRepository userProfileRepository;

    public ReliefRequestSubmitController(ReliefRequestService reliefRequestService,
                                         ReliefRequestRepository reliefRequestRepository,
                                         CurrentDistributionService currentDistribution,
                                         IdUploadStorage storage,
                                         QueueOrderService queueOrder,
                                         ReliefBatchService batches,
                                         DuplicateRegistrationService duplicates,
                                         UserProfileRepository userProfileRepository) {
        this.reliefRequestService = reliefRequestService;
        this.reliefRequestRepository = reliefRequestRepository;
        this.currentDistribution = currentDistribution;
        this.storage = storage;
        this.queueOrder = queueOrder;
        this.batches = batches;
        this.duplicates = duplicates;
        this.userProfileRepository = userProfileRepository;
    }

    public record SubmitResult(String referenceNumber, Integer queueNumber, String priorityLevel) {
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> submit(
            @RequestParam(required = false) String firstName,
            @RequestParam(required = false) String middleName,
            @RequestParam(required = false) String middleInitial,
            @RequestParam(required = false) String lastName,
            @RequestParam(required = false) String birthday,
            @RequestParam(required = false) String age,
            @RequestParam(required = false) String contactNumber,
            @RequestParam(required = false) String address,
            @RequestParam(required = false) String householdSize,
            @RequestParam(required = false, defaultValue = "false") boolean pwd,
            @RequestParam(required = false, defaultValue = "false") boolean seniorCitizen,
            @RequestParam(required = false, defaultValue = "false") boolean singleParent,
            @RequestParam(required = false, defaultValue = "false") boolean pregnantOrLactating,
            @RequestParam(required = false, defaultValue = "false") boolean children,
            @RequestParam(required = false) MultipartFile validId,
            @RequestParam(required = false) MultipartFile pwdId,
            @RequestParam(required = false) MultipartFile seniorCitizenId,
            @RequestParam(required = false) MultipartFile singleParentId,
            @RequestParam(required = false) MultipartFile pregnancyRecord) {

        // ---- Resolve authenticated citizen profile (if signed in) to auto-fill missing fields
        UserProfile currentProfile = SecurityUtils.currentUser()
                .map(AuthenticatedUser::userId)
                .flatMap(userProfileRepository::findWithFamilyById)
                .orElse(null);

        if (currentProfile != null) {
            if (isBlank(firstName)) firstName = currentProfile.getFirstName();
            if (isBlank(middleName) && currentProfile.getMiddleName() != null) {
                middleName = currentProfile.getMiddleName();
            }
            if (isBlank(middleInitial) && currentProfile.getMiddleInitial() != null) {
                middleInitial = currentProfile.getMiddleInitial();
            }
            if (isBlank(lastName)) lastName = currentProfile.getLastName();
            if (isBlank(birthday) && currentProfile.getBirthday() != null) {
                birthday = currentProfile.getBirthday().toString();
            }
            if (isBlank(age) && currentProfile.getAge() != null) {
                age = String.valueOf(currentProfile.getAge());
            }
            if (isBlank(contactNumber)) contactNumber = currentProfile.getContactNumber();
            if (isBlank(address)) address = currentProfile.getAddress();
            if (isBlank(householdSize)) {
                householdSize = String.valueOf(currentProfile.getTotalFamilySize());
            }
            if (currentProfile.hasChildren()) {
                children = true;
            }
        }

        // ---- Is the current batch open and not full? (checked again while saving)
        ResponseEntity<?> blocked = unavailable(batches.status());
        if (blocked != null) {
            return blocked;
        }

        // Relief needs an account, and residents' households are listed from their accounts
        // (ReliefEnrolmentService), so this form must not give a household a second slot.
        if (currentProfile == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                    "message", "Create an account or sign in to be listed for relief goods."));
        }
        if (currentProfile.getRole() == UserRole.CITIZEN && !currentProfile.isFamilyHead()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                    "code", "NOT_FAMILY_HEAD",
                    "message", "Only your family head can take part in relief distribution. Please talk to your family head."));
        }
        if (currentProfile.getRole() == UserRole.CITIZEN) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                    "code", "DUPLICATE",
                    "message", "Your household is listed automatically from your account. Your reference number is "
                            + currentProfile.getUrn() + "."));
        }

        Map<String, String> errors = new LinkedHashMap<>();

        // ---- Name: first name, middle name (optional), last name
        String first = cleanName(firstName);
        String midName = cleanName(middleName);
        String middle = middleInitial == null ? "" : middleInitial.trim();
        String last = cleanName(lastName);
        checkNamePart(errors, "firstName", "First name", first);
        if (!midName.isEmpty()) {
            checkNamePart(errors, "middleName", "Middle name", midName);
        } else if (!middle.isEmpty() && !INITIAL.matcher(middle).matches()) {
            errors.put("middleInitial", "Enter one letter, e.g. D.");
        }
        checkNamePart(errors, "lastName", "Last name", last);
        String initial = !midName.isEmpty()
                ? midName.substring(0, 1).toUpperCase(java.util.Locale.ROOT)
                : (middle.isEmpty() ? "" : middle.substring(0, 1).toUpperCase(java.util.Locale.ROOT));
        String middleDisplay = !midName.isEmpty() ? " " + midName : (initial.isEmpty() ? "" : " " + initial + ".");
        String name = ReliefBatchService.toNameCase(first + middleDisplay + " " + last);

        // ---- Birthday (or legacy age)
        LocalDate birthdayValue = null;
        Integer ageValue = null;
        if (!isBlank(birthday)) {
            try {
                birthdayValue = LocalDate.parse(birthday.trim());
                LocalDate today = LocalDate.now();
                if (birthdayValue.isAfter(today)) {
                    errors.put("birthday", "Birthday cannot be in the future.");
                } else {
                    ageValue = Period.between(birthdayValue, today).getYears();
                    if (ageValue < 18) {
                        errors.put("birthday", "The household representative must be at least 18.");
                    } else if (ageValue > 120) {
                        errors.put("birthday", "Enter a valid birthday.");
                    }
                }
            } catch (DateTimeParseException e) {
                errors.put("birthday", "Enter a valid birthday (YYYY-MM-DD).");
            }
        } else {
            ageValue = parseWholeNumber(age);
            if (age == null || age.isBlank()) {
                errors.put("birthday", "Birthday is required.");
            } else if (ageValue == null) {
                errors.put("birthday", "Enter a valid birthday.");
            } else if (ageValue < 18) {
                errors.put("birthday", "The household representative must be at least 18.");
            } else if (ageValue > 120) {
                errors.put("birthday", "Enter a valid birthday.");
            }
        }

        // ---- Contact number (optional)
        String contact = contactNumber == null ? "" : contactNumber.replaceAll("[\\s-]", "");
        if (!contact.isEmpty() && !PH_MOBILE.matcher(contact).matches()) {
            errors.put("contactNumber", "Use an 11-digit mobile number, e.g. 0917-123-4567.");
        }
        if (contact.startsWith("+63")) {
            contact = "0" + contact.substring(3);
        }

        // ---- Household size
        Integer sizeValue = parseWholeNumber(householdSize);
        if (householdSize == null || householdSize.isBlank()) {
            errors.put("householdSize", "Household size is required.");
        } else if (sizeValue == null) {
            errors.put("householdSize", "Household size must be a whole number.");
        } else if (sizeValue < 1 || sizeValue > 30) {
            errors.put("householdSize", "Household size must be between 1 and 30.");
        }

        // ---- Files: Valid ID always; each vulnerability ID only when its box is ticked
        checkFile(errors, "validId", validId, true);
        checkFile(errors, "pwdId", pwdId, pwd);
        checkFile(errors, "seniorCitizenId", seniorCitizenId, seniorCitizen);
        checkFile(errors, "singleParentId", singleParentId, singleParent);
        checkFile(errors, "pregnancyRecord", pregnancyRecord, pregnantOrLactating);

        if (!errors.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Please fix the highlighted fields.",
                    "errors", errors));
        }

        Optional<ReliefDistribution> distribution = currentDistribution.current();
        if (distribution.isEmpty()) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                    "code", "NO_DISTRIBUTION",
                    "message", "No relief distribution is scheduled yet. Please try again later."));
        }

        // ---- Fingerprints of the uploaded IDs, to catch the same file being used again
        Map<String, String> uploadHashes = new LinkedHashMap<>();
        try {
            uploadHashes.put("validId", storage.sha256(validId));
            if (pwd) uploadHashes.put("pwdId", storage.sha256(pwdId));
            if (seniorCitizen) uploadHashes.put("seniorCitizenId", storage.sha256(seniorCitizenId));
            if (singleParent) uploadHashes.put("singleParentId", storage.sha256(singleParentId));
            if (pregnantOrLactating) uploadHashes.put("pregnancyRecord", storage.sha256(pregnancyRecord));
        } catch (IOException e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "An uploaded file could not be read. Please upload it again."));
        }

        // ---- Save files, then the request. If anything fails, remove the files again.
        // The lock makes "check capacity, then save" one step, so the last slot can't be taken twice.
        synchronized (ReliefBatchService.REGISTRATION_LOCK) {
            ReliefBatchService.RegistrationStatus status = batches.status();
            ResponseEntity<?> nowUnavailable = unavailable(status);
            if (nowUnavailable != null) {
                return nowUnavailable;
            }
            // Checked inside the lock so two identical submissions at the same moment can't both get in.
            Map<String, String> duplicateErrors =
                    duplicates.check(first, initial, last, name, contact, uploadHashes, status.batchNumber());
            if (!duplicateErrors.isEmpty()) {
                return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                        "code", "DUPLICATE",
                        "message", "It looks like this household is already registered. "
                                + "Search your reference number to check your place in line.",
                        "errors", duplicateErrors));
            }
            List<String> stored = new ArrayList<>();
            try {
                ReliefRequest request = new ReliefRequest();
                request.setRepresentativeName(name);
                request.setFirstName(ReliefBatchService.toNameCase(first));
                request.setMiddleName(midName.isEmpty() ? null : ReliefBatchService.toNameCase(midName));
                request.setMiddleInitial(initial.isEmpty() ? null : initial);
                request.setLastName(ReliefBatchService.toNameCase(last));
                request.setBatchNumber(status.batchNumber());
                // Reference starts with the batch number, e.g. batch 2 -> 02-48213-2026
                request.setReferenceNumber(batches.newReferenceNumber(status.batchNumber()));
                request.setBirthday(birthdayValue);
                request.setAge(ageValue);
                request.setContactNumber(contact);
                request.setAddress(isBlank(address) ? null : address.trim());
                request.setHouseholdSize(sizeValue);
                request.setPwd(pwd);
                request.setSeniorCitizen(seniorCitizen);
                request.setSingleParent(singleParent);
                request.setPregnantOrLactating(pregnantOrLactating);
                request.setChildren(children);
                request.setUser(currentProfile);
                request.setDistribution(distribution.get());
                // Arrival number (1, 2, 3, ...) kept for records; people see their live place in line (QueueOrderService).
                request.setQueueNumber((int) reliefRequestRepository.count() + 1);

                request.setValidIdFile(keep(stored, storage.store(validId)));
                if (pwd) request.setPwdIdFile(keep(stored, storage.store(pwdId)));
                if (seniorCitizen) request.setSeniorCitizenIdFile(keep(stored, storage.store(seniorCitizenId)));
                if (singleParent) request.setSingleParentIdFile(keep(stored, storage.store(singleParentId)));
                if (pregnantOrLactating) request.setPregnancyRecordFile(keep(stored, storage.store(pregnancyRecord)));
                request.setValidIdHash(uploadHashes.get("validId"));
                request.setPwdIdHash(uploadHashes.get("pwdId"));
                request.setSeniorCitizenIdHash(uploadHashes.get("seniorCitizenId"));
                request.setSingleParentIdHash(uploadHashes.get("singleParentId"));
                request.setPregnancyRecordHash(uploadHashes.get("pregnancyRecord"));

                // Sets priorityLevel (LOW / MEDIUM / HIGH from the vulnerabilities). The reference is already set above.
                ReliefRequest saved = reliefRequestService.saveRequest(request);

                Integer placeInLine = queueOrder.queueNumberOf(saved.getReferenceNumber());
                return ResponseEntity.status(HttpStatus.CREATED).body(new SubmitResult(
                        saved.getReferenceNumber(), placeInLine, saved.getPriorityLevel()));
            } catch (IOException | RuntimeException e) {
                log.error("Saving a relief request failed", e);
                stored.forEach(storage::deleteQuietly);
                return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of(
                        "message", "Your request could not be saved. Please try again."));
            }
        }
    }

    /** 409 response when registration is closed or the batch is full, otherwise null. */
    private static ResponseEntity<?> unavailable(ReliefBatchService.RegistrationStatus status) {
        if (!status.open()) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                    "code", "REGISTRATION_CLOSED",
                    "message", "Registration for relief goods is closed right now. Please wait for the next release."));
        }
        if (status.full()) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                    "code", "BATCH_FULL",
                    "message", "Batch " + String.format("%02d", status.batchNumber())
                            + " is full. Please wait for the next release / batch."));
        }
        return null;
    }

    /** Trims and squeezes spaces. */
    private static String cleanName(String value) {
        return value == null ? "" : value.trim().replaceAll("\\s+", " ");
    }

    private static void checkNamePart(Map<String, String> errors, String field, String label, String value) {
        if (value.isEmpty()) {
            errors.put(field, label + " is required.");
        } else if (value.length() > 50) {
            errors.put(field, label + " must be 50 characters or fewer.");
        } else if (!NAME.matcher(value).matches()) {
            errors.put(field, "Use letters, spaces, periods, apostrophes or hyphens only.");
        }
    }

    private void checkFile(Map<String, String> errors, String field, MultipartFile file, boolean required) {
        boolean missing = file == null || file.isEmpty();
        if (missing) {
            if (required) errors.put(field, "Please upload this ID.");
            return;
        }
        if (!required) return; // a file for an unticked box is ignored
        String problem = storage.validate(file);
        if (problem != null) errors.put(field, problem);
    }

    private static String keep(List<String> stored, String name) {
        stored.add(name);
        return name;
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private static Integer parseWholeNumber(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return WHOLE_NUMBER.matcher(trimmed).matches() ? Integer.valueOf(trimmed) : null;
    }
}
