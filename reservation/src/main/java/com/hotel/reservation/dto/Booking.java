package com.hotel.reservation.dto;

import com.hotel.reservation.enums.*;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.*;

public interface Booking {
    record Customer(@NotBlank @Size(max=255) String name,
                    @NotBlank @Email @Size(max=255) String email) {}

    record CapacityRequest(@NotNull RoomType roomType, @NotNull LocalDate startDate,
                           @NotNull LocalDate endDate, @NotNull @PositiveOrZero Integer actualCapacity,
                           @NotNull @PositiveOrZero Integer maxBookingCount) {}

    record Inventory(Long hotelId, RoomType roomType, LocalDate date,
                     int actualCapacity, int maxBookingCount, int roomBookedCount) {}

    record Offer(RoomType roomType, int availableCount, BigDecimal totalPrice) {}

    record Stay(@NotNull Long hotelId, @NotNull RoomType roomType, @NotNull LocalDate checkIn,
                @NotNull LocalDate checkOut, @Positive int numberOfGuests) {}

    record Receipt(Long id, Long userId, Long hotelId, RoomType roomType, Long roomId,
                   LocalDate checkIn, LocalDate checkOut, int numberOfGuests,
                   BigDecimal totalAmount, ReservationStatus status, Instant expiresAt) {}

    record Charge(@NotNull Long reservationId, @NotNull Boolean success) {}

    record PaymentResult(Long id, Long reservationId, BigDecimal amount,
                         PaymentStatus status, String transactionId) {}
}
