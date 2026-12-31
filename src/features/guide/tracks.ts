import type { Locale } from '../../i18n';

/** A place name, spelled per language only where it differs. */
type Place = string | Record<Locale, string>;

export interface Track {
  place: Place;
  clubs: { name: string; url: string }[];
  indoor?: true;
}

export type Province =
  | 'antwerp'
  | 'limburg'
  | 'flemishBrabant'
  | 'eastFlanders'
  | 'westFlanders'
  | 'hainaut'
  | 'liege'
  | 'luxembourg';

const club = (name: string, url: string) => ({ name, url });
const track = (place: Place, name: string, url: string): Track => ({ place, clubs: [club(name, url)] });

/**
 * The BMX tracks in Belgium with the club that rides there. Checked in December 2026 against
 * https://bmx.vlaanderen/ and https://bmxblegny.be/autres-pistes/.
 */
export const tracksByProvince: Record<Province, Track[]> = {
  antwerp: [
    track('Dessel', 'BMX 2000 Dessel', 'https://www.bmx2000.be/'),
    track('Massenhoven', 'De Molensprinters', 'https://www.bmx-molensprinters.be'),
    track('Ranst', 'BMX Ranst', 'https://bmxranst.be'),
    track('Ravels', 'The BMX Devils', 'https://bmxdevils.be'),
    { ...track('Weelde', 'Triple 6 Base', 'https://triple6base.be'), indoor: true },
    track('Westerlo', 'BMX Westel', 'https://www.bmxwestel.be'),
    {
      place: 'Wilrijk',
      clubs: [club('Antwerp BMX', 'https://antwerpbmx.be'), club('BMX Wizards', 'https://www.bmxwizards.be')],
    },
    track('Wuustwezel', 'The Flying Finches', 'https://www.theflyingfinches.be'),
  ],
  limburg: [
    track('Peer', 'Peer BMX', 'https://www.bmxpeer.be'),
    track('Vlijtingen', 'BMX Vlijtingen', 'https://www.riemst.be/vereniging-bmx-vlijtingen'),
    track('Zolder', 'Zolder BMX', 'https://www.bmxzolder.be'),
    track('Zonhoven', 'PMC Cycling', 'https://pmccycling.be'),
  ],
  flemishBrabant: [
    track('Aarschot', 'BMX Team Bekaf', 'https://www.bmxbekaf.be'),
    track('Halle', 'BMX Halle', 'https://bmxhalle.be'),
    track('Keerbergen', 'BMX Dennenteam', 'https://www.dennenteam.be/'),
  ],
  eastFlanders: [
    track({ nl: 'Gent', fr: 'Gand', en: 'Ghent' }, 'Top Gear BMX', 'https://topgearbmx.be'),
    track({ nl: 'Sint-Niklaas', fr: 'Saint-Nicolas', en: 'Sint-Niklaas' }, 'The BMX Stars', 'https://www.bmxstars.be'),
    track('Wachtebeke', 'Top Gear BMX', 'https://topgearbmx.be'),
  ],
  westFlanders: [
    track('Hooglede-Gits', 'BMX Hooglede-Gits', 'https://bmxhoogledegits.com'),
    track({ nl: 'Oostende', fr: 'Ostende', en: 'Ostend' }, 'Ostend BMX Club', 'https://www.ostendbmxclub.be'),
  ],
  hainaut: [
    track('Antoing', 'Q-Bike', 'https://qbike.be/'),
    track('La Louvière', 'BMX La Louvière', 'https://www.bmxlalouviere.be/piste'),
    track('Quaregnon', 'Q-Bike', 'https://qbike.be/'),
  ],
  liege: [
    track('Blegny', 'BMXing Park Blegny', 'https://bmxblegny.be/club/'),
    track('Soumagne', 'BMX Soumagne', 'https://www.facebook.com/BmxSoumagne/'),
  ],
  luxembourg: [
    track('Baraque de Fraiture', 'BMX Haute Ardenne', 'https://www.facebook.com/bikeparkbaraque/'),
    track('Habay-la-Neuve', 'BMX TimberWolves Racing', 'https://bmx-timberwolves-racing.strikingly.com'),
  ],
};
