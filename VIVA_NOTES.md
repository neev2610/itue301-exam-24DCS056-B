# SwiftParcel — Viva Notes (`24DCS056`, Batch `B`)

## 1. File-by-File Plain-English Explanations

### Backend (`/backend`)
- **`server.js`**: Entry point. Loads `.env`, attaches the notification event listener once, connects Mongoose to `MONGO_URI`, and starts the HTTP server on `PORT`.
- **`app.js`**: Builds the Express app in strict middleware order: `requestLogger` → `cors` + `express.json()` → `/api/v1` routers → `notFoundHandler` (404) → `errorHandler` (last).
- **`seed.js`**: Standalone script (`node seed.js`) that upserts 4 hubs (3 operational, 1 non-operational), 1 agent (`role: "agent"`), and 1 sample customer so testing works immediately.
- **`models/Customer.js`**: Mongoose schema for users with `name`, unique lowercase regex-validated `email`, `password` (`select: false`), `phone`, `role` (`customer | agent | admin`), and timestamps.
- **`models/Hub.js`**: Mongoose schema for courier hubs with `name`, `city`, 6-digit regex `pincode`, `isOperational` boolean, and timestamps.
- **`models/Parcel.js`**: Mongoose schema for parcels referencing `Customer` and `Hub`, validating `weightKg` (`0.1`–`30`), `serviceType` (`standard | express`), `charge` (`min: 0`), `status`, timestamps, and a compound index `{ customerId: 1, createdAt: -1 }`.
- **`middleware/requestLogger.js`**: Global logger that records `Date.now()` when a request starts and listens to `res.on("finish")` to log `[METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]`.
- **`middleware/authGuard.js`**: Extracts the `Bearer <token>` from `Authorization`, verifies it with `jwt.verify()`, attaches `req.user = { id, role }`, or returns `401`.
- **`middleware/authorize.js`**: Middleware factory (`authorize(...roles)`) that checks `req.user.role` and returns `403 Forbidden` if the user's role is not allowed.
- **`middleware/validateParcel.js`**: Pre-DB input validator for `POST /parcels` that rejects empty `destinationCity`, non-numeric `weightKg`, or invalid `serviceType` with `400` before touching MongoDB.
- **`middleware/errorHandler.js`**: Exports `notFoundHandler` (404 JSON) and `errorHandler` (maps Mongoose `ValidationError` → 400, Mongo duplicate `11000` → 409, `CastError` → 400, never sends stack traces).
- **`cache/hubCache.js`**: Exports a single shared `NodeCache({ stdTTL: 60 })` instance for caching hubs.
- **`events/parcelEvents.js`**: Defines `class ParcelEventEmitter extends EventEmitter {}` and exports one shared instance so booking and notification stay decoupled.
- **`listeners/notificationListener.js`**: Listens to `'parcel-booked'`, simulates a 2-second async SMS call inside `try/catch`, and logs `[NOTIFY] start` and `[NOTIFY] done`.
- **`controllers/authController.js`**: Handles `register` (hashes password with `bcrypt`, forces `role: "customer"`) and `login` (selects `+password`, compares hash, issues 1-hour JWT).
- **`controllers/hubController.js`**: Handles `getHubs` (`X-Cache: MISS/HIT` with key `'hubs:all'`) and `toggleHubStatus` (flips `isOperational` and calls `hubCache.del('hubs:all')`).
- **`controllers/parcelController.js`**: Handles booking (verifies operational hub, computes charge server-side, generates `SP...` tracking ID, emits `'parcel-booked'`), listing customer/all parcels, owner-only cancel (`booked` only), and forward-only agent status updates (`FLOW`).
- **`routes/authRoutes.js`, `hubRoutes.js`, `parcelRoutes.js`**: Map `/api/v1/auth`, `/api/v1/hubs`, and `/api/v1/parcels` endpoints to middlewares and controller functions.

### Frontend (`/frontend`)
- **`src/main.jsx`**: Mounts `<App />` into `#root` inside `React.StrictMode`.
- **`src/App.jsx`**: Configures `AuthProvider`, `BrowserRouter`, `NavBar`, and routes (`/`, `/book`, `/my-parcels`, `/agent`), lazy-loading `AgentPanel` with `React.lazy` and `Suspense`.
- **`src/context/AuthContext.jsx`**: Stores `{ customer, token, role }`, syncs them with `localStorage` so refresh keeps the session, and exposes `login()`, `logout()`, and `useAuth()`.
- **`src/components/NavBar.jsx`**: Navigation bar using `<Link>` (SPA client-side routing without page reloads), showing `Agent Panel` only for `role === "agent"` and `Logout` when authenticated.
- **`src/components/ProtectedRoute.jsx`**: Redirects to `/` if `!token`, and redirects to `/my-parcels` if `roleRequired` does not match `role`.
- **`src/components/ParcelCard.jsx`**: Purely presentational component displaying parcel details, coloured status pill, conditional `EXPRESS` badge, and conditional `Cancel` button calling `onCancel(trackingId)`.
- **`src/pages/LoginPage.jsx`**: Controlled Login/Register form calling `/auth/login` or `/auth/register`, saving session via `login()`, and redirecting based on role.
- **`src/pages/BookParcelPage.jsx`**: Fetches operational hubs from `GET /hubs`, computes `estimate` during render as a plain `const`, submits `POST /parcels`, and displays the returned `trackingId`.
- **`src/pages/MyParcelsPage.jsx`**: Fetches `GET /parcels/my` on mount, handles loading/error/401 states, filters `parcels` client-side by status, and handles `PATCH /parcels/:id/cancel` by mapping `trackingId` to `_id` and updating state in place.
- **`src/pages/AgentPanel.jsx`**: Lazy-loaded agent dashboard allowing agents to toggle hub operational status and advance parcel statuses along `FLOW`.

---

## 2. Likely Viva Questions & Short Answers

**Q1. Why did you use `useContext` (`AuthContext`) instead of passing props down?**  
Because `token`, `customer`, and `role` are needed across unrelated components (`NavBar`, `ProtectedRoute`, `LoginPage`, `BookParcelPage`, `MyParcelsPage`, `AgentPanel`). Context avoids "prop drilling" through intermediate components and lets `logout()` update the whole app immediately.

**Q2. Why is `estimate` computed as a plain `const` during render instead of `useState` + `useEffect`?**  
`estimate` is *derived state*—it depends entirely on `weightKg` and `serviceType`. Storing it in `useState` and syncing with `useEffect` would cause an unnecessary extra render and risks out-of-sync state. Computing it inline during render is simpler, faster, and always consistent.

**Q3. How is the JWT verified on protected routes?**  
`authGuard` reads `req.headers.authorization`, extracts the token after `"Bearer "`, and calls `jwt.verify(token, process.env.JWT_SECRET)`. If the signature matches and the token hasn't expired (`expiresIn: "1h"`), it sets `req.user = { id, role }` and calls `next()`; otherwise it returns `401`.

**Q4. Why do we use `res.on("finish")` in `requestLogger` instead of logging immediately before `next()`?**  
Before `next()`, the route handler hasn't run yet, so `res.statusCode` and the total response duration aren't known. The `"finish"` event fires right after the response bytes are sent, giving us the accurate final status code and elapsed time.

**Q5. Why use `bcrypt` instead of plain SHA-256 or encryption for passwords?**  
`bcrypt` is a slow, adaptive one-way password hashing algorithm with a built-in random salt per password. The salt prevents rainbow-table attacks, and the cost factor (`10`) slows down brute-force attacks. Passwords should never be encrypted (reversible) or hashed with fast algorithms like MD5/SHA-256.

**Q6. What does `React.lazy` do, and why wrap it in `Suspense`?**  
`React.lazy(() => import("./pages/AgentPanel"))` enables code splitting: Vite puts `AgentPanel` into a separate JS chunk (`AgentPanel-*.js`) that is downloaded only when `/agent` is visited. `Suspense` shows a fallback (`"Loading agent tools…"`) while that chunk is being fetched over the network.

**Q7. What does `.populate("originHubId", "name city")` do in Mongoose?**  
In `Parcel`, `originHubId` stores only a MongoDB `ObjectId` referencing `Hub`. `.populate("originHubId", "name city")` automatically performs a secondary lookup and replaces that ID with `{ _id, name, city }` from the `Hub` collection.

**Q8. Why put `select: false` on `Customer.password`?**  
It prevents Mongoose queries (`Customer.find()`, `Customer.findById()`) from accidentally returning the hashed password in API responses. Only `login` explicitly asks for it using `.select("+password")` so it can run `bcrypt.compare()`.

**Q9. Why does `parcelEvents.emit("parcel-booked", ...)` not block the `201` response?**  
`EventEmitter.emit()` invokes listeners synchronously up to their first `await`. Because the listener runs an asynchronous `setTimeout` (`await new Promise(...)`) and `bookParcel` does not await the listener, `res.status(201).json(...)` finishes immediately while the 2-second simulated SMS runs in the background.

**Q10. How did you handle `onCancel(trackingId)` between `ParcelCard` and `PATCH /api/v1/parcels/:id/cancel`?**  
`ParcelCard` stays purely presentational and calls `onCancel(trackingId)`. `MyParcelsPage` looks up that parcel in state by `trackingId` to get its MongoDB `_id` and calls `PATCH /api/v1/parcels/${_id}/cancel` (and the backend controller also supports `SP...` tracking IDs as a fallback). After `200 OK`, state is updated via `.map()` without re-fetching.

**Q11. Why calculate parcel `charge` on the server even though the frontend shows an estimate?**  
A user can tamper with frontend JavaScript or send a forged `charge` via Postman. Computing `charge = Math.round((50 + 20 * weightKg) * (serviceType === "express" ? 1.5 : 1))` on the server guarantees pricing integrity.

**Q12. What is the compound index `{ customerId: 1, createdAt: -1 }` for?**  
`GET /api/v1/parcels/my` filters by `customerId` and sorts by `createdAt` descending. This compound index lets MongoDB locate the customer's parcels in already-sorted order without doing an expensive in-memory collection scan and sort.
