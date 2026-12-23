package com.hotel.reservation.repository;

import com.hotel.reservation.entity.RoomRate;
import com.hotel.reservation.enums.RoomType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;
import java.util.List;

public interface RoomRateRepository extends JpaRepository<RoomRate, Long> {

    @Query("""
            select r from RoomRate r
            where r.hotel.id = :hotelId and r.roomType = :roomType
              and r.date >= :startDate and r.date < :endDate
            order by r.date
            """)
    List<RoomRate> findRates(Long hotelId, RoomType roomType, LocalDate startDate, LocalDate endDate);
}
