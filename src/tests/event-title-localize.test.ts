import { describe, it, expect } from 'vitest';
import { localizeEventTitle } from '../shared/utils/event-title';
import { en } from '../i18n/locales/en';
import { nl } from '../i18n/locales/nl';
import { fr } from '../i18n/locales/fr';
import { searchEvents } from '../features/calendar/event-search';
import type { EventWithDetails } from '@types';

// Stored (normalized) title → shown title per language.
const CASES: [stored: string, nl: string, fr: string, en: string][] = [
  ['European Cup Round 3/4 Zolder BE', 'Europese Beker Ronde 3/4 Zolder BE', 'Coupe d’Europe Manche 3/4 Zolder BE', 'European Cup Round 3/4 Zolder BE'],
  ['European Cup Round 9 Besançon FR', 'Europese Beker Ronde 9 Besançon FR', 'Coupe d’Europe Manche 9 Besançon FR', 'European Cup Round 9 Besançon FR'],
  ['European Championship Sakarya TR', 'Europees Kampioenschap Sakarya TR', 'Championnat d’Europe Sakarya TR', 'European Championship Sakarya TR'],
  ['UCI World Cup Round 1 Brisbane AU', 'UCI Wereldbeker Ronde 1 Brisbane AU', 'Coupe du Monde UCI Manche 1 Brisbane AU', 'UCI World Cup Round 1 Brisbane AU'],
  ['UCI World Championship Haute Savoie', 'UCI Wereldkampioenschap Haute Savoie', 'Championnat du Monde UCI Haute Savoie', 'UCI World Championship Haute Savoie'],
  ['3 Nations Cup Uithoorn NL', '3 Nations Cup Uithoorn NL', 'Coupe des 3 Nations Uithoorn NL', '3 Nations Cup Uithoorn NL'],
  ['Regionale wedstrijd Dessel', 'Regionale wedstrijd Dessel', 'Course régionale Dessel', 'Regional race Dessel'],
  ['Regionale wedstrijd Indoor Mol', 'Regionale wedstrijd Indoor Mol', 'Course régionale indoor Mol', 'Indoor regional race Mol'],
  ['European Cup', 'Europese Beker', 'Coupe d’Europe', 'European Cup'],
  // Belgian short names, free-text titles and non-normalized titles stay as stored.
  ['TC Peer', 'TC Peer', 'TC Peer', 'TC Peer'],
  ['FC Peer (PK Limburg)', 'FC Peer (PK Limburg)', 'FC Peer (PK Limburg)', 'FC Peer (PK Limburg)'],
  ['BK Zolder', 'BK Zolder', 'BK Zolder', 'BK Zolder'],
  ['Clubwedstrijd Lommel', 'Clubwedstrijd Lommel', 'Clubwedstrijd Lommel', 'Clubwedstrijd Lommel'],
  ['European Cupcake Day', 'European Cupcake Day', 'European Cupcake Day', 'European Cupcake Day'],
  ['UEC BMX European Cup Round 1', 'UEC BMX European Cup Round 1', 'UEC BMX European Cup Round 1', 'UEC BMX European Cup Round 1'],
];

describe('localizeEventTitle', () => {
  it.each(CASES)('%s', (stored, nlTitle, frTitle, enTitle) => {
    expect(localizeEventTitle(stored, nl.eventTitles)).toBe(nlTitle);
    expect(localizeEventTitle(stored, fr.eventTitles)).toBe(frTitle);
    expect(localizeEventTitle(stored, en.eventTitles)).toBe(enTitle);
  });

  it('search finds a race by its title as shown in the visitor’s language', () => {
    const event = { title: 'European Cup Round 3 Zolder BE', location: 'Zolder', description: '' } as EventWithDetails;
    expect(searchEvents([event], 'coupe d’europe', fr.eventTitles)).toEqual([event]);
    expect(searchEvents([event], 'europese beker', nl.eventTitles)).toEqual([event]);
    expect(searchEvents([event], 'european cup', nl.eventTitles)).toEqual([event]);
  });
});
