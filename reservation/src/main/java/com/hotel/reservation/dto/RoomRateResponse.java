package com.hotel.reservation.dto;

import com.hotel.reservation.enums.RoomType;

import java.math.BigDecimal;
import java.time.LocalDate;

public record RoomRateResponse(
        Long hotelId,
        RoomType roomType,
        LocalDate date,
        BigDecimal pricePerDay
) {}
