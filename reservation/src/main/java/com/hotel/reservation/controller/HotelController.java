package com.hotel.reservation.controller;

import com.hotel.reservation.dto.HotelRequest;
import com.hotel.reservation.entity.Hotel;
import com.hotel.reservation.service.HotelService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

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

    //getHotelById -> Get

    //UpdateHotel -> put

    //deleteHotel -> delete


}
