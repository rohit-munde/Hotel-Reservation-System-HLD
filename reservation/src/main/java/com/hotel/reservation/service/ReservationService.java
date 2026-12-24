package com.hotel.reservation.service;

import com.hotel.reservation.dto.Booking.*;
import com.hotel.reservation.entity.*;
import com.hotel.reservation.enums.*;
import com.hotel.reservation.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.*;
import java.util.*;
import static com.hotel.reservation.enums.ReservationStatus.*;
import static org.springframework.http.HttpStatus.*;

@Service
@RequiredArgsConstructor
@Transactional
public class ReservationService {
    private final UserRepository users;
    private final ReservationRepository reservations;
    private final PaymentRepository payments;
    private final RoomRepository rooms;
    private final HotelService hotels;
    private final InventoryService inventory;

    private User customer(Long id) {
        return users.findById(id).filter(u -> u.getRole() == Role.CUSTOMER)
                .orElseThrow(() -> new ResponseStatusException(FORBIDDEN, "Customer required"));
    }

    private Receipt view(Reservation r) {
        return new Receipt(r.getId(), r.getUser().getId(), r.getHotel().getId(), r.getRoomType(),
                r.getRoom() == null ? null : r.getRoom().getId(), r.getCheckIn(), r.getCheckOut(),
                r.getNumberOfGuests(), r.getTotalAmount(), r.getStatus(), r.getExpiresAt());
    }

    public Receipt create(Long userId, UUID key, Stay input) {
        User user = customer(userId);
        String requestKey = userId + ":" + key;
        var previous = reservations.findByRequestKey(requestKey);
        if (previous.isPresent()) {
            Reservation old = previous.get();
            if (!input.equals(new Stay(old.getHotel().getId(), old.getRoomType(), old.getCheckIn(),
                    old.getCheckOut(), old.getNumberOfGuests())))
                throw new ResponseStatusException(CONFLICT, "Key already used for another stay");
            return view(old);
        }
        Reservation r = new Reservation();
        r.setUser(user);
        r.setHotel(hotels.getAllHotelById(input.hotelId()));
        r.setRequestKey(requestKey);
        r.setRoomType(input.roomType());
        r.setCheckIn(input.checkIn());
        r.setCheckOut(input.checkOut());
        r.setNumberOfGuests(input.numberOfGuests());
        r.setTotalAmount(inventory.hold(input));
        r.setExpiresAt(Instant.now().plusSeconds(600));
        return view(reservations.save(r));
    }

    Reservation owned(Long userId, Long id) {
        customer(userId);
        return reservations.findById(id).filter(r -> r.getUser().getId().equals(userId))
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND));
    }

    public List<Receipt> history(Long userId) {
        customer(userId);
        return reservations.findByUserIdOrderByIdDesc(userId).stream().map(this::view).toList();
    }

    public Receipt get(Long userId, Long id) {
        return view(owned(userId, id));
    }

    void release(Reservation r, ReservationStatus status) {
        inventory.release(r);
        r.setStatus(status);
        r.setExpiresAt(null);
    }

    public Receipt cancel(Long userId, Long id) {
        Reservation r = owned(userId, id);
        if (r.getStatus() == CANCELLED || r.getStatus() == EXPIRED) return view(r);
        if (r.getStatus() != PENDING && r.getStatus() != CONFIRMED)
            throw new ResponseStatusException(CONFLICT, "Stay already started");
        payments.findByReservationId(id).filter(p -> p.getStatus() == PaymentStatus.SUCCESS)
                .ifPresent(p -> p.setStatus(PaymentStatus.REFUNDED));
        release(r, CANCELLED);
        return view(r);
    }

    @Scheduled(fixedDelay = 60000)
    public void expire() {
        reservations.findByStatusAndExpiresAtBefore(PENDING, Instant.now())
                .forEach(r -> release(r, EXPIRED));
    }

    public Receipt checkIn(Long userId, Long id, Long roomId) {
        Reservation r = owned(userId, id);
        LocalDate today = LocalDate.now();
        if (r.getStatus() != CONFIRMED || today.isBefore(r.getCheckIn()) || !today.isBefore(r.getCheckOut()))
            throw new ResponseStatusException(CONFLICT, "Outside confirmed stay");
        Room room = rooms.findById(roomId).orElseThrow(() -> new ResponseStatusException(NOT_FOUND));
        if (!room.getHotel().getId().equals(r.getHotel().getId()) || room.getRoomType() != r.getRoomType()
                || !Boolean.TRUE.equals(room.getIsAvailable()) || room.getCapacity() < r.getNumberOfGuests()
                || reservations.existsByRoomIdAndStatus(roomId, CHECKED_IN))
            throw new ResponseStatusException(CONFLICT, "Room unavailable");
        r.setRoom(room);
        r.setStatus(CHECKED_IN);
        return view(r);
    }

    public Receipt checkOut(Long userId, Long id) {
        Reservation r = owned(userId, id);
        if (r.getStatus() != CHECKED_IN) throw new ResponseStatusException(CONFLICT);
        r.setStatus(CHECKED_OUT);
        return view(r);
    }
}
