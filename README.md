# AEKSION

A personal money tracker (tracking only, no payments). One web page, plain JavaScript, data in Supabase, hosted on GitHub Pages.
In the app: photo, Settings, Check, Update to get a new version.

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
| `database/` | SQL to set up Supabase, run in number order (01 to 32) in the SQL Editor. Each is safe to run twice. `budget-app/` is for the budget app's own Supabase project. |
| `cash-card/` | The cash card for the iPhone (Scriptable app). Edit `page.html` (the look) and `script.js` (the work), then `node cash-card/build.js` makes `AEKSION-Cash.js`, which the app offers with Copy card code. |
| `widget/` | The allowance widget for the iPhone (Scriptable app). `script.js` is the work; `node widget/build.js` makes `AEKSION-Allowance.js`, which the app offers with Copy widget code. `v1/` holds the pictures (made with Blender from `widget/art/`). |
| `pics/` | The pictures for gold bars (funds), the scale (loans), the safe (amana) and the tickets (`tix`, one per picture and ticket colour), one set for both looks. `pics/art/` has the Blender scripts; `python3 pics/art/make_webp.py <folder with the PNGs>` cuts them and writes their places into `49l` and `49m`. |
| `supabase/functions/send-reminders` | The reminder / backup-push Edge Function. |
| `sw.js`, `manifest.webmanifest`, icons | Offline support and "Add to Home Screen". |

## Making a change

1. Edit the right part in `src/`.
2. Raise `APP_VERSION` in `src/js/00-start.js` (this is what makes "Update" appear).
3. `node tools/build.js` then `node tools/check.js` then `node tools/test.js`.
4. Commit and push `index.html` together with `src/`.

## Things worth knowing

- Money is stored in each account's own currency. AED is the main one; every other currency is kept separate and never converted.
- The PIN is only a screen lock. Real protection is the Supabase login plus row-level security on every table.
- Later CSS rules override earlier ones, so new styles go in the newest CSS part.
- Functions are hoisted: two functions with the same name silently override each other. `tools/check.js` catches this.
- Change a function where it is written. Do not wrap it from a newer file (`var _x=fn;fn=function(){…}`); `tools/check.js` refuses that, so each part of the app is written once, in one place.
- `src/js` files are joined in name order. Each file is one area of the app (e.g. `33-capture.js` = bank texts and To review, `46-wallet.js` = wallet and Card library, `47-money-in.js` = money in and moves, `48-card-balance.js` = balance on the cards).
- Trips are saved in `settings.allowance._trips`, the icons chosen for tickets in `_ti` (no Supabase step). A trip only looks at entries, it never changes a balance or the allowance.
- The coins on the scale only give a feeling (`scLev`, limits in `SC_LIM`): two half pictures, `pics/scale/L<tilt>-<level>` and `R<tilt>-<level>`, stand side by side. The money in the safe is the exact amount (`sfParts`: AED bundles 1,000 / 500 / 100, note 50, gold 10, silver 1; PKR ten times that; from 100 up there is always some gold and silver). One safe per person: two currencies get a shelf each.
- What a ticket was worth in AED is typed by hand and kept in `settings.allowance._tv` (`tvVal`); nothing else uses it.
- Ticket pictures follow the tag's name and icon (`tkPic`). A trip can hold expenses that are only written down (`r` in `_trips`); no account knows them, until `w`, the one AED expense made for them at the end.
