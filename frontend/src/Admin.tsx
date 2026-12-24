import { Inventory, Desk } from "./Operations";
import { useEffect, useState } from "react";
import {
  Building2,
  BedDouble,
  CalendarDays,
  Plus,
  Pencil,
  Trash2,
} from "lucide-react";
import {
  api,
  dateAfter,
  types,
  type Stay,
  type Unit,
  type Rate,
  type Range,
  type Kind,
} from "./api";
const tabs = {
  Hotels: Building2,
  Rooms: BedDouble,
  Rates: CalendarDays,
  Inventory: BedDouble,
  "Front desk": Building2,
};
type Page = keyof typeof tabs;
const value = (data: FormData, name: string) =>
  String(data.get(name) ?? "").trim();
function fields(h?: Stay) {
  return (
    <>
      {(["name", "address", "city", "region", "category"] as const).map((k) => (
        <label key={k}>
          {k[0].toUpperCase() + k.slice(1)}
          <input
            name={k}
            required
            pattern=".*\S.*"
            maxLength={255}
            defaultValue={h?.[k]}
          />
        </label>
      ))}
      <label>
        Rating (optional)
        <input
          name="rating"
          type="number"
          min="0"
          max="5"
          step=".01"
          defaultValue={h?.rating ?? ""}
        />
      </label>
    </>
  );
}
function unitFields(u?: Unit) {
  return (
    <>
      <label>
        Room number
        <input
          name="number"
          required
          pattern=".*\S.*"
          maxLength={255}
          defaultValue={u?.roomNumber}
        />
      </label>
      <label>
        Room type
        <select name="type" defaultValue={u?.roomType}>
          {types.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <label>
        Floor
        <input name="floor" type="number" defaultValue={u?.floor ?? ""} />
      </label>
      <label>
        Guest capacity
        <input
          name="capacity"
          type="number"
          min="1"
          required
          defaultValue={u?.capacity ?? 2}
        />
      </label>
      <label>
        Status
        <select
          name="status"
          defaultValue={u?.isAvailable === false ? "off" : "on"}
        >
          <option value="on">Operational</option>
          <option value="off">Out of service</option>
        </select>
      </label>
    </>
  );
}
export default function Admin() {
  const [page, setPage] = useState<Page>("Hotels");
  const [hotels, setHotels] = useState<Stay[]>([]),
    [id, select] = useState(0);
  const [rooms, setRooms] = useState<Unit[]>([]),
    [rates, setRates] = useState<Rate[]>([]);
  const [editing, edit] = useState<Stay | Unit | null | undefined>();
  const [message, notify] = useState(""),
    [error, fail] = useState(""),
    [busy, wait] = useState(true);
  const [range, change] = useState<Range>({
    roomType: "DELUXE",
    startDate: dateAfter(1),
    endDate: dateAfter(3),
  });
  const [price, amount] = useState("");
  const hotel = hotels.find((h) => h.id === id);
  function reset() {
    edit(undefined);
    fail("");
    notify("");
    amount("");
    setRooms([]);
    setRates([]);
  }
  async function run(task: () => Promise<void>) {
    wait(true);
    fail("");
    notify("");
    try {
      await task();
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  async function reload(preferred = 0) {
    const rows = await api.hotels();
    setHotels(rows);
    select(rows.find((h) => h.id === preferred)?.id ?? rows[0]?.id ?? 0);
  }
  useEffect(() => {
    void run(() => reload());
  }, []);
  function switchPage(p: Page, next = id) {
    reset();
    setPage(p);
    select(next);
    if (p === "Rooms" && next)
      void run(async () => setRooms(await api.rooms(next)));
  }
  function remove(row: Stay | Unit) {
    const isRoom = "roomNumber" in row;
    if (
      !window.confirm(
        "Delete " +
          (isRoom ? "room " + row.roomNumber : row.name) +
          "? This cannot be undone.",
      )
    )
      return;
    void run(async () => {
      if (isRoom) {
        await api.deleteRoom(id, row.id);
        setRooms(rooms.filter((r) => r.id !== row.id));
      } else {
        await api.deleteHotel(row.id);
        await reload(id);
      }
      notify(isRoom ? "Room deleted." : "Hotel deleted.");
    });
  }
  async function save(data: FormData) {
    if (page === "Hotels") {
      const h = await api.saveHotel(
        {
          name: value(data, "name"),
          address: value(data, "address"),
          city: value(data, "city"),
          region: value(data, "region"),
          category: value(data, "category"),
          rating: value(data, "rating") ? Number(data.get("rating")) : null,
        },
        editing?.id,
      );
      edit(undefined);
      await reload(h.id);
      notify("Hotel saved.");
    } else {
      await api.saveRoom(
        id,
        {
          roomNumber: value(data, "number"),
          roomType: value(data, "type") as Kind,
          capacity: Number(data.get("capacity")),
          floor: value(data, "floor") ? Number(data.get("floor")) : null,
          isAvailable: data.get("status") === "on",
        },
        editing?.id,
      );
      edit(undefined);
      setRooms(await api.rooms(id));
      notify("Room saved.");
    }
  }
  function actions(row: Stay | Unit) {
    const unit = "roomNumber" in row;
    return (
      <div className="actions">
        <button
          className="outline"
          onClick={() =>
            run(async () =>
              edit(unit ? await api.room(id, row.id) : await api.hotel(row.id)),
            )
          }
        >
          <Pencil size={15} />
          Edit
        </button>
        <button
          className="danger"
          aria-label={"Delete " + (unit ? row.roomNumber : row.name)}
          onClick={() => remove(row)}
        >
          <Trash2 size={18} />
        </button>
      </div>
    );
  }
  function update(next: Partial<Range>) {
    change({ ...range, ...next });
    setRates([]);
    fail("");
    notify("");
  }
  return (
    <main className="wrap admin">
      <div className="title">
        <div>
          <h1>Property management</h1>
          <p>Local admin · Access is unrestricted in this demo</p>
        </div>
      </div>
      <fieldset disabled={busy}>
        <div className="cats">
          {(Object.keys(tabs) as Page[]).map((k) => {
            const Icon = tabs[k];
            return (
              <button
                key={k}
                className={k === page ? "chosen" : ""}
                onClick={() => switchPage(k)}
              >
                <Icon size={17} />
                {k}
              </button>
            );
          })}
        </div>
        {page !== "Hotels" && hotel && (
          <label className="property">
            Property
            <select
              value={id}
              onChange={(e) => switchPage(page, +e.target.value)}
            >
              {hotels.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name} · {h.city} (#{h.id})
                </option>
              ))}
            </select>
          </label>
        )}
        {error && (
          <p role="alert">
            {error}{" "}
            <button
              onClick={() =>
                page === "Hotels" ? run(() => reload(id)) : switchPage(page)
              }
            >
              Refresh
            </button>
          </p>
        )}
        {busy && <p role="status">Working…</p>}
        {message && (
          <p className="success" role="status">
            {message}
          </p>
        )}
        {page !== "Hotels" && !hotel ? (
          <button className="outline" onClick={() => switchPage("Hotels")}>
            Add a hotel first
          </button>
        ) : page === "Inventory" ? (
          <Inventory key={id} id={id} run={run} />
        ) : page === "Front desk" ? (
          <Desk key={id} id={id} run={run} />
        ) : page === "Rates" ? (
          <>
            <h2>Nightly rates</h2>
            <p>
              Set a price for each night up to, but excluding, checkout.
              Existing prices in this range will be replaced.
            </p>
            <form
              key={id}
              onSubmit={(e) => {
                e.preventDefault();
                const saveRates =
                  (e.nativeEvent as SubmitEvent).submitter?.getAttribute(
                    "value",
                  ) === "save";
                void run(async () => {
                  if (
                    !range.startDate ||
                    !range.endDate ||
                    range.endDate <= range.startDate
                  )
                    throw Error("Select a valid date range.");
                  if (saveRates && !(Number(price) > 0))
                    throw Error("Enter a positive nightly rate.");
                  if (
                    saveRates &&
                    !window.confirm(
                      "Set " +
                        range.roomType +
                        " to ₹" +
                        price +
                        " per night at " +
                        hotel?.name +
                        " from " +
                        range.startDate +
                        " until checkout on " +
                        range.endDate +
                        "?",
                    )
                  )
                    return;
                  const rows = saveRates
                    ? await api.setRates(id, range, Number(price))
                    : await api.rates(id, range);
                  setRates(rows);
                  notify(
                    saveRates
                      ? "Nightly rates saved."
                      : rows.length
                        ? rows.length + " nightly rates found."
                        : "No rates set for this range.",
                  );
                });
              }}
            >
              <label>
                Room type
                <select
                  value={range.roomType}
                  onChange={(e) => update({ roomType: e.target.value as Kind })}
                >
                  {types.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label>
                From
                <input
                  required
                  type="date"
                  value={range.startDate}
                  onChange={(e) => update({ startDate: e.target.value })}
                />
              </label>
              <label>
                Checkout
                <input
                  required
                  type="date"
                  value={range.endDate}
                  onChange={(e) => update({ endDate: e.target.value })}
                />
              </label>
              <label>
                Nightly rate (₹)
                <input
                  type="number"
                  min=".01"
                  max="99999999.99"
                  step=".01"
                  value={price}
                  onChange={(e) => amount(e.target.value)}
                />
              </label>
              <div className="actions">
                <button className="outline" value="view">
                  View rates
                </button>
                <button className="primary" value="save">
                  Save rates
                </button>
              </div>
            </form>
            {rates.map((r) => (
              <div key={r.date} className="entry">
                <strong>{r.date}</strong>
                {r.roomType}
                <b>₹{r.pricePerDay.toLocaleString("en-IN")}</b>
              </div>
            ))}
          </>
        ) : editing !== undefined ? (
          <>
            <h2>
              {editing ? "Edit" : "Add"} {page === "Hotels" ? "hotel" : "room"}
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                void run(() => save(data));
              }}
            >
              {page === "Hotels"
                ? fields((editing as Stay) || undefined)
                : unitFields((editing as Unit) || undefined)}
              <div className="actions">
                <button className="primary">
                  Save {page === "Hotels" ? "hotel" : "room"}
                </button>
                <button className="outline" type="button" onClick={reset}>
                  Cancel
                </button>
              </div>
            </form>
          </>
        ) : (
          <>
            <div className="title">
              <h2>
                {page} ({page === "Hotels" ? hotels.length : rooms.length})
              </h2>
              <button
                className="primary"
                onClick={() => {
                  reset();
                  edit(null);
                }}
              >
                <Plus size={17} />
                Add {page === "Hotels" ? "hotel" : "room"}
              </button>
            </div>
            {page === "Hotels"
              ? hotels.map((h) => (
                  <div className="entry" key={h.id}>
                    <div>
                      <strong>{h.name}</strong>
                      <p>
                        {h.address}, {h.city} · {h.category}
                      </p>
                    </div>
                    <div className="actions">
                      <button onClick={() => switchPage("Rooms", h.id)}>
                        Rooms
                      </button>
                      <button onClick={() => switchPage("Rates", h.id)}>
                        Rates
                      </button>
                      {actions(h)}
                    </div>
                  </div>
                ))
              : rooms.map((r) => (
                  <div className="entry" key={r.id}>
                    <div>
                      <strong>
                        Room {r.roomNumber} · {r.roomType}
                      </strong>
                      <p>
                        Floor {r.floor ?? "—"} · Sleeps {r.capacity} ·{" "}
                        {r.isAvailable ? "Operational" : "Out of service"}
                      </p>
                    </div>
                    {actions(r)}
                  </div>
                ))}
          </>
        )}
      </fieldset>
    </main>
  );
}
