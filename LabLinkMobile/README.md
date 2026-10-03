# LabLink Mobile (Expo SDK 57 / React Native)

Calm-medical themed mobile app for LabLink — Student, Lab Owner, and Admin.

## Prerequisites

- **Node.js 22.13+** (SDK 57 recommends `^22.13.0`; you may see engine warnings on 22.12)
- Backend running on your PC at port **8000**
- Phone and PC on the **same Wi‑Fi**
- Expo Go compatible with **SDK 57** (update Expo Go from the store)

## API URL

Configured in `src/utils/constants.js`:

```
http://192.168.1.50:8000
```

If your Wi‑Fi IP changes, update that value (`ipconfig` → Wireless LAN adapter WiFi → IPv4).

## Run backend

```bash
cd lablink-backend
.\venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 8000 --reload
```

`--host 0.0.0.0` is required so the phone can reach the API.

## Run mobile app

```bash
cd "lablink mobile application/LabLinkMobile"
npm start
```

Scan the QR code with Expo Go (Android) or Camera (iOS).

## Stack

| Package | Version |
|---------|---------|
| Expo SDK | 57 |
| React | 19.2.3 |
| React Native | 0.86.3 |

## Roles

| Role | Register? | Tabs |
|------|-----------|------|
| STUDENT | Yes (OTP) | Home, Search, Bookings, Top Labs, Profile |
| LAB | Yes (OTP) | Home, Bookings, Profile (+ register lab) |
| ADMIN | Seed / create_admin.py | Dashboard, Labs, Bookings, Users |
