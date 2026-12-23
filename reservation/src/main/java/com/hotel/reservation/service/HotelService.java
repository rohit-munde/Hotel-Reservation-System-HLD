package com.hotel.reservation.service;

import com.hotel.reservation.dto.HotelRequest;
import com.hotel.reservation.entity.Hotel;
import com.hotel.reservation.repository.HotelRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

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

    @Transactional
    public List<Hotel> getAllHotels(String city) {
        if(city != null && !city.isEmpty()) {
            return hotelRepository.findByCityIgnoreCase(city);
        }
         return hotelRepository.findAll();
    }

    @Transactional
    public Hotel getAllHotelById(Long id) {
        return hotelRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No hotel found with id " + id));
    }

    @Transactional
    public Hotel updateHotel(Long id, HotelRequest hotelRequest) {
        Hotel hotel = getAllHotelById(id);

        hotel.setName(hotelRequest.getName());
        hotel.setAddress(hotelRequest.getAddress());
        hotel.setCity(hotelRequest.getCity());
        hotel.setRegion(hotelRequest.getRegion());
        hotel.setCategory(hotelRequest.getCategory());
        hotel.setRating(hotelRequest.getRating());
        return hotelRepository.save(hotel);
    }

    @Transactional
    public void deleteHotel(Long id) {
        hotelRepository.deleteById(id);
    }
}
