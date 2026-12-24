# Roost
React + Vite + TypeScript. Use Node 22.12+ and run `npm ci`, then `npm run dev` in frontend. Open http://localhost:4202. Run `npm run build` and `npm run lint` to verify changes.

Start the reservation backend on port 8081. Vite forwards /v1 to http://localhost:8081. Set ROOST_BACKEND to change the target. When serving the production build, forward /v1 to Spring Boot on the same origin.

## Booking walkthrough

1. In Admin create a hotel and an operational room. Set Rates and Inventory for the same property, room type and dates. Checkout is exclusive. Set the booking limit at or below physical capacity.
2. Search those dates in Explore. Choose a room type and register with a fresh email on the first reservation. Trips shows the ten-minute hold and final server price.
3. Simulate success or failure. A failure or expired hold releases inventory. Cancellation of a confirmed stay simulates a refund. View status reads the reservation and, when its payment ID is known on this browser, the payment.
4. For a confirmed stay including today, open Admin → Front desk. Select the hotel and enter the customer and reservation IDs from Trips. Assign a matching room, check in, then check out. Reopen Trips to see the result.

Only use this locally. Admin is unrestricted and customer IDs simulate identity. The browser remembers the customer ID, payment references and favorites. Reservations and inventory live in MySQL. Old browser-only demo trips are ignored. Photos are illustrative.

## Sample photos from Unsplash
- 0.jpg https://images.unsplash.com/photo-1613490493576-7fde63acd811
- 1.jpg https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8
- 2.jpg https://images.unsplash.com/photo-1566073771259-6a8506099945
- 3.jpg https://images.unsplash.com/photo-1611892440504-42a792e24d32
- 4.jpg https://images.unsplash.com/photo-1564013799919-ab600027ffc6
- 5.jpg https://images.unsplash.com/photo-1540541338287-41700207dee6
- 6.jpg https://images.unsplash.com/photo-1470770841072-f978cf4d019e
- 7.jpg https://images.unsplash.com/photo-1571896349842-33c89424de2d
- 8.jpg https://images.unsplash.com/photo-1618773928121-c32242e63f39
- 9.jpg https://images.unsplash.com/photo-1582719478250-c89cae4dc85b
- 10.jpg https://images.unsplash.com/photo-1566665797739-1674de7a421a
