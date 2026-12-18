package com.studentmanagement.service;

import com.studentmanagement.dto.StudentRequest;
import com.studentmanagement.dto.StudentResponse;
import com.studentmanagement.entity.Student;
import com.studentmanagement.exception.StudentNotFoundException;
import com.studentmanagement.repository.StudentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class StudentService {

    private final StudentRepository studentRepository;

    public StudentService(StudentRepository studentRepository) {
        this.studentRepository = studentRepository;
    }

    public StudentResponse createStudent(StudentRequest request) {
        if (studentRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException(
                    "A student with this email already exists");
        }
        Student student = new Student();
        applyRequest(student, request);
        Student savedStudent = studentRepository.save(student);
        return toResponse(savedStudent);
    }

    @Transactional(readOnly = true)
    public List<StudentResponse> getAllStudents() {
        return studentRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<StudentResponse> searchStudentsByName(String name) {
        if (name == null || name.isBlank()) {
            return getAllStudents();
        }
        return studentRepository.findByNameContainingIgnoreCase(name.trim())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public StudentResponse getStudentById(Long id) {
        return toResponse(findEntityById(id));
    }

    public StudentResponse updateStudent(Long id, StudentRequest request) {
        Student existingStudent = findEntityById(id);

        studentRepository.findByEmail(request.getEmail())
                .filter(student -> !student.getId().equals(id))
                .ifPresent(student -> {
                    throw new IllegalArgumentException(
                            "A student with this email already exists");
                });

        applyRequest(existingStudent, request);
        Student updatedStudent = studentRepository.save(existingStudent);
        return toResponse(updatedStudent);
    }

    public void deleteStudent(Long id) {
        Student student = findEntityById(id);
        studentRepository.delete(student);
    }

    private Student findEntityById(Long id) {
        return studentRepository.findById(id)
                .orElseThrow(() -> new StudentNotFoundException(
                        "Student not found with ID: " + id));
    }

    private void applyRequest(Student student, StudentRequest request) {
        student.setName(request.getName());
        student.setEmail(request.getEmail());
        student.setCourse(request.getCourse());
        student.setAge(request.getAge());
        student.setPhone(request.getPhone());
    }

    private StudentResponse toResponse(Student student) {
        return new StudentResponse(
                student.getId(),
                student.getName(),
                student.getEmail(),
                student.getCourse(),
                student.getAge(),
                student.getPhone()
        );
    }
}
