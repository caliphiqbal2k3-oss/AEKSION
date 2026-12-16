# Finance Control Centre

A personal money tracker (tracking only, no payments). One web page, plain JavaScript, data in Supabase, hosted on GitHub Pages.
Open the app, then Settings → "Check for updates" to get a new version.

## How the files fit together

| Place | What it is |
|---|---|
| `index.html` | The finished app. **Built automatically, do not edit by hand.** This is what GitHub Pages serves. |
| `src/html`, `src/css`, `src/js` | The real source, split into small numbered parts. Edit these. |
| `tools/build.js` | Joins the parts into `index.html`. Run `node tools/build.js`. |
| `tools/split.js` | One-time helper that split the old single file into parts. |
| `tools/check.js` | Safety check: syntax, duplicate functions, no wrapped functions, build up to date. Run before every push. |
| `tools/test.js` | Runs the browser tests two at a time. `node tools/test.js` runs all of them (before every push, about 5 minutes); `node tools/test.js wallet cap` runs only the tests that mention those words, plus a few core ones (under a minute). |
| `tests/` | Browser tests (Playwright) with a pretend Supabase. `tests/vis.js` and `tests/vis2.js` save screenshots of every screen to compare before and after a change. |
| `database/` | SQL to set up Supabase, run in order 01, 02, 03, 04, 05, 06, 07 once in the SQL Editor. 06 (tags) is also optional. 07 (purchase list and Mutual fund type) is optional too. 05 (extra charges and receipt photos) is optional: the app works without it, with those two features switched off. |
| `supabase/functions/send-reminders` | The reminder / backup-push Edge Function. |
| `sw.js`, `manifest.webmanifest`, icons | Offline support and "Add to Home Screen". |

## Making a change

1. Edit the right part in `src/`.
2. Raise `APP_VERSION` in `src/js/00-start.js` (this is what makes "Update" appear).
3. `node tools/build.js` then `node tools/check.js` then `node tools/test.js`.
4. Commit and push `index.html` together with `src/`.

## Things worth knowing

- Money is stored in each account's own currency and converted to AED (base) with a saved rate.
- The PIN is only a screen lock. Real protection is the Supabase login plus row-level security on every table.
- Later CSS rules override earlier ones, so new styles go in the newest CSS part.
- Functions are hoisted: two functions with the same name silently override each other. `tools/check.js` catches this.
- Change a function where it is written. Do not wrap it from a newer file (`var _x=fn;fn=function(){…}`); `tools/check.js` refuses that, so each part of the app is written once, in one place.
- `src/js` files are joined in name order. Each file is one area of the app (e.g. `33-capture.js` = bank texts and To review, `46-wallet.js` = wallet and Card library, `47-money-in.js` = money in and moves, `48-card-balance.js` = balance on the cards).
