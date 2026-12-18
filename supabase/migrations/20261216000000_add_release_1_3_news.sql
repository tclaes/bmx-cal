/*
# The news article about 1.3.0 and 1.3.1

Release notes are no longer shown in a popup after an update; each release gets
a news article with its most valuable new features instead.

1.3.0 and 1.3.1 are already live, so this can be applied to production right
away. published_at is the moment of applying. Running it again changes nothing.

Keep single newlines around the lists: the article renderer in
NewsArticlePage.svelte nests a heading inside the list item above a blank line.
*/

INSERT INTO news (title, slug, excerpt, content, translations, author, published, published_at)
VALUES (
  'New in BMX Kalender: every race in your own calendar',
  'whats-new-1-3',
  'Versions 1.3.0 and 1.3.1 put the races in your own calendar app, in your own language.',
  $en$## What's new
- **Every race in your own calendar.** On the race calendar, open "Subscribe to the calendar" and add it to Google Calendar, Apple Calendar or any calendar app with the link. New and changed races appear by themselves. Team races are not included.
- **Race names in your language.** "European Cup Round 3" now reads "Coupe d'Europe Manche 3" in French and "Europese Beker Ronde 3" in Dutch.
- **Race types as BMX number plates.** Each race shows its type as a number plate, so you see at a glance what kind of race it is.
- **More races, recognised better.** Admins can add new race types, and importing race calendars recognises locations better, so new races appear faster and in the right place.$en$,
  jsonb_build_object(
    'nl', jsonb_build_object(
      'title', 'Nieuw in BMX Kalender: alle wedstrijden in je eigen agenda',
      'excerpt', 'Versie 1.3.0 en 1.3.1 zetten de wedstrijden in je eigen agenda-app, in je eigen taal.',
      'content', $nl$## Wat is er nieuw
- **Alle wedstrijden in je eigen agenda.** Open op de wedstrijdkalender "Abonneer op de kalender" en voeg hem toe aan Google Agenda, Apple Agenda of eender welke agenda-app via de link. Nieuwe en gewijzigde wedstrijden verschijnen vanzelf. Ploegwedstrijden zitten er niet in.
- **Namen van wedstrijden in je eigen taal.** "European Cup Round 3" heet nu "Europese Beker Ronde 3" in het Nederlands en "Coupe d'Europe Manche 3" in het Frans.
- **Wedstrijdtypes als BMX-nummerplaten.** Elke wedstrijd toont zijn type als nummerplaat, zodat je meteen ziet wat voor wedstrijd het is.
- **Meer wedstrijden, beter herkend.** Admins kunnen nieuwe wedstrijdtypes toevoegen, en het importeren van wedstrijdkalenders herkent locaties beter. Zo verschijnen nieuwe wedstrijden sneller en op de juiste plaats.$nl$
    ),
    'fr', jsonb_build_object(
      'title', 'Nouveau dans BMX Kalender : toutes les courses dans votre agenda',
      'excerpt', 'Les versions 1.3.0 et 1.3.1 mettent les courses dans votre propre agenda, dans votre langue.',
      'content', $fr$## Les nouveautés
- **Toutes les courses dans votre agenda.** Sur le calendrier des courses, ouvrez « S'abonner au calendrier » et ajoutez-le à Google Agenda, Calendrier Apple ou toute autre application d'agenda grâce au lien. Les courses nouvelles ou modifiées apparaissent automatiquement. Les courses d'équipe n'y figurent pas.
- **Les noms des courses dans votre langue.** « European Cup Round 3 » devient « Coupe d'Europe Manche 3 » en français et « Europese Beker Ronde 3 » en néerlandais.
- **Les types de course en plaques BMX.** Chaque course affiche son type sous forme de plaque, pour voir d'un coup d'œil de quelle course il s'agit.
- **Plus de courses, mieux reconnues.** Les administrateurs peuvent ajouter de nouveaux types de course, et l'importation des calendriers reconnaît mieux les lieux. Les nouvelles courses apparaissent ainsi plus vite et au bon endroit.$fr$
    )
  ),
  'BMX Kalender',
  true,
  now()
)
ON CONFLICT (slug) DO NOTHING;
