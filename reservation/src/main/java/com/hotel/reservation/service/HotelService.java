package com.hotel.reservation.service;

import com.hotel.reservation.dto.HotelRequest;
import com.hotel.reservation.entity.Hotel;
import com.hotel.reservation.repository.HotelRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class HotelService {

    private final HotelRepository hotelRepository;

    @Transactional
    public Hotel createHotel(HotelRequest hotelRequest) {
        Hotel hotel = new Hotel();
        hotel.setName(hotelRequest.getName());
        hotel.setAddress(hotelRequest.getAddress());
        hotel.setCity(hotelRequest.getCity());
        hotel.setRegion(hotelRequest.getRegion());
        hotel.setCategory(hotelRequest.getCategory());
        hotel.setRating(hotelRequest.getRating());

        return hotelRepository.save(hotel);
    }
}
