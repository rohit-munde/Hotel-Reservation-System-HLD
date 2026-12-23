package com.hotel.reservation.entity;

import com.hotel.reservation.enums.RoomType;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(
        name = "hotel_capacity",
        uniqueConstraints = {
                @UniqueConstraint(
                        columnNames = {"hotel_id", "room_type", "date"}
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class HotelCapacity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "hotel_id", nullable = false)
    private Hotel hotel;

    @Enumerated(EnumType.STRING)
    @Column(name = "room_type", nullable = false)
    private RoomType roomType;

    @Column(name = "date", nullable = false)
    private LocalDate date;

    @Column(name = "actual_capacity", nullable = false)
    private Integer actualCapacity;

    @Column(name = "max_booking_count", nullable = false)
    private Integer maxBookingCount;

    @Column(name = "room_booked_count", nullable = false)
    private Integer roomBookedCount = 0;

    @Version
    private Long version;
}