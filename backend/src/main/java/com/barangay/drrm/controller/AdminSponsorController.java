package com.barangay.drrm.controller;

import com.barangay.drrm.model.DonationItem;
import com.barangay.drrm.model.InventoryItem;
import com.barangay.drrm.model.Sponsor;
import com.barangay.drrm.model.SponsorLogo;
import com.barangay.drrm.repository.SponsorLogoRepository;
import com.barangay.drrm.repository.SponsorRepository;
import com.barangay.drrm.service.SponsorCategories;
import com.barangay.drrm.service.SponsorInventorySync;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.interceptor.TransactionAspectSupport;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import com.barangay.drrm.util.FieldRules;
import java.util.Set;

/**
 * Manage Sponsors (admin). Every change shows up wherever sponsors appear: the Sponsors carousel,
 * Donated Relief Items, View All Goods, desktop and mobile.
 *
 * POST   /api/admin/sponsors              create  { name, description }
 * PUT    /api/admin/sponsors/{id}         rename  { name, description }
 * DELETE /api/admin/sponsors/{id}         remove the sponsor, its items and its logo (its quantities leave Inventory)
 * PUT    /api/admin/sponsors/{id}/items   replace the item list [ { name, quantity } ] (category and unit come from Inventory)
 *                                         every item must exist in Inventory > Items; Inventory changes by the difference
 * GET    /api/admin/sponsors/inventory-items   Inventory items the editor can choose from
 * POST   /api/admin/sponsors/{id}/logo    upload a logo (multipart "file": PNG, JPG or WebP, up to 1 MB)
 * DELETE /api/admin/sponsors/{id}/logo    remove the uploaded logo
 *
 * Errors: 400 { message, errors: { field: message } }, 404 if the sponsor doesn't exist.
 * WARNING: like the other /api/admin endpoints, protect this with a login before going online.
 */
@RestController
@RequestMapping("/api/admin/sponsors")
public class AdminSponsorController {

    private static final Logger log = LoggerFactory.getLogger(AdminSponsorController.class);

    private static final long MAX_LOGO_BYTES = 1024 * 1024;
    private static final int MAX_ITEMS = 30;

    private final SponsorRepository sponsorRepository;
    private final SponsorLogoRepository logoRepository;
    private final SponsorInventorySync sync;

    public AdminSponsorController(SponsorRepository sponsorRepository, SponsorLogoRepository logoRepository,
                                  SponsorInventorySync sync) {
        this.sponsorRepository = sponsorRepository;
        this.logoRepository = logoRepository;
        this.sync = sync;
    }

    public record SponsorInput(String name, String description) {
    }

    /** category and unit are ignored: they come from the linked Inventory item. */
    public record ItemInput(String name, String category, Integer quantity, String unit) {
    }

    /* ------------------------------------------------------------------ sponsor */

    @PostMapping
    @Transactional
    public ResponseEntity<?> create(@RequestBody SponsorInput body) {
        Map<String, String> errors = checkSponsor(body);
        if (!errors.isEmpty()) return badRequest(errors);
        String name = clean(body.name());
        Sponsor sponsor = new Sponsor(uniqueCode(name), name, cleanOrNull(body.description()));
        return ResponseEntity.status(HttpStatus.CREATED).body(SponsorController.toView(sponsorRepository.save(sponsor)));
    }

    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody SponsorInput body) {
        Sponsor sponsor = sponsorRepository.findById(id).orElse(null);
        if (sponsor == null) return ResponseEntity.notFound().build();
        Map<String, String> errors = checkSponsor(body);
        if (!errors.isEmpty()) return badRequest(errors);
        sponsor.setName(clean(body.name()));
        sponsor.setDescription(cleanOrNull(body.description()));
        return ResponseEntity.ok(SponsorController.toView(sponsorRepository.save(sponsor)));
    }

    /** Removes a sponsor. Its donated quantities are taken back out of Inventory. */
    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<?> delete(@PathVariable Long id) {
        Sponsor sponsor = sponsorRepository.findById(id).orElse(null);
        if (sponsor == null) return ResponseEntity.notFound().build();

        SponsorInventorySync.Plan plan = new SponsorInventorySync.Plan();
        for (DonationItem row : sponsor.getItems()) {
            int qty = row.getQuantity() == null ? 0 : row.getQuantity();
            plan.add(row.getInventoryItemId(), -qty, "sponsor removed, " + row.getName() + " -" + qty);
        }
        Map<Long, String> problems = sync.problems(plan);
        if (!problems.isEmpty()) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                    "message", "Can't remove this sponsor: " + String.join(" ", problems.values())
                            + " Lower that item's quantity first.",
                    "errors", Map.of()));
        }

        try {
            String name = sponsor.getName();
            logoRepository.deleteById(id);
            sponsorRepository.delete(sponsor); // its items go with it (orphanRemoval)
            sponsorRepository.flush();
            sync.apply(name, plan);
        } catch (DataIntegrityViolationException e) {
            log.warn("Deleting sponsor {} failed", id, e);
            TransactionAspectSupport.currentTransactionStatus().setRollbackOnly();
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                    "message", "The database refused to remove this sponsor. Check the backend console for \"Deleting sponsor\".",
                    "errors", Map.of()));
        }
        return ResponseEntity.noContent().build();
    }

    /* ------------------------------------------------------------------ items */

    /** Inventory items the editor suggests (sponsor items must be one of these). */
    @GetMapping("/inventory-items")
    public List<SponsorInventorySync.InventoryOption> inventoryItems() {
        return sync.options();
    }

    /**
     * Saves a sponsor's item list and updates Inventory by the difference.
     * Every item must already exist in Inventory > Items (matched by name); otherwise nothing is saved.
     */
    @PutMapping("/{id}/items")
    @Transactional
    public ResponseEntity<?> replaceItems(@PathVariable Long id, @RequestBody List<ItemInput> body) {
        Sponsor sponsor = sponsorRepository.findById(id).orElse(null);
        if (sponsor == null) return ResponseEntity.notFound().build();

        Map<String, String> errors = new LinkedHashMap<>();
        List<ItemInput> items = body == null ? List.of() : body;
        if (items.size() > MAX_ITEMS) errors.put("items", "A sponsor can have at most " + MAX_ITEMS + " items.");
        for (int i = 0; i < items.size(); i++) {
            ItemInput item = items.get(i);
            String name = clean(item.name());
            if (name.isEmpty()) errors.put("items." + i + ".name", "Item name is required.");
            else if (name.length() > 80) errors.put("items." + i + ".name", "Item name must be 80 characters or fewer.");
            if (item.quantity() == null) errors.put("items." + i + ".quantity", "Quantity is required.");
            else if (item.quantity() < 0 || item.quantity() > 1_000_000) errors.put("items." + i + ".quantity", "Quantity must be 0 to 1,000,000.");
        }
        if (!errors.isEmpty()) return badRequest(errors);

        // 1) Every item must be in Inventory.
        Map<String, InventoryItem> inventory = sync.inventoryByName();
        InventoryItem[] stock = new InventoryItem[items.size()];
        for (int i = 0; i < items.size(); i++) {
            stock[i] = inventory.get(SponsorInventorySync.key(items.get(i).name()));
            if (stock[i] == null) {
                errors.put("items." + i + ".name", "Not in Inventory. Add \"" + clean(items.get(i).name())
                        + "\" in Inventory > Items first.");
            } else {
                for (int j = 0; j < i; j++) {
                    if (stock[j] != null && stock[j].getId().equals(stock[i].getId())) {
                        errors.put("items." + i + ".name", stock[i].getName() + " is already listed above. Change that row's quantity instead.");
                        break;
                    }
                }
            }
        }
        if (!errors.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Some items aren't in Inventory yet. Add them in Inventory > Items first, then save again.",
                    "errors", errors));
        }

        // 2) Match the new list to the existing rows (nothing is changed yet).
        //    Same Inventory item -> same row; then renamed items reuse the remaining rows; the rest are new.
        //    Kept rows keep their id, so nothing is deleted and re-inserted.
        List<DonationItem> unused = new ArrayList<>(sponsor.getItems());
        DonationItem[] target = new DonationItem[items.size()];
        for (int i = 0; i < items.size(); i++) {
            for (DonationItem row : unused) {
                boolean sameItem = stock[i].getId().equals(row.getInventoryItemId())
                        || (row.getInventoryItemId() == null
                            && SponsorInventorySync.key(row.getName()).equals(SponsorInventorySync.key(stock[i].getName())));
                if (sameItem) {
                    target[i] = row;
                    unused.remove(row);
                    break;
                }
            }
        }
        for (int i = 0; i < items.size(); i++) {
            if (target[i] == null && !unused.isEmpty()) target[i] = unused.remove(0);
        }

        // 3) Work out how Inventory changes: by how much each donation went up or down.
        SponsorInventorySync.Plan plan = new SponsorInventorySync.Plan();
        for (int i = 0; i < items.size(); i++) {
            DonationItem row = target[i];
            InventoryItem item = stock[i];
            int newQty = items.get(i).quantity();
            String unit = item.getUnit();
            if (row == null) {
                plan.add(item.getId(), newQty, "added " + item.getName() + " " + newQty + " " + unit);
                continue;
            }
            int oldQty = row.getQuantity() == null ? 0 : row.getQuantity();
            Long oldLink = row.getInventoryItemId();
            if (oldLink == null) {
                // Not linked yet (saved before the Inventory link existed): its whole quantity goes into Inventory now.
                plan.add(item.getId(), newQty, "linked " + item.getName() + ", added " + newQty + " " + unit);
            } else if (oldLink.equals(item.getId())) {
                // Same item: only the difference counts.
                plan.add(item.getId(), newQty - oldQty, item.getName() + " " + oldQty + " -> " + newQty + " " + unit);
            } else {
                // Switched to another Inventory item: give back the old one, add the new one.
                plan.add(oldLink, -oldQty, "replaced " + row.getName() + " " + oldQty);
                plan.add(item.getId(), newQty, "added " + item.getName() + " " + newQty + " " + unit);
            }
        }
        for (DonationItem row : unused) {
            int oldQty = row.getQuantity() == null ? 0 : row.getQuantity();
            plan.add(row.getInventoryItemId(), -oldQty, "removed " + row.getName() + " " + oldQty);
        }

        // 4) Inventory can't go below 0.
        Map<Long, String> problems = sync.problems(plan);
        if (!problems.isEmpty()) {
            for (int i = 0; i < items.size(); i++) {
                String problem = problems.get(stock[i].getId());
                if (problem != null) errors.put("items." + i + ".quantity", problem);
            }
            if (errors.isEmpty()) errors.put("items", String.join(" ", problems.values())); // only removed rows
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Inventory doesn't have enough stock for this change.",
                    "errors", errors));
        }

        // 5) Save the rows, then Inventory, in one transaction (all or nothing).
        for (DonationItem row : unused) sponsor.getItems().remove(row); // orphanRemoval deletes it
        for (int i = 0; i < items.size(); i++) {
            ItemInput input = items.get(i);
            DonationItem row = target[i];
            if (row == null) {
                row = new DonationItem();
                sponsor.addItem(row);
            }
            row.setName(stock[i].getName());          // Inventory's spelling
            row.setUnit(stock[i].getUnit());          // Inventory's unit, so both sides count the same thing
            row.setInventoryItemId(stock[i].getId());
            row.setCategory(SponsorCategories.fromInventory(stock[i])); // follows the Inventory item
            row.setQuantity(input.quantity());
        }

        try {
            Sponsor saved = sponsorRepository.saveAndFlush(sponsor);
            sync.apply(saved.getName(), plan);
            return ResponseEntity.ok(SponsorController.toView(saved));
        } catch (DataIntegrityViolationException e) {
            log.warn("Saving sponsor items failed", e);
            TransactionAspectSupport.currentTransactionStatus().setRollbackOnly();
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                    "message", "The database refused this change. Check the backend console for \"Saving sponsor items failed\".",
                    "errors", Map.of()));
        }
    }

    /* ------------------------------------------------------------------ logo */

    @PostMapping("/{id}/logo")
    @Transactional
    public ResponseEntity<?> uploadLogo(@PathVariable Long id, @RequestParam(required = false) MultipartFile file) throws IOException {
        Sponsor sponsor = sponsorRepository.findById(id).orElse(null);
        if (sponsor == null) return ResponseEntity.notFound().build();
        if (file == null || file.isEmpty()) return badRequest(Map.of("logo", "Choose a picture to upload."));
        if (file.getSize() > MAX_LOGO_BYTES) return badRequest(Map.of("logo", "The logo is too large. The limit is 1 MB."));

        byte[] data = file.getBytes();
        String type = imageType(data);
        if (type == null) return badRequest(Map.of("logo", "Use a PNG, JPG or WebP picture."));

        SponsorLogo logo = logoRepository.findById(id).orElseGet(() -> new SponsorLogo(id, type, data));
        logo.setContentType(type);
        logo.setData(data);
        logoRepository.save(logo);
        sponsor.setLogoVersion(System.currentTimeMillis());
        return ResponseEntity.ok(SponsorController.toView(sponsorRepository.save(sponsor)));
    }

    @DeleteMapping("/{id}/logo")
    @Transactional
    public ResponseEntity<?> removeLogo(@PathVariable Long id) {
        Sponsor sponsor = sponsorRepository.findById(id).orElse(null);
        if (sponsor == null) return ResponseEntity.notFound().build();
        logoRepository.deleteById(id);
        sponsor.setLogoVersion(null);
        return ResponseEntity.ok(SponsorController.toView(sponsorRepository.save(sponsor)));
    }

    /* ------------------------------------------------------------------ helpers */

    private static Map<String, String> checkSponsor(SponsorInput body) {
        Map<String, String> errors = new LinkedHashMap<>();
        String name = clean(body == null ? null : body.name());
        if (name.isEmpty()) errors.put("name", "Sponsor name is required.");
        else if (name.length() > 80) errors.put("name", "Name must be 80 characters or fewer.");
        else try { FieldRules.thingName("Sponsor name", name, true, 80); } catch (org.springframework.web.server.ResponseStatusException e) { errors.put("name", e.getReason()); }
        String description = clean(body == null ? null : body.description());
        if (description.length() > 120) errors.put("description", "Description must be 120 characters or fewer.");
        else try { FieldRules.freeText("Description", description, false, 120); } catch (org.springframework.web.server.ResponseStatusException e) { errors.put("description", e.getReason()); }
        return errors;
    }

    /** "Philippine Red Cross" -> "philippineredcross"; adds -2, -3... if that code is taken. */
    private String uniqueCode(String name) {
        String base = name.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
        if (base.isEmpty()) base = "sponsor";
        Set<String> taken = new java.util.HashSet<>();
        sponsorRepository.findAll().forEach(s -> taken.add(s.getCode()));
        String code = base;
        for (int n = 2; taken.contains(code); n++) code = base + "-" + n;
        return code;
    }

    /** PNG, JPEG or WebP from the file's first bytes; null for anything else (SVG is refused on purpose). */
    private static String imageType(byte[] d) {
        if (d.length >= 8 && (d[0] & 0xFF) == 0x89 && d[1] == 'P' && d[2] == 'N' && d[3] == 'G') return "image/png";
        if (d.length >= 3 && (d[0] & 0xFF) == 0xFF && (d[1] & 0xFF) == 0xD8 && (d[2] & 0xFF) == 0xFF) return "image/jpeg";
        if (d.length >= 12 && d[0] == 'R' && d[1] == 'I' && d[2] == 'F' && d[3] == 'F'
                && d[8] == 'W' && d[9] == 'E' && d[10] == 'B' && d[11] == 'P') return "image/webp";
        return null;
    }

    private static String clean(String value) {
        return value == null ? "" : value.trim().replaceAll("\\s+", " ");
    }

    private static String cleanOrNull(String value) {
        String text = clean(value);
        return text.isEmpty() ? null : text;
    }

    private static ResponseEntity<Map<String, Object>> badRequest(Map<String, String> errors) {
        return ResponseEntity.badRequest().body(Map.of("message", "Please fix the highlighted fields.", "errors", errors));
    }
}
