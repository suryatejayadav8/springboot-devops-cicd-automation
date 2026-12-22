package com.studentmanagement.controller;

import com.studentmanagement.dto.StudentRequest;
import com.studentmanagement.repository.StudentRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class StudentIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private StudentRepository studentRepository;

    @BeforeEach
    void cleanDb() {
        studentRepository.deleteAll();
    }

    @Test
    void fullStudentCrudLifecycle_andSearch_succeeds() throws Exception {
        StudentRequest createReq = new StudentRequest(
                "Bommena Suryateja", "suryateja@example.com", "DevOps & Cloud", 22, "9876501234");

        MvcResult createResult = mockMvc.perform(post("/api/students")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Bommena Suryateja"))
                .andReturn();

        JsonNode createdNode = objectMapper.readTree(createResult.getResponse().getContentAsString());
        long studentId = createdNode.path("id").asLong();

        mockMvc.perform(get("/api/students"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));

        mockMvc.perform(get("/api/students").param("name", "suryateja"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].email").value("suryateja@example.com"));

        mockMvc.perform(get("/api/students/" + studentId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.course").value("DevOps & Cloud"));

        StudentRequest updateReq = new StudentRequest(
                "Bommena Suryateja", "suryateja@example.com", "Kubernetes & CI/CD", 23, "9876501234");
        mockMvc.perform(put("/api/students/" + studentId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.course").value("Kubernetes & CI/CD"))
                .andExpect(jsonPath("$.age").value(23));

        mockMvc.perform(delete("/api/students/" + studentId))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/students/" + studentId))
                .andExpect(status().isNotFound());
    }

    @Test
    void devopsOverviewAndActuatorHealth_returnRealStatus() throws Exception {
        mockMvc.perform(get("/api/devops/overview"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.application.status").value("UP"))
                .andExpect(jsonPath("$.database.status").value("UP"))
                .andExpect(jsonPath("$.services.jenkins.status").value("NOT_CONFIGURED"));

        mockMvc.perform(get("/api/monitoring/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.database.status").value("UP"));

        mockMvc.perform(get("/api/monitoring/metrics"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.jvmMemoryMaxMb").isNumber());

        mockMvc.perform(get("/api/monitoring/database"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));

        mockMvc.perform(get("/api/monitoring/services"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.jenkins.status").value("NOT_CONFIGURED"));

        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));
    }

    @Test
    void corsOriginsForDockerAndCiFrontends_allowCrudWithout403() throws Exception {
        for (String origin : new String[]{
                "http://localhost:3001",
                "http://localhost:3002",
                "http://localhost:5173",
                "https://student-management-system-nine-lac.vercel.app"
        }) {
            mockMvc.perform(options("/api/students")
                            .header("Origin", origin)
                            .header("Access-Control-Request-Method", "POST")
                            .header("Access-Control-Request-Headers", "Content-Type"))
                    .andExpect(status().isOk())
                    .andExpect(header().string("Access-Control-Allow-Origin", origin));

            StudentRequest req = new StudentRequest(
                    "Cors Check", "cors." + origin.hashCode() + "@example.com", "DevOps", 21, "9876543210");
            mockMvc.perform(post("/api/students")
                            .header("Origin", origin)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(req)))
                    .andExpect(status().isCreated())
                    .andExpect(header().string("Access-Control-Allow-Origin", origin));
        }
    }
}
