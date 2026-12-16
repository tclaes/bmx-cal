import { describe, it, expect } from 'vitest';
import { formatLocation } from '@shared/utils';
import type { Location } from '@types';

const details = (city: string | null, country: string | null = 'BE'): Location => ({
  id: 'l',
  name: 'x',
  address: null,
  city,
  postal_code: null,
  country,
  maps_url: null,
  created_at: '',
  updated_at: '',
});

const toFrench = (city: string) => ({ Brussel: 'Bruxelles', Genk: 'Genk' })[city] ?? city;

describe('formatLocation', () => {
  it('works as before without a city translation', () => {
    expect(formatLocation({ location: 'BMX Track', location_details: details('Dessel') })).toBe('BMX Track, Dessel');
    expect(formatLocation({ location: 'Dessel', location_details: details('Dessel') })).toBe('Dessel');
    expect(formatLocation({ location: 'Dessel', location_details: null })).toBe('Dessel');
  });

  it('shows the translated city after the location', () => {
    expect(formatLocation({ location: 'BMX Park', location_details: details('Brussel') }, toFrench)).toBe('BMX Park, Bruxelles');
    expect(formatLocation({ location: '', location_details: details('Brussel') }, toFrench)).toBe('Bruxelles');
  });

  it('replaces the city inside the location as a whole word only', () => {
    expect(formatLocation({ location: 'Brussel', location_details: details('Brussel') }, toFrench)).toBe('Bruxelles');
    expect(formatLocation({ location: 'BMX Brussel', location_details: details('Brussel') }, toFrench)).toBe('BMX Bruxelles');
    expect(formatLocation({ location: 'Brusselsesteenweg, Brussel', location_details: details('Brussel') }, toFrench)).toBe(
      'Brusselsesteenweg, Bruxelles'
    );
  });

  it('passes the country to the translation', () => {
    const seen: Array<string | null | undefined> = [];
    formatLocation({ location: 'Riga', location_details: details('Riga', 'Latvia') }, (city, country) => {
      seen.push(country);
      return city;
    });
    expect(seen).toEqual(['Latvia']);
  });
});
