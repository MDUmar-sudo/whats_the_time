import { createContext } from "react";

export const SelectedHomeCountryContext = createContext(null);

export function cacheGet(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function cacheSet(key, value, isLongTerm = false) {
  try {
    if (isLongTerm) {
      localStorage.setItem(key, JSON.stringify(value));
    } else {
      localStorage.setItem(
        key,
        JSON.stringify({ data: value, timestamp: Date.now() }),
      );
    }
  } catch(e) {
      return e;
  }
}

export function getPersistedHome() {
  const countryId = cacheGet("home_country_id");
  const timezone = cacheGet("home_timezone");
  return {
    countryId: countryId ?? "IN",
    timezone: timezone ?? "Asia/Kolkata",
  };
}