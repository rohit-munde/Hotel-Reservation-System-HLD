package com.hotel.reservation.service;

import com.hotel.reservation.dto.RoomRateRequest;
import com.hotel.reservation.dto.RoomRateResponse;
import com.hotel.reservation.entity.Hotel;
import com.hotel.reservation.entity.RoomRate;
import com.hotel.reservation.enums.RoomType;
import com.hotel.reservation.repository.RoomRateRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class RoomRateService {

    private final HotelService hotelService;
    private final RoomRateRepository repository;

    @Transactional(readOnly = true)
    public List<RoomRateResponse> getRates(Long hotelId, RoomType roomType,
                                           LocalDate startDate, LocalDate endDate) {
        validateRange(startDate, endDate);
        hotelService.getAllHotelById(hotelId);
        return repository.findRates(hotelId, roomType, startDate, endDate)
                .stream().map(this::toResponse).toList();
    }

    @Transactional
    public List<RoomRateResponse> setRates(Long hotelId, RoomRateRequest request) {
        validateRange(request.startDate(), request.endDate());
        Hotel hotel = hotelService.getAllHotelById(hotelId);
        Map<LocalDate, RoomRate> existing = new HashMap<>();
        repository.findRates(hotelId, request.roomType(), request.startDate(), request.endDate())
                .forEach(rate -> existing.put(rate.getDate(), rate));

        // The checkout date is excluded from the nightly rate schedule.
        List<RoomRate> rates = request.startDate().datesUntil(request.endDate())
                .map(date -> {
                    RoomRate rate = existing.get(date);
                    if (rate == null) {
                        rate = new RoomRate();
                        rate.setHotel(hotel);
                        rate.setRoomType(request.roomType());
                        rate.setDate(date);
                    }
                    rate.setPricePerDay(request.pricePerDay());
                    return rate;
                }).toList();

        try {
            return repository.saveAllAndFlush(rates).stream().map(this::toResponse).toList();
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Rate update conflicts with existing data. Reload rates and retry.", ex);
        }
    }

    private void validateRange(LocalDate start, LocalDate end) {
        long nights = ChronoUnit.DAYS.between(start, end);
        if (nights < 1 || nights > 366) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Date range must cover 1 to 366 nights");
        }
    }

    private RoomRateResponse toResponse(RoomRate rate) {
        return new RoomRateResponse(rate.getHotel().getId(), rate.getRoomType(),
                rate.getDate(), rate.getPricePerDay());
    }
}
