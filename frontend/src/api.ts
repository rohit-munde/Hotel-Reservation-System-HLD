export type Stay = {
  id: number;
  name: string;
  address: string;
  city: string;
  region: string;
  category: string;
  rating: number | null;
};
export const types = ["DELUXE", "NON_DELUXE", "AC", "NON_AC"] as const;
export type Kind = (typeof types)[number];
export type Unit = {
  id: number;
  hotelId: number;
  roomNumber: string;
  roomType: Kind;
  floor: number | null;
  capacity: number;
  isAvailable: boolean;
};
export type Range = { roomType: Kind; startDate: string; endDate: string };
export type Rate = {
  hotelId: number;
  roomType: Kind;
  date: string;
  pricePerDay: number;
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
  type: Kind;
  available: number;
  rate: number;
  total: number;
  photo: number;
};
export type Booking = {
  id: number;
  userId: number;
  hotelId: number;
  roomId: number | null;
  roomType: Kind;
  checkIn: string;
  checkOut: string;
  numberOfGuests: number;
  totalAmount: number;
  status: string;
  expiresAt: string | null;
};
export type Capacity = {
  date: string;
  actualCapacity: number;
  maxBookingCount: number;
  roomBookedCount: number;
};
type Offer = { roomType: Kind; availableCount: number; totalPrice: number };
type Payment = {
  id: number;
  reservationId: number;
  amount: number;
  status: string;
  transactionId: string;
};
export const guest = () => Number(localStorage.getItem("roost.customer"));
const identity = (user = guest()) => ({ "X-User-Id": String(user) });
export const nights = (q: Search) =>
  (Date.parse(q.end) - Date.parse(q.start)) / 86400000;
export function dateAfter(days = 0, from = new Date()) {
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
async function request<T>(
  path: string,
  method = "GET",
  body?: unknown,
  headers: Record<string, string> = {},
): Promise<T> {
  const result = await fetch("/v1" + path, {
    method,
    headers: body
      ? { ...headers, "Content-Type": "application/json" }
      : headers,
    body: JSON.stringify(body),
  }).catch(() => {
    throw Error("Could not reach the hotel service.");
  });
  if (!result.ok) {
    const error = await result.json().catch(() => null);
    throw Error(
      error?.detail ||
        error?.errors?.[0]?.defaultMessage ||
        (result.status === 403
          ? "Customer unavailable. Check the customer ID."
          : result.status === 409 && path === "/users"
            ? "Email already registered. Use a different email."
            : result.status === 409 && path === "/reservations"
              ? "Stay unavailable. Refresh your search."
              : null) ||
        (result.status === 404
          ? "Record not found. Refresh and try again."
          : result.status === 409
            ? "This change conflicts with an existing record."
            : result.status === 400
              ? "Check the fields and date range."
              : method === "DELETE"
                ? "Delete failed. Check for linked records."
                : method === "GET"
                  ? "Could not load data. Check the backend on port 8081."
                  : "Save failed. Check for duplicate room numbers or linked records."),
    );
  }
  return result.status === 204 ? (undefined as T) : result.json();
}
function hotelRequest<T>(path: string, method = "GET", body?: unknown) {
  return request<T>("/hotels" + path, method, body);
}
export const api = {
  hotels: (city = "") =>
    hotelRequest<Stay[]>(city ? "?city=" + encodeURIComponent(city) : ""),
  hotel: (id: number) => hotelRequest<Stay>("/" + id),
  saveHotel: (body: Omit<Stay, "id">, id?: number) =>
    hotelRequest<Stay>(id ? "/" + id : "", id ? "PUT" : "POST", body),
  deleteHotel: (id: number) => hotelRequest<void>("/" + id, "DELETE"),
  rooms: (id: number) => hotelRequest<Unit[]>("/" + id + "/rooms"),
  room: (id: number, r: number) => hotelRequest<Unit>("/" + id + "/rooms/" + r),
  saveRoom: (id: number, body: Omit<Unit, "id" | "hotelId">, r?: number) =>
    hotelRequest<Unit>(
      "/" + id + "/rooms" + (r ? "/" + r : ""),
      r ? "PUT" : "POST",
      body,
    ),
  deleteRoom: (id: number, r: number) =>
    hotelRequest<void>("/" + id + "/rooms/" + r, "DELETE"),
  rates: (id: number, range: Range) =>
    hotelRequest<Rate[]>("/" + id + "/rates?" + new URLSearchParams(range)),
  setRates: (id: number, range: Range, pricePerDay: number) =>
    hotelRequest<Rate[]>("/" + id + "/rates", "PUT", { ...range, pricePerDay }),
  capacity: (id: number, range: Range) =>
    hotelRequest<Capacity[]>(
      "/" + id + "/capacity?" + new URLSearchParams(range),
    ),
  setCapacity: (
    id: number,
    range: Range,
    actualCapacity: number,
    maxBookingCount: number,
  ) =>
    hotelRequest<Capacity[]>("/" + id + "/capacity", "PUT", {
      ...range,
      actualCapacity,
      maxBookingCount,
    }),
  async register(name: string, email: string) {
    const user = await request<{ id: number }>("/users", "POST", {
      name,
      email,
    });
    localStorage.setItem("roost.customer", String(user.id));
  },
  reservations: () =>
    request<Booking[]>("/reservations", "GET", undefined, identity()),
  detail: (id: number, user = guest()) =>
    request<Booking>("/reservations/" + id, "GET", undefined, identity(user)),
  cancel: (id: string) =>
    request<Booking>("/reservations/" + id, "DELETE", undefined, identity()),
  reserve: (q: Search, room: Room, key: string) =>
    request<Booking>(
      "/reservations",
      "POST",
      {
        hotelId: room.hotelId,
        roomType: room.type,
        checkIn: q.start,
        checkOut: q.end,
        numberOfGuests: q.guests,
      },
      { ...identity(), "Idempotency-Key": key },
    ),
  async pay(reservationId: number, success: boolean) {
    const p = await request<Payment>(
      "/payments",
      "POST",
      { reservationId, success },
      identity(),
    );
    localStorage.setItem("roost.payment." + reservationId, String(p.id));
    return p;
  },
  payment: (id: number) =>
    request<Payment>("/payments/" + id, "GET", undefined, identity()),
  move: (b: Booking, room?: number) =>
    request<Booking>(
      "/reservations/" +
        b.id +
        (room ? "/check-in?roomId=" + room : "/check-out"),
      "PATCH",
      undefined,
      identity(b.userId),
    ),
};
export async function quotes(h: Stay, q: Search): Promise<Room[]> {
  const params = new URLSearchParams({
    checkIn: q.start,
    checkOut: q.end,
    guests: String(q.guests),
  });
  const offers = await hotelRequest<Offer[]>(
    "/" + h.id + "/availability?" + params,
  );
  return offers.map((o) => ({
    id: h.id + "-" + o.roomType,
    hotelId: h.id,
    type: o.roomType,
    available: o.availableCount,
    rate: o.totalPrice / nights(q),
    total: o.totalPrice,
    photo: h.id % 11,
  }));
}
