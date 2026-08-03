# Restock App

A mobile receipt-tracking app built with **Expo SDK 56**, **React Native**, and **TypeScript**. Users scan or upload receipts, the backend OCR-processes them, and the app surfaces spending analytics.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Expo SDK 56 / React Native 0.85 |
| Language | TypeScript 6 |
| Routing | Expo Router (file-based) |
| Fonts | Inter (Regular / Medium / Bold) via `@expo-google-fonts` |
| HTTP | `fetch` wrapper + `axios` (uploads) |
| Auth Storage | `expo-secure-store` |
| Camera | `expo-camera` |
| File Handling | `expo-file-system`, `expo-sharing` |

---

## Folder Structure

```
src/
├── app/                    # Expo Router file-based routes
│   ├── _layout.tsx         # Root layout — loads fonts, wraps AuthProvider, auth redirects
│   ├── (auth)/             # Auth route group (unauthenticated users)
│   │   ├── _layout.tsx     # Stack layout for auth screens
│   │   ├── onboarding.tsx  # Welcome / onboarding screen
│   │   ├── login.tsx       # Email + password login
│   │   └── signup.tsx      # Registration form
│   ├── (tabs)/             # Main tab navigation (authenticated users)
│   │   ├── _layout.tsx     # Tab bar config (5 tabs)
│   │   ├── index.tsx       # Home — dashboard with spending analytics
│   │   ├── receipts.tsx    # Receipt list with status filters
│   │   ├── scan.tsx        # Camera / gallery receipt capture
│   │   ├── export.tsx      # Export receipts as CSV
│   │   └── profile.tsx     # User profile & logout
│   └── receipt/
│       └── [id].tsx        # Receipt detail modal (view/edit items)
├── components/             # Reusable UI components
│   ├── ui/collapsible.tsx  # Collapsible section
│   ├── themed-text.tsx     # Theme-aware Text
│   ├── themed-view.tsx     # Theme-aware View
│   ├── animated-icon.tsx   # Animated tab icons
│   └── ...
├── constants/
│   └── theme.ts            # Design tokens — Colors, Fonts, Spacing, Layout
├── context/
│   └── AuthContext.tsx      # Auth state provider (login / signup / logout)
├── hooks/
│   ├── use-color-scheme.ts # System color scheme detection
│   └── use-theme.ts        # Theme hook
└── services/               # API layer
    ├── apiClient.ts         # Base fetch wrapper — token injection, auto-refresh, error handling
    ├── authService.ts       # Login / signup / logout calls
    ├── receiptService.ts    # CRUD + dashboard + OCR polling
    └── exportService.ts     # CSV export download + image upload
```

---

## System Design

```
┌─────────────┐        HTTPS/JSON        ┌──────────────────┐
│  Restock App │ ◄──────────────────────► │  Backend API     │
│  (Expo/RN)   │                          │  (REST)          │
└──────┬───────┘                          └────────┬─────────┘
       │                                           │
  SecureStore                               OCR Processing
  (JWT tokens + user data)                  (async, polled)
```

### Auth Flow

1. **Boot** → `AuthContext` rehydrates user from `SecureStore`.
2. **Root layout** checks `user` state:
   - No user → redirect to `/(auth)/onboarding`
   - Has user → redirect to `/(tabs)`
3. **Login / Signup** → API returns JWT tokens (access + refresh) → stored in `SecureStore`.
4. **Token refresh** → `apiClient` auto-retries on `401` using the refresh token.
5. **Logout** → clears tokens + user data from `SecureStore`.

### Receipt Flow

1. **Scan** → User captures photo (camera) or picks from gallery.
2. **Upload** → Image sent to `/upload/receipt-image` via `axios` multipart upload.
3. **Create** → `POST /receipts` with the returned `imageUrl` + `imagePublicId`.
4. **Poll** → App polls `GET /receipts/:id` every 2s until status is `processed`, `failed`, or `manually_edited`.
5. **View / Edit** → Receipt detail screen (`receipt/[id]`) shows OCR-extracted items; user can edit inline.

### Data Export

- User selects a date range + optional status filter.
- App downloads CSV from `/export/receipts/csv` via `expo-file-system`, then opens the native share sheet.

---

## Setup

```bash
# 1. Install dependencies
pnpm install

# 2. Create environment file
cp .env.example .env
# Edit .env → set EXPO_PUBLIC_API_URL to your backend (use local IP, not localhost)

# 3. Start
pnpm start
```

> **Note:** The phone/emulator needs a network-reachable IP. Use `ipconfig` (Windows) or `ifconfig` (Mac/Linux) to find your Wi-Fi address.

---

## Key API Endpoints (consumed by the app)

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/auth/login` | Login |
| POST | `/auth/signup` | Register |
| POST | `/auth/refresh` | Refresh JWT |
| GET | `/dashboard?year=&month=` | Spending analytics |
| GET | `/receipts` | List receipts |
| GET | `/receipts/:id` | Receipt detail |
| PATCH | `/receipts/:id` | Update receipt |
| DELETE | `/receipts/:id` | Delete receipt |
| DELETE | `/receipts` | Delete all receipts |
| POST | `/receipts/:id/reprocess` | Re-run OCR |
| POST | `/upload/receipt-image` | Upload receipt image |
| GET | `/export/receipts/csv` | Download CSV export |

---

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm start` | Start Expo dev server |
| `pnpm run android` | Start on Android |
| `pnpm run ios` | Start on iOS |
| `pnpm run web` | Start on web |
| `pnpm run lint` | Run ESLint |
