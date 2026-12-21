export type Stay = {
  id: number;
  name: string;
  city: string;
  region: string;
  category: string;
  rate: number;
  rating: number;
};
export type Search = {
  where: string;
  start: string;
  end: string;
  guests: number;
};
export type Room = {
  id: string;
  hotelId: number;
  type: string;
  capacity: number;
  rate: number;
  photo: number;
};
export type Booking = Search & {
  id: string;
  room: Room;
  total: number;
  cancelled: boolean;
};
export const nights = (q: Search) =>
  (Date.parse(q.end) - Date.parse(q.start)) / 86400000;
export function dateAfter(days = 0, from = new Date()) {
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
export interface HotelApi {
  hotels(): Promise<Stay[]>;
  availability(q: Search): Promise<Room[]>;
  reservations(): Promise<Booking[]>;
  reserve(q: Search, roomId: string): Promise<Booking>;
  cancel(id: string): Promise<void>;
}
const data: [number, string, string, string, string, number, number][] = [
  [0, "Casa Sol", "Anjuna", "Goa", "Villas", 6400, 4.96],
  [
    1,
    "Pinewood Hideaway",
    "Manali",
    "Himachal Pradesh",
    "Mountains",
    3850,
    4.91,
  ],
  [5, "The Palm Retreat", "Candolim", "Goa", "Beachfront", 5200, 4.88],
  [3, "The Amber House", "Jaipur", "Rajasthan", "City stays", 4350, 4.93],
  [6, "Lakeview Lodge", "Nainital", "Uttarakhand", "Lakeside", 3200, 4.85],
  [4, "Olive Grove Villa", "Lonavala", "Maharashtra", "Villas", 7100, 4.98],
  [7, "Sundown Resort", "Kovalam", "Kerala", "Beachfront", 5400, 4.89],
  [2, "The Fern Estate", "Coorg", "Karnataka", "Resorts", 4700, 4.94],
];
const hotels = data.map(([id, name, city, region, category, rate, rating]) => ({
  id,
  name,
  city,
  region,
  category,
  rate,
  rating,
}));
const rooms = hotels.flatMap((h) =>
  ["Standard", "Deluxe", "Suite"].map((type, i) => ({
    id: h.id + "-" + i,
    hotelId: h.id,
    type,
    capacity: i + 2,
    photo: [10, 8, 9][i],
    rate: h.rate + 1500 * i,
  })),
);
const key = "roost.bookings.v1";
const read = (): Booking[] => JSON.parse(localStorage.getItem(key) ?? "[]");
const write = (rows: Booking[]) =>
  localStorage.setItem(key, JSON.stringify(rows));
function available(q: Search) {
  const rows = read();
  return rooms.filter(
    (r) =>
      r.capacity >= q.guests &&
      !rows.some(
        (b) =>
          !b.cancelled &&
          b.room.id === r.id &&
          b.start < q.end &&
          q.start < b.end,
      ),
  );
}
// Replace this adapter with HTTP calls when the Spring Boot API is ready.
export const api: HotelApi = {
  async hotels() {
    return hotels;
  },
  async availability(q) {
    return available(q);
  },
  async reservations() {
    return read();
  },
  async reserve(q, roomId) {
    if (!(nights(q) > 0) || q.start < dateAfter() || q.guests < 1)
      throw Error("Check your dates and guest count.");
    const room = available(q).find((r) => r.id === roomId);
    if (!room)
      throw Error("That room is no longer available. Please search again.");
    const booking = {
      ...q,
      id: crypto.randomUUID(),
      room,
      total: nights(q) * room.rate,
      cancelled: false,
    };
    write([booking, ...read()]);
    return booking;
  },
  async cancel(id) {
    write(read().map((b) => (b.id === id ? { ...b, cancelled: true } : b)));
  },
};
