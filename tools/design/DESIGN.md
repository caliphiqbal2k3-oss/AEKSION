# AEKSION design system ("Gold Vault")

One look for the whole app. New screens must use these pieces; do not invent new colours or card styles.

## Colours
| Role | Navy look | White look |
|---|---|---|
| Page | #040B18 (gold glow at top) | #F4F5F8 porcelain (gold glow at top) |
| Card | #0A1A31 | #FFFFFF with soft shadow |
| Text | #F4F6FA | #0C1C34 |
| Secondary text | #93A3BA | #5E6E86 |
| Gold (actions, selected, icons) | #DDAA42, light #F7E2A3, dark #9C6F22 | #B8862F, dark #8F6418 |
| Money in / good | #4FD1A1 | #13996B |
| Money out / warning | #FF7A6B | #D9503F |

## Type
- Headings and big money: Playfair Display 500.
- Everything else: Inter 400/500/600.
- Sentence case. No all-caps labels.

## The three metal cards (same in both looks)
- Monthly allowance: navy metal, thin gold bevel.
- Cash in hand: gold metal, dark brown text, chip and engraving.
- Net worth: Deep Sapphire Titanium.
- A slow light sweep crosses each card every 7.5 s, one after another. Off with Reduce Motion.

## Shared parts
- Cards: radius 24, hairline border, serif title.
- Icon tile: 36 to 40 px rounded square, icon in gold (or the category colour) on a 12 to 14% tint.
- Main button: solid gold gradient. Secondary: gold outline. Plain: hairline.
- Selected option in a switch: gold fill in forms, white/navy pill on screens.
- Progress bars: gold gradient; empty part must stay visible in both looks.
- Forms slide up from the bottom: gold title, short line under it, gold label icons, info boxes with a gold "i".

## Labels, not titles
Cards carry class names in their markup (gv-in, gv-out, gv-amana, gv-split gv-gold, gv-split gv-sapph, gv-spend, gv-pace, gv-next). Style by class, never by matching the card's title text.

## Where the styles live
- tools/design/gold-vault-navy.css (rules for both looks, written with ".G ").
- tools/design/gold-vault-white.css (White only, written with ".L ").
- Build: python3 tools/design/build_gold_vault.py && node tools/build.js
- Check nothing moved: node tests/vis.js before (and LOOK=white), change things, run again with another tag, compare the folders in /tmp/vis.

## Removing overruled old styles (done in v100)
tools/cleanup holds the scripts used on 8 Dec 2026. They work in /tmp/cssclean:
1. node tools/cleanup/mkcov.js .  (makes index_cov.html with one style block per file)
2. node tools/cleanup/cov.js <navy|white> <width> /tmp/cssclean/cov_<name>.json  (run for 393, 820, 1280 in both looks)
3. python3 tools/cleanup/analyze.py, then python3 tools/cleanup/remove.py  (drops rules that matched but never won anywhere; Gold Vault file untouched)
4. Proof: tools/cleanup/swap.js swaps old and new styles on each of 74 screens and compares every computed property; it must report 0 differences.
Delete index_cov.html, index_before.html and index_after.html before committing.
After the clean-up (v100) the app has only two style files:
- src/css/00-structure.css: layout and parts of every screen (the 14 older files folded together, in their original order, minus 113 overruled rules and 404 overruled lines).
- src/css/01-gold-vault.css: the look. Built by build_gold_vault.py from gold-vault-navy.css and gold-vault-white.css. Edit those, not this file.
