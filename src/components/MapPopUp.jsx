import { createPortal } from "react-dom";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ComposableMap,
  Geographies,
  Geography,
  Marker,
  ZoomableGroup,
} from "react-simple-maps";
import { MapPin, X } from "lucide-react";
import countries from "world-countries";
import { ALPHA2_TO_NUMERIC } from "../data/isoMap";
import { useTheme } from "../hooks/theme";

const GEO_URL =
  "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";

export default function CountryMapPopup({
  isOpen,
  onClose,
  countryId,
  countryName,
  flag,
}) {
  const { isDark } = useTheme();

  const targetNumeric = ALPHA2_TO_NUMERIC[countryId?.toUpperCase()];
  const worldCountry = countries.find(
    (c) => c.cca2 === countryId?.toUpperCase(),
  );
  const capitalCoords =
    worldCountry?.capitalInfo?.latlng ?? worldCountry?.latlng;

  // react-simple-maps expects [longitude, latitude]
  const markerCoords = capitalCoords
    ? [capitalCoords[1], capitalCoords[0]]
    : null;

  const [geoData, setGeoData] = useState(null);

  useEffect(() => {
    if (!isOpen) return; // don't fetch until popup opens

    const cached = localStorage.getItem("world-topo");
    if (cached) {
      setGeoData(JSON.parse(cached));
      return;
    }

    fetch(GEO_URL)
      .then((r) => r.json())
      .then((data) => {
        localStorage.setItem("world-topo", JSON.stringify(data));
        setGeoData(data);
      });
  }, [isOpen]);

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
            className="w-full max-w-2xl glass-card rounded-2xl shadow-2xl border border-outline-variant/20 p-5 relative"
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="text-2xl">{flag}</span>
                <h2 className="font-headline-md text-headline-md dark:text-on-surface text-on-primary ">
                  {countryName}
                </h2>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-full hover:bg-surface-variant/20 transition-colors"
              >
                <X className="w-5 h-5 dark:text-on-surface cursor-pointer text-on-primary t" />
              </button>
            </div>

            {/* Map */}
            <div
              className={`rounded-xl overflow-hidden border border-outline-variant/10
                            ${isDark ? "bg-[#0d1117]" : "bg-[#dbeafe]"}`}
            >
              <ComposableMap
                projectionConfig={{ scale: 140 }}
                width={700}
                height={380}
                style={{ width: "100%", height: "auto" }}
              >
                <ZoomableGroup>
                  <Geographies geography={geoData ?? GEO_URL}>
                    {({ geographies }) =>
                      geographies.map((geo) => {
                        const isTarget =
                          String(geo.id) === String(targetNumeric);
                        return (
                          <Geography
                            key={geo.rsmKey}
                            geography={geo}
                            style={{
                              default: {
                                fill: isTarget
                                  ? isDark
                                    ? "#4f8ef7"
                                    : "#1d4ed8"
                                  : isDark
                                    ? "#1e2330"
                                    : "#93c5fd",
                                stroke: isDark ? "#012175" : "#012175",
                                strokeWidth: 0.5,
                                outline: "none",
                                transition: "fill 200ms",
                              },
                              hover: {
                                fill: isTarget
                                  ? isDark
                                    ? "#6aa0ff"
                                    : "#1e40af"
                                  : isDark
                                    ? "#252b3b"
                                    : "#60a5fa",
                                stroke: isDark ? "#012175" : "#bfdbfe",
                                strokeWidth: 0.5,
                                outline: "none",
                              },
                              pressed: { outline: "none" },
                            }}
                          />
                        );
                      })
                    }
                  </Geographies>

                  {markerCoords && (
                    <Marker coordinates={markerCoords}>
                      <line
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="-18"
                        stroke={isDark ? "#fff" : "#1e293b"}
                        strokeWidth="1.5"
                      />
                      <circle r="3" fill={isDark ? "#fff" : "#1e293b"} />
                      <foreignObject
                        x="-16"
                        y="-50"
                        width="40"
                        height="40"
                        style={{ overflow: "visible" }}
                      >
                        <div
                          className={`w-8 h-8 flex justify-center items-center rounded-full text-[20px] shadow-lg border
                ${
                  isDark
                    ? "bg-[#1e2330]/90 border-white/10 text-white"
                    : "bg-black/20 border-blue-200 text-gray-900"
                }`}
                          style={{ backdropFilter: "blur(5px)" }}
                        >
                          <span>{flag}</span>
                        </div>
                      </foreignObject>
                    </Marker>
                  )}
                </ZoomableGroup>
              </ComposableMap>
            </div>

            {/* Footer */}
            <div className="mt-3 flex items-center gap-3 text-xs text-on-surface-variant">
              <div className="flex items-center gap-1.5">
                <span
                  className="w-3 h-3 rounded-sm shrink-0 "
                  style={{ background: isDark ? "#4f8ef7" : "#2563eb" }}
                />
                <span className="dark:text-on-surface text-on-primary ">
                  {countryName} highlighted
                </span>
              </div>
              {worldCountry?.capital?.[0] && (
                <>
                  <span className="text-outline">·</span>
                  <div className="flex items-center gap-1 dark:text-on-surface text-on-primary ">
                    <span>
                      <MapPin size={18} />
                    </span>
                    <span>Capital: {worldCountry.capital[0]}</span>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
