# SwiftParcel Courier Booking & Tracking System (`itue301-exam-24dcs056-B`)

- **Course:** ITUE301 — Advanced Web Development Frameworks (Set A)
- **Roll Number:** `24DCS056`
- **Batch:** `B`
- **GitHub Repository:** `itue301-exam-24dcs056-B`
- **Exam Report PDF:** `24DCS056_SetA_Report.pdf`

---

## Project Structure

```text
itue301-exam-24dcs056-B/
├── backend/                # Express.js + Mongoose REST API
│   ├── cache/hubCache.js
│   ├── controllers/
│   ├── events/parcelEvents.js
│   ├── listeners/notificationListener.js
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── app.js
│   ├── seed.js
│   └── server.js
├── frontend/               # React (Vite) SPA
│   └── src/
│       ├── components/
│       ├── context/
│       └── pages/
├── .env.example
├── .gitignore
├── README.md
└── VIVA_NOTES.md
```

---

## MongoDB Setup Steps

1. **Local MongoDB** (or **MongoDB Atlas**):
   - **Local:** Ensure MongoDB is running on `mongodb://127.0.0.1:27017` (default port `27017`).
   - **Atlas:** Create a free cluster, whitelist your IP, and copy the SRV connection string.
2. Create `backend/.env` based on `.env.example`:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
   JWT_SECRET=swiftparcel_exam_secret_2026
   ```
3. Seed initial hubs (4 hubs, including 1 with `isOperational: false`) and accounts (1 agent + 1 customer):
   ```bash
   cd backend
   npm install
   node seed.js
   ```
   Seeded credentials:
   - **Agent:** `agent@swiftparcel.in` / `Agent@123` (`role: "agent"`)
   - **Customer:** `neev@swiftparcel.in` / `Customer@123` (`role: "customer"`)

---

## Run Instructions

### Backend
```bash
cd backend
npm install
npm start
```
The API listens on `http://localhost:5000` (base path `/api/v1`).

### Frontend
Create `frontend/.env` (see `frontend/.env.example`):
```env
VITE_API_URL=http://localhost:5000/api/v1
```
Start the Vite dev server:
```bash
cd frontend
npm install
npm run dev
```

---

## Git Remote Instructions

```bash
git remote add origin https://github.com/<your-username>/itue301-exam-24dcs056-B.git
git branch -M main
git push -u origin main
```

---

## Richardson Maturity Model

This API implements **Richardson Maturity Model Level 2**.  
It exposes plural resource URIs (`/api/v1/parcels`, `/api/v1/hubs`) paired with semantic HTTP methods (`GET`, `POST`, `PATCH`) and proper HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), without implementing Level 3 HATEOAS hypermedia links.

---

## Lazy Loading & Bundle-Size Evidence

`AgentPanel` is loaded via `React.lazy(() => import("./pages/AgentPanel"))` wrapped in `<Suspense fallback={<h3>Loading agent tools…</h3>}>` in `frontend/src/App.jsx`.

| Build Mode | Main JS Bundle (`dist/assets/index-*.js`) | Separate `AgentPanel` Chunk | Notes |
|---|---|---|---|
| **Before** (Static import, no lazy loading) | `269.76 kB` (gzip: `85.25 kB`) | None (bundled into main JS) | `AgentPanel` code downloads even for customers |
| **After** (`React.lazy` + `Suspense`) | `269.03 kB` (gzip: `85.39 kB`) | `2.76 kB` (gzip: `1.17 kB`) (`AgentPanel-*.js`) | Chunk downloads only when an agent opens `/agent` |

### How to Reproduce & Capture Screenshots
1. **Without lazy loading:** Temporarily replace `lazy(() => import("./pages/AgentPanel"))` with a static `import AgentPanel from "./pages/AgentPanel"` in `frontend/src/App.jsx`, run `cd frontend && npm run build`, and note the single `index-*.js` size.
2. **With lazy loading:** Restore `React.lazy` + `Suspense`, run `cd frontend && npm run build`, and screenshot the terminal output showing `dist/assets/AgentPanel-*.js` as a separate chunk.
3. **Slow 3G Network Tab:** Run `npm run preview` (or `npm run dev`), open Chrome DevTools → **Network** → throttle to **Slow 3G**, log in as `agent@swiftparcel.in`, navigate to `/agent`, and screenshot the Network waterfall showing `AgentPanel` loading on demand.

---

## Cache Timing Table (`GET /api/v1/hubs`)

`GET /api/v1/hubs` uses `node-cache` (`key = 'hubs:all'`, `stdTTL = 60` seconds) and sets the `X-Cache` response header (`MISS` or `HIT`).

| Request # | Cache State (`X-Cache`) | Response Time (ms) | Notes |
|---|---|---|---|
| Run 1 | `MISS` | _____ ms | Cold read from MongoDB |
| Run 2 | `MISS` | _____ ms | After `PATCH /hubs/:id` or 60s TTL expiry |
| Run 3 | `MISS` | _____ ms | After `PATCH /hubs/:id` or 60s TTL expiry |
| **Average (MISS)** | `MISS` | **_____ ms** | Mean of 3 MISS requests |
| Run 1 | `HIT` | _____ ms | Served from `node-cache` memory |
| Run 2 | `HIT` | _____ ms | Served from `node-cache` memory |
| Run 3 | `HIT` | _____ ms | Served from `node-cache` memory |
| **Average (HIT)** | `HIT` | **_____ ms** | Mean of 3 HIT requests |

**Interpretation Template:**  
Because `X-Cache: HIT` responses read directly from in-memory `node-cache` without querying MongoDB over the network/disk, the average `HIT` response time (`___ ms`) is significantly faster than the average `MISS` response time (`___ ms`).

---

## Scaling Analysis (3 Instances Behind a Load Balancer)

With 3 Express instances behind a load balancer, `node-cache` lives in each process's own memory, causing inconsistent/stale hub lists across instances and meaning `PATCH /hubs/:id` invalidates only the single instance that handled the request; replacing `node-cache` with a shared **Redis** cache solves both issues. Similarly, the in-process `EventEmitter` only delivers `'parcel-booked'` events inside the emitting instance and loses queued notifications if that process crashes; moving notifications to a durable message broker (**RabbitMQ**, **Kafka**, or **BullMQ** on Redis) guarantees cross-process delivery and persistence. Because JWT authentication is already stateless (no server session store), externalizing cache and event state out of process memory makes the API horizontally scalable.

---

## Database Error Mapping Example

The global error handler (`backend/middleware/errorHandler.js`) maps Mongoose/MongoDB errors into clean HTTP responses with no stack traces:

- **`ValidationError` → `400 Bad Request`** (e.g., `weightKg: 50` exceeds `max: 30`):
  ```json
  {
    "success": false,
    "message": "Weight cannot exceed 30 kg",
    "errors": ["Weight cannot exceed 30 kg"]
  }
  ```
- **Duplicate Key (`code: 11000`) → `409 Conflict`** (e.g., registering an already-existing `email`):
  ```json
  {
    "success": false,
    "message": "Duplicate value for email"
  }
  ```
- **`CastError` → `400 Bad Request`** (e.g., malformed ObjectId in `/api/v1/parcels/invalid123/cancel`):
  ```json
  {
    "success": false,
    "message": "Invalid _id: invalid123"
  }
  ```

---

## Screenshot Checklist (`24DCS056_SetA_Report.pdf`)

- [ ] `MyParcelsPage` showing parcel cards with coloured status badges, `EXPRESS` badge, and working status filter dropdown.
- [ ] Postman/Thunder Client: `POST /api/v1/parcels` returning `201 Created` with server-calculated `charge` and `trackingId`.
- [ ] Postman/Thunder Client: `400 Bad Request` (validation error) and `409 Conflict` (duplicate email on register).
- [ ] Terminal output of `npm run build` showing separate `AgentPanel-*.js` chunk + DevTools Network tab (Slow 3G) showing on-demand chunk load on `/agent`.
- [ ] Postman/Thunder Client headers showing `X-Cache: MISS` followed by `X-Cache: HIT` on `GET /api/v1/hubs`.
- [ ] Backend console log showing `[POST] [/api/v1/parcels] [201] [...]` logged **before** `[NOTIFY] done <timestamp>`.
- [ ] MongoDB Compass / Atlas showing a saved document in the `parcels` collection.
