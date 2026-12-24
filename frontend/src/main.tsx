import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  House,
  Heart,
  Search,
  Star,
  MapPin,
  CalendarDays,
  Users,
  Mountain,
  Waves,
  Trees,
  Building2,
  Palmtree,
  LayoutGrid,
  X,
  CheckCircle2,
  ArrowUpDown,
  BriefcaseBusiness,
  Compass,
  Settings2,
} from "lucide-react";
import {
  api,
  guest,
  quotes,
  dateAfter,
  nights,
  type Booking,
  type Stay,
  type Room,
} from "./api";
import "@fontsource-variable/geist";
import "./style.css";
import Admin from "./Admin";
const categories = {
  "All stays": LayoutGrid,
  Beachfront: Palmtree,
  Mountains: Mountain,
  Villas: House,
  Lakeside: Waves,
  "City stays": Building2,
  Resorts: Trees,
};
const initial = {
  where: "",
  start: dateAfter(1),
  end: dateAfter(3),
  guests: 2,
};
const money = (n: number) =>
  "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
const day = (s: string) =>
  new Date(s + "T12:00").toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
  });
const tabs = {
  Explore: Compass,
  Saved: Heart,
  Trips: BriefcaseBusiness,
  Admin: Settings2,
};
function App() {
  const [tab, go] = useState("Explore"),
    [cat, choose] = useState("All stays"),
    [sort, order] = useState("Recommended");
  const [draft, edit] = useState(initial),
    [q, set] = useState(initial);
  const [hotels, list] = useState<Stay[]>([]),
    [rooms, inventory] = useState<Room[]>([]),
    [trips, history] = useState<Booking[]>([]);
  const [saved, save] = useState<number[]>(() =>
    JSON.parse(localStorage.getItem("roost.liveLikes") || "[]"),
  );
  const [focus, open] = useState<Stay>(),
    [selected, pick] = useState<Room>(),
    [cancelId, ask] = useState(""),
    [notice, say] = useState(""),
    [err, fail] = useState(""),
    [busy, wait] = useState(false);
  const attempt = useRef({ room: "", key: "" });
  const modal = useRef<HTMLDialogElement>(null);
  const [version, refresh] = useState(0),
    [loading, load] = useState(true);
  useEffect(() => {
    let active = true;
    if (tab === "Admin") return;
    load(true);
    inventory([]);
    list([]);
    history([]);
    async function fetchStays() {
      const all = await api.hotels();
      if (!active) return;
      if (tab === "Trips") {
        list(all);
        const bookings = guest() ? await api.reservations() : [];
        if (active) history(bookings);
        return;
      }
      const city = all.find(
        (h) => h.city.toLowerCase() === q.where.trim().toLowerCase(),
      )?.city;
      const rows = city ? await api.hotels(city) : all;
      if (!active) return;
      list(rows);

      const result = await Promise.allSettled(rows.map((h) => quotes(h, q)));
      if (!active) return;
      inventory(
        result.flatMap((r) => (r.status === "fulfilled" ? r.value : [])),
      );
      if (result.some((r) => r.status === "rejected"))
        fail("Some rooms or rates could not be loaded. Please try again.");
    }
    fetchStays()
      .catch((e) => {
        if (active) fail(e.message);
      })
      .finally(() => {
        if (active) load(false);
      });
    return () => {
      active = false;
    };
  }, [q, version, tab]);
  useEffect(() => {
    if (tab !== "Trips" || busy || cancelId) return;
    const pending = trips.flatMap((b) =>
      b.status === "PENDING" && b.expiresAt ? [Date.parse(b.expiresAt)] : [],
    );
    if (!pending.length) return;
    const delay = Math.min(...pending) - Date.now();
    const timer = setTimeout(
      () => refresh((v) => v + 1),
      delay > 0 ? delay + 100 : 15000,
    );
    return () => clearTimeout(timer);
  }, [tab, trips, busy, cancelId]);
  useEffect(() => {
    if (focus || cancelId) modal.current?.showModal();
    else modal.current?.close();
  }, [focus, cancelId]);
  function close() {
    open(undefined);
    ask("");
    pick(undefined);
    fail("");
  }
  function navigate(t: string) {
    go(t);
    say("");
    fail("");
    choose("All stays");
    edit(initial);
    set(initial);
    refresh((x) => x + 1);
  }
  async function confirm(data?: FormData) {
    if (busy) return;
    wait(true);
    fail("");
    try {
      if (cancelId) await api.cancel(cancelId);
      else if (selected && data) {
        if (!guest())
          await api.register(
            String(data.get("name")).trim(),
            String(data.get("email")).trim(),
          );
        if (attempt.current.room !== selected.id)
          attempt.current = { room: selected.id, key: crypto.randomUUID() };
        await api.reserve(q, selected, attempt.current.key);
      } else return;
      close();
      navigate("Trips");
      say(
        cancelId
          ? "Reservation cancelled."
          : "Room held. Review the final price and simulate payment below.",
      );
      window.scrollTo(0, 0);
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  async function tripAction(id: number, success?: boolean) {
    wait(true);
    fail("");
    say("");
    try {
      if (success !== undefined) await api.pay(id, success);
      const b = await api.detail(id);
      const paymentId = Number(localStorage.getItem("roost.payment." + id));
      const payment = paymentId ? await api.payment(paymentId) : null;
      say(
        "Reservation #" +
          id +
          " · " +
          b.status +
          (payment
            ? " · Payment #" +
              payment.id +
              " " +
              payment.status +
              " · " +
              money(payment.amount)
            : ""),
      );
    } catch (e) {
      fail((e as Error).message);
    } finally {
      refresh((v) => v + 1);
      wait(false);
      window.scrollTo(0, 0);
    }
  }
  function like(id: number) {
    const next = saved.includes(id)
      ? saved.filter((x) => x !== id)
      : [...saved, id];
    localStorage.setItem("roost.liveLikes", JSON.stringify(next));
    save(next);
  }
  const options = (h: Stay) =>
    rooms.filter((r) => r.hotelId === h.id).sort((a, b) => a.rate - b.rate);
  const items = hotels.filter(
    (h) =>
      (tab !== "Saved" || saved.includes(h.id)) &&
      (cat === "All stays" || cat === h.category) &&
      [h.city, h.region, h.name, h.city + ", " + h.region].some((t) =>
        t.toLowerCase().includes(q.where.trim().toLowerCase()),
      ),
  );
  if (sort === "Lowest price")
    items.sort(
      (a, b) =>
        (options(a)[0]?.rate ?? Infinity) - (options(b)[0]?.rate ?? Infinity),
    );
  if (sort === "Top rated")
    items.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
  return (
    <>
      <header>
        <div className="wrap bar">
          <button className="brand" onClick={() => navigate("Explore")}>
            <House size={31} strokeWidth={2.7} />
            roost
          </button>
          <nav>
            {Object.entries(tabs).map(([t, I]) => (
              <button
                key={t}
                className={tab === t ? "on" : ""}
                onClick={() => navigate(t)}
              >
                <I size={18} />
                {t}
              </button>
            ))}
          </nav>
          <div className="profile">
            {tab === "Admin"
              ? "Local admin"
              : guest()
                ? "Customer #" + guest()
                : "Guest"}{" "}
            <b>RM</b>
          </div>
        </div>
      </header>
      {tab === "Admin" ? (
        <Admin />
      ) : (
        <main className="wrap">
          {tab !== "Trips" && (
            <>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (nights(draft) > 366) {
                    fail("Search up to 366 nights.");
                    return;
                  }
                  load(true);
                  set({ ...draft });
                  choose("All stays");
                  fail("");
                }}
              >
                <label>
                  <MapPin />
                  Where
                  <input
                    list="places"
                    value={draft.where}
                    placeholder="Search destinations"
                    onChange={(e) => edit({ ...draft, where: e.target.value })}
                  />
                </label>
                <datalist id="places">
                  {Array.from(
                    new Set(hotels.flatMap((h) => [h.city, h.region])),
                  ).map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </datalist>
                <label>
                  <CalendarDays />
                  Check in
                  <input
                    type="date"
                    required
                    min={dateAfter()}
                    value={draft.start}
                    onChange={(e) => {
                      const start = e.target.value;
                      edit({
                        ...draft,
                        start,
                        end:
                          start && start >= draft.end
                            ? dateAfter(1, new Date(start + "T12:00"))
                            : draft.end,
                      });
                    }}
                  />
                </label>
                <label>
                  <CalendarDays />
                  Check out
                  <input
                    type="date"
                    required
                    min={
                      draft.start
                        ? dateAfter(1, new Date(draft.start + "T12:00"))
                        : dateAfter(1)
                    }
                    value={draft.end}
                    onChange={(e) => edit({ ...draft, end: e.target.value })}
                  />
                </label>
                <label>
                  <Users />
                  Who
                  <select
                    value={draft.guests}
                    onChange={(e) =>
                      edit({ ...draft, guests: +e.target.value })
                    }
                  >
                    {[1, 2, 3, 4].map((g) => (
                      <option key={g} value={g}>
                        {g} guest{g > 1 ? "s" : ""}
                      </option>
                    ))}
                  </select>
                </label>
                <button className="primary">
                  <Search size={19} />
                  Search
                </button>
              </form>
              <div className="cats">
                {Object.entries({
                  ...Object.fromEntries(
                    hotels.map((h) => [h.category, Building2]),
                  ),
                  ...categories,
                })
                  .filter(
                    ([k]) =>
                      k === "All stays" || hotels.some((h) => h.category === k),
                  )
                  .sort(([a], [b]) =>
                    a === "All stays" ? -1 : b === "All stays" ? 1 : 0,
                  )
                  .map(([k, I]) => (
                    <button
                      key={k}
                      className={cat === k ? "chosen" : ""}
                      onClick={() => choose(k)}
                    >
                      <I size={18} />
                      {k}
                    </button>
                  ))}
              </div>
            </>
          )}
          <div className="title">
            <h1>
              {tab === "Trips"
                ? "My trips"
                : tab === "Saved"
                  ? "Saved stays"
                  : q.where.trim()
                    ? "Stays in " + q.where
                    : cat === "All stays"
                      ? "Explore stays"
                      : cat}
            </h1>
            {tab !== "Trips" && (
              <label className="sort">
                <ArrowUpDown size={16} />
                <select
                  aria-label="Sort stays"
                  value={sort}
                  onChange={(e) => order(e.target.value)}
                >
                  {["Recommended", "Lowest price", "Top rated"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            )}
          </div>
          {notice && (
            <p className="success" role="status">
              <CheckCircle2 />
              {notice}
            </p>
          )}
          {err && !focus && !cancelId && <p role="alert">{err}</p>}
          {loading ? (
            <p>Finding stays…</p>
          ) : tab === "Trips" ? (
            trips.length ? (
              trips.map((b) => {
                const h = hotels.find((h) => h.id === b.hotelId);
                const expired =
                  b.status === "PENDING" &&
                  b.expiresAt &&
                  Date.parse(b.expiresAt) <= new Date().getTime();
                return (
                  <article key={b.id}>
                    <img src={"/" + (b.hotelId % 11) + ".jpg"} alt="" />
                    <div>
                      <small>
                        {expired ? "Hold expired" : b.status} · Reservation #
                        {b.id} · Customer #{b.userId}
                      </small>
                      <h3>
                        {h?.name ?? "Hotel #" + b.hotelId} · {b.roomType}
                      </h3>
                      {b.checkIn} → {b.checkOut} · {b.numberOfGuests} guest
                      {b.numberOfGuests > 1 ? "s" : ""}
                      <p>{money(b.totalAmount)} total</p>
                    </div>
                    <div className="tripActions">
                      {!expired && b.status === "PENDING" && b.expiresAt && (
                        <>
                          <small>
                            Hold until{" "}
                            {new Date(b.expiresAt).toLocaleTimeString()}
                          </small>
                          <button
                            disabled={busy}
                            className="primary"
                            onClick={() => tripAction(b.id, true)}
                          >
                            Simulate payment
                          </button>
                          <button
                            disabled={busy}
                            className="outline"
                            onClick={() => tripAction(b.id, false)}
                          >
                            Simulate failure
                          </button>
                        </>
                      )}
                      <button
                        disabled={busy}
                        className="outline"
                        onClick={() => tripAction(b.id)}
                      >
                        View status
                      </button>
                      {!expired &&
                        ["PENDING", "CONFIRMED"].includes(b.status) && (
                          <button
                            disabled={busy}
                            className="outline"
                            onClick={() => ask(String(b.id))}
                          >
                            Cancel reservation
                          </button>
                        )}
                    </div>
                  </article>
                );
              })
            ) : (
              <p>
                No trips yet.{" "}
                <button className="outline" onClick={() => navigate("Explore")}>
                  Explore stays
                </button>
              </p>
            )
          ) : items.length ? (
            <div className="grid">
              {items.map((h) => {
                const room = options(h)[0],
                  liked = saved.includes(h.id);
                return (
                  <section key={h.id}>
                    <button
                      className="card"
                      disabled={busy}
                      onClick={async () => {
                        fail("");
                        wait(true);
                        try {
                          attempt.current = { room: "", key: "" };
                          open(await api.hotel(h.id));
                          pick(room);
                        } catch (e) {
                          fail((e as Error).message);
                        } finally {
                          wait(false);
                        }
                      }}
                    >
                      <img src={"/" + (h.id % 11) + ".jpg"} alt="" />
                      {h.rating != null && h.rating >= 4.95 && (
                        <span className="badge">Guest favourite</span>
                      )}
                      <strong>
                        {h.name}
                        <span>
                          <Star size={14} fill="currentColor" />{" "}
                          {h.rating?.toFixed(2) ?? "New"}
                        </span>
                      </strong>
                      <p>
                        {h.city}, {h.region}
                      </p>
                      {room ? (
                        <div>
                          <b>{money(room.rate)}</b> avg / night{" "}
                          <small>· {money(room.total)} total</small>
                        </div>
                      ) : (
                        "No availability for these dates"
                      )}
                    </button>
                    <button
                      className="heart"
                      aria-label={"Save " + h.name}
                      aria-pressed={liked}
                      onClick={() => like(h.id)}
                    >
                      <Heart fill={liked ? "#ed3657" : "#0005"} color="white" />
                    </button>
                  </section>
                );
              })}
            </div>
          ) : (
            <div className="empty">
              {tab === "Saved" && !saved.length
                ? "Tap a heart to save a stay."
                : "No matching stays. Try another destination or date."}
              <button className="outline" onClick={() => navigate("Explore")}>
                Show all stays
              </button>
            </div>
          )}
        </main>
      )}
      <dialog
        ref={modal}
        onCancel={(e) => (busy ? e.preventDefault() : close())}
        aria-label="Reservation"
      >
        <button
          aria-label="Close"
          disabled={busy}
          className="close"
          onClick={close}
        >
          <X size={20} />
        </button>
        {focus && (
          <>
            <img
              src={"/" + (selected?.photo ?? focus.id % 11) + ".jpg"}
              alt="Room preview"
            />
            <div className="body">
              <h2>{focus.name}</h2>
              <p>
                {focus.address}, {focus.city} · {day(q.start)} – {day(q.end)} ·{" "}
                {q.guests} guest
                {q.guests > 1 ? "s" : ""}
              </p>
              <h3>
                {selected
                  ? "Choose your room"
                  : "No availability for these dates"}
              </h3>
              {options(focus).map((r) => (
                <button
                  key={r.id}
                  className={"room " + (selected?.id === r.id ? "active" : "")}
                  onClick={() => pick(r)}
                >
                  <b>{r.type}</b> · {r.available} available
                  <b>{money(r.rate)} avg / night</b>
                </button>
              ))}
              {selected && (
                <>
                  <div className="title">
                    {money(selected.rate)} × {nights(q)} night
                    {nights(q) > 1 ? "s" : ""}
                    <b>{money(selected.total)} total</b>
                  </div>
                  <form
                    className="hold"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void confirm(new FormData(e.currentTarget));
                    }}
                  >
                    {!guest() && (
                      <>
                        <label>
                          Full name
                          <input
                            name="name"
                            required
                            maxLength={255}
                            autoComplete="name"
                          />
                        </label>
                        <label>
                          Email
                          <input
                            type="email"
                            name="email"
                            required
                            maxLength={255}
                            autoComplete="email"
                          />
                        </label>
                      </>
                    )}
                    <button className="primary" disabled={busy}>
                      Reserve room
                    </button>
                    <small>
                      10-minute hold · Simulate payment in Trips. No real
                      charge.
                    </small>
                  </form>
                </>
              )}
            </div>
          </>
        )}
        {cancelId && (
          <div className="body">
            <h2>Cancel this stay?</h2>
            <p>This releases the room and refunds any simulated payment.</p>
            <button
              className="primary"
              disabled={busy}
              onClick={() => confirm()}
            >
              Yes, cancel reservation
            </button>
            <button className="outline" onClick={close}>
              Keep my stay
            </button>
          </div>
        )}
        {err && <p role="alert">{err}</p>}
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
