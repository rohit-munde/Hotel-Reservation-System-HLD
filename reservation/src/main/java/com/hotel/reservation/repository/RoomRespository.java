package com.hotel.reservation.repository;

import com.hotel.reservation.entity.Room;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RoomRespository extends JpaRepository<Room, Long> {
    List<Room> findByHotelId(Long hotelId);
}
