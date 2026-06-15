import ct from "countries-and-timezones";
import countries from "world-countries";
import { getTimezoneOffset, formatInTimeZone } from "date-fns-tz";


const HOME_ZONE = "Asia/Kolkata";
const WEATHER_TTL = 30 * 60 * 1000; // 30 minutes

// Countries with no entry in countries-and-timezones
const UNSUPPORTED = new Set(["TK", "EH", "BV", "HM", "AQ"]);

// Kosovo — not ISO 3166, as not inducted in UN as permanent member 
const MANUAL_OVERRIDES = {
  XK: {
    name: "Kosovo",
    timezone: "Europe/Belgrade",
    regionalZones: ["Europe/Belgrade"],
  },
};

// ─────────────────────────────────────────────────────────────
// HELPER FUNCTIONS
// ─────────────────────────────────────────────────────────────

// Decodes the weather condition : specific to open-meteo API
function decodeWeatherCode(code) {
  if (code === 0) return { label: "Clear", icon: "☀️" };
  if (code <= 2) return { label: "Partly Cloudy", icon: "⛅" };
  if (code === 3) return { label: "Overcast", icon: "☁️" };
  if (code <= 49) return { label: "Foggy", icon: "🌫️" };
  if (code <= 59) return { label: "Drizzle", icon: "🌦️" };
  if (code <= 69) return { label: "Rainy", icon: "🌧️" };
  if (code <= 79) return { label: "Snowy", icon: "🌨️" };
  if (code <= 84) return { label: "Showers", icon: "🌦️" };
  if (code <= 94) return { label: "Thunderstorm", icon: "⛈️" };
  return { label: "Storm", icon: "🌩️" };
}

// this function return friendly city name and time zone name
function getZoneLabel(zone) {
  const city = zone.split("/").pop().replace(/_/g, " ");
  try {
    const parts = new Intl.DateTimeFormat("en", {
      timeZone: zone,
      timeZoneName: "long",
    }).formatToParts(new Date());
    const abbreviation =
      parts.find((p) => p.type === "timeZoneName")?.value ?? "";
    return { city, abbreviation };
  } catch {
    return { city, abbreviation: "" };
  }
}

// this function calculates the offsetlabel from Home country (IN)
function getOffsetFromHome(targetZone) {
  try {
    const now = new Date();
    const homeOff = getTimezoneOffset(HOME_ZONE, now);
    const targetOff = getTimezoneOffset(targetZone, now);
    const diffMins = (targetOff - homeOff) / 60000;

    if (diffMins === 0) return "Same time";

    const sign = diffMins > 0 ? "+" : "-";
    const abs = Math.abs(diffMins);
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    return `${sign}${h}h${m > 0 ? ` ${m}m` : ""}`;
  } catch {
    return "";
  }
}

// ─────────────────────────────────────────────────────────────
// CACHE HELPERS
// ─────────────────────────────────────────────────────────────

// this function get the item from the local storage
function cacheGet(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// this function set the item from the local storage
function cacheSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    return null; 
  }
}

// ─────────────────────────────────────────────────────────────
// GEOCODE CAPITAL — returns { zone, lat, lon, city }
// Cached forever 
// ─────────────────────────────────────────────────────────────

async function geocodeCapital(countryCode) {
  const cacheKey = `geocode_capital_${countryCode}`;
  const cached = cacheGet(cacheKey);
  if (cached) return cached;

  const worldCountry = countries.find((c) => c.cca2 === countryCode);
  const ctCountry = ct.getCountry(countryCode);
  const capitalName = worldCountry?.capital?.[0];

  if (!capitalName || !ctCountry?.timezones?.length) return null;

  try {
    const res = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(capitalName)}&count=5&language=en&format=json`,
    );
    const data = await res.json();
    if (!data.results?.length) return null;

    // Prefer result whose timezone is in this country's list
    const match =
      data.results.find((r) => ctCountry.timezones.includes(r.timezone)) ??
      data.results[0];

    const result = {
      zone: match.timezone,
      lat: match.latitude,
      lon: match.longitude,
      city: match.name,
    };

    cacheSet(cacheKey, result); // cache forever
    return result;
  } catch {
    return null;
  }
}

// ─────────────────────────────────────────────────────────────
// GEOCODE ZONE CITY — returns { lat, lon, city }
// Cached forever
// ─────────────────────────────────────────────────────────────

async function geocodeZone(zone) {
  const cacheKey = `geocode_zone_${zone.replace(/\//g, "_")}`;
  const cached = cacheGet(cacheKey);
  if (cached) return cached;

  const cityName = zone.split("/").pop().replace(/_/g, " ");

  try {
    const res = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=en&format=json`,
    );
    const data = await res.json();
    if (!data.results?.length) return null;

    const result = {
      lat: data.results[0].latitude,
      lon: data.results[0].longitude,
      city: data.results[0].name,
    };

    cacheSet(cacheKey, result); // cache forever
    return result;
  } catch {
    return null;
  }
}

// ─────────────────────────────────────────────────────────────
// GET WEATHER — cached 30 min, coords passed in
// ─────────────────────────────────────────────────────────────

async function getWeather(zone, coords) {
  if (!coords) return null;

  const cacheKey = `weather_${zone.replace(/\//g, "_")}`;
  const cached = cacheGet(cacheKey);

  if (cached && (Date.now() - cached.timestamp) < WEATHER_TTL) {
    return cached.data;
  }

  try {
    const res = await fetch(
      `https://api.open-meteo.com/v1/forecast` +
        `?latitude=${coords.lat}&longitude=${coords.lon}` +
        `&current=temperature_2m,weathercode&temperature_unit=celsius`,
    );
    const raw = await res.json();
    const data = {
      temp: Math.round(raw.current.temperature_2m),
      condition: decodeWeatherCode(raw.current.weathercode),
      city: coords.city,
    };

    cacheSet(cacheKey, { data, timestamp: Date.now() });
    return data;
  } catch {
    return null;
  }
}

// ─────────────────────────────────────────────────────────────
// FALLBACK DATA — for unsupported countries
// ─────────────────────────────────────────────────────────────

function buildFallbackData(countryCode) {
  const worldCountry = countries.find((c) => c.cca2 === countryCode);
  const now = new Date();
  return {
    id: countryCode.toLowerCase(),
    name: worldCountry?.name?.common ?? countryCode,
    timezone: "UTC",
    weather: { temp: "--", condition: { label: "NA", icon: "🌍" }, city: "NA" },
    regionalTimezones: [
      {
        name: "UTC",
        zone: "UTC",
        offsetLabel: "+0h",
        currentTime: formatInTimeZone(now, "UTC", "hh:mm aa"),
        weather: {
          temp: "--",
          condition: { label: "NA", icon: "🌍" },
          city: "NA",
        },
      },
    ],
  };
}

// ─────────────────────────────────────────────────────────────
// BUILD REGIONAL TIMEZONE ENTRY
// ─────────────────────────────────────────────────────────────

async function buildRegionalEntry(zone, capitalZone, capitalGeocode) {
  try {
    const now = new Date();
    const { city, abbreviation } = getZoneLabel(zone);

    // Reuse capital geocode if this is the capital zone — saves one API call
    const coords =
      zone === capitalZone ? capitalGeocode : await geocodeZone(zone);

    const weather = await getWeather(zone, coords);

    return {
      name: `${city} (${abbreviation})`,
      zone,
      offsetLabel: getOffsetFromHome(zone),
      currentTime: formatInTimeZone(now, zone, "hh:mm aa"),
      weather: weather ?? {
        temp: "--",
        condition: { label: "NA", icon: "🌍" },
        city:"NA",
      },
    };
  } catch {
    return null;
  }
}

// ─────────────────────────────────────────────────────────────
// DEDUPLICATE ZONES — remove zones with identical current offset
// ─────────────────────────────────────────────────────────────

function deduplicateZones(timezones) {
  const now = new Date();
  const seen = new Set();

  return timezones
    .map((zone) => {
      try {
        return { zone, offsetMs: getTimezoneOffset(zone, now) };
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .filter(({ offsetMs }) => {
      if (seen.has(offsetMs)) return false;
      seen.add(offsetMs);
      return true;
    })
    .map(({ zone }) => zone);
}

// ─────────────────────────────────────────────────────────────
// MAIN FUNCTION
// ─────────────────────────────────────────────────────────────

async function buildCountryTimezoneData(countryCode) {
  // 1. Unsupported country
  if (UNSUPPORTED.has(countryCode)) {
    return buildFallbackData(countryCode);
  }

  // 2. Manual override (e.g. Kosovo)
  if (MANUAL_OVERRIDES[countryCode]) {
    const override = MANUAL_OVERRIDES[countryCode];
    const coords = await geocodeZone(override.timezone);
    const weather = await getWeather(override.timezone, coords);
    const now = new Date();

    return {
      id: countryCode.toLowerCase(),
      name: override.name,
      timezone: override.timezone,
      weather: weather ?? {
        temp: "--",
        condition: { label: "N/A", icon: "🌍" },
        city: "",
      },
      regionalTimezones: [
        {
          name: getZoneLabel(override.timezone).city,
          zone: override.timezone,
          offsetLabel: getOffsetFromHome(override.timezone),
          currentTime: formatInTimeZone(now, override.timezone, "hh:mm aa"),
          weather: weather ?? {
            temp: "--",
            condition: { label: "N/A", icon: "🌍" },
            city: "",
          },
        },
      ],
    };
  }

  // 3. Normal flow
  const ctCountry = ct.getCountry(countryCode);
  if (!ctCountry?.timezones?.length) return buildFallbackData(countryCode);

  // Single geocode call for capital —> gives us zone + coords in one shot
  const capitalGeocode = await geocodeCapital(countryCode);
  const capitalZone = capitalGeocode?.zone ?? ctCountry.timezones[0];
  const capitalWeather = await getWeather(capitalZone, capitalGeocode);

  // Deduplicate zones by current offset
  const uniqueZones = deduplicateZones(ctCountry.timezones);

  // Build each regional entry —> capital zone reuses geocode, others geocode themselves
  const regionalTimezones = (
    await Promise.all(
      uniqueZones.map((zone) =>
        buildRegionalEntry(zone, capitalZone, capitalGeocode),
      ),
    )
  ).filter(Boolean);

  return {
    id: countryCode.toLowerCase(),
    name: ctCountry.name,
    timezone: capitalZone,
    weather: capitalWeather ?? {
      temp: "--",
      condition: { label: "N/A", icon: "🌍" },
      city: "",
    },
    regionalTimezones
  };
}

// ─────────────────────────────────────────────────────────────
// EXPORTS
// ─────────────────────────────────────────────────────────────

export {
  buildCountryTimezoneData,
  getOffsetFromHome,
  getZoneLabel,
  cacheGet,
  cacheSet,
  decodeWeatherCode,
};

// Sample output

/* 

  {
  id: 'nz',
  name: 'New Zealand',
  timezone: 'Pacific/Auckland',
  weather: {
    temp: 11,
    condition: { label: 'Clear', icon: '☀️' },
    city: 'Wellington'
  },
  regionalTimezones: [
    {
      name: 'Auckland (New Zealand Standard Time)',
      zone: 'Pacific/Auckland',
      offsetLabel: '+6h 30m',
      currentTime: '08:31 PM',
      weather: {
        temp: 11,
        condition: { label: 'Clear', icon: '☀️' },
        city: 'Wellington'
      }
    },
    {
      name: 'Chatham (Chatham Standard Time)',
      zone: 'Pacific/Chatham',
      offsetLabel: '+7h 15m',
      currentTime: '09:16 PM',
      weather: {
        temp: 11,
        condition: { label: 'Clear', icon: '☀️' },
        city: 'Wellington'
      }
    }
  ]
}

*/