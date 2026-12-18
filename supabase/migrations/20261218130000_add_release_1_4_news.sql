/*
# The news article about 1.4.0

Apply to production only after 1.4.0 is live (docs/releases.md, "Release news
article"). published_at is the moment of applying. Running it again changes
nothing.

The personal calendar feed and the home page ads ship behind feature flags that
are off, so they are left out of this article.

Keep single newlines around the lists: the article renderer in
NewsArticlePage.svelte nests a heading inside the list item above a blank line.
*/

INSERT INTO news (title, slug, excerpt, content, translations, author, published, published_at)
VALUES (
  'New in BMX Kalender 1.4: countries and cities in your language',
  'whats-new-1-4',
  'Version 1.4.0 speaks your language in more places, puts notifications on your profile and moves more smoothly between pages.',
  $en$## What's new
- **Countries and cities in your language.** Search for a country by its name in English, Dutch or French, and in browsers that can translate on the device, city names follow the language you picked.
- **Notifications on your profile.** Turn race deadline reminders on or off and send yourself a test notification from your profile page. Turning them off on one device no longer stops them on your other devices.
- **Smoother moving around.** Pages fade into each other, and buttons that take you to another page are now real links, so you can open them in a new tab.$en$,
  jsonb_build_object(
    'nl', jsonb_build_object(
      'title', 'Nieuw in BMX Kalender 1.4: landen en steden in je eigen taal',
      'excerpt', 'Versie 1.4.0 spreekt op meer plaatsen je taal, zet meldingen op je profiel en gaat vlotter van pagina naar pagina.',
      'content', $nl$## Wat is er nieuw
- **Landen en steden in je eigen taal.** Zoek een land op zijn naam in het Nederlands, Frans of Engels. In browsers die op het toestel kunnen vertalen, volgen de namen van steden de taal die je koos.
- **Meldingen op je profiel.** Zet herinneringen voor inschrijvingsdeadlines aan of uit en stuur jezelf een testmelding vanaf je profielpagina. Zet je ze uit op één toestel, dan blijven ze werken op je andere toestellen.
- **Vlotter rondkijken.** Pagina's gaan zacht in elkaar over, en knoppen die naar een andere pagina gaan zijn nu echte links, zodat je ze in een nieuw tabblad kunt openen.$nl$
    ),
    'fr', jsonb_build_object(
      'title', 'Nouveau dans BMX Kalender 1.4 : pays et villes dans votre langue',
      'excerpt', 'La version 1.4.0 parle votre langue à plus d''endroits, place les notifications dans votre profil et passe plus doucement d''une page à l''autre.',
      'content', $fr$## Les nouveautés
- **Pays et villes dans votre langue.** Cherchez un pays par son nom en français, néerlandais ou anglais. Dans les navigateurs qui savent traduire sur l'appareil, les noms des villes suivent la langue choisie.
- **Notifications dans votre profil.** Activez ou désactivez les rappels de date limite d'inscription et envoyez-vous une notification de test depuis votre page de profil. Les désactiver sur un appareil ne les arrête plus sur vos autres appareils.
- **Navigation plus fluide.** Les pages s'enchaînent en fondu, et les boutons qui mènent à une autre page sont maintenant de vrais liens, que vous pouvez ouvrir dans un nouvel onglet.$fr$
    )
  ),
  'BMX Kalender',
  true,
  now()
)
ON CONFLICT (slug) DO NOTHING;
