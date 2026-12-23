package com.hotel.reservation.dto;

import com.hotel.reservation.enums.RoomType;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RoomResponse {

    private Long id;
    private Long hotelId;
    private String roomNumber;
    private RoomType roomType;
    private Integer floor;
    private Integer capacity;
    private Boolean isAvailable;

}
