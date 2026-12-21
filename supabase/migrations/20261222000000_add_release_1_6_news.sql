/*
# The news article about 1.6.0

Apply to production only after 1.6.0 is live (docs/releases.md, "Release news
article"). published_at is the moment of applying. Running it again changes
nothing.

The real 404 pages, the sitemap and the analytics cookie banner are left out:
they are not features for visitors.

Keep single newlines around the lists: the article renderer in
NewsArticlePage.svelte nests a heading inside the list item above a blank line.
*/

INSERT INTO news (title, slug, excerpt, content, translations, author, published, published_at)
VALUES (
  'New in BMX Kalender 1.6: every language its own pages',
  'whats-new-1-6',
  'Version 1.6.0 gives the calendar, the info pages and the news their own address in Dutch, French and English, and tells you more about each race.',
  $en$## What's new
- **Share a page in your language.** The calendar, the guide, the FAQ, race day, the tracks and the news now have their own address in Dutch, French and English. So you can send a French-speaking rider or parent a link straight to the French page.
- **More on every race page.** Read what kind of race it is and where the track is, and see the next races at that track and of the same type.
- **Less waiting for a blank page.** News articles open faster, and race pages and the Create my calendar page show their layout while the details load.$en$,
  jsonb_build_object(
    'nl', jsonb_build_object(
      'title', 'Nieuw in BMX Kalender 1.6: elke taal haar eigen pagina''s',
      'excerpt', 'Versie 1.6.0 geeft de kalender, de infopagina''s en het nieuws een eigen adres in het Nederlands, Frans en Engels, en vertelt meer over elke wedstrijd.',
      'content', $nl$## Wat is er nieuw
- **Deel een pagina in je eigen taal.** De kalender, de gids, de veelgestelde vragen, wedstrijddag, de banen en het nieuws hebben nu een eigen adres in het Nederlands, Frans en Engels. Zo stuur je een Franstalige rijder of ouder meteen een link naar de Franse pagina.
- **Meer op elke wedstrijdpagina.** Lees wat voor wedstrijd het is en waar de baan ligt, en bekijk de volgende wedstrijden op die baan en van hetzelfde type.
- **Minder wachten op een lege pagina.** Nieuwsartikels openen sneller, en wedstrijdpagina's en de pagina Mijn kalender maken tonen hun vorm terwijl de details laden.$nl$
    ),
    'fr', jsonb_build_object(
      'title', 'Nouveau dans BMX Kalender 1.6 : des pages pour chaque langue',
      'excerpt', 'La version 1.6.0 donne au calendrier, aux pages d''info et aux actualités leur propre adresse en néerlandais, français et anglais, et en dit plus sur chaque course.',
      'content', $fr$## Les nouveautés
- **Partagez une page dans votre langue.** Le calendrier, le guide, la FAQ, le jour de course, les pistes et les actualités ont maintenant leur propre adresse en néerlandais, français et anglais. Vous pouvez ainsi envoyer à un pilote ou un parent néerlandophone un lien direct vers la page en néerlandais.
- **Plus d'infos sur chaque course.** Découvrez de quel type de course il s'agit et où se trouve la piste, et voyez les prochaines courses sur cette piste et du même type.
- **Moins d'attente devant une page vide.** Les articles s'ouvrent plus vite, et les pages des courses et la page Créer mon calendrier montrent leur forme pendant que les détails se chargent.$fr$
    )
  ),
  'BMX Kalender',
  true,
  now()
)
ON CONFLICT (slug) DO NOTHING;
