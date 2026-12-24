# Local booking demo

Start MySQL and run `./mvnw spring-boot:run`. Base URL is `http://localhost:8081/v1`.
Run `./mvnw test` for isolated H2 tests. No real payments or authentication.
The X-User-Id header simulates a signed-in customer and is caller-controlled.
Keep this demo local. Hotel management routes are unrestricted.

## Postman walkthrough

Replace IDs and dates with your own. Use an existing hotel with an operational AC room
for two guests. Each reservation holds one room. Use the same guest capacity for
all rooms of a given type. The smallest guest limit applies to that pool.
All date ranges exclude the end date.

1. POST /users with `{"name":"Rohit","email":"guest@example.com"}`. Save the returned id.
2. PUT /hotels/1/rates with `{"roomType":"AC","startDate":"2030-01-10","endDate":"2030-01-12","pricePerDay":2500}`.
3. PUT /hotels/1/capacity with `{"roomType":"AC","startDate":"2030-01-10","endDate":"2030-01-12","actualCapacity":1,"maxBookingCount":1}`.
4. GET /hotels/1/capacity?roomType=AC&startDate=2030-01-10&endDate=2030-01-12
5. GET /hotels/1/availability?checkIn=2030-01-10&checkOut=2030-01-12&guests=2 should show a total of 5000.
6. For every reservation and payment request set X-User-Id to the customer id.
   POST /reservations with an additional Idempotency-Key header containing a UUID
   and `{"hotelId":1,"roomType":"AC","checkIn":"2030-01-10","checkOut":"2030-01-12","numberOfGuests":2}`.
   Reuse the UUID only for retries. A hold lasts ten minutes. Cleanup runs every minute.
7. POST /payments with `{"reservationId":1,"success":true}`. Use false to simulate failure and release both nights.
8. GET /payments/1, GET /reservations and GET /reservations/1 show the results.
9. DELETE /reservations/1 cancels and simulates a refund on a confirmed booking.
   Alternatively during the stay use PATCH /reservations/1/check-in?roomId=1 then PATCH /reservations/1/check-out.
   Early checkout keeps the originally purchased nights.

## Stream exercises

1. Race ten distinct requests for one room against MySQL. Verify one hold, nine conflicts
   and one booked unit on each night. Then repeat with identical keys and return the same
   receipt to every retry. Start at ReservationService.create and InventoryService.hold.
   Existing version checks and unique keys are a baseline. Compare fresh-transaction retries
   with locking inventory rows in date order. Test cancellation vs payment and two guests
   trying to check in to the same physical room.
2. Add controlled overbooking in InventoryService.update, remaining and quote. Replace both
   physical caps with a deliberate policy. For 100 rooms and a 10% allowance, accept 110,
   reject 111 and define what happens if all guests arrive.
3. Cache nightly availability by hotel, room type and date in Redis for search. Expire entries
   and invalidate after committed changes. Recheck every night in MySQL when holding rooms.
   Test stale reads and Redis downtime. Compare query count and latency before and after.
