import { useState } from "react";
import {
  api,
  types,
  dateAfter,
  type Booking,
  type Unit,
  type Kind,
  type Capacity,
} from "./api";

type Props = { id: number; run: (task: () => Promise<void>) => Promise<void> };
export function Inventory({ id, run }: Props) {
  const [rows, show] = useState<Capacity[]>([]);
  return (
    <>
      <h2>Room inventory</h2>
      <p>
        Set capacity and a booking limit for each night before checkout. Add
        available rooms and rates for the same dates. The limit cannot exceed
        capacity.
      </p>
      <form
        onChange={() => show([])}
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const save =
            (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") ===
            "save";
          const range = {
            roomType: data.get("kind") as Kind,
            startDate: String(data.get("start")),
            endDate: String(data.get("end")),
          };
          void run(async () => {
            if (range.startDate >= range.endDate)
              throw Error("Checkout must follow the start date.");
            const capacity = Number(data.get("capacity")),
              limit = Number(data.get("limit"));
            if (
              save &&
              (!data.get("capacity") || !data.get("limit") || limit > capacity)
            )
              throw Error(
                "Enter capacity and a booking limit no greater than capacity.",
              );
            const result = save
              ? await api.setCapacity(id, range, capacity, limit)
              : await api.capacity(id, range);
            show(result);
            if (!result.length)
              throw Error("No inventory configured for this range.");
          });
        }}
      >
        <label>
          Room type
          <select name="kind">
            {types.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          From
          <input
            name="start"
            required
            type="date"
            defaultValue={dateAfter(1)}
          />
        </label>
        <label>
          Checkout
          <input name="end" required type="date" defaultValue={dateAfter(3)} />
        </label>
        <label>
          Physical rooms
          <input type="number" min="0" name="capacity" />
        </label>
        <label>
          Booking limit
          <input type="number" min="0" name="limit" />
        </label>
        <div className="actions">
          <button className="outline">View inventory</button>
          <button value="save" className="primary">
            Save inventory
          </button>
        </div>
      </form>
      {rows.map((r) => (
        <div className="entry" key={r.date}>
          <strong>{r.date}</strong>
          Capacity {r.actualCapacity} · Limit {r.maxBookingCount}
          <b>{r.roomBookedCount} booked</b>
        </div>
      ))}
    </>
  );
}

export function Desk({ id, run }: Props) {
  const [stay, set] = useState<Booking>();
  const [rooms, list] = useState<Unit[]>([]);
  return (
    <>
      <h2>Front desk</h2>
      <p>Use the customer and reservation numbers shown in Trips.</p>
      <form
        onChange={() => set(undefined)}
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          set(undefined);
          void run(async () => {
            const b = await api.detail(
              Number(data.get("booking")),
              Number(data.get("customer")),
            );
            if (b.hotelId !== id)
              throw Error("Select the property for this reservation.");
            list(
              (await api.rooms(id)).filter(
                (r) =>
                  r.isAvailable &&
                  r.roomType === b.roomType &&
                  r.capacity >= b.numberOfGuests,
              ),
            );
            set(b);
          });
        }}
      >
        <label>
          Customer ID
          <input name="customer" type="number" min="1" required />
        </label>
        <label>
          Reservation ID
          <input name="booking" type="number" min="1" required />
        </label>
        <div className="actions">
          <button className="primary">Find reservation</button>
        </div>
      </form>
      {stay && (
        <>
          <h3>
            #{stay.id} · {stay.status}
          </h3>
          <p>
            {stay.checkIn} → {stay.checkOut} · {stay.roomType} ·{" "}
            {stay.numberOfGuests} guests
          </p>
          {stay.status === "CONFIRMED" &&
            (stay.checkIn > dateAfter() || stay.checkOut <= dateAfter() ? (
              <p>Check-in is available during the stay.</p>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const room = Number(
                    new FormData(e.currentTarget).get("room"),
                  );
                  void run(async () => set(await api.move(stay, room)));
                }}
              >
                <label>
                  Assign room
                  <select required name="room">
                    <option value="">Select room</option>
                    {rooms.map((r) => (
                      <option value={r.id} key={r.id}>
                        {r.roomNumber}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="actions">
                  <button className="primary">Check in</button>
                </div>
              </form>
            ))}
          {stay.status === "CHECKED_IN" && (
            <button
              className="primary"
              onClick={() => run(async () => set(await api.move(stay)))}
            >
              Check out
            </button>
          )}
        </>
      )}
    </>
  );
}
