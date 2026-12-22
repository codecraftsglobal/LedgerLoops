export const UAE_COUNTRY_ID = 229;
export const PAKISTAN_COUNTRY_ID = 166;
export const DEFAULT_COUNTRY_ID = PAKISTAN_COUNTRY_ID;

const countrySettings = {
  [UAE_COUNTRY_ID]: { currencyIsoCode: 'AED', currencyCode: 150, timeZone: 'Asia/Dubai' },
  [PAKISTAN_COUNTRY_ID]: { currencyIsoCode: 'PKR', currencyCode: 107, timeZone: 'Asia/Karachi' },
};

export const getCountryRegistrationDefaults = (countryId, currencies = [], countries = []) => {
  const settings = countrySettings[countryId];
  const country = countries.find(item => Number(item.countryCode) === Number(countryId));
  const countryCurrencyCode =
    typeof country?.currencyCode === 'object'
      ? country.currencyCode?.currencyCode
      : country?.currencyCode;
  const currency = currencies.find(
    item =>
      (settings && item.currencyIsoCode === settings.currencyIsoCode) ||
      Number(item.currencyCode) === Number(countryCurrencyCode)
  );

  return {
    currencyCode: currency?.currencyCode || countryCurrencyCode || settings?.currencyCode,
    timeZone: settings?.timeZone || 'UTC',
  };
};

export const getCountryRegionLabel = countryId => {
  if (Number(countryId) === PAKISTAN_COUNTRY_ID) return 'Province / Territory';
  if (Number(countryId) === UAE_COUNTRY_ID) return 'Emirate';
  return 'State / Province';
};
