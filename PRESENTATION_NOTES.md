# Earthquake Coordination Network — Presentation Notes

> Server: `cd frontend` → `npm run dev` → http://localhost:3000
> All demo accounts password: **123456**

---

## Demo Accounts — Who Sees What?

| ID | Role | Panel View |
|---|---|---|
| **22222222222** | AFAD Coordinator *(Admin)* | Crisis Desk, Heat Map, Blacklist, CSV Export + manages all trucks |
| **33333333333** | Red Crescent Logistics | Truck registration, QR cargo tracking, need fulfillment |
| **55555555555** | Driver — Murat D. | Driver Mode: 2 trucks en route, one-tap location/status update |
| **66666666666** | Driver — Ali B. | Driver Mode: mobile kitchen + hygiene truck |
| **99999999999** | Civilian Volunteer — Kemal | Individual aid registration, community posting |
| **11111111111** | Earthquake Survivor — Ayşe K. | Shelter + Food + Medicine request, incoming notifications |
| **44444444444** | Earthquake Survivor — Mehmet Y. | Emergency blood + Search & Rescue request, Red triage band |
| **77777777777** | Earthquake Survivor — Fatma Ş. | Psychological support + Clothing need |
| **88888888888** | Earthquake Survivor — Hasan Ç. | Transport + Rubble report |

---

## Pages

### / — Home
- Dark blue theme, background image
- Top menu: Home / Panel / Community / Contact
- Not logged in: "Login" + "Register" buttons; logged in: "Go to Panel"
- Session persistent — stays open until logout (30-day token)

### /login — Login
- ID + Password login
- **"🎭 Demo accounts" button** — expands to show all accounts, click to auto-fill form
- If already logged in, redirects to /panel

### /register — Register
- ID + Password + Account type (Aid Receiver / Aid Sender)
- On success, redirects to panel

### /panel — Main Panel *(login required)*
**For Aid Sender (Donor):**
- All open aid requests list (search + filter)
- Truck / aid vehicle registration form (plate, color, content summary, location, ETA, target hub)
- View own trucks and status updates
- Fulfill need button (proof URL optional)
- QR cargo logging

**For Aid Receiver:**
- View active request or create new request form (9 categories)
- View incoming notifications (unread count badge)

**Both types:**
- Notification bell: unread badge, dropdown list, mark all as read
- Category filter (search bar)
- Lite Mode / Normal Mode toggle
- Triage view (Crisis tab): Red / Orange / Yellow bands

### /driver — Driver Mode *(login required)*
- Lists trucks registered for own account, not yet delivered
- Three large buttons: "En Route" / "Accident/Obstacle" / "Delivered"
- Mobile-first, large touch buttons

### /community — Community Timeline
- Real-time posts from members (rubble updates, blood needs, truck movements)
- Logged-in users can post short messages (max 280 chars)
- Not logged in: read-only

### /contact — Emergency Numbers
- Static page: 112, AFAD 1220, Red Crescent, etc.
- Click number to call (tel: link)

### /admin/crisis-desk *(Admin only — ID: 22222222222)*
- Summary cards: total requests, open, fulfilled, active trucks
- Heat map: need density by category (region × category)
- CSV Export: download all needs or trucks

### /admin/blacklist *(Admin only)*
- Add abusive ID / user ID / phone
- Blacklisted users cannot create requests or receive aid

---

## Feature Layers

### Authentication
- ID Number + password (scrypt hash)
- Persistent JWT-like token — session survives server restart
- Valid for 30 days until logout

### 9 Aid Categories
Shelter · Food · Medicine · Clothing · Equipment · Transport · Psychological Support · Search & Rescue · Other

### Truck Tracking System
- Plate + color + content summary + current location + ETA
- Target hub connection
- Status: en route → at hub → delivered
- QR code auto-generated, cargo-level tracking
