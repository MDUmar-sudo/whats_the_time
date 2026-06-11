import countries from "world-countries";

// Country Date consist all the country related data 
const country_data = countries
  .filter((c) => Object.keys(c.currencies ?? {}).length > 0) // skip if no currency
  .map((c) => {
    const currencyCode = Object.keys(c.currencies)[0];
    const currencyData = c.currencies[currencyCode];
    return {
      id: c.cca2,
      name: c.name.common,
      flag: c.flag,
      capital: c.capital?.[0] ?? "",
      latlng: c.latlng,
      currencyCode,
      currencySymbol: currencyData.symbol ?? currencyCode, // fallback to code if no symbol
      currencyName: currencyData.name,
    };
  })
  .sort((a, b) => a.name.localeCompare(b.name));



export {country_data};

// sample output:
/*
{
  id: 'IN',
  name: 'India',
  flag: '🇮🇳',
  capital: 'New Delhi',
  latlng: [20.0, 77.0],
  currencyCode: 'INR',
  currencySymbol: '₹',
  currencyName: 'Indian rupee'
}
*/