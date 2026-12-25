import json
import math
import os
import re
import sqlite3
from datetime import date, datetime, timedelta
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse


BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BASE_DIR / "frontend"
DATASET_JS = FRONTEND_DIR / "dataset.js"
DB_PATH = BASE_DIR / "backend" / "dev_darshan.db"
PORT = int(os.environ.get("PORT", "8000"))


def db_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with db_conn() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS sessions (
              id TEXT PRIMARY KEY,
              role TEXT,
              user TEXT,
              action TEXT,
              ts TEXT
            );

            CREATE TABLE IF NOT EXISTS bookings (
              id TEXT PRIMARY KEY,
              temple TEXT,
              role TEXT,
              user TEXT,
              name TEXT,
              date TEXT,
              slot TEXT,
              token TEXT,
              queue_position INTEGER,
              estimated_wait INTEGER,
              queue_status TEXT,
              tickets INTEGER,
              mobile TEXT,
              email TEXT,
              address TEXT,
              special_requirements TEXT,
              created_at TEXT
            );

            CREATE TABLE IF NOT EXISTS complaints (
              id TEXT PRIMARY KEY,
              temple TEXT,
              role TEXT,
              user TEXT,
              name TEXT,
              mobile TEXT,
              type TEXT,
              details TEXT,
              incident_date TEXT,
              created_at TEXT
            );

            CREATE TABLE IF NOT EXISTS missing_persons (
              id TEXT PRIMARY KEY,
              temple TEXT,
              status TEXT,
              name TEXT,
              age INTEGER,
              gender TEXT,
              parent_name TEXT,
              relation TEXT,
              contact TEXT,
              last_seen TEXT,
              details TEXT,
              photo TEXT,
              reported_on TEXT,
              reported_by TEXT
            );
            """
        )
        booking_cols = {r["name"] for r in conn.execute("PRAGMA table_info(bookings)")}
        migrations = {
            "slot": "ALTER TABLE bookings ADD COLUMN slot TEXT",
            "token": "ALTER TABLE bookings ADD COLUMN token TEXT",
            "queue_position": "ALTER TABLE bookings ADD COLUMN queue_position INTEGER",
            "estimated_wait": "ALTER TABLE bookings ADD COLUMN estimated_wait INTEGER",
            "queue_status": "ALTER TABLE bookings ADD COLUMN queue_status TEXT",
        }
        for col, sql in migrations.items():
            if col not in booking_cols:
                conn.execute(sql)
        count = conn.execute("SELECT COUNT(*) AS n FROM missing_persons").fetchone()["n"]
        if count == 0:
            seed_missing = [
                ("MP240901001", "somnath", "missing", "Rajan Mehta", 68, "Male", "Suresh Mehta", "Son", "9876543210", "Near Nandi Mandap", "White kurta-dhoti, walking stick, hard of hearing.", None, "2024-09-01", "Suresh Mehta"),
                ("MP241002002", "ambaji", "missing", "Savitaben Patel", 72, "Female", "Haresh Patel", "Husband", "9988776655", "Gabbar Hill ropeway queue", "Red saree with white border, mangalsutra, silver bangles.", None, "2024-10-02", "Haresh Patel"),
                ("MP241015003", "dwaraka", "found", "Arjun Singh", 14, "Male", "Priya Singh", "Mother", "9123456780", "Gomti Ghat", "Blue t-shirt and jeans.", None, "2024-10-15", "Priya Singh"),
                ("MP241205004", "pavagadh", "missing", "Kamla Devi", 65, "Female", "Ramesh Kumar", "Son", "9000011111", "Steps near Pavagadh top", "Green saree, diabetic patient.", None, "2024-12-05", "Ramesh Kumar"),
                ("MP250103005", "somnath", "missing", "Bharat Joshi", 58, "Male", "Meena Joshi", "Wife", "9765432100", "Somnath beach area", "Grey kurta, spectacles, travelling alone.", None, "2025-01-03", "Meena Joshi"),
            ]
            conn.executemany(
                """
                INSERT INTO missing_persons
                (id, temple, status, name, age, gender, parent_name, relation, contact, last_seen, details, photo, reported_on, reported_by)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                seed_missing,
            )


def row_to_dict(row):
    return dict(row) if row else None


def make_id(prefix):
    return prefix + datetime.now().strftime("%y%m%d%H%M%S%f")[-12:]


def make_booking_token(temple, slot):
    temple_code = (temple or "TMP")[:3].upper()
    slot_code = re.sub(r"[^0-9]", "", slot or "0000")[:4] or "0000"
    return f"{temple_code}-{slot_code}-{datetime.now().strftime('%H%M%S')}"


def booking_queue_details(conn, temple, visit_date, slot):
    row = conn.execute(
        """
        SELECT COUNT(*) AS n FROM bookings
        WHERE temple=? AND date=? AND COALESCE(slot, '')=?
        """,
        (temple, visit_date, slot or ""),
    ).fetchone()
    position = int(row["n"]) + 1
    estimated_wait = max(0, (position - 1) * 5)
    if position <= 8:
        status = "On Time"
    elif position <= 18:
        status = "Moderate Queue"
    else:
        status = "Heavy Queue"
    return position, estimated_wait, status


def read_body(handler):
    length = int(handler.headers.get("Content-Length", "0"))
    if length == 0:
        return {}
    return json.loads(handler.rfile.read(length).decode("utf-8"))


def load_dataset():
    text = DATASET_JS.read_text(encoding="utf-8")
    match = re.search(r"const DATASET = (\[.*?\]);", text, re.S)
    if not match:
        raise RuntimeError("Could not find DATASET array in frontend/dataset.js")

    dataset_json = re.sub(r",\s*\]", "]", match.group(1))
    records = json.loads(dataset_json)
    constants = dict(re.findall(r"(DS_[A-Z]+)=([0-9.]+)", text))
    return records, {
        "avg": int(float(constants.get("DS_AVG", 0))),
        "low": int(float(constants.get("DS_LOW", 0))),
        "high": int(float(constants.get("DS_HIGH", 0))),
    }


DATASET, THRESHOLDS = load_dataset()


def crowd_level(value):
    if value < THRESHOLDS["low"]:
        return "Low"
    if value > THRESHOLDS["high"]:
        return "High"
    return "Medium"


def month_average(month):
    rows = [r["v"] for r in DATASET if r["mo"] == month]
    return sum(rows) / len(rows) if rows else THRESHOLDS["avg"]


def recent_trend():
    recent = DATASET[-28:]
    previous = DATASET[-56:-28]
    if not recent or not previous:
        return 0
    return (sum(r["v"] for r in recent) / len(recent)) - (sum(r["v"] for r in previous) / len(previous))


TREND = recent_trend()


def predict_record(record):
    month = int(record.get("mo") or record.get("month") or 6)
    rolling = float(record.get("r7") or record.get("rolling_avg_7") or THRESHOLDS["avg"])
    visitors_by_month = month_average(month)
    weekend = int(record.get("we") or record.get("weekend") or 0)
    summer = int(record.get("su") or record.get("summer") or 0)
    temp = float(record.get("tm") or record.get("temp_max") or 30)
    humidity = float(record.get("hu") or record.get("humidity") or 75)
    rainfall = float(record.get("ra") or record.get("rainfall") or 0)
    trend = float(record.get("gt") or record.get("google_trend") or 65)
    holiday = int(record.get("ih") or record.get("is_holiday") or 0)
    festival = int(record.get("if") or record.get("is_festival") or 0)
    brahmostavam = int(record.get("ib") or record.get("is_brahmostavam") or 0)
    day = int(record.get("dy") or record.get("day") or 15)

    rf = (
        0.48 * rolling + 0.32 * visitors_by_month + 0.20 * THRESHOLDS["avg"]
        + weekend * 8200 + holiday * 9800 + festival * 13500 + brahmostavam * 16000
        + (trend - 65) * 120 + max(0, temp - 32) * 420 - max(0, rainfall - 4) * 260
        + TREND * 0.18
    )
    xgb = (
        0.55 * rolling + 0.25 * visitors_by_month + 0.20 * THRESHOLDS["avg"]
        + weekend * 7400 + holiday * 11200 + festival * 15000 + brahmostavam * 18500
        + (trend - 65) * 155 - max(0, humidity - 85) * 120 - rainfall * 180
        + summer * 1800 + math.sin((day / 31) * math.pi) * 1400 + TREND * 0.12
    )
    rf = max(20000, round(rf))
    xgb = max(20000, round(xgb))
    ensemble = round((rf + xgb) / 2)
    return {"rf": rf, "xgb": xgb, "ensemble": ensemble, "level": crowd_level(ensemble)}


def record_for_date(date_text):
    dt = datetime.strptime(date_text, "%Y-%m-%d").date()
    latest = DATASET[-1]
    return {
        "dt": date_text,
        "we": 1 if dt.weekday() >= 5 else 0,
        "su": 1 if dt.month in (4, 5, 6, 7) else 0,
        "tm": latest.get("tm", 30),
        "hu": latest.get("hu", 75),
        "ra": 0,
        "r7": latest.get("r7", THRESHOLDS["avg"]),
        "gt": 65,
        "ih": 0,
        "if": 0,
        "ib": 0,
        "mo": dt.month,
        "dy": dt.day,
    }


def records_between(from_date, to_date):
    return [r for r in DATASET if from_date <= r["dt"] <= to_date]


def json_response(handler, payload, status=200):
    body = json.dumps(payload).encode("utf-8")
    handler.send_response(status)
    handler.send_header("Content-Type", "application/json")
    handler.send_header("Content-Length", str(len(body)))
    handler.send_header("Access-Control-Allow-Origin", "*")
    handler.end_headers()
    handler.wfile.write(body)


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        super().end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        query = parse_qs(parsed.query)

        if parsed.path == "/api/status":
            return json_response(self, {
                "done": True,
                "model": "Python ensemble + SQLite backend",
                "records": len(DATASET),
                "dateFrom": DATASET[0]["dt"],
                "dateTo": DATASET[-1]["dt"],
            })

        if parsed.path == "/api/predict-range":
            from_date = query.get("from", [DATASET[-90]["dt"]])[0]
            to_date = query.get("to", [DATASET[-1]["dt"]])[0]
            predictions = [{**predict_record(r), "date": r["dt"]} for r in records_between(from_date, to_date)]
            return json_response(self, {"predictions": predictions})

        if parsed.path == "/api/predict-date":
            date_text = query.get("date", [date.today().isoformat()])[0]
            return json_response(self, predict_record(record_for_date(date_text)))

        if parsed.path == "/api/predict-7":
            today = date.today()
            results = []
            for offset in range(1, 8):
                target = today + timedelta(days=offset)
                pred = predict_record(record_for_date(target.isoformat()))
                results.append({**pred, "date": target.isoformat(), "day": target.strftime("%a")})
            return json_response(self, {"predictions": results})

        if parsed.path == "/api/records":
            from_date = query.get("from", [DATASET[-90]["dt"]])[0]
            to_date = query.get("to", [DATASET[-1]["dt"]])[0]
            return json_response(self, {"records": records_between(from_date, to_date)})

        if parsed.path == "/api/missing":
            temple = query.get("temple", [""])[0]
            sql = "SELECT * FROM missing_persons"
            params = []
            if temple:
                sql += " WHERE temple=?"
                params.append(temple)
            sql += " ORDER BY reported_on DESC, id DESC"
            with db_conn() as conn:
                rows = [row_to_dict(r) for r in conn.execute(sql, params)]
            return json_response(self, {"missing": rows})

        if parsed.path == "/api/bookings":
            temple = query.get("temple", [""])[0]
            sql = "SELECT * FROM bookings"
            params = []
            if temple:
                sql += " WHERE temple=?"
                params.append(temple)
            sql += " ORDER BY created_at DESC"
            with db_conn() as conn:
                rows = [row_to_dict(r) for r in conn.execute(sql, params)]
            return json_response(self, {"bookings": rows})

        if parsed.path == "/api/complaints":
            temple = query.get("temple", [""])[0]
            sql = "SELECT * FROM complaints"
            params = []
            if temple:
                sql += " WHERE temple=?"
                params.append(temple)
            sql += " ORDER BY created_at DESC"
            with db_conn() as conn:
                rows = [row_to_dict(r) for r in conn.execute(sql, params)]
            return json_response(self, {"complaints": rows})

        if parsed.path == "/api/database":
            temple = query.get("temple", [""])[0]
            where = " WHERE temple=?" if temple else ""
            params = [temple] if temple else []
            with db_conn() as conn:
                bookings = [row_to_dict(r) for r in conn.execute("SELECT * FROM bookings" + where + " ORDER BY created_at DESC", params)]
                complaints = [row_to_dict(r) for r in conn.execute("SELECT * FROM complaints" + where + " ORDER BY created_at DESC", params)]
                missing = [row_to_dict(r) for r in conn.execute("SELECT * FROM missing_persons" + where + " ORDER BY reported_on DESC, id DESC", params)]
            return json_response(self, {"bookings": bookings, "complaints": complaints, "missing": missing})

        if parsed.path == "/":
            self.path = "/index.html"
        return super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        data = read_body(self)
        now = datetime.now().isoformat(timespec="seconds")

        if parsed.path == "/api/sessions":
            rec_id = make_id("SS")
            with db_conn() as conn:
                conn.execute(
                    "INSERT INTO sessions (id, role, user, action, ts) VALUES (?, ?, ?, ?, ?)",
                    (rec_id, data.get("role"), data.get("user"), data.get("action"), now),
                )
            return json_response(self, {"id": rec_id})

        if parsed.path == "/api/bookings":
            rec_id = make_id("ST")
            with db_conn() as conn:
                slot = data.get("slot")
                position, estimated_wait, queue_status = booking_queue_details(
                    conn, data.get("temple"), data.get("date"), slot
                )
                token = make_booking_token(data.get("temple"), slot)
                conn.execute(
                    """
                    INSERT INTO bookings
                    (id, temple, role, user, name, date, slot, token, queue_position, estimated_wait, queue_status, tickets, mobile, email, address, special_requirements, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        rec_id, data.get("temple"), data.get("role"), data.get("user"),
                        data.get("name"), data.get("date"), slot, token,
                        position, estimated_wait, queue_status, data.get("tickets"),
                        data.get("mobile"), data.get("email"), data.get("address"),
                        data.get("specialRequirements") or data.get("special_requirements"),
                        now,
                    ),
                )
            return json_response(self, {
                "id": rec_id,
                "token": token,
                "queuePosition": position,
                "estimatedWait": estimated_wait,
                "queueStatus": queue_status,
            })

        if parsed.path == "/api/complaints":
            rec_id = make_id("CP")
            with db_conn() as conn:
                conn.execute(
                    """
                    INSERT INTO complaints
                    (id, temple, role, user, name, mobile, type, details, incident_date, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        rec_id, data.get("temple"), data.get("role"), data.get("user"),
                        data.get("name"), data.get("mobile"), data.get("type"),
                        data.get("details"), data.get("date"), now,
                    ),
                )
            return json_response(self, {"id": rec_id})

        if parsed.path == "/api/missing":
            rec_id = make_id("MP")
            reported_on = date.today().isoformat()
            with db_conn() as conn:
                conn.execute(
                    """
                    INSERT INTO missing_persons
                    (id, temple, status, name, age, gender, parent_name, relation, contact, last_seen, details, photo, reported_on, reported_by)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        rec_id, data.get("temple"), "missing", data.get("name"),
                        data.get("age"), data.get("gender"), data.get("parentName"),
                        data.get("relation"), data.get("contact"), data.get("lastSeen"),
                        data.get("details"), data.get("photo"), reported_on,
                        data.get("reportedBy"),
                    ),
                )
            return json_response(self, {"id": rec_id, "reportedOn": reported_on, "status": "missing"})

        mark_found = re.fullmatch(r"/api/missing/([^/]+)/found", parsed.path)
        if mark_found:
            rec_id = mark_found.group(1)
            with db_conn() as conn:
                conn.execute("UPDATE missing_persons SET status='found' WHERE id=?", (rec_id,))
            return json_response(self, {"id": rec_id, "status": "found"})

        return json_response(self, {"error": "Not found"}, status=404)


def run_server(port=PORT):
    init_db()
    handler = partial(Handler, directory=str(FRONTEND_DIR))
    server = ThreadingHTTPServer(("0.0.0.0", port), handler)
    print(f"Backend running at http://localhost:{port}/")
    print(f"SQLite database: {DB_PATH}")
    server.serve_forever()


if __name__ == "__main__":
    run_server()
