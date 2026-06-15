import { useState, useEffect, useMemo } from "react";
import { country_data } from "./data/countryData";
import { buildCountryTimezoneData } from "./data/countryTimezoneData";
import ClockCard from "./components/ClockCard";
import MeetingPlanner from "./components/MeetingPlanner";
import CurrencyConverter from "./components/CurrencyConverter";
import TimezoneGrid from "./components/TimezoneGrid";

import { SelectedCountryTimezoneContext } from "./hooks/context/SelectedTimezoneContext";
import {
  SelectedHomeCountryContext,
  getPersistedHome,
} from "./hooks/context/HomeCountryContext";
import { ClockCardSkeleton,OffsetBannerSkeleton,MeetingPlannerSkeleton } from "./components/FakeLoadSkeleton";
import Navbar from "./components/ui/Navbar";
import { useTheme } from "./hooks/theme";
import Footer from "./components/ui/Footer";



export default function App() {
  const { theme, toggleTheme } = useTheme();

  // Hooks for search input
  const [searchQuery, setSearchQuery] = useState("");

  // Hooks for mobile dropdown visibilty and search input
  const [mobileDropdownOpen, setMobileDropdownOpen] = useState(false);
  const [mobileSearchQuery, setMobileSearchQuery] = useState("");

  // search logic filter for mobile
  const mobileFilteredCountries = country_data
    .filter((c) => c.id !== "IN")
    .filter(
      (c) =>
        c.name.toLowerCase().includes(mobileSearchQuery.toLowerCase()) ||
        c.id.toLowerCase().includes(mobileSearchQuery.toLowerCase()),
    );

  // logic for closing dropdown when clicked outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (mobileDropdownOpen && !e.target.closest("#mobile-country-selector")) {
        setMobileDropdownOpen(false);
        setMobileSearchQuery("");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [mobileDropdownOpen]);

  // Hooks for country selection & current time
  const [selectedCountryId, setSelectedCountryId] = useState("NZ");
  const [timeTick, setTimeTick] = useState(new Date());

  // Hooks for getting home & selected country data and showing it on UI
  const [homeData, setHomeData] = useState(null);

  const [selectedCountry, setSelectedCountry] = useState(() =>
    country_data.find((c) => {
      c.id.toUpperCase() === "NZ";
    }),
  );
  const homeContextValue = useMemo(
    () => ({ homeData, setHomeData }),
    [homeData],
  );

  const selectedContextValue = useMemo(
    () => ({ selectedCountry, setSelectedCountry }),
    [selectedCountry],
  );

  //search logic filter
  const filteredCountries = country_data
    .filter((c) => c.id !== (homeData?.id || "IN"))
    .filter(
      (c) =>
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.id.toLowerCase().includes(searchQuery.toLowerCase()), // allows "US", "GB" etc
  );
  
  useEffect(() => {
    const timer = setInterval(() => setTimeTick(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  //  Async Load Home (Load persisted home country on first mount)
  useEffect(() => {
    async function loadHome() {
      const { countryId, timezone } = getPersistedHome();
      const countryInfo =
        country_data.find((c) => c.id === countryId) ??
        country_data.find((c) => c.id === "IN");
      const built = await buildCountryTimezoneData(countryId);

      setHomeData({
        ...countryInfo,
        timezone: timezone || built?.timezone || "Asia/Kolkata",
        regionalTimezones: built?.regionalTimezones ?? [],
        weather: built.weather || {
          temp: "NA",
          condition: { label: " ", icon: " " },
          city: " ",
        },
      });
    }
    loadHome();
  }, []);

  // Async Load Selected Country time zone & basic data
  useEffect(() => {
    async function load() {
      try {
        const base = country_data.find(
          (c) => c.id.toUpperCase() === selectedCountryId.toUpperCase(),
        );
        const built = await buildCountryTimezoneData(
          selectedCountryId.toUpperCase(),
        );
        setSelectedCountry({
          ...base,
          timezone: built.timezone || " ",
          regionalTimezones: built.regionalTimezones || [],
          weather: built.weather || {
            temp: "NA",
            condition: { label: " ", icon: " " },
            city: " ",
          },
        });
        console.log(built);
      } catch (err) {
        console.error("Failed to load selected country:", err);
      }
    }
    load();
  }, [selectedCountryId]);

  const getOffsetDiffHours = (tz1, tz2) => {
    if (!tz1 || !tz2) return { hours: 0, mins: 0, isAhead: false };
    try {
      const now = new Date();
      const getTzOffset = (tz) => {
        const tzDate = new Date(now.toLocaleString("en-US", { timeZone: tz }));
        const utcDate = new Date(
          now.toLocaleString("en-US", { timeZone: "UTC" }),
        );
        return (tzDate.getTime() - utcDate.getTime()) / 60000;
      };
      const diffMins = getTzOffset(tz2) - getTzOffset(tz1);
      const absDiff = Math.abs(diffMins);
      return {
        hours: Math.floor(absDiff / 60),
        mins: Math.round(absDiff % 60),
        isAhead: diffMins > 0,
      };
    } catch {
      return { hours: 0, mins: 0, isAhead: false };
    }
  };

  const offsetInfo = getOffsetDiffHours(
    homeData?.timezone,
    selectedCountry?.timezone,
  );

  return (
    <SelectedHomeCountryContext.Provider value={homeContextValue}>
      <SelectedCountryTimezoneContext.Provider value={selectedContextValue}>
        <>
          <div className=" dark:bg-background bg-[#f6e0e0] text-on-background min-h-screen font-body-md text-body-md overflow-x-hidden transition-colors duration-300">
            {/* Navigation Bar */}
            <Navbar toggleTheme={toggleTheme} />

            <div className="flex pt-16 min-h-screen">
              {/* Country slector for big screen */}
              <aside className="fixed left-0 top-16 h-[calc(100vh-64px)] w-64 hidden lg:flex flex-col dark:bg-surface-container-low/40 bg-white/10 backdrop-blur-2xl p-stack-md z-40 transition-colors duration-300">
                {/* Search Input */}
                <div className="relative mb-3">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 dark:text-outline text-gray-800 text-[18px]">
                    search
                  </span>
                  <input
                    type="text"
                    placeholder="Search country"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full cursor-pointer dark:bg-surface-variant/20 bg-surface-variant/50 border dark:border-outline-variant/20 border-outline-variant/50  rounded-lg pl-9 pr-8 py-2 text-xs dark:text-on-surface text-gray-800 dark:placeholder:text-outline placeholder:teext-gray-800 focus:outline-none focus:ring-1 dark:focus:ring-primary focus:ring-on-primary dark:focus:border-primary focus:border-on-primary transition-all duration-200"
                  />
                  {/* Clear button */}
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2.5 top-2/3 -translate-y-1/2 dark:text-outline text-gray-800 hover:text-on-surface transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]">
                        close
                      </span>
                    </button>
                  )}
                </div>

                {/* Label */}
                <div className="font-label-sm text-[10px] dark:text-outline text-on-primary uppercase tracking-wider px-1 mb-2">
                  {filteredCountries.length > 0
                    ? `${filteredCountries.length} countries`
                    : "No results"}
                </div>

                {/* Country List */}
                <div className="flex flex-col gap-1 overflow-y-auto flex-1 pr-1">
                  {filteredCountries.length > 0 ? (
                    filteredCountries.map((country) => (
                      <button
                        key={country.id}
                        onClick={() => {
                          setSelectedCountryId(country.id);
                          setSearchQuery(""); // clear search on select
                        }}
                        className={`cursor-pointer flex items-center gap-3 p-2.5 rounded-lg text-left transition-all duration-200 active:translate-x-0.5 ${
                          selectedCountryId === country.id
                            ? "dark:bg-primary-container/30 bg-primary-container/60 dark:text-primary text-on-primary font-semibold"
                            : "dark:text-on-surface-variant text-gray-700 dark:hover:bg-surface-variant/20 hover:bg-surface-variant/50 dark:hover:text-on-surface hover:text-white"
                        }`}
                      >
                        <span className="text-lg leading-none">
                          {country.flag}
                        </span>
                        <span className="font-label-sm text-xs truncate">
                          {country.name}
                        </span>
                      </button>
                    ))
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-2 py-8 dark:text-outline text-on-primary">
                      <span className="material-symbols-outlined text-3xl">
                        travel_explore
                      </span>
                      <span className="text-xs text-center">
                        No country found for
                        <br />
                        <span className="dark:text-primary text-gray-800 font-medium">
                          "{searchQuery}"
                        </span>
                      </span>
                    </div>
                  )}
                </div>
              </aside>

              <main className="flex-1 lg:ml-64 md:p-6  flex flex-col gap-stack-lg">
                {/* Country selector by small/mobile screen */}
                <div
                  id="mobile-country-selector"
                  className="lg:hidden w-full dark:bg-surface-container-high/40 bg-white/10 p-4 rounded-xl border border-outline-variant/20 flex flex-col gap-2 relative"
                >
                  <label className="text-xs font-semibold dark:text-outline text-gray-800 px-1">
                    Select Client Country
                  </label>

                  {/* Trigger Button */}
                  <button
                    onClick={() => setMobileDropdownOpen((prev) => !prev)}
                    className="w-full dark:bg-surface bg-surface/50 border border-outline-variant/30 text-on-surface font-semibold text-sm rounded-lg p-2 flex items-center justify-between"
                  >
                    <span>
                      {
                        country_data.find((c) => c.id === selectedCountryId)
                          ?.flag
                      }{" "}
                      {
                        country_data.find((c) => c.id === selectedCountryId)
                          ?.name
                      }
                    </span>
                    <span
                      className="material-symbols-outlined text-[18px] dark:text-outline text-gray-800 transition-transform duration-200"
                      style={{
                        transform: mobileDropdownOpen
                          ? "rotate(180deg)"
                          : "rotate(0deg)",
                      }}
                    >
                      keyboard_arrow_down
                    </span>
                  </button>

                  {/* Dropdown Panel */}
                  {mobileDropdownOpen && (
                    <div className="absolute left-4 right-4 top-[calc(100%-8px)] z-999 flex flex-col border border-outline-variant/20  dark:bg-surface/95 bg-surface/50 backdrop-blur-sm shadow-lg">
                      {/* Search input */}
                      <div className="p-2 border-b border-outline-variant/20 sticky top-0 dark:bg-surface/95 bg-surface/30">
                        <div className="relative">
                          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 dark:text-outline text-gray-800 text-[18px]">
                            search
                          </span>
                          <input
                            type="text"
                            placeholder="Search country"
                            value={mobileSearchQuery}
                            onChange={(e) =>
                              setMobileSearchQuery(e.target.value)
                            }
                            autoFocus
                            className="w-full cursor-pointer bg-surface-variant/20 border border-outline-variant/20 rounded-lg pl-9 pr-8 py-2 text-xs text-on-surface dark:placeholder:text-outline placeholder:text-gray-900 focus:outline-none focus:ring-1 focus:ring-primary transition-all duration-200"
                          />
                          {mobileSearchQuery && (
                            <button
                              onClick={() => setMobileSearchQuery("")}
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
                        {mobileFilteredCountries.length > 0 ? (
                          mobileFilteredCountries.map((country) => (
                            <button
                              key={country.id}
                              onClick={() => {
                                setSelectedCountryId(country.id);
                                setMobileDropdownOpen(false);
                                setMobileSearchQuery("");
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
                                "{mobileSearchQuery}"
                              </span>
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <section className="flex flex-col-reverse xl:flex-row gap-stack-lg">
                  {/* Home Clock */}
                  {homeData ? (
                    <ClockCard
                      title={homeData.name}
                      capital={homeData.capital}
                      subtitle={homeData.timezone}
                      timezone={homeData.timezone}
                      weather={homeData.weather}
                      colorTheme="tertiary"
                      isHome={true}
                      timeTick={timeTick}
                    />
                  ) : (
                    <ClockCardSkeleton />
                  )}

                  <div className="xl:w-[50%] flex flex-col gap-stack-lg">
                    {homeData && selectedCountry ? (
                      <>
                        <div className="glass-card rounded-2xl p-stack-md text-center">
                          <div className="dark:text-on-surface text-on-primary">
                            {homeData.name} is{" "}
                            <span className="dark:text-primary text-blue-500 font-bold">
                              {offsetInfo.hours}h{" "}
                              {offsetInfo.mins > 0
                                ? `${offsetInfo.mins}m `
                                : ""}
                            </span>
                            {offsetInfo.isAhead ? "behind" : "ahead of"}{" "}
                            {selectedCountry?.name}
                          </div>
                        </div>
                        <MeetingPlanner
                          selectedCountry={selectedCountry?.name}
                          clientTimezone={selectedCountry?.timezone}
                          timeTick={timeTick}
                        />
                      </>
                    ) : (
                      <>
                        <OffsetBannerSkeleton />
                        <MeetingPlannerSkeleton />
                      </>
                    )}
                  </div>

                  {/* Selected Country Clock */}
                  {selectedCountry ? (
                    <ClockCard
                      title={selectedCountry.name}
                      capital={selectedCountry.capital}
                      subtitle={selectedCountry.timezone}
                      timezone={selectedCountry.timezone}
                      weather={selectedCountry.weather}
                      colorTheme="secondary"
                      timeTick={timeTick}
                    />
                  ) : (
                    <ClockCardSkeleton />
                  )}
                </section>

                <TimezoneGrid
                  selectedCountryName={selectedCountry?.name}
                  regionalTimezones={selectedCountry?.regionalTimezones || []}
                  timeTick={timeTick}
                />
                <CurrencyConverter
                  targetFromCurrency={selectedCountry?.currencyCode}
                  targetToCurrency={homeData?.currencyCode}
                />
              </main>
            </div>
            <Footer />
          </div>
        </>
      </SelectedCountryTimezoneContext.Provider>
    </SelectedHomeCountryContext.Provider>
  );
}
