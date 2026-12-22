import {
  DEFAULT_COUNTRY_ID,
  getCountryRegionLabel,
  getCountryRegistrationDefaults,
  PAKISTAN_COUNTRY_ID,
  UAE_COUNTRY_ID,
} from '../countryDefaults';

describe('registration country defaults', () => {
  it('defaults new registrations to Pakistan and PKR', () => {
    expect(DEFAULT_COUNTRY_ID).toBe(PAKISTAN_COUNTRY_ID);
    expect(getCountryRegistrationDefaults(DEFAULT_COUNTRY_ID)).toEqual({
      currencyCode: 107,
      timeZone: 'Asia/Karachi',
    });
  });

  it('uses the currency list when available and preserves UAE defaults when selected', () => {
    const currencies = [
      { currencyCode: 777, currencyIsoCode: 'AED' },
      { currencyCode: 888, currencyIsoCode: 'PKR' },
    ];

    expect(getCountryRegistrationDefaults(PAKISTAN_COUNTRY_ID, currencies)).toEqual({
      currencyCode: 888,
      timeZone: 'Asia/Karachi',
    });
    expect(getCountryRegistrationDefaults(UAE_COUNTRY_ID, currencies)).toEqual({
      currencyCode: 777,
      timeZone: 'Asia/Dubai',
    });
  });

  it('uses a selected country currency and generic region label for other countries', () => {
    const countries = [
      { countryCode: 101, currencyCode: { currencyCode: 321 } },
    ];
    const currencies = [{ currencyCode: 321, currencyIsoCode: 'INR' }];

    expect(getCountryRegistrationDefaults(101, currencies, countries)).toEqual({
      currencyCode: 321,
      timeZone: 'UTC',
    });
    expect(getCountryRegistrationDefaults(101)).toEqual({
      currencyCode: undefined,
      timeZone: 'UTC',
    });
    expect(getCountryRegionLabel(101)).toBe('State / Province');
    expect(getCountryRegionLabel(PAKISTAN_COUNTRY_ID)).toBe('Province / Territory');
    expect(getCountryRegionLabel(UAE_COUNTRY_ID)).toBe('Emirate');
  });
});
