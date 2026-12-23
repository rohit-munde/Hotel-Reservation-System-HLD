package com.hotel.reservation.controller;

import com.hotel.reservation.dto.RoomRateRequest;
import com.hotel.reservation.dto.RoomRateResponse;
import com.hotel.reservation.enums.RoomType;
import com.hotel.reservation.service.RoomRateService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/v1/hotels/{hotelId}/rates")
@RequiredArgsConstructor
public class RoomRateController {

    private final RoomRateService roomRateService;

    @PutMapping
    public List<RoomRateResponse> setRates(@PathVariable Long hotelId,
                                           @Valid @RequestBody RoomRateRequest request) {
        return roomRateService.setRates(hotelId, request);
    }

    @GetMapping
    public List<RoomRateResponse> getRates(@PathVariable Long hotelId,
                                           @RequestParam RoomType roomType,
                                           @RequestParam LocalDate startDate,
                                           @RequestParam LocalDate endDate) {
        return roomRateService.getRates(hotelId, roomType, startDate, endDate);
    }
}
