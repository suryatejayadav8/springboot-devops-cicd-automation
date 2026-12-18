package com.studentmanagement.service;

import com.studentmanagement.dto.StudentRequest;
import com.studentmanagement.dto.StudentResponse;
import com.studentmanagement.entity.Student;
import com.studentmanagement.exception.StudentNotFoundException;
import com.studentmanagement.repository.StudentRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class StudentServiceTest {

    @Mock
    private StudentRepository studentRepository;

    @InjectMocks
    private StudentService studentService;

    private Student existingStudent;
    private StudentRequest validRequest;

    @BeforeEach
    void setUp() {
        existingStudent = new Student("Aarav Sharma", "aarav@example.com", "Computer Science", 21, "9876543210");
        existingStudent.setId(1L);

        validRequest = new StudentRequest("Aarav Sharma", "aarav@example.com", "Computer Science", 21, "9876543210");
    }

    @Test
    void createStudent_shouldSaveAndReturnDto() {
        when(studentRepository.existsByEmail(validRequest.getEmail())).thenReturn(false);
        when(studentRepository.save(any(Student.class))).thenReturn(existingStudent);

        StudentResponse response = studentService.createStudent(validRequest);

        assertEquals(1L, response.getId());
        assertEquals("Aarav Sharma", response.getName());
        assertEquals("aarav@example.com", response.getEmail());
        assertEquals("Computer Science", response.getCourse());
        assertEquals(21, response.getAge());
        assertEquals("9876543210", response.getPhone());
        verify(studentRepository).save(any(Student.class));
    }

    @Test
    void createStudent_shouldThrowConflictWhenEmailAlreadyExists() {
        when(studentRepository.existsByEmail(validRequest.getEmail())).thenReturn(true);

        IllegalArgumentException ex = assertThrows(
                IllegalArgumentException.class,
                () -> studentService.createStudent(validRequest)
        );

        assertEquals("A student with this email already exists", ex.getMessage());
        verify(studentRepository, never()).save(any(Student.class));
    }

    @Test
    void getAllStudents_shouldReturnAllMappedDtos() {
        Student second = new Student("Priya Nair", "priya@example.com", "DevOps Engineering", 22, "9123456789");
        second.setId(2L);
        when(studentRepository.findAll()).thenReturn(List.of(existingStudent, second));

        List<StudentResponse> students = studentService.getAllStudents();

        assertEquals(2, students.size());
        assertEquals("Aarav Sharma", students.get(0).getName());
        assertEquals("Priya Nair", students.get(1).getName());
    }

    @Test
    void searchStudentsByName_shouldFilterByTrimmedName() {
        when(studentRepository.findByNameContainingIgnoreCase("aarav"))
                .thenReturn(List.of(existingStudent));

        List<StudentResponse> results = studentService.searchStudentsByName("  aarav  ");

        assertEquals(1, results.size());
        assertEquals("aarav@example.com", results.get(0).getEmail());
    }

    @Test
    void searchStudentsByName_whenBlank_shouldReturnAllStudents() {
        when(studentRepository.findAll()).thenReturn(List.of(existingStudent));

        List<StudentResponse> results = studentService.searchStudentsByName("   ");

        assertEquals(1, results.size());
        verify(studentRepository).findAll();
    }

    @Test
    void getStudentById_shouldReturnStudentWhenPresent() {
        when(studentRepository.findById(1L)).thenReturn(Optional.of(existingStudent));

        StudentResponse response = studentService.getStudentById(1L);

        assertEquals(1L, response.getId());
        assertEquals("Aarav Sharma", response.getName());
    }

    @Test
    void getStudentById_shouldThrowWhenMissing() {
        when(studentRepository.findById(99L)).thenReturn(Optional.empty());

        StudentNotFoundException ex = assertThrows(
                StudentNotFoundException.class,
                () -> studentService.getStudentById(99L)
        );

        assertEquals("Student not found with ID: 99", ex.getMessage());
    }

    @Test
    void updateStudent_shouldUpdateFieldsAndReturnDto() {
        StudentRequest updateReq = new StudentRequest(
                "Aarav S.", "aarav.updated@example.com", "Cloud Computing", 22, "9999988888");
        Student updatedEntity = new Student(
                "Aarav S.", "aarav.updated@example.com", "Cloud Computing", 22, "9999988888");
        updatedEntity.setId(1L);

        when(studentRepository.findById(1L)).thenReturn(Optional.of(existingStudent));
        when(studentRepository.findByEmail("aarav.updated@example.com")).thenReturn(Optional.empty());
        when(studentRepository.save(existingStudent)).thenReturn(updatedEntity);

        StudentResponse response = studentService.updateStudent(1L, updateReq);

        assertEquals("Aarav S.", response.getName());
        assertEquals("Cloud Computing", response.getCourse());
        assertEquals(22, response.getAge());
    }

    @Test
    void updateStudent_shouldThrowWhenEmailBelongsToAnotherStudent() {
        Student otherStudent = new Student("Other", "taken@example.com", "Java", 20, "1112223334");
        otherStudent.setId(2L);

        StudentRequest updateReq = new StudentRequest(
                "Aarav Sharma", "taken@example.com", "Computer Science", 21, "9876543210");

        when(studentRepository.findById(1L)).thenReturn(Optional.of(existingStudent));
        when(studentRepository.findByEmail("taken@example.com")).thenReturn(Optional.of(otherStudent));

        assertThrows(IllegalArgumentException.class, () -> studentService.updateStudent(1L, updateReq));
        verify(studentRepository, never()).save(any(Student.class));
    }

    @Test
    void deleteStudent_shouldDeleteWhenFound() {
        when(studentRepository.findById(1L)).thenReturn(Optional.of(existingStudent));

        studentService.deleteStudent(1L);

        verify(studentRepository).delete(existingStudent);
    }

    @Test
    void deleteStudent_shouldThrowWhenNotFound() {
        when(studentRepository.findById(404L)).thenReturn(Optional.empty());

        assertThrows(StudentNotFoundException.class, () -> studentService.deleteStudent(404L));
        verify(studentRepository, never()).delete(any(Student.class));
    }
}
