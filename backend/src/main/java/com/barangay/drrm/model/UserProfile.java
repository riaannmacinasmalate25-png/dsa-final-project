package com.barangay.drrm.model;

import com.barangay.drrm.security.AesGcmAttributeConverter;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.Period;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "user_profiles")
public class UserProfile {

    @Id
    @Column(name = "id", nullable = false, updatable = false)
    private UUID id;

    @Column(name = "urn", unique = true, length = 16)
    private String urn;

    @Column(name = "email", nullable = false, unique = true, length = 180)
    private String email;

    @Column(name = "username", unique = true, length = 80)
    private String username;

    @JsonIgnore
    @Column(name = "password_hash", nullable = false, length = 120)
    private String passwordHash;

    @JsonIgnore
    @Column(name = "recovery_code_hash", length = 120)
    private String recoveryCodeHash;

    @Column(name = "full_name", nullable = false, length = 160)
    private String fullName;

    @Column(name = "first_name", length = 80)
    private String firstName;

    @Column(name = "middle_name", length = 80)
    private String middleName;

    @Column(name = "middle_initial", length = 10)
    private String middleInitial;

    @Column(name = "last_name", length = 80)
    private String lastName;

    @Column(name = "birthday")
    private LocalDate birthday;

    @Column(name = "age")
    private Integer age;

    /** "MALE" or "FEMALE" (null on accounts made before the field existed). */
    @Column(name = "sex", length = 10)
    private String sex;

    /** Set when PWD applies: a {@link DisabilityType} name, with free text when it is OTHER. */
    @Column(name = "disability_type", length = 30)
    private String disabilityType;

    @Column(name = "disability_other", length = 120)
    private String disabilityOther;

    /** False once an admin deactivates the account: it can no longer sign in. */
    @Column(name = "active", nullable = false, columnDefinition = "boolean not null default true")
    private boolean active = true;

    /**
     * The head of the household: only family heads join relief distribution and add family members. New accounts
     * are not heads; an admin sets it. (The column default is true so accounts that existed before keep working.)
     */
    @Column(name = "family_head", nullable = false, columnDefinition = "boolean not null default true")
    private boolean familyHead = false;

    /** The family head whose household listed this person; set when they registered. Null for everyone else. */
    @Column(name = "household_head_id")
    private java.util.UUID householdHeadId;

    public String getSex() {
        return sex;
    }

    public void setSex(String sex) {
        this.sex = sex;
    }

    public String getDisabilityType() {
        return disabilityType;
    }

    public void setDisabilityType(String disabilityType) {
        this.disabilityType = disabilityType;
    }

    public String getDisabilityOther() {
        return disabilityOther;
    }

    public void setDisabilityOther(String disabilityOther) {
        this.disabilityOther = disabilityOther;
    }

    public java.util.UUID getHouseholdHeadId() {
        return householdHeadId;
    }

    public void setHouseholdHeadId(java.util.UUID householdHeadId) {
        this.householdHeadId = householdHeadId;
    }

    public boolean isFamilyHead() {
        return familyHead;
    }

    public void setFamilyHead(boolean familyHead) {
        this.familyHead = familyHead;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    @Convert(converter = AesGcmAttributeConverter.class)
    @Column(name = "address", nullable = false, columnDefinition = "TEXT")
    private String address;

    @Convert(converter = AesGcmAttributeConverter.class)
    @Column(name = "contact_number", nullable = false, length = 255)
    private String contactNumber;

    @Enumerated(EnumType.STRING)
    @Column(name = "primary_category", nullable = false, length = 20)
    private VulnerabilityCategory primaryCategory = VulnerabilityCategory.REGULAR;

    @Enumerated(EnumType.STRING)
    @Column(name = "role", nullable = false, length = 20)
    private UserRole role = UserRole.CITIZEN;

    @OneToMany(mappedBy = "userProfile", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @OrderBy("createdAt ASC")
    // The relief list reads every household's family at once: load them in groups, not one query each.
    @org.hibernate.annotations.BatchSize(size = 200)
    private List<FamilyMember> familyMembers = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    public UserProfile() {
    }

    @PrePersist
    protected void onPrePersist() {
        if (this.id == null) {
            this.id = UUID.randomUUID();
        }
        if (this.primaryCategory == null) {
            this.primaryCategory = VulnerabilityCategory.REGULAR;
        }
        if (this.role == null) {
            this.role = UserRole.CITIZEN;
        }
        OffsetDateTime now = OffsetDateTime.now();
        if (this.createdAt == null) {
            this.createdAt = now;
        }
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onPreUpdate() {
        this.updatedAt = OffsetDateTime.now();
    }

    /** Every category ticked, when more than one; the single column above keeps the first. */
    @Column(name = "categories", length = 64)
    private String categories;

    public List<VulnerabilityCategory> getCategories() {
        return VulnerabilityCategory.split(categories);
    }

    public void setCategories(List<VulnerabilityCategory> categories) {
        this.categories = VulnerabilityCategory.join(categories);
    }

    public int getTotalFamilySize() {
        return 1 + (familyMembers == null ? 0 : familyMembers.size());
    }

    public int countCategory(VulnerabilityCategory category) {
        int count = primaryCategory == category || getCategories().contains(category) ? 1 : 0;
        if (familyMembers != null) {
            for (FamilyMember member : familyMembers) {
                if (member.getCategory() == category || member.getCategories().contains(category)) {
                    count++;
                }
            }
        }
        return count;
    }

    public boolean hasCategory(VulnerabilityCategory category) {
        return countCategory(category) > 0;
    }

    public boolean hasPwd() {
        return hasCategory(VulnerabilityCategory.PWD);
    }

    public boolean hasSenior() {
        return hasCategory(VulnerabilityCategory.SENIOR);
    }

    public boolean hasPregnant() {
        return hasCategory(VulnerabilityCategory.PREGNANT);
    }

    public boolean hasChildren() {
        return hasCategory(VulnerabilityCategory.CHILDREN);
    }

    public void addFamilyMember(FamilyMember member) {
        if (this.familyMembers == null) {
            this.familyMembers = new ArrayList<>();
        }
        member.setUserProfile(this);
        this.familyMembers.add(member);
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    @JsonIgnore
    public String getPasswordHash() {
        return passwordHash;
    }

    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    @JsonIgnore
    public String getRecoveryCodeHash() {
        return recoveryCodeHash;
    }

    public void setRecoveryCodeHash(String recoveryCodeHash) {
        this.recoveryCodeHash = recoveryCodeHash;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getUrn() {
        return urn;
    }

    public void setUrn(String urn) {
        this.urn = urn;
    }

    public String getFirstName() {
        return firstName;
    }

    public void setFirstName(String firstName) {
        this.firstName = firstName;
    }

    public String getMiddleName() {
        return middleName;
    }

    public void setMiddleName(String middleName) {
        this.middleName = middleName;
    }

    public String getMiddleInitial() {
        return middleInitial;
    }

    public void setMiddleInitial(String middleInitial) {
        this.middleInitial = middleInitial;
    }

    public String getLastName() {
        return lastName;
    }

    public void setLastName(String lastName) {
        this.lastName = lastName;
    }

    public LocalDate getBirthday() {
        return birthday;
    }

    public void setBirthday(LocalDate birthday) {
        this.birthday = birthday;
    }

    public Integer getAge() {
        if (birthday != null) {
            return Period.between(birthday, LocalDate.now()).getYears();
        }
        return age;
    }

    public void setAge(Integer age) {
        this.age = age;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public String getContactNumber() {
        return contactNumber;
    }

    public void setContactNumber(String contactNumber) {
        this.contactNumber = contactNumber;
    }

    public VulnerabilityCategory getPrimaryCategory() {
        return primaryCategory;
    }

    public void setPrimaryCategory(VulnerabilityCategory primaryCategory) {
        this.primaryCategory = primaryCategory;
    }

    public UserRole getRole() {
        return role;
    }

    public void setRole(UserRole role) {
        this.role = role;
    }

    public List<FamilyMember> getFamilyMembers() {
        return familyMembers;
    }

    public void setFamilyMembers(List<FamilyMember> familyMembers) {
        this.familyMembers = familyMembers != null ? familyMembers : new ArrayList<>();
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(OffsetDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public OffsetDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(OffsetDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    @Override
    public String toString() {
        return "UserProfile{id=" + id + ", role=" + role + ", primaryCategory=" + primaryCategory + "}";
    }
}
