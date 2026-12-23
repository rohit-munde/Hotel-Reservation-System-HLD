package com.hotel.reservation.entity;

import com.hotel.reservation.enums.RoomType;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "rooms",
        uniqueConstraints = {
                @UniqueConstraint(
                        columnNames = {"hotel_id", "room_number"}
                )
        })
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Room {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "hotel_id", nullable = false)
    private Hotel hotel;

    @Column(name = "room_number", nullable = false)
    private String roomNumber;

    @Enumerated(EnumType.STRING)
    @Column(name = "room_type", nullable = false)
    private RoomType roomType;

    private Integer floor;

    @Column(nullable = false)
    private Integer capacity;

    @Column(name = "is_available", nullable = false)
    private Boolean isAvailable;

}
