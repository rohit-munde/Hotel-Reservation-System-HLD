package com.hotel.reservation;

import com.hotel.reservation.controller.HotelController;
import com.hotel.reservation.entity.Hotel;
import com.hotel.reservation.repository.HotelRepository;
import com.hotel.reservation.service.HotelService;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class HotelCreationTest {
    private final HotelRepository repository = mock(HotelRepository.class);
    private final MockMvc mvc = MockMvcBuilders.standaloneSetup(
            new HotelController(new HotelService(repository))).build();

    private static final String REQUEST = """
            {"name":"Taj","address":"Koregaon Park","city":"Pune",
             "region":"Maharashtra","category":"Luxury","rating":4.5}
            """;

    @Test
    void createsHotelWithAllFields() throws Exception {
        when(repository.save(any(Hotel.class))).thenAnswer(call -> {
            Hotel hotel = call.getArgument(0);
            hotel.setId(1L);
            return hotel;
        });
        mvc.perform(post("/v1/hotels").contentType(MediaType.APPLICATION_JSON).content(REQUEST))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(content().json(REQUEST));
    }

    @Test
    void rejectsInvalidRatingBeforeSaving() throws Exception {
        mvc.perform(post("/v1/hotels").contentType(MediaType.APPLICATION_JSON)
                        .content(REQUEST.replace("4.5", "5.5")))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(repository);
    }
}
