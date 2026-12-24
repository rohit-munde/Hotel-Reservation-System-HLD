package com.hotel.reservation.service;

import com.hotel.reservation.dto.Booking.*;
import com.hotel.reservation.entity.Payment;
import com.hotel.reservation.enums.*;
import com.hotel.reservation.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.UUID;
import static org.springframework.http.HttpStatus.*;

@Service
@RequiredArgsConstructor
@Transactional
public class PaymentService {
    private final PaymentRepository payments;
    private final ReservationService reservations;

    private PaymentResult view(Payment p) {
        return new PaymentResult(p.getId(), p.getReservation().getId(), p.getAmount(),
                p.getStatus(), p.getTransactionId());
    }

    public PaymentResult get(Long userId, Long id) {
        Payment p = payments.findById(id).orElseThrow(() -> new ResponseStatusException(NOT_FOUND));
        reservations.owned(userId, p.getReservation().getId());
        return view(p);
    }

    public PaymentResult simulate(Long userId, Charge input) {
        var r = reservations.owned(userId, input.reservationId());
        var existing = payments.findByReservationId(r.getId());
        if (existing.isPresent()) return view(existing.get());
        if (r.getStatus() != ReservationStatus.PENDING || r.getExpiresAt() == null
                || !Instant.now().isBefore(r.getExpiresAt()))
            throw new ResponseStatusException(CONFLICT, "No active hold");
        Payment p = new Payment();
        p.setReservation(r);
        p.setAmount(r.getTotalAmount());
        p.setTransactionId("demo-" + UUID.randomUUID());
        if (input.success()) {
            p.setStatus(PaymentStatus.SUCCESS);
            r.setStatus(ReservationStatus.CONFIRMED);
            r.setExpiresAt(null);
        } else {
            p.setStatus(PaymentStatus.FAILED);
            reservations.release(r, ReservationStatus.CANCELLED);
        }
        return view(payments.save(p));
    }
}
