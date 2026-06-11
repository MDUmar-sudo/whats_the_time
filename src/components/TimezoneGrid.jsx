import { useContext, useState } from "react";
import { SelectedCountryTimezoneContext } from "../hooks/context/SelectedTimezoneContext";

export default function TimezoneGrid({
  selectedCountryName,
  regionalTimezones,
  timeTick,
}) {
  // Calculate dynamic offset from IST (UTC+5:30)
  const getDynamicOffsetLabel = (zone) => {
    try {
      const d = new Date();
      const getTzOffset = (tz) => {
        const tzDate = new Date(d.toLocaleString("en-US", { timeZone: tz }));
        const utcDate = new Date(
          d.toLocaleString("en-US", { timeZone: "UTC" }),
        );
        return (tzDate.getTime() - utcDate.getTime()) / 60000;
      };

      const istOffset = 330; // IST is +330 minutes
      const zoneOffset = getTzOffset(zone);
      const diffMins = zoneOffset - istOffset;

      if (diffMins === 0) return "Same as IST";

      const sign = diffMins > 0 ? "+" : "-";
      const absMins = Math.abs(diffMins);
      const h = Math.floor(absMins / 60);
      const m = Math.round(absMins % 60);

      return `${sign}${h}h${m > 0 ? ` ${m}m` : ""}`;
    } catch (e) {
      console.error(e);
    }
  };

  // Get current formatted time and date status for a specific timezone
  const getTzTimeAndDateInfo = (zone) => {
    try {
      const options = {
        timeZone: zone,
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      };

      const formatter = new Intl.DateTimeFormat("en-US", options);
      const parts = formatter.formatToParts(timeTick);

      const hour = parts.find((p) => p.type === "hour")?.value || "12";
      const minute = parts.find((p) => p.type === "minute")?.value || "00";
      const ampm = parts.find((p) => p.type === "dayPeriod")?.value || "AM";

      // Determine if it is Yesterday, Today, or Tomorrow relative to India
      const istDateStr = timeTick.toLocaleDateString("en-US", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "numeric",
        day: "numeric",
      });
      const tzDateStr = timeTick.toLocaleDateString("en-US", {
        timeZone: zone,
        year: "numeric",
        month: "numeric",
        day: "numeric",
      });

      const istD = new Date(istDateStr);
      const tzD = new Date(tzDateStr);
      const timeDiff = tzD.getTime() - istD.getTime();
      const dayDiff = Math.round(timeDiff / (1000 * 60 * 60 * 24));

      let relativeDay = "";
      if (dayDiff < 0) {
        relativeDay = "Yesterday";
      } else if (dayDiff > 0) {
        relativeDay = "Tomorrow";
      }

      return {
        time: `${hour}:${minute} ${ampm}`,
        relativeDay,
      };
    } catch (e) {
      return { time: "12:00 AM", relativeDay: "" };
    }
  };

  // using the selected country context
  const selectedCountryValues = useContext(SelectedCountryTimezoneContext);
  const [selectedZoneCard, setSelectedZoneCard] = useState(null);

  return (
    <section className="glass-card rounded-2xl p-stack-lg mt-stack-md flex flex-col gap-stack-lg transition-colors duration-300">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-outline-variant/20 pb-4 transition-colors duration-300">
        <h2 className="font-headline-md text-headline-md dark:text-on-surface text-on-primary break-words">
          Regional Time Zones in {selectedCountryName}
        </h2>

        <span className="dark:text-primary text-[#1e3a8a] font-label-sm text-label-sm shrink-0">
          {regionalTimezones.length}{" "}
          {regionalTimezones.length === 1 ? "Zone" : "Zones"}
        </span>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-stack-md">
        {regionalTimezones.map((region, idx) => {
          const { time, relativeDay } = getTzTimeAndDateInfo(region.zone);
          const offsetLabel =
            getDynamicOffsetLabel(region.zone) || region.offsetLabel;

          return (
            <div
              key={idx}
              className={`dark:bg-surface-variant/20 bg-[#475569] border dark:border-outline-variant/10 border-white/40 dark:hover:bg-surface-variant/40 hover:bg-blue-900 hover:scale-[1.02] transition-all duration-300 rounded-xl p-4 cursor-pointer flex flex-col justify-between min-h-[110px]  
                ${selectedZoneCard === idx ? "ring-3 dark:ring-gray-600 ring-[#a3a3a3]" : "ring-0"}
                `}
              // changing the context state of selected country
              onClick={() => {
                setSelectedZoneCard(idx);
                selectedCountryValues.setSelectedCountry((prevData) => ({
                  ...prevData,
                  timezone: region.zone,
                  weather: region.weather,
                }));
              }}
            >
              <div>
                <div
                  className="font-label-sm text-label-sm text-outline mb-1.5 truncate"
                  title={region.name}
                >
                  {region.name}
                  {region.weather && (
                    <div className="bg-secondary-container/30 text-secondary-fixed px-3 py-1.5 w-20 mt-2 rounded-full flex items-center gap-2 backdrop-blur-sm transition-all duration-300 hover:scale-105">
                      {region.weather.condition.icon}
                      <span className="font-label-sm text-label-sm font-semibold">
                        {region.weather.temp}°C
                      </span>
                    </div>
                  )}
                </div>
                <div className="font-headline-md text-headline-md text-on-surface tracking-tight">
                  {time}
                </div>
              </div>

              <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-outline-variant/5">
                <span
                  className={`text-xs font-semibold ${
                    offsetLabel.startsWith("+")
                      ? "text-primary"
                      : "text-secondary-fixed-dim"
                  }`}
                >
                  {offsetLabel}
                </span>

                {relativeDay && (
                  <span
                    className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded ${
                      relativeDay === "Yesterday"
                        ? "bg-error-container text-error"
                        : "bg-tertiary-container/30 text-tertiary"
                    }`}
                  >
                    {relativeDay}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
