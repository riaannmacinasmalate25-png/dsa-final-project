package com.barangay.drrm.security;

import com.barangay.drrm.model.UserProfile;
import com.barangay.drrm.model.UserRole;
import com.barangay.drrm.model.VulnerabilityCategory;
import com.barangay.drrm.repository.UserProfileRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;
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
        "spring.datasource.url=jdbc:h2:mem:accounteditor;MODE=PostgreSQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
class AdminAccountEditorIntegrationTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private ObjectMapper objectMapper;
    @Autowired
    private UserProfileRepository users;
    @Autowired
    private PasswordEncoder passwordEncoder;

    @Test
    void adminCreatesAndDeactivatesAnAccountAndEveryChangeIsLogged() throws Exception {
        String adminToken = adminToken();

        String email = "made-" + UUID.randomUUID() + "@barangay.ph";
        String created = mockMvc.perform(post("/api/admin/users").param("role", "CITIZEN")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email, "password", "Password123!", "firstName", "Lita", "lastName", "Reyes",
                                "sex", "FEMALE", "birthday", LocalDate.now().minusYears(70).toString(),
                                "contactNumber", "09171234567", "address", "Purok 2"))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(created, "$.id");
        // Senior comes from the birthday, never from what was sent.
        assertThat(JsonPath.<java.util.List<String>>read(created, "$.categories")).containsExactly("SENIOR");

        String citizenToken = login(email, "Password123!");
        mockMvc.perform(get("/api/profile").header(HttpHeaders.AUTHORIZATION, "Bearer " + citizenToken)).andExpect(status().isOk());

        // A citizen can't use the Account Editor.
        mockMvc.perform(post("/api/admin/users").header(HttpHeaders.AUTHORIZATION, "Bearer " + citizenToken)
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/admin/users/" + id + "/active").header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"active\":false}"))
                .andExpect(status().isOk());

        // Deactivated: the token already in hand stops working and signing in is refused.
        assertThat(mockMvc.perform(get("/api/profile").header(HttpHeaders.AUTHORIZATION, "Bearer " + citizenToken))
                .andReturn().getResponse().getStatus()).isGreaterThanOrEqualTo(400);
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", "Password123!"))))
                .andExpect(status().isForbidden());

        String log = mockMvc.perform(get("/api/admin/action-logs").param("q", "Lita")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        assertThat(log).contains("Created citizen account for Lita Reyes").contains("Deactivated the account of Lita Reyes");
        assertThat(JsonPath.<java.util.List<String>>read(log, "$.entries[*].actorName")).allMatch(name -> name.equals("Account Editor Admin"));
    }

    private String adminToken() throws Exception {
        UserProfile admin = new UserProfile();
        admin.setEmail("editor-" + UUID.randomUUID() + "@barangay.ph");
        admin.setUsername("editor_" + UUID.randomUUID().toString().substring(0, 8));
        admin.setPasswordHash(passwordEncoder.encode("AdminPass!123"));
        admin.setFullName("Account Editor Admin");
        admin.setAddress("Barangay Hall");
        admin.setContactNumber("09175160037");
        admin.setPrimaryCategory(VulnerabilityCategory.REGULAR);
        admin.setRole(UserRole.ADMIN);
        users.saveAndFlush(admin);
        return login(admin.getEmail(), "AdminPass!123");
    }

    private String login(String email, String password) throws Exception {
        String body = mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", password))))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.token");
    }
}
