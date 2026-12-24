package com.hotel.reservation.service;

import com.hotel.reservation.dto.Booking.*;
import com.hotel.reservation.entity.*;
import com.hotel.reservation.enums.RoomType;
import com.hotel.reservation.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;
import static org.springframework.http.HttpStatus.*;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class InventoryService {
    private final HotelCapacityRepository inventory;
    private final RoomRateRepository rates;
    private final HotelService hotels;
    private final RoomRepository rooms;

    private List<HotelCapacity> nights(Long id, RoomType type, LocalDate from, LocalDate to) {
        long count = ChronoUnit.DAYS.between(from, to);
        if (count < 1 || count > 366)
            throw new ResponseStatusException(BAD_REQUEST, "Select 1 to 366 nights");
        return inventory.findByHotelIdAndRoomTypeAndDateGreaterThanEqualAndDateLessThanOrderByDate(
                id, type, from, to);
    }

    private Inventory view(HotelCapacity c) {
        return new Inventory(c.getHotel().getId(), c.getRoomType(), c.getDate(),
                c.getActualCapacity(), c.getMaxBookingCount(), c.getRoomBookedCount());
    }

    public List<Inventory> list(Long id, RoomType type, LocalDate from, LocalDate to) {
        hotels.getAllHotelById(id);
        return nights(id, type, from, to).stream().map(this::view).toList();
    }

    @Transactional
    public List<Inventory> update(Long id, CapacityRequest input) {
        Hotel hotel = hotels.getAllHotelById(id);
        // Stream exercise: introduce an explicit overbooking allowance here and in remaining().
        if (input.maxBookingCount().intValue() > input.actualCapacity())
            throw new ResponseStatusException(BAD_REQUEST, "Overbooking is disabled");
        Map<LocalDate, HotelCapacity> existing = new HashMap<>();
        nights(id, input.roomType(), input.startDate(), input.endDate())
                .forEach(c -> existing.put(c.getDate(), c));
        var rows = input.startDate().datesUntil(input.endDate()).map(date -> {
            var c = existing.getOrDefault(date, new HotelCapacity());
            if (input.maxBookingCount() < c.getRoomBookedCount())
                throw new ResponseStatusException(CONFLICT, "Existing bookings exceed the new limit");
            c.setHotel(hotel);
            c.setDate(date);
            c.setRoomType(input.roomType());
            c.setActualCapacity(input.actualCapacity());
            c.setMaxBookingCount(input.maxBookingCount());
            return c;
        }).toList();
        return inventory.saveAll(rows).stream().map(this::view).toList();
    }

    private int remaining(HotelCapacity c) {
        return Math.min(c.getActualCapacity(), c.getMaxBookingCount()) - c.getRoomBookedCount();
    }

    // Cache search results here later. Always recheck the database in hold().
    public List<Offer> search(Long id, LocalDate from, LocalDate to, int guests) {
        hotels.getAllHotelById(id);
        List<Offer> offers = new ArrayList<>();
        for (RoomType type : RoomType.values()) {
            Stay stay = new Stay(id, type, from, to, guests);
            quote(stay, nights(id, type, from, to)).ifPresent(offers::add);
        }
        return offers;
    }

    private Optional<Offer> quote(Stay s, List<HotelCapacity> rows) {
        if (s.checkIn().isBefore(LocalDate.now()) || s.numberOfGuests() < 1)
            throw new ResponseStatusException(BAD_REQUEST, "Check the stay dates and guest count");
        if (rows.size() != ChronoUnit.DAYS.between(s.checkIn(), s.checkOut()))
            return Optional.empty();
        int available = rows.stream().mapToInt(this::remaining).min().orElse(0);
        if (available <= 0) return Optional.empty();
        var physical = rooms.findByHotelId(s.hotelId()).stream()
                .filter(r -> r.getRoomType() == s.roomType() && Boolean.TRUE.equals(r.getIsAvailable())).toList();
        // A room type is one interchangeable pool. Use its smallest guest capacity.
        if (physical.stream().mapToInt(Room::getCapacity).min().orElse(0) < s.numberOfGuests())
            return Optional.empty();
        for (var row : rows) available = Math.min(available, physical.size() - row.getRoomBookedCount());
        if (available <= 0) return Optional.empty();
        var prices = rates.findRates(s.hotelId(), s.roomType(), s.checkIn(), s.checkOut());
        if (prices.size() != rows.size()) return Optional.empty();
        BigDecimal total = prices.stream().map(RoomRate::getPricePerDay).reduce(BigDecimal.ZERO, BigDecimal::add);
        return Optional.of(new Offer(s.roomType(), available, total));
    }

    @Transactional
    public BigDecimal hold(Stay s) {
        var rows = nights(s.hotelId(), s.roomType(), s.checkIn(), s.checkOut());
        var offer = quote(s, rows).orElseThrow(() -> new ResponseStatusException(CONFLICT, "Stay unavailable"));
        rows.forEach(c -> c.setRoomBookedCount(c.getRoomBookedCount() + 1));
        return offer.totalPrice();
    }

    @Transactional
    public void release(Reservation r) {
        var rows = nights(r.getHotel().getId(), r.getRoomType(), r.getCheckIn(), r.getCheckOut());
        if (rows.size() != ChronoUnit.DAYS.between(r.getCheckIn(), r.getCheckOut())
                || rows.stream().anyMatch(c -> c.getRoomBookedCount() < 1))
            throw new ResponseStatusException(CONFLICT, "Inconsistent inventory");
        rows.forEach(c -> c.setRoomBookedCount(c.getRoomBookedCount() - 1));
    }
}
