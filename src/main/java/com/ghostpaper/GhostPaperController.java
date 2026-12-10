package com.ghostpaper.ghostpaper;

import com.ghostpaper.ghostpaper.model.Question;
import com.ghostpaper.ghostpaper.repository.QuestionRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Collections;
import java.util.List;

@RestController
public class GhostPaperController {

    private final QuestionRepository questionRepository;

    public GhostPaperController(QuestionRepository questionRepository) {
        this.questionRepository = questionRepository;
    }

    @GetMapping("/")
    public String home() {
        return "GhostPaper Backend is Working!";
    }

    @GetMapping("/api/paper/generate")
    public List<Question> generatePaper(@RequestParam(defaultValue = "90") int count) {
        List<Question> questions = questionRepository.findAll();
        Collections.shuffle(questions);
        int limit = Math.min(Math.max(count, 1), Math.min(90, questions.size()));
        return questions.subList(0, limit);
    }
}