package com.ghostpaper.ghostpaper.controller;

import com.ghostpaper.ghostpaper.model.ExamCenter;
import com.ghostpaper.ghostpaper.repository.ExamCenterRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/centers")
public class ExamCenterController {

    private final ExamCenterRepository examCenterRepository;

    public ExamCenterController(ExamCenterRepository examCenterRepository) {
        this.examCenterRepository = examCenterRepository;
    }

    @GetMapping
    public List<ExamCenter> getAllCenters() {
        return examCenterRepository.findAll();
    }

    @GetMapping("/{id}")
    public ExamCenter getCenterById(@PathVariable Long id) {
        return examCenterRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Exam center not found"));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ExamCenter createCenter(@RequestBody ExamCenter center) {
        return examCenterRepository.save(center);
    }

    @PutMapping("/{id}")
    public ExamCenter updateCenter(@PathVariable Long id, @RequestBody ExamCenter updated) {
        ExamCenter existing = examCenterRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Exam center not found"));
        existing.setName(updated.getName());
        existing.setCity(updated.getCity());
        existing.setAddress(updated.getAddress());
        existing.setCapacity(updated.getCapacity());
        return examCenterRepository.save(existing);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCenter(@PathVariable Long id) {
        if (!examCenterRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Exam center not found");
        }
        examCenterRepository.deleteById(id);
    }
}