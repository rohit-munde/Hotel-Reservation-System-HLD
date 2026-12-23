package com.hotel.reservation.service;

import com.hotel.reservation.dto.RoomRequest;
import com.hotel.reservation.dto.RoomResponse;
import com.hotel.reservation.entity.Hotel;
import com.hotel.reservation.entity.Room;
import com.hotel.reservation.repository.RoomRespository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class RoomService {

    private final HotelService hotelService;
    private final RoomRespository roomRepository;

    @Transactional
    public RoomResponse createRoom(Long hotelId, RoomRequest roomRequest) {
        Hotel hotel = hotelService.getAllHotelById(hotelId);

        Room room = new Room();
        room.setHotel(hotel);
        room.setRoomNumber(roomRequest.getRoomNumber());
        room.setRoomType(roomRequest.getRoomType());
        room.setFloor(roomRequest.getFloor());
        room.setCapacity(roomRequest.getCapacity());
        room.setIsAvailable(roomRequest.getIsAvailable());

        Room savedRoom = roomRepository.save(room);
        return createResponse(savedRoom);
    }

    private RoomResponse createResponse(Room room) {
        RoomResponse response = new RoomResponse();
        response.setId(room.getId());
        response.setHotelId(room.getHotel().getId());
        response.setRoomNumber(room.getRoomNumber());
        response.setRoomType(room.getRoomType());
        response.setFloor(room.getFloor());
        response.setCapacity(room.getCapacity());
        response.setIsAvailable(room.getIsAvailable());
        return response;
    }

    @Transactional
    public List<RoomResponse> getAllRooms(Long hotelId) {
        hotelService.getAllHotelById(hotelId);
        return roomRepository.findByHotelId(hotelId)
                .stream()
                .map(this::createResponse)
                .toList();
    }

    @Transactional
    public RoomResponse getRoomById(Long hotelId, Long roomId) {
        hotelService.getAllHotelById(hotelId);
        return createResponse(getRoomForHotel(hotelId, roomId));
    }

    @Transactional
    public RoomResponse updateRoom(Long hotelId, Long roomId, RoomRequest roomRequest) {
        hotelService.getAllHotelById(hotelId);
        Room room = getRoomForHotel(hotelId, roomId);
        room.setRoomNumber(roomRequest.getRoomNumber());
        room.setRoomType(roomRequest.getRoomType());
        room.setFloor(roomRequest.getFloor());
        room.setCapacity(roomRequest.getCapacity());
        room.setIsAvailable(roomRequest.getIsAvailable());
        return createResponse(roomRepository.save(room));
    }

    @Transactional
    public void deleteRoom(Long hotelId, Long roomId) {
        hotelService.getAllHotelById(hotelId);
        roomRepository.delete(getRoomForHotel(hotelId, roomId));
    }

    private Room getRoomForHotel(Long hotelId, Long roomId) {
        Room room = roomRepository.findById(roomId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Room not found with id " + roomId));
        if (!room.getHotel().getId().equals(hotelId)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Room not found with id " + roomId);
        }
        return room;
    }

}
