package com.hotel.reservation.controller;

import com.hotel.reservation.dto.Booking.*;
import com.hotel.reservation.service.InventoryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import com.hotel.reservation.enums.RoomType;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/v1/hotels/{hotelId}")
public class InventoryController {
    private final InventoryService service;

    @PutMapping("/capacity")
    public List<Inventory> update(@PathVariable Long hotelId, @Valid @RequestBody CapacityRequest input) {
        return service.update(hotelId, input);
    }

    @GetMapping("/capacity")
    public List<Inventory> list(@PathVariable Long hotelId, @RequestParam RoomType roomType,
                                @RequestParam LocalDate startDate, @RequestParam LocalDate endDate) {
        return service.list(hotelId, roomType, startDate, endDate);
    }

    @GetMapping("/availability")
    public List<Offer> search(@PathVariable Long hotelId, @RequestParam LocalDate checkIn,
                              @RequestParam LocalDate checkOut, @RequestParam(defaultValue="1") int guests) {
        return service.search(hotelId, checkIn, checkOut, guests);
    }
}
