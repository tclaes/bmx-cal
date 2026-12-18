/*
# The news article about 1.5.0

Apply to production only after 1.5.0 is live (docs/releases.md, "Release news
article"). published_at is the moment of applying. Running it again changes
nothing.

The move to SvelteKit is internal; the article only names what visitors notice.

Keep single newlines around the lists: the article renderer in
NewsArticlePage.svelte nests a heading inside the list item above a blank line.
*/

INSERT INTO news (title, slug, excerpt, content, translations, author, published, published_at)
VALUES (
  'New in BMX Kalender 1.5: a faster start',
  'whats-new-1-5',
  'Version 1.5.0 opens faster, shows the upcoming races right away and keeps the info pages at hand without a connection.',
  $en$## What's new
- **Races right away.** The home page opens with the upcoming races already on it, and then checks for the latest changes.
- **Info pages without waiting.** The guide, the FAQ, race day, the tracks and the news open faster and keep working when you have no connection.
- **Easier to find.** Search engines can now read these pages, so other riders and parents find BMX Kalender more easily.$en$,
  jsonb_build_object(
    'nl', jsonb_build_object(
      'title', 'Nieuw in BMX Kalender 1.5: sneller van start',
      'excerpt', 'Versie 1.5.0 opent sneller, toont meteen de komende wedstrijden en houdt de infopagina''s bij de hand, ook zonder verbinding.',
      'content', $nl$## Wat is er nieuw
- **Meteen de wedstrijden.** De startpagina opent met de komende wedstrijden er al op, en kijkt daarna of er iets veranderd is.
- **Infopagina's zonder wachten.** De gids, de veelgestelde vragen, wedstrijddag, de pistes en het nieuws openen sneller en blijven werken als je geen verbinding hebt.
- **Makkelijker te vinden.** Zoekmachines kunnen deze pagina's nu lezen, zodat andere rijders en ouders BMX Kalender makkelijker vinden.$nl$
    ),
    'fr', jsonb_build_object(
      'title', 'Nouveau dans BMX Kalender 1.5 : un démarrage plus rapide',
      'excerpt', 'La version 1.5.0 s''ouvre plus vite, affiche tout de suite les prochaines courses et garde les pages d''info à portée de main, même sans connexion.',
      'content', $fr$## Les nouveautés
- **Les courses tout de suite.** La page d'accueil s'ouvre avec les prochaines courses déjà affichées, puis vérifie s'il y a du nouveau.
- **Pages d'info sans attendre.** Le guide, la FAQ, le jour de course, les pistes et les actualités s'ouvrent plus vite et fonctionnent aussi sans connexion.
- **Plus facile à trouver.** Les moteurs de recherche peuvent maintenant lire ces pages, pour que d'autres pilotes et parents trouvent BMX Kalender plus facilement.$fr$
    )
  ),
  'BMX Kalender',
  true,
  now()
)
ON CONFLICT (slug) DO NOTHING;
