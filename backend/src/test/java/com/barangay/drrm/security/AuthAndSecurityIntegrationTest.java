package com.barangay.drrm.security;

import com.barangay.drrm.model.UserProfile;
import com.barangay.drrm.model.UserRole;
import com.barangay.drrm.model.VulnerabilityCategory;
import com.barangay.drrm.repository.UserProfileRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:drrm_security_test;DB_CLOSE_DELAY=-1;MODE=PostgreSQL",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "drrm.weather.api-key=",
        "app.security.encryption-key=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=",
        "app.security.jwt-secret=integration-test-jwt-secret-key-at-least-32-bytes"
})
class AuthAndSecurityIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserProfileRepository userProfileRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void registerHashesPasswordWithBcryptEncryptsPiiAtRestAndEnforcesRbac() throws Exception {
        String email = "citizen-" + UUID.randomUUID() + "@barangay.ph";
        String rawAddress = "Purok 3, Mabini St., Barangay Bacacay";
        String rawContact = "09171234567";
        String rawPassword = "StrongPassword!123";

        Map<String, Object> registerPayload = Map.of(
                "email", email,
                "password", rawPassword,
                "fullName", "Maria L. Santos",
                "age", 34,
                "address", rawAddress,
                "contactNumber", rawContact,
                "sex", "FEMALE",
                "primaryCategory", "PREGNANT"
        );

        MvcResult regResult = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerPayload)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.email").value(email))
                .andExpect(jsonPath("$.user.role").value("CITIZEN"))
                .andExpect(jsonPath("$.user.address").value(rawAddress))
                .andExpect(jsonPath("$.user.contactNumber").value(rawContact))
                .andExpect(jsonPath("$.user.householdSummary.totalFamilySize").value(1))
                .andExpect(jsonPath("$.user.householdSummary.hasPregnant").value(true))
                .andExpect(jsonPath("$.user.householdSummary.hasSenior").value(false))
                .andExpect(jsonPath("$.user.householdSummary.hasChildren").value(false))
                .andExpect(jsonPath("$.user.householdSummary.recommendedPriority").value("MEDIUM"))
                .andReturn();

        String regBody = regResult.getResponse().getContentAsString();
        assertThat(regBody).doesNotContain("passwordHash");
        assertThat(regBody).doesNotContain(rawPassword);

        JsonNode regJson = objectMapper.readTree(regBody);
        String token = regJson.get("token").asText();
        UUID userId = UUID.fromString(regJson.get("user").get("id").asText());

        // Verify raw database columns directly via JDBC: password is BCrypt ($2a$/$2b$, strength 12) and PII is encrypted.
        Map<String, Object> dbRow = jdbcTemplate.queryForMap(
                "SELECT password_hash, address, contact_number FROM user_profiles WHERE id = ?",
                userId
        );
        String storedHash = (String) dbRow.get("password_hash");
        String storedAddress = (String) dbRow.get("address");
        String storedContact = (String) dbRow.get("contact_number");

        assertThat(storedHash).matches("^\\$2[aby]\\$12\\$.+");
        assertThat(passwordEncoder.matches(rawPassword, storedHash)).isTrue();
        assertThat(storedAddress).startsWith(AesGcmAttributeConverter.CIPHER_PREFIX).doesNotContain("Mabini");
        assertThat(storedContact).startsWith(AesGcmAttributeConverter.CIPHER_PREFIX).doesNotContain(rawContact);

        // Citizen cannot access admin endpoints.
        mockMvc.perform(get("/api/admin/users")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/relief-queue/overview")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isForbidden());

        // Citizen cannot escalate role via PUT /api/profile.
        mockMvc.perform(put("/api/profile")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Maria Santos\",\"address\":\"Purok 4\",\"contactNumber\":\"09171234567\",\"primaryCategory\":\"REGULAR\",\"role\":\"ADMIN\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("CITIZEN"));

        // Citizen submits an incident while authenticated -> reporter_contact is encrypted at rest and hidden from public feed even with ?view=admin!
        String incidentJson = """
                {
                  "category": "FLOODING",
                  "priority": "HIGH",
                  "description": "Street flooding near Purok 3 chapel",
                  "latitude": 13.2934,
                  "longitude": 123.7919,
                  "locationText": "Purok 3 Chapel",
                  "keepConfidential": false
                }
                """;

        MvcResult incResult = mockMvc.perform(post("/api/incidents")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(incidentJson))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.reporterName").value("Maria Santos"))
                .andReturn();

        Long incidentId = objectMapper.readTree(incResult.getResponse().getContentAsString()).get("id").asLong();
        String rawIncidentContact = jdbcTemplate.queryForObject(
                "SELECT reporter_contact FROM incidents WHERE id = ?",
                String.class,
                incidentId
        );
        assertThat(rawIncidentContact).startsWith(AesGcmAttributeConverter.CIPHER_PREFIX).doesNotContain(rawContact);

        // Public incident feed must NOT leak reporterContact even if ?view=admin is supplied by an unauthenticated caller.
        MvcResult publicIncidents = mockMvc.perform(get("/api/incidents?view=admin"))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(publicIncidents.getResponse().getContentAsString()).doesNotContain(rawContact);

        // Create an ADMIN account and verify admin can view /api/admin/users and ?view=admin incidents.
        UserProfile admin = new UserProfile();
        admin.setEmail("admin-" + UUID.randomUUID() + "@barangay.ph");
        admin.setUsername("admin_" + UUID.randomUUID().toString().substring(0, 8));
        admin.setPasswordHash(passwordEncoder.encode("AdminPass!123"));
        admin.setFullName("Admin Officer");
        admin.setAddress("Barangay Hall");
        admin.setContactNumber("09175160037");
        admin.setPrimaryCategory(VulnerabilityCategory.REGULAR);
        admin.setRole(UserRole.ADMIN);
        userProfileRepository.saveAndFlush(admin);

        MvcResult adminLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", admin.getEmail(),
                                "password", "AdminPass!123"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role").value("ADMIN"))
                .andReturn();
        String adminToken = objectMapper.readTree(adminLogin.getResponse().getContentAsString()).get("token").asText();

        mockMvc.perform(get("/api/admin/users")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.email=='" + email + "')].contactNumber").value(rawContact));

        // Create a MAYOR account: can read oversight endpoints, but cannot perform ADMIN-only mutations.
        UserProfile mayor = new UserProfile();
        mayor.setEmail("mayor-" + UUID.randomUUID() + "@barangay.ph");
        mayor.setUsername("mayor_" + UUID.randomUUID().toString().substring(0, 8));
        mayor.setPasswordHash(passwordEncoder.encode("MayorPass!123"));
        mayor.setFullName("Municipal Mayor");
        mayor.setAddress("Municipal Hall");
        mayor.setContactNumber("09170001111");
        mayor.setPrimaryCategory(VulnerabilityCategory.REGULAR);
        mayor.setRole(UserRole.MAYOR);
        userProfileRepository.saveAndFlush(mayor);

        MvcResult mayorLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", mayor.getEmail(),
                                "password", "MayorPass!123"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role").value("MAYOR"))
                .andReturn();
        String mayorToken = objectMapper.readTree(mayorLogin.getResponse().getContentAsString()).get("token").asText();

        mockMvc.perform(get("/api/admin/users")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + mayorToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/admin/relief-queue/overview")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + mayorToken))
                .andExpect(status().isOk());

        mockMvc.perform(put("/api/admin/relief-queue/batch")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + mayorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"date\":\"2026-12-20\",\"time\":\"09:00\",\"location\":\"Hall\",\"capacity\":100}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void familyMemberOwnershipPreventsCrossUserMutation() throws Exception {
        String userAEmail = "usera-" + UUID.randomUUID() + "@barangay.ph";
        String userBEmail = "userb-" + UUID.randomUUID() + "@barangay.ph";

        String tokenA = registerAndGetToken(userAEmail, "User A");
        makeFamilyHead(userAEmail);
        String tokenB = registerAndGetToken(userBEmail, "User B");
        makeFamilyHead(userBEmail);

        MvcResult createdMember = mockMvc.perform(post("/api/profile/family")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Child A\",\"relationship\":\"Child\",\"birthday\":\"2021-06-01\",\"category\":\"CHILDREN\"}"))
                .andExpect(status().isCreated())
                .andReturn();
        String memberId = objectMapper.readTree(createdMember.getResponse().getContentAsString()).get("id").asText();

        // User B cannot delete User A's family member.
        mockMvc.perform(delete("/api/profile/family/" + memberId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB))
                .andExpect(status().isNotFound());
    }

    /** What an admin does in the Account Editor: only family heads add members and join relief. */
    private void makeFamilyHead(String email) {
        var user = userProfileRepository.findByEmailIgnoreCase(email).orElseThrow();
        user.setFamilyHead(true);
        userProfileRepository.saveAndFlush(user);
    }

    private String registerAndGetToken(String email, String fullName) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", "Password123!",
                                "fullName", fullName,
                                "address", "Purok 1, Barangay Bacacay",
                                "contactNumber", "09181112222",
                                "sex", "MALE",
                                "primaryCategory", "REGULAR"))))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("token").asText();
    }

    @Test
    void incidentsAreVisibleOnlyToTheirReporterAndStaff() throws Exception {
        String owner = register();
        String other = register();
        String report = "{\"category\":\"RESCUE\",\"priority\":\"HIGH\",\"description\":\"mine only\","
                + "\"reporterName\":\"Ana Cruz\",\"reporterContact\":\"09171234567\",\"locationText\":\"Purok 1\"}";
        String body = mockMvc.perform(post("/api/incidents").header("Authorization", "Bearer " + owner)
                        .contentType(MediaType.APPLICATION_JSON).content(report))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String ticket = com.jayway.jsonpath.JsonPath.read(body, "$.referenceNumber");

        mockMvc.perform(get("/api/incidents").header("Authorization", "Bearer " + owner))
                .andExpect(content().string(org.hamcrest.Matchers.containsString(ticket)));
        mockMvc.perform(get("/api/incidents").header("Authorization", "Bearer " + other))
                .andExpect(content().json("[]"));
        mockMvc.perform(get("/api/incidents")).andExpect(content().json("[]"));
        mockMvc.perform(get("/api/incidents/" + ticket).header("Authorization", "Bearer " + owner))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/incidents/" + ticket).header("Authorization", "Bearer " + other))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/incidents/" + ticket)).andExpect(status().isNotFound());
    }

    @Test
    void onlyAdminsSaveEvacuationDataAndEveryoneReadsIt() throws Exception {
        String url = "/api/shared/hazard-zones-v1";
        var admin = org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors
                .user("staff").roles("ADMIN");
        mockMvc.perform(put(url).contentType(MediaType.APPLICATION_JSON).content("[]"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(put(url).header("Authorization", "Bearer " + register())
                        .contentType(MediaType.APPLICATION_JSON).content("[]"))
                .andExpect(status().isForbidden());
        mockMvc.perform(put(url).with(admin).contentType(MediaType.APPLICATION_JSON).content("[{\"id\":\"a\"}]"))
                .andExpect(status().isNoContent());
        mockMvc.perform(get(url)).andExpect(content().json("{\"saved\":true,\"value\":[{\"id\":\"a\"}]}"));
        mockMvc.perform(put(url).with(admin).contentType(MediaType.APPLICATION_JSON).content("null"))
                .andExpect(status().isNoContent());
        mockMvc.perform(get(url)).andExpect(content().json("{\"saved\":true,\"value\":null}"));
        mockMvc.perform(get("/api/shared/anything-else")).andExpect(status().isNotFound());
    }

    @Test
    void openingABatchListsHouseholdsUnderTheirAccountNumberByVulnerability() throws Exception {
        var admin = org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors
                .user("staff").roles("ADMIN");
        String id = UUID.randomUUID().toString().substring(0, 8);
        String body = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"v-" + id + "@barangay.ph\",\"password\":\"Password123!\","
                                + "\"firstName\":\"Vina\",\"lastName\":\"Relief\",\"birthday\":\""
                                + java.time.LocalDate.now().minusYears(65) + "\",\"sex\":\"FEMALE\","
                                + "\"contactNumber\":\"09181234567\",\"address\":\"" + id + " Luna St, Purok 1\","
                                + "\"primaryCategory\":\"PWD\",\"categories\":[\"PWD\"],\"disabilityType\":\"VISUAL\"}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String urn = com.jayway.jsonpath.JsonPath.read(body, "$.user.urn");
        makeFamilyHead("v-" + id + "@barangay.ph");

        mockMvc.perform(post("/api/admin/relief-queue/batch/activate").with(admin)).andExpect(status().isOk());
        mockMvc.perform(post("/api/admin/relief-queue/batch/activate").with(admin)).andExpect(status().isOk());

        String queue = mockMvc.perform(get("/api/relief-requests/public-queue"))
                .andReturn().getResponse().getContentAsString();
        java.util.List<String> mine = com.jayway.jsonpath.JsonPath.read(queue,
                "$[?(@.referenceNumber == '" + urn + "')].priorityLevel");
        org.assertj.core.api.Assertions.assertThat(mine).containsExactly("HIGH");
        mockMvc.perform(post("/api/admin/relief-queue/batch/deactivate").with(admin)).andExpect(status().isOk());
    }

    private String register() throws Exception {
        String body = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"r-" + UUID.randomUUID() + "@barangay.ph\",\"password\":\"Password123!\","
                                + "\"firstName\":\"Ana\",\"lastName\":\"Cruz\",\"sex\":\"FEMALE\",\"contactNumber\":\"09171234567\",\"address\":\"Purok 1\",\"age\":30}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return com.jayway.jsonpath.JsonPath.read(body, "$.token");
    }
}
