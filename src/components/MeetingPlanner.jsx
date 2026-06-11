import React, { useState, useEffect } from "react";

export default function MeetingPlanner({
  selectedCountry,
  clientTimezone,
  timeTick,
}) {
  const [selectedIstHour, setSelectedIstHour] = useState(10);
  const [selectedIstMinute, setSelectedIstMinute] = useState(30);

  // Initialize selected time from the current IST time
  useEffect(() => {
    try {
      const options = {
        timeZone: "Asia/Kolkata",
        hour: "numeric",
        minute: "numeric",
        hour12: false,
      };
      const formatted = new Intl.DateTimeFormat("en-US", options).format(
        timeTick,
      );
      const [h, m] = formatted.split(":").map(Number);
      if (!isNaN(h) && !isNaN(m)) {
        setSelectedIstHour(h);
        setSelectedIstMinute(m);
      }
    } catch (e) {
      console.error(e);
    }
  }, [timeTick]);

  // Helper to compute offsets relative to UTC
  const getOffsetMinutes = (tz) => {
    try {
      const now = new Date();
      const tzDate = new Date(now.toLocaleString("en-US", { timeZone: tz }));
      const utcDate = new Date(
        now.toLocaleString("en-US", { timeZone: "UTC" }),
      );
      return (tzDate.getTime() - utcDate.getTime()) / 60000;
    } catch (e) {
      return 0;
    }
  };

  const istOffset = 330; // UTC+5:30 in minutes
  const clientOffset = getOffsetMinutes(clientTimezone);
  const offsetDiff = clientOffset - istOffset; // minutes client is ahead(+) or behind(-) India

  // Calculate local time for client given India time
  const convertIstToClient = (istH, istM) => {
    const istTotalMins = istH * 60 + istM;
    const clientTotalMins = istTotalMins + offsetDiff;

    let dayOffset = "Today";
    let normalizedMins = clientTotalMins;

    if (clientTotalMins < 0) {
      dayOffset = "Yesterday";
      normalizedMins = (clientTotalMins + 1440) % 1440;
    } else if (clientTotalMins >= 1440) {
      dayOffset = "Tomorrow";
      normalizedMins = clientTotalMins % 1440;
    }

    const clientH = Math.floor(normalizedMins / 60);
    const clientM = Math.floor(normalizedMins % 60);

    return {
      hours: clientH,
      minutes: clientM,
      dayOffset,
      formatted: `${(clientH % 12 || 12).toString().padStart(2, "0")}:${clientM.toString().padStart(2, "0")} ${clientH >= 12 ? "PM" : "AM"}`,
    };
  };

  const clientTime = convertIstToClient(selectedIstHour, selectedIstMinute);

  // Classify hour as working (9-18), transition (7-9 or 18-21), or off (21-7)
  const getHourStatus = (hour) => {
    if (hour >= 9 && hour < 18) return "working";
    if ((hour >= 7 && hour < 9) || (hour >= 18 && hour < 21))
      return "transition";
    return "off";
  };

  const getSlotSuitability = (istH, istM = 0) => {
    const clientObj = convertIstToClient(istH, istM);
    const istStatus = getHourStatus(istH);
    const clientStatus = getHourStatus(clientObj.hours);

    if (istStatus === "off" || clientStatus === "off") {
      return "red"; // Unsuitable
    }
    if (istStatus === "working" && clientStatus === "working") {
      return "green"; // Optimum
    }
    return "yellow"; // Borderline
  };

  const format12Hour = (hour, minute) => {
    const period = hour >= 12 ? "PM" : "AM";
    const displayHour = hour % 12 || 12;

    return `${displayHour}:${minute.toString().padStart(2, "0")} ${period}`;
  };

  // Generate standard overlapping slots for quick select
  const timelineHours = Array.from({ length: 24 }, (_, i) => i);

  return (
    <div className="glass-card rounded-2xl p-stack-lg flex flex-col gap-stack-md transition-colors duration-300">
      <div className="flex justify-between items-center mb-1">
        <h3 className="font-headline-md text-headline-md dark:text-on-surface text-on-primary">
          Meeting Planner
        </h3>
        <span className="font-label-sm text-label-sm dark:text-primary text-gray-300 dark:bg-primary-container/20 bg-[#1e3a8a] px-2 py-0.5 rounded">
          India to {selectedCountry}
        </span>
      </div>

      {/* Inputs for Time */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
        {/* India Side */}
        <div className="dark:bg-surface-variant/30 bg-[#475569]  rounded-xl p-3 flex flex-col gap-1.5 border dark:border-outline-variant/20 border-white/40 focus-within:border-primary/50 transition-colors">
          <label className="font-label-sm text-label-sm text-outline px-1">
            Indian Time
          </label>
          <div className="flex items-center justify-between">
            <span className="text-on-surface font-body-lg text-body-lg pl-1 py-0.5">
              {`${selectedIstHour.toString().padStart(2, "0")}:${selectedIstMinute.toString().padStart(2, "0")}`}
            </span>

            <span className="material-symbols-outlined text-outline">
              safety_check
            </span>
          </div>
        </div>

        {/* Client Side */}
        <div className="dark:bg-surface-variant/30 bg-[#475569] rounded-xl p-3 flex flex-col gap-1.5 border dark:border-outline-variant/20 border-white/40 transition-colors">
          <label className="font-label-sm text-label-sm text-outline px-1">
            {selectedCountry} Time
          </label>
          <div className="flex items-center justify-between">
            <span className="text-on-surface font-body-lg text-body-lg pl-1 py-0.5">
              {clientTime.formatted}
            </span>
            <div className="flex items-center gap-1.5">
              {clientTime.dayOffset !== "Today" && (
                <span
                  className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded ${
                    clientTime.dayOffset === "Yesterday"
                      ? "bg-error-container text-error"
                      : "dark:bg-tertiary-container/30 bg-[#15803d] dark:text-tertiary text-green-100"
                  }`}
                >
                  {clientTime.dayOffset}
                </span>
              )}
              <span className="material-symbols-outlined text-outline">
                overview
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main overlapping slider */}
      <div className="flex flex-col gap-1.5 mt-2">
        <div className="flex justify-between items-center text-xs">
          <span className="dark:text-outline text-on-primary">
            Slide to adjust IST:
          </span>
          <span className="font-semibold dark:text-primary text-[#1e3a8a]">
            {format12Hour(selectedIstHour, selectedIstMinute)} IST
          </span>
        </div>
        <input
          type="range"
          min="0"
          max="1439"
          step="15"
          style={{
            background: `linear-gradient(to right,
             #037035 ${(selectedIstHour * 60 + selectedIstMinute) / 14.39}%,
             #060d09b0 ${(selectedIstHour * 60 + selectedIstMinute) / 14.39}%
          )`,
          }}
          className="w-full h-4 range bg-surface-variant rounded-lg appearance-none cursor-pointer accent-primary
                      [&::-webkit-slider-thumb]:appearance-none
                      [&::-webkit-slider-thumb]:w-8
                      [&::-webkit-slider-thumb]:h-5
                      [&::-webkit-slider-thumb]:bg-yellow-300
                      [&::-webkit-slider-thumb]:rounded-full
                      [&::-webkit-slider-thumb]:shadow-2xl
                      [&::-webkit-slider-thumb]:transition-transform
                      [&::-webkit-slider-thumb]:hover:scale-110

                      [&::-moz-range-thumb]:w-8
                      [&::-moz-range-thumb]:h-5
                      [&::-moz-range-thumb]:bg-yellow-300
                      [&::-moz-range-thumb]:rounded-full"
          value={selectedIstHour * 60 + selectedIstMinute}
          onChange={(e) => {
            const val = parseInt(e.target.value);
            setSelectedIstHour(Math.floor(val / 60));
            setSelectedIstMinute(val % 60);
          }}
        />
      </div>

      {/* Visual Timeline Overlay */}
      <div className="mt-2">
        <span className="text-xs dark:text-outline text-on-primary  mb-2 block">
          24h Quick Planner (IST):
        </span>
        <div className="flex h-5 rounded-md overflow-hidden dark:bg-surface-container-high bg-[#f87171] border dark:border-outline-variant/20 border-gray-400 ">
          {timelineHours.map((h) => {
            const suit = getSlotSuitability(h);
            const isSelected = selectedIstHour === h;

            const colorClass =
              suit === "green"
                ? "dark:bg-emerald-500 bg-[#22c55e] dark:hover:bg-emerald-400 hover:bg-[#059669]"
                : suit === "yellow"
                  ? "dark:bg-amber-500 bg-[#facc15] hover:bg-amber-400"
                  : "bg-rose-500/30 bg:[#e11d48] hover:bg-rose-500/45 dark:text-outline/50 text-outline";

            return (
              <button
                key={h}
                title={`${h}:00 IST - Client: ${convertIstToClient(h, 0).formatted}`}
                onClick={() => {
                  setSelectedIstHour(h);
                  setSelectedIstMinute(0);
                }}
                className={`flex-1 transition-all relative ${colorClass} ${
                  isSelected ? "ring-2 ring-primary ring-inset z-10" : ""
                }`}
              >
                {/* 12 PM marker */}
                {h === 12 && (
                  <span className="absolute inset-0 flex items-center justify-center text-[8px] font-bold text-background pointer-events-none">
                    12
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="flex justify-between text-[10px] dark:text-outline text-on-primary mt-1 px-0.5">
          <span>12 AM</span>
          <span>6 AM</span>
          <span>12 PM</span>
          <span>6 PM</span>
          <span>11 PM</span>
        </div>
      </div>

      {/* Suitability Badge */}
      <div className="mt-1 flex items-center justify-between text-xs border-t dark:border-outline-variant/10 border-outline-variant pt-3">
        <span className="text-outline">Overlap Rating:</span>
        {(() => {
          const suit = getSlotSuitability(selectedIstHour, selectedIstMinute);
          if (suit === "green") {
            return (
              <span className="flex items-center gap-1 dark:text-emerald-400 text-emerald-600 font-bold bg-emerald-500/30 dark:bg-emerald-500/10 px-2 py-0.5 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full dark:bg-emerald-400 bg-emerald-600 animate-pulse"></span>
                Optimum (Working Hours)
              </span>
            );
          }
          if (suit === "yellow") {
            return (
              <span className="flex items-center gap-1 text-amber-400 font-bold bg-amber-500/10 px-2 py-0.5 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                Borderline (Transition Hours)
              </span>
            );
          }
          return (
            <span className="flex items-center gap-1 text-rose-400 font-bold bg-rose-500/10 px-2 py-0.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
              Unsuitable (Off/Sleep Hours)
            </span>
          );
        })()}
      </div>
    </div>
  );
}
