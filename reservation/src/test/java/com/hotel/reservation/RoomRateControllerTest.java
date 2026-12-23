package com.hotel.reservation;

import com.hotel.reservation.controller.RoomRateController;
import com.hotel.reservation.entity.Hotel;
import com.hotel.reservation.entity.RoomRate;
import com.hotel.reservation.enums.RoomType;
import com.hotel.reservation.repository.RoomRateRepository;
import com.hotel.reservation.service.HotelService;
import com.hotel.reservation.service.RoomRateService;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.test.web.servlet.setup.MockMvcBuilders.standaloneSetup;

class RoomRateControllerTest {
    private static final String URL = "/v1/hotels/1/rates";
    private static final String BODY = """
            {"roomType":"DELUXE","startDate":"2026-12-23","endDate":"2026-12-25","pricePerDay":5000}
            """;
    private final HotelService hotels = mock(HotelService.class);
    private final RoomRateRepository rates = mock(RoomRateRepository.class);
    private final MockMvc mvc = standaloneSetup(new RoomRateController(
            new RoomRateService(hotels, rates))).build();
    private final LocalDate start = LocalDate.parse("2026-12-23");

    @Test
    void updatesExistingNightAndCreatesMissingNight() throws Exception {
        Hotel hotel = new Hotel();
        hotel.setId(1L);
        when(hotels.getAllHotelById(1L)).thenReturn(hotel);
        RoomRate existing = new RoomRate(7L, hotel, RoomType.DELUXE, start, BigDecimal.TEN);
        when(rates.findRates(1L, RoomType.DELUXE, start, start.plusDays(2))).thenReturn(List.of(existing));
        when(rates.saveAllAndFlush(anyList())).thenAnswer(call -> call.getArgument(0));
        mvc.perform(put(URL).contentType("application/json").content(BODY))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].pricePerDay").value(5000))
                .andExpect(jsonPath("$[1].date").value("2026-12-24"))
                .andExpect(jsonPath("$[1].hotelId").value(1));
        verify(rates).saveAllAndFlush(argThat(rows -> rows.iterator().next() == existing));
    }

    @Test
    void readsOnlyRequestedRangeAndCategory() throws Exception {
        mvc.perform(get(URL).param("roomType", "AC").param("startDate", "2026-12-23")
                        .param("endDate", "2026-12-25"))
                .andExpect(status().isOk()).andExpect(content().json("[]"));
        verify(rates).findRates(1L, RoomType.AC, start, start.plusDays(2));
    }

    @Test
    void rejectsInvalidPricesAndDates() throws Exception {
        for (String invalid : List.of(BODY.replace("5000","0"), BODY.replace("5000","1.234"),
                BODY.replace("12-25","12-23"), BODY.replace("2026-12-25","2028-12-25"))) {
            mvc.perform(put(URL).contentType("application/json").content(invalid))
                    .andExpect(status().isBadRequest());
        }
        verifyNoInteractions(rates);
    }

    @Test
    void rejectsMissingHotel() throws Exception {
        when(hotels.getAllHotelById(1L)).thenThrow(new ResponseStatusException(HttpStatus.NOT_FOUND));
        mvc.perform(put(URL).contentType("application/json").content(BODY)).andExpect(status().isNotFound());
        verifyNoInteractions(rates);
    }
}
