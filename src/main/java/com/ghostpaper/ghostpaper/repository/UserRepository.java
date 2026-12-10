package com.ghostpaper.ghostpaper.repository;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import com.ghostpaper.ghostpaper.model.User;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
}