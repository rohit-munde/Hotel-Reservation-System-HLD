package com.hotel.reservation.controller;

import com.hotel.reservation.dto.Booking.*;
import com.hotel.reservation.service.PaymentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;


@RestController
@RequiredArgsConstructor
@RequestMapping("/v1/payments")
public class PaymentController {
    private final PaymentService service;

    @PostMapping
    public PaymentResult simulate(@RequestHeader("X-User-Id") Long userId, @Valid @RequestBody Charge input) {
        return service.simulate(userId, input);
    }

    @GetMapping("/{id}")
    public PaymentResult get(@RequestHeader("X-User-Id") Long userId, @PathVariable Long id) {
        return service.get(userId, id);
    }
}
