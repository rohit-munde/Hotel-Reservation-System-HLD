package com.hotel.reservation.repository;

import com.hotel.reservation.entity.HotelCapacity;
import org.springframework.data.jpa.repository.JpaRepository;
import com.hotel.reservation.enums.RoomType;
import java.time.LocalDate;
import java.util.List;

public interface HotelCapacityRepository extends JpaRepository<HotelCapacity, Long> {
    List<HotelCapacity> findByHotelIdAndRoomTypeAndDateGreaterThanEqualAndDateLessThanOrderByDate(
            Long hotelId, RoomType type, LocalDate start, LocalDate end);
}
