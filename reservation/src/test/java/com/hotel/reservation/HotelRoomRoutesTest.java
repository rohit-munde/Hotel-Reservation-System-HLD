package com.hotel.reservation;

import com.hotel.reservation.controller.HotelController;
import com.hotel.reservation.controller.RoomsController;
import com.hotel.reservation.service.HotelService;
import com.hotel.reservation.service.RoomService;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.setup.MockMvcBuilders.standaloneSetup;

class HotelRoomRoutesTest {
    private final HotelService hotels = mock(HotelService.class);
    private final RoomService rooms = mock(RoomService.class);
    private final MockMvc mvc = standaloneSetup(
            new HotelController(hotels), new RoomsController(rooms)).build();

    @Test
    void hotelUpdateBindsHotelId() throws Exception {
        mvc.perform(put("/v1/hotels/7").contentType(MediaType.APPLICATION_JSON).content("""
                {"name":"Taj","address":"Koregaon Park","city":"Pune",
                 "region":"Maharashtra","category":"Luxury","rating":4.5}
                """)).andExpect(status().isOk());
        verify(hotels).updateHotel(eq(7L), any());
    }

    @Test
    void roomRoutesPassBothIdentifiersToService() throws Exception {
        String path = "/v1/hotels/7/rooms";
        String body = """
                {"roomNumber":"101","roomType":"DELUXE","floor":1,"capacity":2,"isAvailable":true}
                """;
        mvc.perform(post(path).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated());
        mvc.perform(get(path)).andExpect(status().isOk());
        mvc.perform(get(path + "/11")).andExpect(status().isOk());
        mvc.perform(put(path + "/11").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk());
        mvc.perform(delete(path + "/11")).andExpect(status().isNoContent());

        verify(rooms).createRoom(eq(7L), any());
        verify(rooms).getAllRooms(7L);
        verify(rooms).getRoomById(7L, 11L);
        verify(rooms).updateRoom(eq(7L), eq(11L), any());
        verify(rooms).deleteRoom(7L, 11L);
    }
}
