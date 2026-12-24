# Specreel

Short product ads made from the photos a brand already has. A tool to make them, a website to sell them, and the research behind both.

**Status, 24 December 2026:** the app, portfolio, website and sales kit are built. Nothing is live, nobody has been contacted, no order has been taken.

**Start with `../SPECREEL_MORNING_BRIEFING.md`.**

| Folder | What |
|---|---|
| `studio/` | The app. Runs on your own computer. `studio/README.md` has the Mac setup |
| `portfolio/` | Fifteen invented products: photos, briefs, picture credits |
| `site/` | The website. Open `site/www/index.html`. No server needed |
| `brand/` | Logo files and rules |
| `business/` | `PRICING.md`, and `model.xlsx` with every assumption in a yellow cell |
| `sales/` | 50 prospects, message templates, intake, proposal, delivery checklist |
| `research/` | Competitors, demand, who to sell to, legal points |
| `docs/` | Creative review, licences |

`studio/models/` and full-size films are not in git. `npm run setup` fetches the first. The second come from `npm run render`, and the finished set was handed over as a ZIP.

## Change the website

```
cd site
node build.mjs                      after editing src/
node build.mjs --masters <folder>   also remakes the small web copies of the films
node pictures.mjs                   remakes the style pictures and the share image
NODE_PATH=$(npm root -g) node shots.cjs <folder>   checks it and takes screenshots
```

**Before it can take a brief**, put your address in `site/www/config.js`. Until then the form says it has nowhere to send to. Rebuilding never overwrites that file.

## Rules

- Every brand, price and offer in the portfolio is invented, and the site says so. Keep it that way until a customer agrees in writing to be shown.
- The demo photos need their credit line (CC BY 4.0). It is in the website footer.
- Never add a testimonial, number or logo that is not real.
