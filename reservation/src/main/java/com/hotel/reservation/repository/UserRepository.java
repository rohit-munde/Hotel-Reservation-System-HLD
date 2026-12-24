package com.hotel.reservation.repository;

import com.hotel.reservation.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;


public interface UserRepository extends JpaRepository<User, Long> {

}
