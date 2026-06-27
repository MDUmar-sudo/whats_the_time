import { useState, useContext, lazy, Suspense } from "react";

const CountryMapPopup = lazy(() => import("./MapPopUp"));
const preloadMap = () => import("./MapPopUp");
import { CalendarDays, SquarePen, MapPinned } from "lucide-react";

import HomeEditPopUp from "./HomeEditPopUp";
import { SelectedCountryTimezoneContext } from "../hooks/context/SelectedTimezoneContext";

export default function ClockCard({
  title,
  capital,
  subtitle,
  timezone,
  weather,
  colorTheme = "primary",
  isHome = false,
  timeTick, // a Date object
  customTimeStr = null, // if we want to show a specific custom formatted time
}) {
  // Format time and date using timezone
  const getTimeString = (date) => {
    try {
      const options = {
        timeZone: timezone,
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      };

      const formatter = new Intl.DateTimeFormat("en-US", options);
      const parts = formatter.formatToParts(date);

      const hour = parts.find((p) => p.type === "hour")?.value || "12";
      const minute = parts.find((p) => p.type === "minute")?.value || "00";
      const dayPeriod =
        parts.find((p) => p.type === "dayPeriod")?.value || "AM";

      return { time: `${hour}:${minute}`, ampm: dayPeriod };
    } catch (e) {
      console.error("Time formatting error for timezone", timezone, e);
      return { time: "12:00", ampm: "AM" };
    }
  };

  const getDateString = (date) => {
    try {
      const options = {
        timeZone: timezone,
        weekday: "short",
        month: "short",
        day: "numeric",
      };
      return new Intl.DateTimeFormat("en-US", options).format(date);
    } catch (e) {
      return "Wed, Oct 25";
    }
  };

  const { time, ampm } = customTimeStr
    ? customTimeStr
    : getTimeString(timeTick);
  const dateStr = getDateString(timeTick);

  // Gradient themes based on colorTheme prop
  const themeClasses = {
    primary: {
      gradient: "from-primary/50 dark:from-primary/5 to-transparent",

      text: "text-primary dark:text-primary",

      ampm: "text-[#0ea5e9] dark:text-primary/60",

      weatherBg:
        "bg-primary-container/60 dark:bg-primary-container/20 text-primary-fixed-dim",
    },

    secondary: {
      gradient: "from-secondary/10 dark:from-secondary/5 to-transparent",

      text: "text-[#0ea5e9] dark:text-secondary",

      ampm: "text-[#0ea5e9]/70 text-secondary/70 dark:text-secondary/50",

      weatherBg:
        "bg-secondary-container/60 dark:bg-secondary-container/30 dark:text-secondary-fixed text-[#facc15]",
    },

    tertiary: {
      gradient: "from-tertiary/10 dark:from-tertiary/5 to-transparent",

      text: "text-[#22c55e] dark:text-tertiary",

      ampm: "text-[#22c55e]/70 dark:text-tertiary/60",

      weatherBg:
        "bg-tertiary-container/90 dark:bg-tertiary-container/20 dark:text-tertiary-fixed-dim text-[#312e81]",
    },
  };

  const currentTheme = themeClasses[colorTheme] || themeClasses.primary;
  const [isEditHomeOpen, setIsEditHomeOpen] = useState(false);
  const [isMapOpen, setIsMapOpen] = useState(false);
  const { selectedCountry } = useContext(SelectedCountryTimezoneContext);

  const handleClick = () => {
    if (isHome) {
      setIsEditHomeOpen(true);
    } else {
      setIsMapOpen(true);
    }
  };

  return (
    <article className="glass-card flex-1 rounded-2xl p-4 flex flex-col justify-between min-h-[200px] relative overflow-hidden group transition-all duration-300 hover:shadow-lg hover:shadow-primary/5">
      {/* Subtle background gradient */}
      <div
        className={`absolute inset-0 bg-gradient-to-br ${currentTheme.gradient} pointer-events-none`}
      ></div>

      <header className="flex justify-between items-start z-10 w-full">
        <div className="flex-row gap-2">
          <h2 className="font-headline-md text-headline-md dark:text-on-surface text-on-primary">
            {title}
          </h2>
          <h3 className="font-headline-sm text-headline-sm dark:text-on-surface text-on-primary">
            ({capital})
          </h3>
          <p className="font-label-sm text-label-sm dark:text-on-surface-variant text-on-primary-container mt-stack-sm">
            {subtitle}
          </p>
        </div>

        {/* Weather feature */}
        {weather && (
          <div
            className={`${currentTheme.weatherBg} px-3 py-1.5 rounded-full flex items-center gap-2 backdrop-blur-sm transition-all duration-300 hover:scale-105`}
          >
            {weather.condition.icon}
            <span className="font-label-sm text-label-sm font-semibold">
              {weather.temp}°C
            </span>
          </div>
        )}
      </header>

      <div className="z-10 mb-3 w-full mt-2">
        <div
          className={`flex items-baseline gap-2 font-display-time-mobile text-display-time-mobile md:font-display-time md:text-display-time ${currentTheme.text} tracking-tighter`}
        >
          <span>{time}</span>
          <span className={`text-3xl ${currentTheme.ampm}`}>{ampm}</span>
        </div>

        <div className="flex items-center justify-between mt-2">
          <div className="font-body-md text-body-md dark:text-on-surface-variant text-on-primary flex items-center gap-2">
            <span className="text-sm">
              <CalendarDays />
            </span>
            {dateStr}
          </div>
          {/* Button for editing the home country */}
          <div
            className="text-sm dark:opacity-60 cursor-pointer dark:text-on-surface-variant text-on-primary"
            onClick={handleClick}
            onMouseEnter={isHome ? undefined : preloadMap} // ← preload on hover
          >
            {isHome ? <SquarePen /> : <MapPinned />}
          </div>
        </div>
      </div>
      <HomeEditPopUp
        isOpen={isEditHomeOpen}
        onClose={() => setIsEditHomeOpen(false)}
      />
      <Suspense fallback={null}>
        <CountryMapPopup
          isOpen={isMapOpen}
          onClose={() => setIsMapOpen(false)}
          countryId={selectedCountry?.id}
          countryName={selectedCountry?.name}
          flag={selectedCountry?.flag}
        />
      </Suspense>
    </article>
  );
}
