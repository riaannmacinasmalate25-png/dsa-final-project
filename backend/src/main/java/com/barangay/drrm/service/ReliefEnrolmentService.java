package com.barangay.drrm.service;

import com.barangay.drrm.model.FamilyMember;
import com.barangay.drrm.model.ReliefBatch;
import com.barangay.drrm.model.ReliefDistribution;
import com.barangay.drrm.model.ReliefRequest;
import com.barangay.drrm.model.UserProfile;
import com.barangay.drrm.model.UserRole;
import com.barangay.drrm.model.VulnerabilityCategory;
import com.barangay.drrm.repository.ReliefDistributionRepository;
import com.barangay.drrm.repository.ReliefRequestRepository;
import com.barangay.drrm.repository.UserProfileRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;

/**
 * While a relief batch is open, puts every registered household on the list under its account
 * reference number, with priority taken from the vulnerabilities on its account(s). A household is
 * one slot: accounts at the same street address, or listed in each other's family, count together.
 */
@Service
public class ReliefEnrolmentService {

    private static final Logger log = LoggerFactory.getLogger(ReliefEnrolmentService.class);

    private final UserProfileRepository users;
    private final ReliefRequestRepository requests;
    private final ReliefDistributionRepository distributions;
    private final CurrentDistributionService currentDistribution;
    private final ReliefRequestService requestService;
    private final ReliefBatchService batches;
    private final TransactionTemplate transaction;

    public ReliefEnrolmentService(UserProfileRepository users,
                                  ReliefRequestRepository requests,
                                  ReliefDistributionRepository distributions,
                                  CurrentDistributionService currentDistribution,
                                  ReliefRequestService requestService,
                                  ReliefBatchService batches,
                                  PlatformTransactionManager transactionManager) {
        this.users = users;
        this.requests = requests;
        this.distributions = distributions;
        this.currentDistribution = currentDistribution;
        this.requestService = requestService;
        this.batches = batches;
        this.transaction = new TransactionTemplate(transactionManager);
    }

    /**
     * Lists households not yet in the open batch (highest priority first, up to capacity) and updates
     * waiting ones whose accounts changed. Safe to call repeatedly. A failure is logged, not thrown,
     * so it never undoes the sign-up or edit that triggered it.
     */
    public void sync() {
        try {
            synchronized (ReliefBatchService.REGISTRATION_LOCK) {
                transaction.executeWithoutResult(status -> enrol());
            }
        } catch (RuntimeException e) {
            log.error("Could not update the relief list", e);
        }
    }

    private void enrol() {
        ReliefBatch batch = batches.current();
        if (!batch.isActive()) return;
        int number = batch.getBatchNumber();

        List<ReliefRequest> all = requests.findAll();
        List<ReliefRequest> inScope = all.stream()
                .filter(r -> !r.isArchived() && (r.batchOrFirst() == number || QueueOrderService.isWaiting(r)))
                .toList();
        List<UserProfile> citizens = users.findAll().stream()
                .filter(u -> u.getRole() == UserRole.CITIZEN && u.getUrn() != null)
                .sorted(Comparator.comparing(UserProfile::getCreatedAt, Comparator.nullsLast(Comparator.<OffsetDateTime>naturalOrder())))
                .toList();

        List<ReliefRequest> toAdd = new ArrayList<>();
        for (List<UserProfile> home : households(citizens)) {
            List<ReliefRequest> listed = inScope.stream().filter(r -> belongsTo(r, home)).toList();
            if (!listed.isEmpty()) {
                // Rows from the old ID-upload form keep what was verified then.
                listed.stream()
                        .filter(r -> r.getAccountReference() != null && QueueOrderService.isWaiting(r))
                        .forEach(r -> {
                            describe(r, home);
                            requestService.saveRequest(r);
                        });
                continue;
            }
            UserProfile head = home.stream()
                    .filter(UserProfile::isFamilyHead)
                    .filter(u -> u.getAge() == null || u.getAge() >= 18)
                    .findFirst().orElse(null);
            if (head == null) continue;
            ReliefRequest request = new ReliefRequest();
            request.setUser(head);
            request.setAccountReference(head.getUrn());
            request.setRepresentativeName(ReliefBatchService.toNameCase(head.getFullName()));
            request.setFirstName(head.getFirstName());
            request.setMiddleName(head.getMiddleName());
            request.setMiddleInitial(head.getMiddleInitial());
            request.setLastName(head.getLastName());
            request.setBirthday(head.getBirthday());
            request.setAge(head.getAge());
            describe(request, home);
            toAdd.add(request);
        }

        // Highest priority first, so a limited batch goes to the most vulnerable households.
        toAdd.sort(Comparator.comparingInt(ReliefEnrolmentService::vulnerabilityCount).reversed());
        long taken = all.stream().filter(r -> r.batchOrFirst() == number).count();
        long room = batch.getCapacity() == null ? Long.MAX_VALUE : Math.max(0, batch.getCapacity() - taken);
        if (toAdd.isEmpty() || room == 0) return;

        ReliefDistribution distribution = currentDistribution.current().orElseGet(() -> distributions.save(
                new ReliefDistribution("Relief distribution",
                        batch.getLocation() == null ? "To be announced" : batch.getLocation(),
                        batch.getDistributionDate() == null ? LocalDate.now() : batch.getDistributionDate(),
                        batch.getCapacity() == null ? 0 : batch.getCapacity())));
        int arrival = all.size();
        for (ReliefRequest request : toAdd.subList(0, (int) Math.min(room, toAdd.size()))) {
            request.setBatchNumber(number);
            request.setReferenceNumber(batches.newReferenceNumber(number));
            request.setDistribution(distribution);
            request.setQueueNumber(++arrival);
            requestService.saveRequest(request);
        }
    }

    private static void describe(ReliefRequest request, List<UserProfile> home) {
        UserProfile head = request.getUser() != null ? request.getUser() : home.get(0);
        request.setContactNumber(head.getContactNumber() == null ? "" : head.getContactNumber());
        request.setAddress(head.getAddress());
        request.setHouseholdSize(home.stream().mapToInt(UserProfile::getTotalFamilySize).max().orElse(1));
        request.setPwd(home.stream().anyMatch(u -> u.hasCategory(VulnerabilityCategory.PWD)));
        request.setSeniorCitizen(home.stream().anyMatch(u -> u.hasCategory(VulnerabilityCategory.SENIOR)));
        request.setPregnantOrLactating(home.stream().anyMatch(u -> u.hasCategory(VulnerabilityCategory.PREGNANT)));
        request.setChildren(home.stream().anyMatch(u -> u.hasCategory(VulnerabilityCategory.CHILDREN)));
    }

    private static int vulnerabilityCount(ReliefRequest r) {
        int count = 0;
        if (r.isPwd()) count++;
        if (r.isSeniorCitizen()) count++;
        if (r.isPregnantOrLactating()) count++;
        if (r.isChildren()) count++;
        return count;
    }

    private static boolean belongsTo(ReliefRequest request, List<UserProfile> home) {
        String name = nameKey(request.getFirstName(), request.getLastName(), request.getRepresentativeName());
        String address = addressKey(request.getAddress());
        return home.stream().anyMatch(u -> u.getUrn().equals(request.getAccountReference())
                || name.equals(nameKey(u.getFirstName(), u.getLastName(), u.getFullName()))
                || (!address.isEmpty() && address.equals(addressKey(u.getAddress()))));
    }

    /** Groups accounts that belong to one household. */
    static List<List<UserProfile>> households(List<UserProfile> accounts) {
        List<List<UserProfile>> result = new ArrayList<>();
        for (UserProfile account : accounts) {
            List<UserProfile> home = new ArrayList<>();
            for (Iterator<List<UserProfile>> it = result.iterator(); it.hasNext(); ) {
                List<UserProfile> other = it.next();
                if (other.stream().anyMatch(b -> sameHousehold(account, b))) {
                    home.addAll(other);
                    it.remove();
                }
            }
            home.add(account);
            result.add(home);
        }
        return result;
    }

    private static boolean sameHousehold(UserProfile a, UserProfile b) {
        String address = addressKey(a.getAddress());
        return (!address.isEmpty() && address.equals(addressKey(b.getAddress()))) || lists(a, b) || lists(b, a);
    }

    /** Whether {@code account}'s family list names {@code person}. */
    private static boolean lists(UserProfile account, UserProfile person) {
        String name = nameKey(person.getFirstName(), person.getLastName(), person.getFullName());
        List<FamilyMember> family = account.getFamilyMembers();
        return family != null && family.stream()
                .anyMatch(m -> name.equals(nameKey(m.getFirstName(), m.getLastName(), m.getFullName())));
    }

    private static String nameKey(String first, String last, String full) {
        String name = first != null && last != null ? first + " " + last : String.valueOf(full);
        return name.toLowerCase(Locale.ROOT).replaceAll("[^\\p{L}]", "");
    }

    /** "" when the address is only a purok: neighbours share a purok, not a house. */
    private static String addressKey(String address) {
        if (address == null) return "";
        String lower = address.toLowerCase(Locale.ROOT);
        if (lower.replaceAll("\\bpurok\\s*\\d+\\b", "").replaceAll("[^\\p{L}\\d]", "").isEmpty()) return "";
        return lower.replaceAll("[^\\p{L}\\d]", "");
    }
}
