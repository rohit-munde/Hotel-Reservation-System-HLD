package com.hotel.reservation.dto;

import com.hotel.reservation.enums.RoomType;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;
import java.time.LocalDate;

public record RoomRateRequest(
        @NotNull RoomType roomType,
        @NotNull LocalDate startDate,
        @NotNull LocalDate endDate,
        @NotNull @Positive @Digits(integer = 8, fraction = 2) BigDecimal pricePerDay
) {}
