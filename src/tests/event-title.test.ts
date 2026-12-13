import { describe, it, expect } from 'vitest';
import { normalizeEventTitle } from '../shared/utils/event-title';

// Evals for #160: every distinct public event title in the live data (December 2026),
// with the event's location field, and the title the owner expects. Add a row for each new
// title pattern that turns up in an import.
const CASES: [raw: string, location: string | null, expected: string | null][] = [
  // European Cup
  ['EC 1 Verona (ITA)', 'Verona (ITA)', 'European Cup Round 1 Verona IT'],
  ['EC 1/2 Verona (ITA)', 'Verona (ITA)', 'European Cup Round 1/2 Verona IT'],
  ['EC 2 Verona (ITA)', 'Verona (ITA)', 'European Cup Round 2 Verona IT'],
  ['EC 3 Zolder', 'Zolder', 'European Cup Round 3 Zolder BE'],
  ['EC 3/4 Zolder', 'Zolder', 'European Cup Round 3/4 Zolder BE'],
  ['EC 4 Zolder', 'Zolder', 'European Cup Round 4 Zolder BE'],
  ['EC 5 Esselbach (GER)', 'Esselbach (GER)', 'European Cup Round 5 Esselbach DE'],
  ['EC 6 Esselbach (GER)', 'Esselbach (GER)', 'European Cup Round 6 Esselbach DE'],
  ['EC 7 Tiel (NED)', 'Tiel (NED)', 'European Cup Round 7 Tiel NL'],
  ['EC 7/8 Tiel (NED)', 'Tiel (NED)', 'European Cup Round 7/8 Tiel NL'],
  ['EC 8 Tiel (NED)', 'Tiel (NED)', 'European Cup Round 8 Tiel NL'],
  ['EC 9 Besançon (FRA)', 'Besançon (FRA)', 'European Cup Round 9 Besançon FR'],
  ['EC 9 - 10 Besançon (FRA)', 'Besançon (FRA)', 'European Cup Round 9/10 Besançon FR'],
  ['EC 10 Besançon (FRA)', 'Besançon (FRA)', 'European Cup Round 10 Besançon FR'],
  ['EC 11 Valmiera (LAT)', 'Valmiera (LAT)', 'European Cup Round 11 Valmiera LV'],
  ['EC 12 Valmiera (LAT)', 'Valmiera (LAT)', 'European Cup Round 12 Valmiera LV'],
  ['UEC BMX European Cup round 1', 'Verona (ITA)', 'European Cup Round 1 Verona IT'],
  ['UEC BMX European Cup round 5', 'Benatky Nad Jizerou (CZE)', 'European Cup Round 5 Benatky Nad Jizerou CZ'],
  ['UEC BMX European Cup round 7', 'La Chapelle St. Mesmin (FRA)', 'European Cup Round 7 La Chapelle St. Mesmin FR'],
  ['UEC BMX European Cup round 9', 'Sviland (NOR)', 'European Cup Round 9 Sviland NO'],
  ['UEC BMX European Cup round 12', 'Zolder', 'European Cup Round 12 Zolder BE'],

  // European and World Championships
  ['EK/CE Zolder', 'Zolder', 'European Championship Zolder BE'],
  ['UEC European Championships', 'Sarrians (FRA)', 'European Championship Sarrians FR'],
  ['World Championship', 'Brisbane, Queensland (AUS)', 'UCI World Championship Brisbane AU'],
  // No location in the data, so no country: the owner expects "Haute Savoie FR" once the location is set.
  ['WK/CM Haute Savoie 22 - 27', null, 'UCI World Championship Haute Savoie'],

  // UCI World Cup
  ['World Cup ROUNDS 1 & 2 China', 'China', 'UCI World Cup Round 1/2 CN'],
  // No location in the data: the owner expects "Sakarya TR" once the location is set.
  ['UCI WORLD CUP ROUNDS 3 & 4 SAKARYA', null, 'UCI World Cup Round 3/4 Sakarya'],
  ['UCI WORLD CUP ROUNDS 5 & 6 USA', 'Sarasota (USA)', 'UCI World Cup Round 5/6 Sarasota US'],
  ['UCI WORLD CUP ROUNDS 7 & 8 USA', 'Sarasota (USA)', 'UCI World Cup Round 7/8 Sarasota US'],
  ['World Cup BMX Sarrians', 'Sarrians (FRA)', 'UCI World Cup Sarrians FR'],
  ['World Cup BMX Papendal', 'Papendal (NED)', 'UCI World Cup Papendal NL'],
  ['World Cup BMX China', 'China', 'UCI World Cup CN'],
  ['World Cup BMX Sarasota', 'Sarasota (USA)', 'UCI World Cup Sarasota US'],

  // 3 Nations Cup
  ['3 nationscup Uithoorn (NED)', 'Uithoorn (NED)', '3 Nations Cup Uithoorn NL'],
  ['3 nationscup Uithoorn', 'Uithoorn (NED)', '3 Nations Cup Uithoorn NL'],
  ['3 nationscup Esselbach (GER)', 'Esselbach (GER)', '3 Nations Cup Esselbach DE'],
  ['3 nationscup Ravels', 'Ravels', '3 Nations Cup Ravels BE'],
  ['3-Nations Round 1', 'Antoing', '3 Nations Cup Antoing BE'],
  ['3-Nations Round 3', 'Esselbach (GER)', '3 Nations Cup Esselbach DE'],
  ['3-Nations Round 5', 'Kampen (NED)', '3 Nations Cup Kampen NL'],

  // Topcompetitie
  ['TC 2 PEER', 'Peer', 'TC Peer'],
  ['TC 3 Antoing', 'Antoing', 'TC Antoing'],
  ['TC 4 Ranst', 'Ranst', 'TC Ranst'],
  ['Toyo Tires Topcompetitie BMX TC #1', 'Ranst', 'TC Ranst'],
  ['Toyo Tires Topcompetitie BMX TC #5', 'Oostende', 'TC Oostende'],

  // Flanders Cup
  ['FC Peer (PK Limburg)', 'Peer', 'FC Peer (PK Limburg)'],
  ['FC Keerbergen (PK Vlaams-Brabant)', 'Keerbergen', 'FC Keerbergen (PK Vlaams-Brabant)'],
  ['FC Gent (PK Oost-Vlaanderen)', 'Gent', 'FC Gent (PK Oost-Vlaanderen)'],
  ['FC Massenhoven', 'Massenhoven', 'FC Massenhoven'],
  ['Flanders BMX series 1', 'Dessel', 'FC Dessel'],
  ['Flanders BMX series 7', 'Westerlo', 'FC Westerlo'],

  // Coupe de Wallonie
  ['CW Antoing', 'Antoing', 'CW Antoing'],
  ['CW Habay-La-Neuve', 'Habay-La-Neuve', 'CW Habay-La-Neuve'],
  ['CW La Louvière', 'La Louvière', 'CW La Louvière'],
  ['Coupe de Wallonie 1', 'Quaregnon', 'CW Quaregnon'],
  ['Coupe de Wallonie 5', 'Habay - La - Neuve', 'CW Habay-La-Neuve'],

  // Belgian and club championships
  ['BK/CB Dessel', 'Dessel', 'BK Dessel'],
  ['Belgische Kampioenschappen', 'Quaregnon', 'BK Quaregnon'],
  ['KVC Dessel', 'Dessel', 'KVC Dessel'],
  ['Kampioenschap voor CLUBS', 'Massenhoven', 'KVC Massenhoven'],

  // Regional races
  ['Regionale wedstrijd Wilrijk', 'Wilrijk', 'Regionale wedstrijd Wilrijk'],
  ['Indoor wedstrijd Ravels', 'Ravels', 'Regionale wedstrijd Indoor Ravels'],
  ['INDOOR WEDSTRIJD RAVELS', 'Ravels', 'Regionale wedstrijd Indoor Ravels'],

  // No known series: own wording, place added
  ['Kampioenschap van Vlaanderen', 'Ranst', 'Kampioenschap van Vlaanderen Ranst'],
  ['Belgian Pump Track Championship', 'TBD', 'Belgian Pump Track Championship'],

  // Edge cases found in review (not in the live data)
  ['EC 1 Kampen (NL)', 'Kampen (NL)', 'European Cup Round 1 Kampen NL'],
  ['WK/CM Haute Savoie 22 - 27 (FRA)', null, 'UCI World Championship Haute Savoie FR'],
  ['Regionale wedstrijd Wilrijk 12 - 13', 'Wilrijk', 'Regionale wedstrijd Wilrijk'],
  ['Kampioenschap van Vlaanderen 12 - 13', 'Ranst', 'Kampioenschap van Vlaanderen Ranst'],

  // Placeholders are not events
  ['Reservedatum TC', 'TBD', null],
];

describe('normalizeEventTitle evals', () => {
  it.each(CASES)('%s (%s) → %s', (raw, location, expected) => {
    expect(normalizeEventTitle(raw, location)).toBe(expected);
  });
});

describe('normalizeEventTitle', () => {
  it('is idempotent on its own output', () => {
    for (const [raw, location] of CASES) {
      const once = normalizeEventTitle(raw, location);
      if (once === null) continue;
      expect(normalizeEventTitle(once, location)).toBe(once);
    }
  });

  it('returns null for an empty title', () => {
    expect(normalizeEventTitle('   ', 'Ranst')).toBeNull();
  });
});
