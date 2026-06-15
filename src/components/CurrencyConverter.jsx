import { useState, useEffect } from "react";
import { country_data } from "../data/countryData";

const FALLBACK_RATES = {
  USD: 1.0,
  INR: 83.5,
  EUR: 0.92,
  GBP: 0.79,
  JPY: 156.2,
  AUD: 1.51,
  CAD: 1.36,
  SGD: 1.35,
  BRL: 5.25,
  ZAR: 18.8,
  AED: 3.67,
};

export default function CurrencyConverter({ targetFromCurrency,targetToCurrency }) {

  const [rates, setRates] = useState(FALLBACK_RATES);
  const [amount, setAmount] = useState(1);
  const [fromCurrency, setFromCurrency] = useState("USD");
  const [toCurrency, setToCurrency] = useState(targetToCurrency??"INR");
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("OFFLINE RATES");
  const [fromDropdownOpen, setFromDropdownOpen] = useState(false);
  const [toDropdownOpen, setToDropdownOpen] = useState(false);

  // currency selector close on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest("#from-currency-selector")) {
        setFromDropdownOpen(false);
      }
      if (!e.target.closest("#to-currency-selector")) {
        setToDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Sync FromCurrency with default target currency from country selection
  useEffect(() => {
    if (targetFromCurrency) {
      setFromCurrency(targetFromCurrency);
    }
  }, [targetFromCurrency]);

  useEffect(() => {
    if (targetToCurrency) {
      setToCurrency(targetToCurrency);
    }
  }, [targetToCurrency]);

  // Fetch live exchange rates
  useEffect(() => {
    async function fetchRates() {
      setLoading(true);
      try {
        const res = await fetch("https://open.er-api.com/v6/latest/USD");
        if (!res.ok) throw new Error("API response error");
        const data = await res.json();

        if (data && data.rates) {
          // Merge API rates with our known key rates to ensure no missing keys
          const newRates = { ...FALLBACK_RATES, ...data.rates };
          setRates(newRates);
          setStatusMsg("LIVE RATES");
        }
      } catch (err) {
        console.warn(
          "Failed to fetch live exchange rates, using offline defaults",
          err,
        );
        setStatusMsg("OFFLINE RATES");
      } finally {
        setLoading(false);
      }
    }
    fetchRates();
  }, []);

  const handleSwap = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  };

  // Convert amount
  const convert = () => {
    if (!rates[fromCurrency] || !rates[toCurrency]) return "0.00";
    // Convert to USD base first, then to target
    const amountInUSD = amount / rates[fromCurrency];
    const converted = amountInUSD * rates[toCurrency];
    return converted.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const exchangeRateInfo = () => {
    if (!rates[fromCurrency] || !rates[toCurrency]) return "";
    const oneUnitRate = (1 / rates[fromCurrency]) * rates[toCurrency];
    return `1 ${fromCurrency} = ${oneUnitRate.toFixed(4)} ${toCurrency}`;
  };

  function capitalize(sentence) {
    return sentence
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  }

  return (
    <div className="glass-card rounded-2xl p-stack-lg flex flex-col gap-stack-md transition-colors duration-300">
      <div className="flex justify-between items-center mb-1">
        <h3 className="font-headline-md text-headline-md dark:text-on-surface text-on-primary">
          Currency Converter
        </h3>
        <span
          className={`text-[10px] px-2 py-0.5 rounded font-semibold ${
            statusMsg.includes("LIVE")
              ? "dark:bg-emerald-500/10 bg-emerald-500/50 dark:text-emerald-400 text-emerald-600"
              : "dark:bg-surface-varian bg-red-500 dark:text-outline text-red-200"
          }`}
        >
          {loading ? "Updating..." : statusMsg}
        </span>
      </div>

      <div className="flex flex-col gap-3">
        {/* Amount Input */}
        <div className="dark:bg-surface-variant/30 bg-[#475569]/80 rounded-xl p-3 flex flex-col gap-1.5 border dark:border-outline-variant/20  focus-within:border-primary/50 transition-colors">
          <label className="font-label-sm text-label-sm dark:text-outline text-white/60 px-1">
            Amount
          </label>
          <input
            type="number"
            className="bg-transparent border-none outline-none text-on-surface font-body-lg text-body-lg focus:ring-0 w-full p-0 pl-1"
            value={amount}
            onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
          />
        </div>

        {/* Currency selectors */}
        <div className="flex items-center gap-2">
          {/* From Select */}
          <div className="flex-1 dark:bg-surface-variant/30 bg-[#475569]/80 rounded-xl p-3 flex flex-col gap-1 border border-outline-variant/20 focus-within:border-primary/50 transition-colors">
            <label className="font-label-sm text-label-sm dark:text-outline text-white/60 px-1">
              From
            </label>
            {/* For large screen (Tab and above) */}
            <select
              className="bg-transparent md:block hidden border-none text-on-surface font-semibold text-sm focus:ring-0 w-full p-0 cursor-pointer outline-none scrollbar-hide rounded-lg"
              value={fromCurrency}
              onChange={(e) => setFromCurrency(e.target.value)}
            >
              {country_data.map((data) => (
                <option
                  key={data.id}
                  value={data.currencyCode}
                  className="dark:bg-background bg-white  text-black/70 dark:text-on-background"
                >
                  {data.flag} {capitalize(data.currencyName)} (
                  {data.currencyCode})
                </option>
              ))}
            </select>
            {/* For mobile screen */}
            <div id="from-currency-selector" className="relative md:hidden">
              {/* Trigger Button */}
              <button
                onClick={() => setFromDropdownOpen((prev) => !prev)}
                className="w-full bg-transparent border-none text-on-surface font-semibold text-sm flex items-center justify-between gap-2 cursor-pointer outline-none p-0"
              >
                <span>
                  {
                    country_data.find((d) => d.currencyCode === fromCurrency)
                      ?.flag
                  }{" "}
                  {fromCurrency}
                </span>
                <span
                  className="material-symbols-outlined text-[16px] text-outline transition-transform duration-200"
                  style={{
                    transform: fromDropdownOpen
                      ? "rotate(180deg)"
                      : "rotate(0deg)",
                  }}
                >
                  keyboard_arrow_down
                </span>
              </button>

              {/* Dropdown List */}
              {fromDropdownOpen && (
                <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-[999] rounded-lg border border-outline-variant/20 bg-surface shadow-xl overflow-hidden">
                  <div className="flex flex-col gap-0.5 max-h-52 overflow-y-auto p-1">
                    {country_data.map((data) => (
                      <button
                        key={data.id}
                        onClick={() => {
                          setFromCurrency(data.currencyCode);
                          setFromDropdownOpen(false);
                        }}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg text-left text-sm transition-all duration-150 ${
                          fromCurrency === data.currencyCode
                            ? "bg-primary-container/30 text-primary font-semibold"
                            : "text-on-surface-variant hover:bg-surface-variant/20 hover:text-on-surface"
                        }`}
                      >
                        <span>{data.flag}</span>
                        <span className="font-semibold">
                          {data.currencyCode}
                        </span>
                        <span className="text-outline text-xs truncate">
                          {data.currencyName}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Swap Button */}
          <button
            onClick={handleSwap}
            className="bg-surface-container-high rounded-full p-2 border border-outline-variant/30 hover:border-primary/40 active:scale-95 transition-all text-on-surface-variant flex items-center justify-center shrink-0"
            title="Swap Currencies"
          >
            <span className="material-symbols-outlined text-sm">
              swap_horiz
            </span>
          </button>

          {/* To Select */}
          <div className="flex-1 dark:bg-surface-variant/30 bg-[#475569]/80 rounded-xl p-3 flex flex-col gap-1 border border-outline-variant/20 focus-within:border-primary/50 transition-colors cursor-pointer">
            <label className="font-label-sm text-label-sm dark:text-outline text-white/60 px-1">
              To
            </label>
            {/* For large screen (Tab and above) */}
            <select
              className="bg-transparent md:block hidden border-none text-on-surface font-semibold text-sm focus:ring-0 w-full p-0 cursor-pointer outline-none scrollbar-hide rounded-lg"
              value={toCurrency}
              onChange={(e) => setToCurrency(e.target.value)}
            >
              {country_data.map((data) => (
                <option
                  key={data.id}
                  value={data.currencyCode}
                  className="dark:bg-background bg-white  text-black/70 dark:text-on-background"
                >
                  {data.flag} {capitalize(data.currencyName)} (
                  {data.currencyCode})
                </option>
              ))}
            </select>
            {/* For mobile screen */}
            <div id="to-currency-selector" className="relative md:hidden">
              <button
                onClick={() => setToDropdownOpen((prev) => !prev)}
                className="w-full bg-transparent border-none text-on-surface font-semibold text-sm flex items-center justify-between gap-2 cursor-pointer outline-none p-0"
              >
                <span>
                  {
                    country_data.find((d) => d.currencyCode === toCurrency)
                      ?.flag
                  }{" "}
                  {toCurrency}
                </span>
                <span
                  className="material-symbols-outlined text-[16px] text-outline transition-transform duration-200"
                  style={{
                    transform: toDropdownOpen
                      ? "rotate(180deg)"
                      : "rotate(0deg)",
                  }}
                >
                  keyboard_arrow_down
                </span>
              </button>

              {/* Dropdown List */}
              {toDropdownOpen && (
                <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-[999] rounded-lg border border-outline-variant/20 bg-surface shadow-xl overflow-hidden">
                  <div className="flex flex-col gap-0.5 max-h-52 overflow-y-auto p-1">
                    {country_data.map((data) => (
                      <button
                        key={data.id}
                        onClick={() => {
                          setToCurrency(data.currencyCode);
                          setToDropdownOpen(false);
                        }}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg text-left text-sm transition-all duration-150 ${
                          toCurrency === data.currencyCode
                            ? "bg-primary-container/30 text-primary font-semibold"
                            : "text-on-surface-variant hover:bg-surface-variant/20 hover:text-on-surface"
                        }`}
                      >
                        <span>{data.flag}</span>
                        <span className="font-semibold">
                          {data.currencyCode}
                        </span>
                        <span className="text-outline text-xs truncate">
                          {data.currencyName}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Result Area */}
        <div className="dark:bg-primary/5 bg-[#475569]/20 rounded-xl p-4 border border-primary-container/10 flex flex-col items-center justify-center text-center mt-1">
          <div className="text-xs dark:text-outline text-on-primary mb-1">
            {exchangeRateInfo()}
          </div>
          <div className="dark:text-primary text-blue-500 font-bold text-2xl tracking-tight">
            {convert()}{" "}
            <span className="text-sm font-semibold dark:text-primary/70 text-blue-500">
              {toCurrency}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
