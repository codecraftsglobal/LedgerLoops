export const UAE_COUNTRY_ID = 229;
export const PAKISTAN_COUNTRY_ID = 166;
export const DEFAULT_COUNTRY_ID = PAKISTAN_COUNTRY_ID;

export const REGISTRATION_COUNTRIES = [
  { countryCode: UAE_COUNTRY_ID, countryName: 'United Arab Emirates' },
  { countryCode: PAKISTAN_COUNTRY_ID, countryName: 'Pakistan' },
];

const countrySettings = {
  [UAE_COUNTRY_ID]: { currencyIsoCode: 'AED', currencyCode: 150, timeZone: 'Asia/Dubai' },
  [PAKISTAN_COUNTRY_ID]: { currencyIsoCode: 'PKR', currencyCode: 107, timeZone: 'Asia/Karachi' },
};

export const getCountryRegistrationDefaults = (countryId, currencies = []) => {
  const settings = countrySettings[countryId] || countrySettings[DEFAULT_COUNTRY_ID];
  const currency = currencies.find(
    item => item.currencyIsoCode === settings.currencyIsoCode
  );

  return {
    currencyCode: currency?.currencyCode || settings.currencyCode,
    timeZone: settings.timeZone,
  };
};
