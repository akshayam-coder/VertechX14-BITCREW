package com.ghostpaper.ghostpaper.repository;

import com.ghostpaper.ghostpaper.model.Question;
import org.springframework.data.jpa.repository.JpaRepository;

public interface QuestionRepository extends JpaRepository<Question, Long> {
}