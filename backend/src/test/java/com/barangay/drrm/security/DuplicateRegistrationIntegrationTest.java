package com.barangay.drrm.security;

import com.barangay.drrm.model.UserProfile;
import com.barangay.drrm.model.UserRole;
import com.barangay.drrm.model.VulnerabilityCategory;
import com.barangay.drrm.repository.UserProfileRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:duplicates;MODE=PostgreSQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
class DuplicateRegistrationIntegrationTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private ObjectMapper objectMapper;
    @Autowired
    private UserProfileRepository users;
    @Autowired
    private PasswordEncoder passwordEncoder;

    @Test
    void aListedFamilyMemberJoinsTheFamilyButCannotAddMembersOrGetASecondAccount() throws Exception {
        String admin = adminToken();
        Map<String, Object> maria = Map.of("firstName", "Maria", "lastName", "Cruz", "relationship", "Spouse",
                "birthday", "1990-05-04", "sex", "FEMALE");
        String headEmail = "head-" + UUID.randomUUID() + "@barangay.ph";
        String created = adminCreate(admin, headEmail, "Juan", "Cruz", "1988-02-01", List.of(maria))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String headId = JsonPath.read(created, "$.id");
        // New accounts are not family heads until an admin says so.
        assertThat(JsonPath.<Boolean>read(created, "$.familyHead")).isFalse();
        mockMvc.perform(put("/api/admin/users/" + headId + "/family-head").header(HttpHeaders.AUTHORIZATION, "Bearer " + admin)
                .contentType(MediaType.APPLICATION_JSON).content("{\"familyHead\":true}")).andExpect(status().isOk());

        // Maria is in Juan's household and registers her own account (any letter case): allowed, as a plain member.
        String mariaBody = register("maria-" + UUID.randomUUID() + "@barangay.ph", "MARIA", "cruz", "1990-05-04", List.of())
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String mariaToken = JsonPath.read(mariaBody, "$.token");
        assertThat(JsonPath.<Boolean>read(mariaBody, "$.user.familyHead")).isFalse();
        assertThat(JsonPath.<String>read(mariaBody, "$.user.householdHeadId")).isEqualTo(headId);
        // She cannot add family members, but Juan can.
        mockMvc.perform(post("/api/profile/family").header(HttpHeaders.AUTHORIZATION, "Bearer " + mariaToken)
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(Map.of(
                        "firstName", "Ana", "lastName", "Cruz", "relationship", "Child", "birthday", "2015-03-03", "sex", "FEMALE"))))
                .andExpect(status().isForbidden());
        String headToken = login(headEmail);
        mockMvc.perform(post("/api/profile/family").header(HttpHeaders.AUTHORIZATION, "Bearer " + headToken)
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(Map.of(
                        "firstName", "Ana", "lastName", "Cruz", "relationship", "Child", "birthday", "2015-03-03", "sex", "FEMALE"))))
                .andExpect(status().isCreated());

        // A person with an account cannot get a second one, and public registration cannot bring household members.
        register("maria2-" + UUID.randomUUID() + "@barangay.ph", "Maria", "Cruz", "1990-05-04", List.of()).andExpect(status().isConflict());
        register("juan2-" + UUID.randomUUID() + "@barangay.ph", "Juan", "Cruz", "1988-02-01", List.of()).andExpect(status().isConflict());
        register("big-" + UUID.randomUUID() + "@barangay.ph", "Rey", "Lim", "1980-01-01", List.of(maria)).andExpect(status().isForbidden());
        // Another household cannot list Maria, and one form cannot list a person twice.
        adminCreate(admin, "other-" + UUID.randomUUID() + "@barangay.ph", "Pedro", "Santos", "1985-01-01", List.of(maria))
                .andExpect(status().isConflict());
        adminCreate(admin, "twice-" + UUID.randomUUID() + "@barangay.ph", "Tom", "Lee", "1980-01-01", List.of(maria, maria))
                .andExpect(status().isConflict());
        // Same name, different birthday is a different person.
        register("namesake-" + UUID.randomUUID() + "@barangay.ph", "Juan", "Cruz", "1970-09-09", List.of()).andExpect(status().isCreated());
    }

    @Test
    void onlyAnAdminSetsTheFamilyHeadAndItShowsOnTheAccount() throws Exception {
        String email = "member-" + UUID.randomUUID() + "@barangay.ph";
        String created = register(email, "Lola", "Reyes", "1960-06-06", List.of())
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(created, "$.user.id");
        assertThat(JsonPath.<Boolean>read(created, "$.user.familyHead")).isFalse();

        String citizenToken = JsonPath.read(created, "$.token");
        mockMvc.perform(put("/api/admin/users/" + id + "/family-head").header(HttpHeaders.AUTHORIZATION, "Bearer " + citizenToken)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"familyHead\":true}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/admin/users/" + id + "/family-head").header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"familyHead\":true}"))
                .andExpect(status().isOk());
        String profile = mockMvc.perform(get("/api/profile").header(HttpHeaders.AUTHORIZATION, "Bearer " + citizenToken))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        assertThat(JsonPath.<Boolean>read(profile, "$.familyHead")).isTrue();
    }

    private ResultActions adminCreate(String adminToken, String email, String first, String last, String birthday,
                                      List<Map<String, Object>> members) throws Exception {
        return mockMvc.perform(post("/api/admin/users").param("role", "CITIZEN")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body(email, first, last, birthday, members))));
    }

    private String login(String email) throws Exception {
        String res = mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", "Password123!"))))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(res, "$.token");
    }

    private Map<String, Object> body(String email, String first, String last, String birthday, List<Map<String, Object>> members) {
        Map<String, Object> body = new HashMap<>();
        body.put("email", email);
        body.put("password", "Password123!");
        body.put("firstName", first);
        body.put("lastName", last);
        body.put("birthday", birthday);
        body.put("sex", "MALE");
        body.put("contactNumber", "09171234567");
        body.put("address", "Purok 2");
        body.put("familyMembers", members);
        return body;
    }

    private ResultActions register(String email, String first, String last, String birthday,
                                   List<Map<String, Object>> members) throws Exception {
        return mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body(email, first, last, birthday, members))));
    }

    private String adminToken() throws Exception {
        UserProfile admin = new UserProfile();
        admin.setEmail("dup-admin-" + UUID.randomUUID() + "@barangay.ph");
        admin.setUsername("dup_" + UUID.randomUUID().toString().substring(0, 8));
        admin.setPasswordHash(passwordEncoder.encode("AdminPass!123"));
        admin.setFullName("Duplicate Test Admin");
        admin.setAddress("Barangay Hall");
        admin.setContactNumber("09175160037");
        admin.setPrimaryCategory(VulnerabilityCategory.REGULAR);
        admin.setRole(UserRole.ADMIN);
        users.saveAndFlush(admin);
        String body = mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", admin.getEmail(), "password", "AdminPass!123"))))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.token");
    }
}
