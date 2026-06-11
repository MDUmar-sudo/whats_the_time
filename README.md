# 🌍 WTT — What's The Time

A modern, real-time world clock and meeting planner built for professionals who work across time zones. Built with React, zero backend required.

---

## ✨ Features

- **Live World Clock** — real-time clocks for India (home) and any client country
- **Meeting Planner** — visual 24h overlap planner with working hours rating
- **Regional Timezones** — shows only meaningful timezone zones per country, deduplicated by current UTC offset
- **DST Aware** — all offsets computed at runtime via IANA timezone database, never hardcoded
- **Weather** — live weather per timezone zone via Open-Meteo (no API key needed)
- **Currency Converter** — live exchange rates via open.er-api.com (no API key needed)
- **Light / Dark Mode** — fully styled for both themes
- **Search** — instant country search by name or code
- **Fully Offline-capable after first load** — geocoding, weather, and exchange rates cached in localStorage

---

## 🛠 Tech Stack

| Layer | Tool |
|---|---|
| Framework | React + Vite |
| Styling | Tailwind CSS v4 |
| Timezone data | `countries-and-timezones` |
| Country metadata | `world-countries` |
| Offset & formatting | `date-fns-tz` |
| Geocoding | Open-Meteo Geocoding API |
| Weather | Open-Meteo Forecast API |
| Exchange rates | open.er-api.com |

---

## 📦 Installation

```bash
git clone https://github.com/yourusername/wtt.git
cd wtt
npm install
npm run dev
```

---
---

## 🧠 How It Works

### Timezone resolution
buildCountryData(countryCode)
├── geocodeCapital()        → capital name → lat/lon + timezone 

(Open-Meteo)
├── deduplicateZones()      → removes zones with identical current UTC offset
└── buildRegionalEntry()    → per zone: label + offset + time + weather

### Caching strategy
| Data | Cache key | TTL |
|---|---|---|
| Capital geocode | `geocode_capital_US` | Forever |
| Zone geocode | `geocode_zone_America_Chicago` | Forever |
| Weather | `weather_America_Chicago` | 30 minutes |
| Exchange rates | `exchange_INR` | 6 hours |

### DST handling
All offsets are computed at runtime using `date-fns-tz` against the live IANA timezone database, no hardcoded offset strings anywhere in the codebase.

---

## 🌐 APIs Used

All APIs are free, require no API key, and are safe to call directly from the browser.

| API | Used for |
|---|---|
| `geocoding-api.open-meteo.com` | Capital city → coordinates + timezone |
| `api.open-meteo.com` | Weather per timezone zone |
| `open.er-api.com` | Live currency exchange rates |

---

## 🔧 Supported Countries

- ~245 countries from `world-countries`
- Graceful fallback to UTC for territories without timezone data (TK, EH, BV)
- Manual override for unrecognized codes (XK → Kosovo → `Europe/Belgrade`)

---

## 📱 Responsive

| Screen | Behaviour |
|---|---|
| Mobile | Custom searchable dropdown, compact clock cards |
| Tablet | 2-column timezone grid |
| Desktop | Fixed sidebar with search, 4-column timezone grid |

---

## 📄 License

No License