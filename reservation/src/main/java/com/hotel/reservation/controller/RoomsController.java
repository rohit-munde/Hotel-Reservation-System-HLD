package com.hotel.reservation.controller;

import com.hotel.reservation.dto.RoomRequest;
import com.hotel.reservation.dto.RoomResponse;
import com.hotel.reservation.service.RoomService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/v1/hotels/{hotelId}/rooms")
@RequiredArgsConstructor
public class RoomsController {

    private final RoomService roomService;

    @PostMapping
    public ResponseEntity<RoomResponse> createRoom(
            @PathVariable Long hotelId,
            @Valid @RequestBody RoomRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(roomService.createRoom(hotelId, request));
    }

    @GetMapping
    public ResponseEntity<List<RoomResponse>> getAllRooms(
            @PathVariable Long hotelId) {

        return ResponseEntity.ok(
                roomService.getAllRooms(hotelId)
        );
    }

    @GetMapping("/{roomId}")
    public ResponseEntity<RoomResponse> getRoomById(
            @PathVariable Long hotelId,
            @PathVariable Long roomId) {

        return ResponseEntity.ok(
                roomService.getRoomById(hotelId, roomId)
        );
    }

    @PutMapping("/{roomId}")
    public ResponseEntity<RoomResponse> updateRoom(
            @PathVariable Long hotelId,
            @PathVariable Long roomId,
            @Valid @RequestBody RoomRequest request) {

        return ResponseEntity.ok(
                roomService.updateRoom(hotelId, roomId, request)
        );
    }

    @DeleteMapping("/{roomId}")
    public ResponseEntity<Void> deleteRoom(
            @PathVariable Long hotelId,
            @PathVariable Long roomId) {

        roomService.deleteRoom(hotelId, roomId);

        return ResponseEntity.noContent().build();
    }
}
