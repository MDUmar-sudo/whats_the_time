import { useState, useEffect,useContext } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { country_data } from "../data/countryData";
import { buildCountryTimezoneData } from "../data/countryTimezoneData";
import { SelectedHomeCountryContext, cacheSet } from "../hooks/context/HomeCountryContext";

const HomeEditPopUp = ({ isOpen, onClose }) => {

  const currentHomeTimezone = useContext(SelectedHomeCountryContext);
  const [countrySelectorDropdownOpen, setCountrySelectorDropdownOpen] = useState(false);
  const [timezoneSelectorDropdownOpen, setTimezoneSelectorDropdownOpen] = useState(false);
  const [selectedCountryId, setSelectedCountryId] = useState(
    currentHomeTimezone?.homeData?.id ?? "IN",
  );
  const [selectedLocalTimezone, setSelectedLocalTimezone] = useState(
    currentHomeTimezone?.homeData?.timezone ?? "",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [timezoneData, setTimezoneData] = useState([]);


  useEffect(() => {
    async function load() {
      try {
        const ctCountry = await buildCountryTimezoneData(
          selectedCountryId?.toUpperCase(),
        );
        const availableZones = ctCountry?.regionalTimezones ?? [];
        setTimezoneData(availableZones || []);
      } catch (err) {
        console.error("Failed to load timezone data:", err);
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

  // logic for closing dropdown when clicked outside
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

  // logic for closing timezone dropdown when clicked outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        timezoneSelectorDropdownOpen &&
        !e.target.closest("#timezone-selector-dropdown")
      ) {
        setTimezoneSelectorDropdownOpen(false);
        setSearchQuery("");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [timezoneSelectorDropdownOpen]);

  //  saves the after confirmation and cache the data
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

    // Persist long-term: never expires until user changes it again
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
          className="fixed inset-0 z-100 dark:bg-black/50 bg-white/10 backdrop-blur-md flex items-center justify-center px-4"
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

            {/* ─── Country Dropdown & Search ─────────────────────────── */}
            <div
              id="country-selector-dropdown"
              className=" w-full flex flex-col gap-2 relative my-4"
            >
              <label className="text-xs font-semibold dark:text-outline text-gray-800 px-1">
                Select Home Country
              </label>

              {/* Trigger Button */}
              <button
                onClick={() => setCountrySelectorDropdownOpen((prev) => !prev)}
                className="w-full dark:bg-surface bg-surface/70 border border-outline-variant/30 text-on-surface font-semibold text-sm rounded-lg p-2 flex items-center justify-between"
              >
                <span>
                  {country_data.find((c) => c.id === selectedCountryId)?.flag}{" "}
                  {country_data.find((c) => c.id === selectedCountryId)?.name}
                </span>
                <span
                  className="material-symbols-outlined text-[18px] text-outline transition-transform duration-200"
                  style={{
                    transform: countrySelectorDropdownOpen
                      ? "rotate(180deg)"
                      : "rotate(0deg)",
                  }}
                >
                  keyboard_arrow_down
                </span>
              </button>

              {/* Dropdown Panel */}
              {countrySelectorDropdownOpen && (
                <div className="absolute left-1 right-1 top-[calc(100%+2px)] z-50 flex flex-col border border-outline-variant/20 rounded-lg  dark:bg-surface/95 bg-surface/50 backdrop-blur-sm shadow-lg">
                  {/* Search input */}
                  <div className="p-2 border-b border-outline-variant/20 sticky top-0 dark:bg-surface/95 bg-surface/30">
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 dark:text-outline text-gray-800 text-[18px]">
                        search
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
                          className="cursor-pointer absolute right-2.5 top-2/3 -translate-y-1/2 dark:text-outline text-gray-800 hover:text-on-surface transition-colors"
                        >
                          <span className="material-symbols-outlined text-[16px] ">
                            close
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Scrollable List */}
                  <div className="z-50 flex flex-col gap-0.5 max-h-52 overflow-y-auto p-1">
                    {filteredCountries.length > 0 ? (
                      filteredCountries.map((country) => (
                        <button
                          key={country.id}
                          onClick={() => {
                            setSelectedCountryId(country.id);
                            setCountrySelectorDropdownOpen(false);
                            setSelectedLocalTimezone("");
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
                        <span className="material-symbols-outlined text-2xl">
                          travel_explore
                        </span>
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

            {/* ─── Timezone Selector ──────────────────────── */}
            {timezoneData.length > 0 && (
              <div
                id="timezone-selector-dropdown"
                className=" w-full flex flex-col gap-2 relative my-4"
              >
                <label className="text-xs font-semibold dark:text-outline text-gray-800 px-1">
                  Select Local Timezone
                </label>

                {/* Trigger Button */}
                <button
                  onClick={() =>
                    setTimezoneSelectorDropdownOpen((prev) => !prev)
                  }
                  className="w-full dark:bg-surface bg-surface/70 border border-outline-variant/30 text-on-surface font-semibold text-sm rounded-lg p-2 flex items-center justify-between"
                >
                  <span>{selectedLocalTimezone}</span>
                  <span
                    className="material-symbols-outlined text-[18px] text-outline transition-transform duration-200"
                    style={{
                      transform: timezoneSelectorDropdownOpen
                        ? "rotate(180deg)"
                        : "rotate(0deg)",
                    }}
                  >
                    keyboard_arrow_down
                  </span>
                </button>

                {/* Dropdown Panel */}
                {timezoneSelectorDropdownOpen && (
                  <div className="absolute left-1 right-1 top-[calc(100%+2px)] z-50 flex flex-col rounded-lg border border-outline-variant/20  dark:bg-surface/95 bg-surface/50 backdrop-blur-sm shadow-lg">
                    {/* Scrollable List */}
                    <div className="z-50 flex flex-col gap-0.5 max-h-52 overflow-y-auto p-1">
                      {timezoneData.length > 0 ? (
                        timezoneData.map((data, id) => (
                          <button
                            key={id}
                            onClick={() => {
                              setSelectedLocalTimezone(data.zone);
                              setTimezoneSelectorDropdownOpen(false);
                            }}
                            className={`cursor-pointer flex items-center gap-3 px-3 py-2 rounded-lg text-left text-sm transition-all duration-15 text-on-surface-variant hover:bg-surface-variant/20 hover:text-on-surface"
                          `}
                          >
                            <span className="text-base leading-none">
                              {data.name}
                            </span>
                          </button>
                        ))
                      ) : (
                        <div className="flex flex-col items-center justify-center gap-2 py-6 text-outline">
                          <span className="material-symbols-outlined text-2xl">
                            NA
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ─── Actions ─────────────────────────────────── */}
            <div className="flex gap-3 mt-auto">
              <button
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl font-semibold text-sm dark:text-on-surface-variant text-on-primary border border-outline-variant/20 hover:bg-surface-variant/20 transition-all duration-200"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="flex-1 py-2.5 rounded-xl font-semibold text-sm bg-primary text-on-primary hover:opacity-90 transition-all duration-200 shadow-lg shadow-primary/20"
              >
                Confirm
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
