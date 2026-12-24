package com.hotel.reservation.repository;

import com.hotel.reservation.entity.Reservation;
import org.springframework.data.jpa.repository.JpaRepository;
import com.hotel.reservation.enums.ReservationStatus;
import java.time.Instant;
import java.util.*;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {
    Optional<Reservation> findByRequestKey(String key);
    List<Reservation> findByUserIdOrderByIdDesc(Long userId);
    List<Reservation> findByStatusAndExpiresAtBefore(ReservationStatus status, Instant now);
    boolean existsByRoomIdAndStatus(Long roomId, ReservationStatus status);
}
