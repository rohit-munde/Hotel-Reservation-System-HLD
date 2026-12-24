package com.hotel.reservation;

import com.hotel.reservation.entity.*;
import com.hotel.reservation.enums.*;
import com.hotel.reservation.repository.*;
import com.hotel.reservation.service.ReservationService;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.*;
import org.springframework.web.context.WebApplicationContext;
import java.time.*;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.test.web.servlet.setup.MockMvcBuilders.webAppContextSetup;

@SpringBootTest
class BookingFlowTest {
    @Autowired WebApplicationContext context;
    @Autowired HotelRepository hotels;
    @Autowired RoomRepository rooms;
    @Autowired UserRepository users;
    @Autowired ReservationRepository reservations;
    @Autowired ReservationService service;
    MockMvc mvc;
    Long user, room;
    String path, stay, search;
    LocalDate today = LocalDate.now();

    @BeforeEach
    void setup() throws Exception {
        mvc = webAppContextSetup(context).build();
        Hotel h = hotels.save(new Hotel(null, "Demo", "Street", "Pune", "MH", "Test", null));
        room = rooms.save(new Room(null, h, "101", RoomType.AC, 1, 2, true)).getId();
        user = users.save(new User(null, "Guest", UUID.randomUUID()+"@test.com", Role.CUSTOMER)).getId();
        path = "/v1/hotels/" + h.getId();
        search = path + "/availability?checkIn=" + today + "&checkOut=" + today.plusDays(2);
        String range = """
                {"roomType":"AC","startDate":"%s","endDate":"%s",
                """.formatted(today, today.plusDays(2));
        mvc.perform(put(path+"/capacity").contentType("application/json")
                .content(range + "\"actualCapacity\":1,\"maxBookingCount\":1}")).andExpect(status().isOk());
        mvc.perform(put(path+"/rates").contentType("application/json")
                .content(range + "\"pricePerDay\":125}")).andExpect(status().isOk());
        stay = """
                {"hotelId":%d,"roomType":"AC","numberOfGuests":2,"checkIn":"%s","checkOut":"%s"}
                """.formatted(h.getId(), today, today.plusDays(2));
    }

    ResultActions book(UUID key) throws Exception {
        return mvc.perform(post("/v1/reservations").header("X-User-Id", user)
                .header("Idempotency-Key", key.toString()).contentType("application/json").content(stay));
    }

    Long hold() throws Exception {
        UUID key = UUID.randomUUID();
        book(key).andExpect(status().isOk()).andExpect(jsonPath("$.totalAmount").value(250.0));
        Long id = reservations.findByRequestKey(user + ":" + key).orElseThrow().getId();
        book(key).andExpect(jsonPath("$.id").value(id.intValue()));
        book(UUID.randomUUID()).andExpect(status().isConflict());
        return id;
    }

    void pay(Long id, boolean success) throws Exception {
        mvc.perform(post("/v1/payments").header("X-User-Id", user).contentType("application/json")
                .content("{\"reservationId\":"+id+",\"success\":"+success+"}"))
                .andExpect(jsonPath("$.status").value(success ? "SUCCESS" : "FAILED"));
    }

    @Test
    void confirmedStay() throws Exception {
        Long id = hold();
        pay(id, true);
        pay(id, true);
        mvc.perform(patch("/v1/reservations/"+id+"/check-in?roomId="+room).header("X-User-Id", user))
                .andExpect(jsonPath("$.status").value("CHECKED_IN"));
        mvc.perform(patch("/v1/reservations/"+id+"/check-out").header("X-User-Id", user))
                .andExpect(jsonPath("$.status").value("CHECKED_OUT"));
    }

    @Test
    void failedPaymentAndExpiryReleaseBothNights() throws Exception {
        pay(hold(), false);
        Reservation r = reservations.findById(hold()).orElseThrow();
        r.setExpiresAt(Instant.now().minusSeconds(1));
        reservations.save(r);
        service.expire();
        mvc.perform(get(search)).andExpect(jsonPath("$[0].availableCount").value(1));
    }

    @Test
    void cancellationRefundsOnce(@Autowired PaymentRepository payments) throws Exception {
        Long id = hold();
        pay(id, true);
        for (int i=0; i<2; i++)
            mvc.perform(delete("/v1/reservations/"+id).header("X-User-Id", user))
                    .andExpect(jsonPath("$.status").value("CANCELLED"));
        Assertions.assertEquals(PaymentStatus.REFUNDED, payments.findByReservationId(id).orElseThrow().getStatus());
        mvc.perform(get(search)).andExpect(jsonPath("$[0].availableCount").value(1));
    }
}
