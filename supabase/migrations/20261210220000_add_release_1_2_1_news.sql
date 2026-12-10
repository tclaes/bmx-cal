/*
# News article: what's new in 1.2.0 and 1.2.1

Apply to production only after release 1.2.1 is live, so the article does not
describe features that visitors cannot see yet. published_at is the moment of
applying. Running it again changes nothing.

Keep single newlines around the lists: the article renderer in
NewsArticlePage.svelte nests a heading inside the list item above a blank line.
*/

INSERT INTO news (title, slug, excerpt, content, author, published, published_at)
VALUES (
  'What''s new: a faster app and smarter imports',
  'whats-new-1-2-0-and-1-2-1',
  'Versions 1.2.0 and 1.2.1 make BMX Kalender faster, easier to read on your phone, and better at importing races.',
  $article$Two updates in a row: here is everything that changed in versions 1.2.0 and 1.2.1.

## New in 1.2.1
- **A faster first view.** Google scripts now load after the page, and ads only load after you accept ad cookies.
- **A clearer next race.** Location and race type now have their own lines, with more room around the date.
- **Smarter imports.** Races that already exist are recognised. Doubtful matches let you choose: update, add as new or keep the existing one. You can also leave out any race.
- **More reliable imports.** Reading an image now stops with a message instead of hanging, and retrying a failed import no longer trips over a location that was already created.
- **Export for members.** The export button only shows when you are signed in.
- **Small fixes.** Better contrast on labels, and fixes around switching accounts, signing out and the install prompt.
## New in 1.2.0
- **The app loads faster.** Each page only loads when you open it.
- **Choose your language** from a list in the menu.
- **Better on a narrow screen.** The race type sits at the top right of each row.
- **Saving races** with the star is now shown to signed-in visitors only.
- **One name.** The app is called BMX Kalender in every language.
- **Easier to read and use.** Race type labels stay readable in every colour, and form fields are properly labelled for screen readers.$article$,
  'BMX Kalender',
  true,
  now()
)
ON CONFLICT (slug) DO NOTHING;
