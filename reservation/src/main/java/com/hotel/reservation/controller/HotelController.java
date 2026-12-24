package com.hotel.reservation.controller;

import com.hotel.reservation.dto.HotelRequest;
import com.hotel.reservation.entity.Hotel;
import com.hotel.reservation.service.HotelService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/v1/hotels")
@RequiredArgsConstructor
public class HotelController {

    private final HotelService hotelService;

    //createHotel -> postmapping
    @PostMapping
    public ResponseEntity<Hotel> createHotel(@Valid @RequestBody HotelRequest hotelRequest) {
        return ResponseEntity.status(HttpStatus.CREATED).body(hotelService.createHotel(hotelRequest));
    }


    //getAllHotels -> GetMapping
    @GetMapping
    public ResponseEntity<List<Hotel>> getAllHotels(@RequestParam(required = false) String city) {
        return ResponseEntity.ok(hotelService.getAllHotels(city));

    }

    //getHotelById -> Get
    @GetMapping("/{id}")
    public ResponseEntity<Hotel> getHotelById(@PathVariable Long id) {
        return ResponseEntity.ok(hotelService.getAllHotelById(id));

    }

    //UpdateHotel -> put
    @PutMapping("/{id}")
    public ResponseEntity<Hotel> updateHotel(@PathVariable Long id, @Valid @RequestBody HotelRequest hotelRequest) {
        return ResponseEntity.ok(hotelService.updateHotel(id, hotelRequest));
    }

    //deleteHotel -> delete
    @DeleteMapping("/{id}")
    public ResponseEntity<Hotel> deleteHotel(@PathVariable Long id) {
        hotelService.deleteHotel(id);

        return ResponseEntity.noContent().build();
    }


}
