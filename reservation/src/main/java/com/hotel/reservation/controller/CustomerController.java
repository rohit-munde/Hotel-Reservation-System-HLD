package com.hotel.reservation.controller;

import com.hotel.reservation.dto.Booking.Customer;
import com.hotel.reservation.entity.User;
import com.hotel.reservation.enums.Role;
import com.hotel.reservation.repository.UserRepository;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
public class CustomerController {
    private final UserRepository users;

    @PostMapping("/v1/users")
    public User create(@Valid @RequestBody Customer input) {
        return users.save(new User(null, input.name(), input.email(), Role.CUSTOMER));
    }
}
