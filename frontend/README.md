# Roost
React + Vite + TypeScript. Use Node 22.12+ and run `npm ci`, then `npm run dev` in frontend. Open http://localhost:4202. Run `npm run build` and `npm run lint` to verify changes.

Replace the exported api object in src/api.ts with your HTTP adapter implementing HotelApi. Dates are local calendar dates (YYYY-MM-DD). Check-out is exclusive. Prices are in whole INR. There is one room per type per hotel. Reserved rooms disappear for overlapping dates and return on cancellation. This demo assumes a single guest account. It stores reservations and saved hotels in browser localStorage. The backend must validate prices, identities and availability atomically before confirming a booking. No payment gateway or authentication is connected.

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
