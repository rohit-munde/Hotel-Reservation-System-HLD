package com.hotel.reservation.controller;

import com.hotel.reservation.dto.Booking.*;
import com.hotel.reservation.service.ReservationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
@RequestMapping("/v1/reservations")
public class ReservationController {
    private final ReservationService service;

    @PostMapping
    public Receipt create(@RequestHeader("X-User-Id") Long userId,
                          @RequestHeader("Idempotency-Key") UUID key, @Valid @RequestBody Stay input) {
        return service.create(userId, key, input);
    }

    @GetMapping
    public List<Receipt> history(@RequestHeader("X-User-Id") Long userId) {
        return service.history(userId);
    }

    @GetMapping("/{id}")
    public Receipt get(@RequestHeader("X-User-Id") Long userId, @PathVariable Long id) {
        return service.get(userId, id);
    }

    @DeleteMapping("/{id}")
    public Receipt cancel(@RequestHeader("X-User-Id") Long userId, @PathVariable Long id) {
        return service.cancel(userId, id);
    }

    @PatchMapping("/{id}/check-in")
    public Receipt checkIn(@RequestHeader("X-User-Id") Long userId, @PathVariable Long id, @RequestParam Long roomId) {
        return service.checkIn(userId, id, roomId);
    }

    @PatchMapping("/{id}/check-out")
    public Receipt checkOut(@RequestHeader("X-User-Id") Long userId, @PathVariable Long id) {
        return service.checkOut(userId, id);
    }
}
