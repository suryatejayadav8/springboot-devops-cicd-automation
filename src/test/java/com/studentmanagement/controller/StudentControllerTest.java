package com.studentmanagement.controller;

import com.studentmanagement.dto.StudentRequest;
import com.studentmanagement.dto.StudentResponse;
import com.studentmanagement.exception.StudentNotFoundException;
import com.studentmanagement.service.StudentService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(StudentController.class)
class StudentControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private StudentService studentService;

    @Test
    void createStudent_validRequest_returnsCreated() throws Exception {
        StudentRequest request = new StudentRequest("Rohan Verma", "rohan@example.com", "Spring Boot", 23, "9876543210");
        StudentResponse response = new StudentResponse(1L, "Rohan Verma", "rohan@example.com", "Spring Boot", 23, "9876543210");

        when(studentService.createStudent(any(StudentRequest.class))).thenReturn(response);

        mockMvc.perform(post("/api/students")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.name").value("Rohan Verma"))
                .andExpect(jsonPath("$.email").value("rohan@example.com"));
    }

    @Test
    void createStudent_invalidRequest_returnsBadRequest() throws Exception {
        StudentRequest invalid = new StudentRequest("", "not-an-email", "", 0, "");

        mockMvc.perform(post("/api/students")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalid)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    void createStudent_duplicateEmail_returnsConflict() throws Exception {
        StudentRequest request = new StudentRequest("Rohan Verma", "rohan@example.com", "Spring Boot", 23, "9876543210");
        when(studentService.createStudent(any(StudentRequest.class)))
                .thenThrow(new IllegalArgumentException("A student with this email already exists"));

        mockMvc.perform(post("/api/students")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message").value("A student with this email already exists"));
    }

    @Test
    void getAllStudents_returnsOkList() throws Exception {
        when(studentService.getAllStudents()).thenReturn(List.of(
                new StudentResponse(1L, "Rohan Verma", "rohan@example.com", "Spring Boot", 23, "9876543210")
        ));

        mockMvc.perform(get("/api/students"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(1))
                .andExpect(jsonPath("$[0].course").value("Spring Boot"));
    }

    @Test
    void searchStudents_withNameParam_returnsFilteredList() throws Exception {
        when(studentService.searchStudentsByName("rohan")).thenReturn(List.of(
                new StudentResponse(1L, "Rohan Verma", "rohan@example.com", "Spring Boot", 23, "9876543210")
        ));

        mockMvc.perform(get("/api/students/search").param("name", "rohan"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("Rohan Verma"));
    }

    @Test
    void getStudentById_notFound_returns404() throws Exception {
        when(studentService.getStudentById(99L))
                .thenThrow(new StudentNotFoundException("Student not found with ID: 99"));

        mockMvc.perform(get("/api/students/99"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void updateStudent_validRequest_returns200() throws Exception {
        StudentRequest request = new StudentRequest("Rohan V.", "rohan@example.com", "Microservices", 24, "9876543210");
        StudentResponse response = new StudentResponse(1L, "Rohan V.", "rohan@example.com", "Microservices", 24, "9876543210");

        when(studentService.updateStudent(eq(1L), any(StudentRequest.class))).thenReturn(response);

        mockMvc.perform(put("/api/students/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Rohan V."))
                .andExpect(jsonPath("$.course").value("Microservices"));
    }

    @Test
    void deleteStudent_returnsNoContent() throws Exception {
        doNothing().when(studentService).deleteStudent(1L);

        mockMvc.perform(delete("/api/students/1"))
                .andExpect(status().isNoContent());
    }
}
