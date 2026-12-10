/*
# News translations, and the article about 1.2.0 and 1.2.1

Adds `news.translations` (per language: title, excerpt, content). The columns of
the same name hold English and are the fallback.

Apply to production only after release 1.2.1 is live, so the article does not
describe features that visitors cannot see yet. published_at is the moment of
applying. Running it again changes nothing.

Keep single newlines around the lists: the article renderer in
NewsArticlePage.svelte nests a heading inside the list item above a blank line.
*/

ALTER TABLE news ADD COLUMN IF NOT EXISTS translations jsonb;

INSERT INTO news (title, slug, excerpt, content, translations, author, published, published_at)
VALUES (
  'New in BMX Kalender: faster, with smarter imports',
  'whats-new-1-2-0-and-1-2-1',
  'Versions 1.2.0 and 1.2.1 make the app faster, clearer and better at importing races.',
  $en$## Major updates
- **A faster app.** Each page only loads when you open it, and Google scripts load after the page itself.
- **Ads only with your consent.** They load after you accept ad cookies.
- **Smarter imports.** Races that already exist are recognised. When in doubt you choose: update, add as new or keep the existing one. You can also leave out races.
## Minor updates
- The next race is easier to read, with location and race type on separate lines.
- You choose your language from a list in the menu.
- On a narrow screen the race type sits at the top right of each row.
- The star to save a race and the export button only show when you are signed in.
- The app is called BMX Kalender everywhere.
- Labels are easier to read and forms work better with screen readers.
- Importing an image no longer hangs, and retrying a failed import now works.
- Small fixes around switching accounts, signing out and the install prompt.$en$,
  jsonb_build_object(
    'nl', jsonb_build_object(
      'title', 'Nieuw in BMX Kalender: sneller en slimmer importeren',
      'excerpt', 'Versie 1.2.0 en 1.2.1 maken de app sneller, duidelijker en beter in het importeren van wedstrijden.',
      'content', $nl$## Grote updates
- **Snellere app.** Elke pagina laadt pas wanneer je ze opent, en Google-scripts pas na de pagina zelf.
- **Advertenties alleen met toestemming.** Ze laden pas nadat je advertentiecookies aanvaardt.
- **Slimmer importeren.** Bestaande wedstrijden worden herkend. Bij twijfel kies je: bijwerken, als nieuw toevoegen of de bestaande behouden. Je kunt ook wedstrijden weglaten.
## Kleine updates
- De volgende wedstrijd is overzichtelijker, met plaats en wedstrijdtype op aparte regels.
- Je kiest je taal in een keuzelijst in het menu.
- Op een smal scherm staat het wedstrijdtype rechtsboven in elke rij.
- De ster om een wedstrijd te bewaren en de exportknop zie je alleen als je aangemeld bent.
- De app heet overal BMX Kalender.
- Labels zijn beter leesbaar en formulieren werken beter met schermlezers.
- Een afbeelding importeren blijft niet meer hangen, en een mislukte import opnieuw proberen werkt nu.
- Kleine oplossingen bij het wisselen van account, afmelden en de installatiemelding.$nl$
    ),
    'fr', jsonb_build_object(
      'title', 'Nouveau dans BMX Kalender : plus rapide, avec une importation plus intelligente',
      'excerpt', 'Les versions 1.2.0 et 1.2.1 rendent l''application plus rapide, plus claire et meilleure pour importer des courses.',
      'content', $fr$## Grandes nouveautés
- **Une application plus rapide.** Chaque page ne se charge qu'à son ouverture, et les scripts Google après la page elle-même.
- **Des publicités uniquement avec votre accord.** Elles ne se chargent qu'après l'acceptation des cookies publicitaires.
- **Une importation plus intelligente.** Les courses existantes sont reconnues. En cas de doute, vous choisissez : mettre à jour, ajouter comme nouvelle ou garder l'existante. Vous pouvez aussi écarter des courses.
## Petites nouveautés
- La prochaine course est plus lisible, avec le lieu et le type de course sur des lignes séparées.
- Vous choisissez votre langue dans une liste du menu.
- Sur un écran étroit, le type de course s'affiche en haut à droite de chaque ligne.
- L'étoile pour enregistrer une course et le bouton d'exportation n'apparaissent que si vous êtes connecté.
- L'application s'appelle partout BMX Kalender.
- Les étiquettes sont plus lisibles et les formulaires fonctionnent mieux avec les lecteurs d'écran.
- L'importation d'une image ne reste plus bloquée, et réessayer une importation échouée fonctionne désormais.
- Petites corrections lors du changement de compte, de la déconnexion et de l'invitation à installer l'application.$fr$
    )
  ),
  'BMX Kalender',
  true,
  now()
)
ON CONFLICT (slug) DO NOTHING;
