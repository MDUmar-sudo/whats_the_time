import { useState, useEffect, useContext } from "react";
import { Search, X, MapPinSearch, ChevronDown } from "lucide-react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";

import { country_data } from "../data/countryData";
import { buildCountryTimezoneData } from "../data/countryTimezoneData";
import {
  SelectedHomeCountryContext,
  cacheSet,
} from "../hooks/context/HomeCountryContext";

const HomeEditPopUp = ({ isOpen, onClose }) => {
  const currentHomeTimezone = useContext(SelectedHomeCountryContext);
  const [countrySelectorDropdownOpen, setCountrySelectorDropdownOpen] =
    useState(false);
  const [timezoneSelectorDropdownOpen, setTimezoneSelectorDropdownOpen] =
    useState(false);
  const [selectedCountryId, setSelectedCountryId] = useState(
    currentHomeTimezone?.homeData?.id ?? "IN",
  );
  const [selectedLocalTimezone, setSelectedLocalTimezone] = useState(
    currentHomeTimezone?.homeData?.timezone ?? "",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [timezoneData, setTimezoneData] = useState([]);
  const [timezonesLoading, setTimezonesLoading] = useState(false); // ← new

  useEffect(() => {
    async function load() {
      setTimezonesLoading(true); // ← start loading
      setTimezoneData([]); // ← clear previous country's zones
      try {
        const ctCountry = await buildCountryTimezoneData(
          selectedCountryId?.toUpperCase(),
        );
        const availableZones = ctCountry?.regionalTimezones ?? [];
        setTimezoneData(availableZones || []);
      } catch (err) {
        console.error("Failed to load timezone data:", err);
      } finally {
        setTimezonesLoading(false); // ← done
      }
    }
    load();
  }, [selectedCountryId]);

  // Search logic
  const filteredCountries = country_data.filter(
    (c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.id.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  // Close country dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        countrySelectorDropdownOpen &&
        !e.target.closest("#country-selector-dropdown")
      ) {
        setCountrySelectorDropdownOpen(false);
        setSearchQuery("");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [countrySelectorDropdownOpen]);

  // Close timezone dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        timezoneSelectorDropdownOpen &&
        !e.target.closest("#timezone-selector-dropdown")
      ) {
        setTimezoneSelectorDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [timezoneSelectorDropdownOpen]);

  // Save and cache
  const handleSave = async () => {
    const zone = selectedLocalTimezone || timezoneData[0]?.zone;
    if (!zone) return;

    const countryInfo = country_data.find((c) => c.id === selectedCountryId);
    const built = await buildCountryTimezoneData(
      selectedCountryId.toUpperCase(),
    );

    const newHomeData = {
      ...countryInfo,
      timezone: zone,
      regionalTimezones: built?.regionalTimezones ?? [],
    };

    cacheSet("home_country_id", selectedCountryId, true);
    cacheSet("home_timezone", zone, true);
    currentHomeTimezone.setHomeData(newHomeData);
    onClose();
  };

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-100 bg-black/50 backdrop-blur-md flex items-center justify-center px-4"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 10 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md glass-card rounded-2xl shadow-2xl border border-outline-variant/20 p-6 relative max-h-[90vh] flex flex-col"
          >
            {/* Close button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-surface-variant/20 transition-colors"
            >
              <X className="w-5 h-5 dark:text-on-surface-variant text-on-primary" />
            </button>

            <h2 className="font-headline-md text-headline-md dark:text-on-surface text-on-primary mb-1">
              Change Home Country
            </h2>
            <p className="font-label-sm text-label-sm dark:text-on-surface-variant text-on-primary mb-5">
              This sets your reference timezone for all comparisons.
            </p>

            {/* ─── Country Dropdown & Search ──────────────────── */}
            <div
              id="country-selector-dropdown"
              className="w-full flex flex-col gap-2 relative my-4"
            >
              <label className="text-xs font-semibold dark:text-outline text-gray-800 px-1">
                Select Home Country
              </label>

              {/* Trigger */}
              <button
                onClick={() => setCountrySelectorDropdownOpen((prev) => !prev)}
                className="w-full dark:bg-surface bg-surface/70 border border-outline-variant/30 text-on-surface font-semibold text-sm rounded-lg p-2 flex items-center justify-between"
              >
                <span>
                  {country_data.find((c) => c.id === selectedCountryId)?.flag}{" "}
                  {country_data.find((c) => c.id === selectedCountryId)?.name}
                </span>
                <ChevronDown
                  className="text-outline transition-transform duration-200"
                  style={{
                    transform: countrySelectorDropdownOpen
                      ? "rotate(180deg)"
                      : "rotate(0deg)",
                  }}
                />
              </button>

              {/* Dropdown */}
              {countrySelectorDropdownOpen && (
                <div className="absolute left-1 right-1 top-[calc(100%+2px)] z-50 flex flex-col border border-outline-variant/20 rounded-lg dark:bg-surface/95 bg-surface/50 backdrop-blur-sm shadow-lg">
                  <div className="p-2 border-b border-outline-variant/20 sticky top-0 dark:bg-surface/95 bg-surface/30">
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 dark:text-outline text-gray-800">
                        <Search size={16} />
                      </span>
                      <input
                        type="text"
                        placeholder="Search country"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        autoFocus
                        className="w-full cursor-pointer bg-surface-variant/20 border border-outline-variant/20 rounded-lg pl-9 pr-8 py-2 text-xs text-on-surface dark:placeholder:text-outline placeholder:text-gray-900 focus:outline-none focus:ring-1 focus:ring-primary transition-all duration-200"
                      />
                      {searchQuery && (
                        <button
                          onClick={() => setSearchQuery("")}
                          className="cursor-pointer absolute right-2.5 top-1/2 -translate-y-1/2 dark:text-outline text-gray-800 hover:text-on-surface transition-colors"
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-0.5 max-h-52 overflow-y-auto p-1">
                    {filteredCountries.length > 0 ? (
                      filteredCountries.map((country) => (
                        <button
                          key={country.id}
                          onClick={() => {
                            setSelectedCountryId(country.id);
                            setCountrySelectorDropdownOpen(false);
                            setSelectedLocalTimezone("");
                            setTimezoneSelectorDropdownOpen(false);
                            setSearchQuery("");
                          }}
                          className={`cursor-pointer flex items-center gap-3 px-3 py-2 rounded-lg text-left text-sm transition-all duration-150 ${
                            selectedCountryId === country.id
                              ? "bg-primary-container/30 text-primary font-semibold"
                              : "text-on-surface-variant hover:bg-surface-variant/20 hover:text-on-surface"
                          }`}
                        >
                          <span className="text-base leading-none">
                            {country.flag}
                          </span>
                          <span className="truncate">{country.name}</span>
                        </button>
                      ))
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-2 py-6 text-outline">
                        <MapPinSearch size={24} />
                        <span className="text-xs text-center">
                          No country found for{" "}
                          <span className="text-primary font-medium">
                            "{searchQuery}"
                          </span>
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* ─── Timezone Selector ──────────────────────────── */}
            <div
              id="timezone-selector-dropdown"
              className="w-full flex flex-col gap-2 relative my-4"
            >
              <label className="text-xs font-semibold dark:text-outline text-gray-800 px-1">
                Select Local Timezone
              </label>

              {/* Trigger */}
              <button
                onClick={() =>
                  !timezonesLoading &&
                  timezoneData.length > 0 &&
                  setTimezoneSelectorDropdownOpen((prev) => !prev)
                }
                disabled={timezonesLoading || timezoneData.length === 0}
                className={`w-full dark:bg-surface bg-surface/70 border border-outline-variant/30 text-on-surface font-semibold text-sm rounded-lg p-2 flex items-center justify-between transition-opacity duration-200
                  ${
                    timezonesLoading || timezoneData.length === 0
                      ? "opacity-50 cursor-not-allowed"
                      : "cursor-pointer"
                  }`}
              >
                {timezonesLoading ? (
                  // Spinner while fetching
                  <span className="flex items-center gap-2 text-on-surface-variant text-sm font-normal">
                    <span className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin shrink-0" />
                    Fetching timezones...
                  </span>
                ) : (
                  <span className="truncate">
                    {selectedLocalTimezone ||
                      timezoneData[0]?.zone ||
                      "No timezone available"}
                  </span>
                )}
                <ChevronDown
                  className={`text-outline shrink-0 transition-transform duration-200 ${timezonesLoading ? "opacity-0" : ""}`}
                  style={{
                    transform: timezoneSelectorDropdownOpen
                      ? "rotate(180deg)"
                      : "rotate(0deg)",
                  }}
                />
              </button>

              {/* Dropdown */}
              {timezoneSelectorDropdownOpen &&
                !timezonesLoading &&
                timezoneData.length > 0 && (
                  <div className="absolute left-1 right-1 top-[calc(100%+2px)] z-50 flex flex-col rounded-lg border border-outline-variant/20 dark:bg-surface/95 bg-surface/50 backdrop-blur-sm shadow-lg">
                    <div className="flex flex-col gap-0.5 max-h-52 overflow-y-auto p-1">
                      {timezoneData.map((data, id) => (
                        <button
                          key={id}
                          onClick={() => {
                            setSelectedLocalTimezone(data.zone);
                            setTimezoneSelectorDropdownOpen(false);
                          }}
                          className={`cursor-pointer flex items-center gap-3 px-3 py-2 rounded-lg text-left text-sm transition-all duration-150 ${
                            selectedLocalTimezone === data.zone
                              ? "bg-primary-container/30 text-primary font-semibold"
                              : "text-on-surface-variant hover:bg-surface-variant/20 hover:text-on-surface"
                          }`}
                        >
                          <span className="leading-none">{data.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
            </div>

            {/* ─── Actions ────────────────────────────────────── */}
            <div className="flex gap-3 mt-auto">
              <button
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl font-semibold text-sm dark:text-on-surface-variant text-on-primary border border-outline-variant/20 hover:bg-surface-variant/20 transition-all duration-200"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={timezonesLoading}
                className={`flex-1 py-2.5 rounded-xl font-semibold text-sm bg-primary text-on-primary transition-all duration-200 shadow-lg shadow-primary/20
                  ${timezonesLoading ? "opacity-50 cursor-not-allowed" : "hover:opacity-90"}`}
              >
                {timezonesLoading ? "Loading..." : "Confirm"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
};

export default HomeEditPopUp;
