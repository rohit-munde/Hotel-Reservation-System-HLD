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
} from "lucide-react";
import {
  api,
  dateAfter,
  nights,
  type Booking,
  type Stay,
  type Room,
} from "./api";
import "@fontsource-variable/geist";
import "./style.css";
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
const money = (n: number) => "₹" + n.toLocaleString("en-IN");
const day = (s: string) =>
  new Date(s + "T12:00").toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
  });
const tabs = { Explore: Compass, Saved: Heart, Trips: BriefcaseBusiness };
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
    JSON.parse(localStorage.getItem("roost.likes") || "[]"),
  );
  const [focus, open] = useState<Stay>(),
    [selected, pick] = useState<Room>(),
    [cancelId, ask] = useState(""),
    [notice, say] = useState(""),
    [err, fail] = useState(""),
    [busy, wait] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const [version, refresh] = useState(0),
    [loading, load] = useState(true);
  useEffect(() => {
    let active = true;
    Promise.all([api.hotels(), api.availability(q), api.reservations()])
      .then(([h, r, b]) => {
        if (active) {
          list(h);
          inventory(r);
          history(b);
        }
      })
      .catch((e) => {
        if (active) fail(e.message);
      })
      .finally(() => {
        if (active) load(false);
      });
    return () => {
      active = false;
    };
  }, [q, version]);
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
  async function confirm() {
    if (busy) return;
    wait(true);
    fail("");
    try {
      if (cancelId) await api.cancel(cancelId);
      else if (selected) await api.reserve(q, selected.id);
      else return;
      close();
      navigate("Trips");
      say(cancelId ? "Reservation cancelled." : "Booking confirmed!");
      window.scrollTo(0, 0);
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  function like(id: number) {
    const next = saved.includes(id)
      ? saved.filter((x) => x !== id)
      : [...saved, id];
    localStorage.setItem("roost.likes", JSON.stringify(next));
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
      ) &&
      (tab === "Saved" || options(h).length),
  );
  if (sort === "Lowest price")
    items.sort(
      (a, b) =>
        (options(a)[0]?.rate ?? Infinity) - (options(b)[0]?.rate ?? Infinity),
    );
  if (sort === "Top rated") items.sort((a, b) => b.rating - a.rating);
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
            Demo guest <b>RM</b>
          </div>
        </div>
      </header>
      <main className="wrap">
        {tab !== "Trips" && (
          <>
            <form
              onSubmit={(e) => {
                e.preventDefault();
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
                  onChange={(e) => edit({ ...draft, guests: +e.target.value })}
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
              {Object.entries(categories).map(([k, I]) => (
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
                    ? "Popular stays in India"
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
              const h = hotels.find((h) => h.id === b.room.hotelId);
              return (
                <article key={b.id}>
                  <img src={"/" + b.room.hotelId + ".jpg"} alt="" />
                  <div>
                    <small>
                      {b.cancelled ? "Cancelled" : "Confirmed"} · #
                      {b.id.slice(0, 8)}
                    </small>
                    <h3>
                      {h?.name} · {b.room.type}
                    </h3>
                    {b.start} → {b.end} · {b.guests} guest
                    {b.guests > 1 ? "s" : ""}
                    <p>{money(b.total)} total</p>
                  </div>
                  {!b.cancelled && (
                    <button className="outline" onClick={() => ask(b.id)}>
                      Cancel reservation
                    </button>
                  )}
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
                    onClick={() => {
                      fail("");
                      open(h);
                      pick(room);
                    }}
                  >
                    <img src={"/" + h.id + ".jpg"} alt="" />
                    {h.rating >= 4.95 && (
                      <span className="badge">Guest favourite</span>
                    )}
                    <strong>
                      {h.name}
                      <span>
                        <Star size={14} fill="currentColor" />{" "}
                        {h.rating.toFixed(2)}
                      </span>
                    </strong>
                    <p>
                      {h.city}, {h.region}
                    </p>
                    {room ? (
                      <div>
                        <b>{money(room.rate)}</b> / night{" "}
                        <small>· {money(room.rate * nights(q))} total</small>
                      </div>
                    ) : (
                      "Sold out for these dates"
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
      <dialog ref={modal} onCancel={close} aria-label="Reservation">
        <button aria-label="Close" className="close" onClick={close}>
          <X size={20} />
        </button>
        {focus && (
          <>
            <img
              src={"/" + (selected?.photo ?? focus.id) + ".jpg"}
              alt="Room preview"
            />
            <div className="body">
              <h2>{focus.name}</h2>
              <p>
                {focus.city} · {day(q.start)} – {day(q.end)} · {q.guests} guest
                {q.guests > 1 ? "s" : ""}
              </p>
              <h3>
                {selected ? "Choose your room" : "Sold out for these dates"}
              </h3>
              {options(focus).map((r) => (
                <button
                  key={r.id}
                  className={"room " + (selected?.id === r.id ? "active" : "")}
                  onClick={() => pick(r)}
                >
                  <b>{r.type}</b> · Sleeps {r.capacity}
                  <b>{money(r.rate)} / night</b>
                </button>
              ))}
              {selected && (
                <>
                  <div className="title">
                    {money(selected.rate)} × {nights(q)} night
                    {nights(q) > 1 ? "s" : ""}
                    <b>{money(selected.rate * nights(q))} total</b>
                  </div>
                  <button className="primary" disabled={busy} onClick={confirm}>
                    Confirm reservation
                  </button>
                  <small>Demo booking · No payment will be taken</small>
                </>
              )}
            </div>
          </>
        )}
        {cancelId && (
          <div className="body">
            <h2>Cancel this stay?</h2>
            <p>This will release the room for these dates.</p>
            <button className="primary" disabled={busy} onClick={confirm}>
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
