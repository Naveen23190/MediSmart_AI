# MediSmart AI — Smart Hospital Token & AI Health Assistant System

Patients wait 2–3 hours for a token, doctors get 2 minutes per patient, and nobody understands
their own lab report. MediSmart AI fixes all three:

| Problem | Solution in this project |
| --- | --- |
| Patients wait hours in the corridor | **Smart Token Booking** — auto token number + live queue ("Current Token 12, Your Token 18, your turn in approx 40 mins"). Wait at home. |
| Doctors have no history, 2 minutes per patient | **Doctor Dashboard** — today's queue, current/next patient, one-click **NEXT**, and an AI clinical summary prepared *before* the patient walks in. |
| Medical reports are unreadable | **AI Report Reader** — "Hemoglobin 11.2 → slightly low, normal is 12–16, eat iron-rich food like spinach and dates." Simple, calm, non-scary. |
| No clear bill / forgotten medicines | **Billing + Medicine Reminders** — consultation fee + test charges + GST, plus "Morning – 1 Tablet After Food". |

> **Safety rule enforced throughout:** the AI *summarises* and *explains*. It never diagnoses and
> never prescribes. Every AI answer carries a disclaimer.

---

## 1. Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18 + Vite + Tailwind CSS 3 (mobile-first, 3D glassmorphism UI, PNG assets) |
| Backend | Java 21 + Spring Boot 3.4 + Hibernate / Spring Data JPA |
| Database | PostgreSQL 16 |
| AI | Google Gemini API (free tier) → Ollama → built-in offline rule engine (automatic fallback) |
| Testing | JUnit 5 + Mockito + AssertJ (32 tests) |
| DevOps | Docker + Docker Compose (postgres + pgadmin + backend + frontend) |

---

## 2. Project structure

```
MediSmart AI/
├── docker-compose.yml         # postgres + pgadmin + backend + frontend
├── .env.example               # copy to .env
├── docker/init.sql            # schema/role bootstrap (runs on first DB start)
├── backend/                   # Spring Boot + JPA
│   ├── Dockerfile
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/medismart/
│       │   ├── entity/        # Patient, Doctor, Appointment, Report, Bill, MedicineReminder
│       │   ├── repository/    # Spring Data JPA repositories
│       │   ├── service/       # TokenService, AppointmentService, AiService, BillService ...
│       │   ├── controller/    # REST API (/api/**)
│       │   ├── dto/           # request/response records
│       │   └── config/        # CORS + demo data seeder
│       ├── main/resources/application.yml
│       └── test/java/com/medismart/service/   # JUnit 5 tests
└── frontend/                  # React + Tailwind
    ├── Dockerfile             # build → nginx
    ├── nginx.conf             # serves SPA + proxies /api → backend:8080
    ├── public/images/         # logo.png, hero.png, doctor.png, doctor-avatar.png
    └── src/                   # App.jsx, api.js, views/, components/
```

---

## 3. Quick start (Docker — recommended)

```bash
# 1. create your env file
cp .env.example .env          # Windows: Copy-Item .env.example .env

# 2. (optional) put your free Gemini key in .env -> GEMINI_API_KEY=...
#    leave it empty and the app still works with the offline AI engine

# 3. build + run everything
docker compose up --build
```

| Service | URL | Credentials |
| --- | --- | --- |
| React app | http://localhost:3000 | — |
| Backend API | http://localhost:8080/api/health | — |
| pgAdmin | http://localhost:5050 | `admin@medismart.com` / `admin123` |
| PostgreSQL | localhost:5432 | db `medismart`, user `medismart`, password `medismart123` |

Stop with `docker compose down`, and `docker compose down -v` to also wipe the database volume.

---

## 4. Create the Role, Database and Password in pgAdmin (step by step)

This is exactly what `docker/init.sql` + the compose file do automatically — but here is how to do it
by hand, either in the pgAdmin UI or from the pgAdmin Query Tool.

### 4.1 Register the server in pgAdmin

1. Open http://localhost:5050 and log in (`admin@medismart.com` / `admin123`).
2. **Right-click `Servers` → `Register` → `Server…`**
3. **General** tab → *Name*: `MediSmart Local`
4. **Connection** tab:
   - Host name/address: **`postgres`** (Docker service name). If pgAdmin is installed on Windows and
     talks to the compose database, use **`localhost`**.
   - Port: **`5432`**
   - Maintenance database: **`postgres`**
   - Username: **`postgres`** (the superuser created by the image)
   - Password: the `POSTGRES_PASSWORD` you set (`medismart123` by default) → tick *Save password*
5. **Save**. If you see "The server could not be contacted", the postgres container is not healthy yet — wait a few seconds.

### 4.2 Create the login role `medismart`

1. Expand the server → **right-click `Login/Group Roles` → `Create` → `Login/Group Role…`**
2. **General** tab → *Name*: **`medismart`**
3. **Definition** tab → *Password*: **`medismart123`**
4. **Privileges** tab → turn **`Can login?`** to **Yes** (and `Superuser` off — the app does not need it)
5. **Save**.

### 4.3 Create the database `medismart`

1. **Right-click `Databases` → `Create` → `Database…`**
2. **General** tab → *Database*: **`medismart`**
3. In *Owner* → choose **`medismart`**
4. **Save**.

### 4.4 Give the role rights on the `public` schema

1. Select the new **`medismart`** database → **Tools → Query Tool**
2. Run:

```sql
ALTER SCHEMA public OWNER TO medismart;
GRANT ALL ON SCHEMA public TO medismart;
```

### 4.5 Equivalent SQL (paste into the Query Tool of the `postgres` database)

Skip the clicking and just run this:

```sql
CREATE ROLE medismart WITH LOGIN PASSWORD 'medismart123';
CREATE DATABASE medismart WITH OWNER = medismart ENCODING = 'UTF8';
GRANT ALL PRIVILEGES ON DATABASE medismart TO medismart;

-- connect to the new database, then:
\c medismart
ALTER SCHEMA public OWNER TO medismart;
GRANT ALL ON SCHEMA public TO medismart;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
```

### 4.6 Verify

```sql
-- while connected to the medismart database
\dt
```

After the backend has started once (Hibernate `ddl-auto=update`) you should see:
`patients`, `doctors`, `appointments`, `reports`, `bills`, `medicine_reminders`.

Also check the seeded demo data:

```sql
SELECT id, name, specialization, fee FROM doctors;
SELECT id, name, age, gender FROM patients;
SELECT token_no, status, LEFT(symptoms, 40) AS symptoms FROM appointments ORDER BY token_no;
```

---

## 5. Local development (without Docker)

**Database** — start PostgreSQL (local install or `docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=medismart123 -e POSTGRES_USER=medismart -e POSTGRES_DB=medismart postgres:16-alpine`)
and create the role/database as in section 4. Defaults the backend expects:

```
DB_URL      jdbc:postgresql://localhost:5432/medismart
DB_USERNAME medismart
DB_PASSWORD medismart123
```

**Backend**

```bash
cd backend
mvn spring-boot:run          # http://localhost:8080
```

**Frontend**

```bash
cd frontend
npm install
npm run dev                  # http://localhost:5173  (Vite proxies /api -> localhost:8080)
```

---

## 6. API reference

Base URL: `http://localhost:8080` (through nginx: `http://localhost:3000/api`)

| Method | Endpoint | Body / Query | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | — | Health + whether an LLM is configured |
| GET | `/api/doctors` | — | List doctors |
| GET | `/api/patients` | — | List patients |
| GET | `/api/patients/{id}` | — | One patient |
| GET | `/api/patients/{id}/reports` | — | Patient's saved reports |
| GET | `/api/hospital` | — | Hospital identity (name, address, GSTIN) printed on the token slip and tax invoice |
| POST | `/api/appointments/book` | `{patientId, doctorId, symptoms}` | **Book a token** — server generates the token number and the AI summary |
| GET | `/api/appointments/today` | `?doctorId=1` | **Live queue** (current token, waiting list, ETA) |
| POST | `/api/appointments/{id}/next` | — | **Doctor's NEXT button** — finish current, call next |
| GET | `/api/appointments/patient/{patientId}` | — | All tokens of a patient |
| POST | `/api/ai/symptom-summary` | `{symptoms}` | Gemini/AI clinical summary for the doctor |
| POST | `/api/ai/report-explain` | `{reportText}` | Gemini/AI simple explanation for the patient |
| POST | `/api/reports` | `{patientId, reportText}` | Save report + AI explanation |
| POST | `/api/bills/generate` | `{appointmentId, testCharge}` | GST tax invoice — fee + tests + GST (assigns an invoice no.) |
| GET | `/api/bills/appointment/{id}` | — | Fetch an invoice |
| GET | `/api/bills/appointment/{id}/reminders` | — | Reminders for a bill |
| POST | `/api/reminders` | `{appointmentId, medicine, dosage, timeOfDay, instruction}` | Add a reminder |
| GET | `/api/reminders/appointment/{id}` | — | List reminders |

### Example: book a token

```bash
curl -X POST http://localhost:8080/api/appointments/book \
     -H "Content-Type: application/json" \
     -d "{\"patientId\":1,\"doctorId\":1,\"symptoms\":\"Fever 101F for 2 days, Cough, Headache\"}"
```

```json
{
  "id": 7, "tokenNo": 7, "patientName": "Ravi Verma",
  "patientAge": 34, "patientGender": "MALE", "patientPhone": "9876543210",
  "doctorName": "Dr. Ramesh Kumar", "doctorSpecialization": "General Physician",
  "doctorRoom": "OPD-1", "doctorFee": 500, "status": "WAITING",
  "appointmentDate": "2026-12-24", "bookedAt": "2026-12-24T14:53:51",
  "aiSummary": "Patient reports fever, cough, headache for 2 days. Pattern suggests a possible viral upper respiratory infection; suggest CBC and routine viral fever workup. (AI summary only - not a diagnosis.)",
  "position": 3, "etaMinutes": 24, "currentToken": 3
}
```

### Example: live queue

```bash
curl "http://localhost:8080/api/appointments/today?doctorId=1"
```

---

## 7. Database schema

```
patients            (id, name, phone, age, gender, created_at)
doctors             (id, name, specialization, fee, available, room)
appointments        (id, patient_id→patients, doctor_id→doctors, token_no, status,
                     symptoms, ai_summary, appointment_date, created_at, completed_at)
                     UNIQUE (doctor_id, appointment_date, token_no)
reports             (id, patient_id→patients, report_text, ai_explanation, created_at)
bills               (id, appointment_id→appointments UNIQUE, invoice_no, consultation_fee,
                     test_charge, gst_rate, gst_amount, total_amount, created_at)
medicine_reminders  (id, appointment_id→appointments, medicine, dosage, time_of_day, instruction)
```

`status` is one of `WAITING` → `IN_CONSULTATION` → `DONE`.

---

## 8. How the token logic works (and why it is safe under load)

* One counter **per doctor, per day**: next token = `MAX(token_no) + 1`, starting at `1`.
* The unique constraint `(doctor_id, appointment_date, token_no)` makes a duplicate token physically
  impossible.
* Two patients booking at the same instant are serialised by a **pessimistic lock on the doctor row**
  (`SELECT … FOR UPDATE`), so both can never read the same "last token".
* ETA = `patientsAhead × AVG_MINUTES_PER_PATIENT` (default 8, configurable via `AVG_MINUTES_PER_PATIENT`).
* All of the above lives in [TokenService.java](file:///d:/Projects%20For%20Portfolio/MediSmart%20AI/backend/src/main/java/com/medismart/service/TokenService.java)
  with zero framework dependencies, which is why it is so easy to test.

---

## 9. Tests

```bash
cd backend
mvn test
```

```
Tests run: 32, Failures: 0, Errors: 0, Skipped: 0
BUILD SUCCESS
```

| Test class | Covers |
| --- | --- |
| [TokenServiceTest.java](file:///d:/Projects%20For%20Portfolio/MediSmart%20AI/backend/src/test/java/com/medismart/service/TokenServiceTest.java) | **Token generation** (empty queue, increments, never < 1, sequential bookings, per-doctor/day isolation), patients-ahead counting, ETA maths including the "token 12 vs token 18" example |
| [AppointmentServiceTest.java](file:///d:/Projects%20For%20Portfolio/MediSmart%20AI/backend/src/test/java/com/medismart/service/AppointmentServiceTest.java) | Booking allocates `last + 1`, AI summary stored, unknown/unavailable doctor rejected, NEXT closes current and calls next, NEXT on the first patient starts the consultation |
| [AiServiceTest.java](file:///d:/Projects%20For%20Portfolio/MediSmart%20AI/backend/src/test/java/com/medismart/service/AiServiceTest.java) | Offline AI engine: symptom summary, low Hb / high WBC explanations, no scary words, graceful handling of unreadable input |

---

## 10. AI configuration

`AI_PROVIDER` in `.env`:

| Value | Behaviour |
| --- | --- |
| `auto` *(default)* | Gemini when `GEMINI_API_KEY` is set, otherwise the offline engine |
| `gemini` | Always Gemini |
| `ollama` | Local Ollama (`OLLAMA_BASE_URL`, `OLLAMA_MODEL`) |
| `fallback` | Offline rule engine only — no internet, no API key |

**Free Gemini key:** https://aistudio.google.com/app/apikey → put it in `.env` as `GEMINI_API_KEY=...`
→ `docker compose up -d --build backend`.

**Offline engine** (used in the default demo): a deterministic rule engine that recognises common
symptoms (fever, cough, loose motions, …) and ~18 common lab values (Hemoglobin, WBC, Platelets,
HbA1c, Sugar, Cholesterol, TSH, Vitamin D, Creatinine, SGPT/SGOT, ESR …) and explains them in simple
language. That is why the demo never shows an error, even with no network.

---

## 11. Demo data (seeded automatically on first start)

* **3 doctors** — Dr. Ramesh Kumar (General Physician, ₹500), Dr. Priya Sharma (Pediatrician, ₹600),
  Dr. Arun Mehta (Cardiologist, ₹900).
* **10 patients** — Ravi Verma, Sunita Devi, Amit Patel, Neha Singh, Mohammed Irfan, Kavya Reddy,
  Suresh Nair, Anita Joshi, Vikram Rao, Pooja Gupta.
* **Today's queue for Dr. Ramesh** — tokens 1–2 `DONE`, token 3 `IN_CONSULTATION`, tokens 4–6 `WAITING`,
  each with symptoms and an AI summary, so the Doctor Dashboard has something to show immediately.

Seeding only happens when the tables are empty (`SEED_DATA=false` disables it).

---

## 12. Using the app

**Patient View** — tabs: *Book Token* (pick doctor + patient + symptoms → printable **OPD token slip**
with hospital header, token number, doctor/room and live queue position), *My Queue* (live
"Current Token / Your Token / Your turn in approx X mins", auto-refreshes every 10 s),
*AI Symptom Checker*, *Report Reader* (with "save to my records"), *Billing & Reminders* (each bill is
rendered as a printable **GST tax invoice** with invoice number, itemised charges, CGST/SGST split and
amount in words).

**Doctor View** — pick a doctor → stat cards, a 3D "Current Patient" card showing symptoms + the AI
clinical summary, a big **NEXT PATIENT** button, and today's colour-coded queue (auto-refreshes every 8 s).

---

## 13. Troubleshooting

| Symptom | Fix |
| --- | --- |
| Backend logs `Connection to localhost:5432 refused` | Postgres not up yet or wrong credentials — check section 4 and `.env`. |
| `FATAL: password authentication failed for user "medismart"` | Password mismatch. In pgAdmin: `Login/Group Roles → medismart → Definition → Password`, then update `POSTGRES_PASSWORD`/`DB_PASSWORD`. |
| `permission denied for schema public` | Run `ALTER SCHEMA public OWNER TO medismart;` (section 4.4). |
| Frontend shows "Network error" | Backend not running, or you opened the dev server on a port where the Vite proxy is not active. |
| pgAdmin "could not be contacted" | Use host `postgres` from inside Docker, `localhost` from a local pgAdmin install. |
| AI answers look template-like | Expected: no `GEMINI_API_KEY` set, so the offline engine answered. Add a key to get LLM answers. |
| Port 5432 / 8080 / 3000 already in use | Change the left-hand side of the port mapping in `docker-compose.yml`. |
