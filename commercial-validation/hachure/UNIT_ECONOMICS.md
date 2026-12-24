# Hachure: what each sale leaves you

Money left after fees and printing, before your time, ads and income tax. Prices are what the buyer pays with free US shipping. No sale has been made, so none of this predicts demand.

## What this means

1. **Personalised digital files are the best first product.** At $25 you keep about **$22** on Etsy. Five sales make the first $100. Forty-six make $1,000.
2. **Your time is the real cost.** At 40 minutes an order and $30 an hour, the $25 file leaves $2. The app must get an order down to 10 to 20 minutes.
3. **Paper prints work at $49 for 18×24 in (about $25 left).** At $39 for 16×20 you keep about $17, and only $11 if an Etsy Offsite Ad brought the sale.
4. **Small frames earn better than large ones.** A framed 11×14 at $99 leaves about $45. A framed 18×24 at $129 leaves $45 to $56, but carries more damage risk and rests on weak cost evidence.
5. **Half-price wholesale does not work on single printed orders.** An estate agent buying one framed 18×24 at half of $129 could cost you $8. Sell agents digital files, or batches to one address.
6. **Turn Offsite Ads off at the start.** Under $10,000 a year Etsy lets you opt out. It takes 15% of the order.

## Evidence used

| Input | Value | Status |
|---|---|---|
| Etsy listing, transaction, processing | $0.20; 6.5%; 3% + $0.25 | Etsy's own pages, `[official, search]` |
| Etsy Offsite Ads | 15%, or 12% from $10,000 a year; cap $100 | same |
| Stripe or Shopify Payments, US card | 2.9% + $0.30 | `[vendor and third-party, search]` |
| Print and shipping | See `costs.csv` | Mostly third-party price checks. **No supplier price list was opened** |

| Printful, one copy to a US address | Print | Shipping | Landed cost used |
|---|---|---|---|
| 8×10 poster | $7.03 | $4.99 | $12.02 |
| 11×14 poster | $9.64 to $9.83 | $4.99 | $14.63 to $14.82 |
| 12×16 poster | **not found** | $4.99 | $14.63 to $17.12 `[assumption: between 11×14 and 16×20]` |
| 16×20 poster | $12.13 | $4.99 | $17.12 |
| 18×24 poster | $13.15 | $4.99 | $18.14 |
| 24×36 poster | $18.25 to $18.50 | $4.99 to $10.89, sources conflict | $23.24 to $29.39 |
| 8×10 framed | $20.76 | $10.89 | $31.65 |
| 11×14 framed | $30.69 | $10.89 | $41.58 |
| 12×16, 16×20, 24×36 framed | **not found** | not found | not calculated |
| 18×24 framed | $46.30, one source | **not found** | $57.19 to $67.29 `[assumption: shipping between $10.89 and Printify's $20.99]` |

Gelato's poster prices look about a third lower ($8.69 at 18×24), but on a different paper and with no US shipping price found for that size. Treat that as possible upside.

## Assumptions

| Assumption | Value | Why it matters |
|---|---|---|
| Average US sales tax on the order | 8% | Etsy's 3% processing fee is charged on tax too |
| Reprints and refunds on paper orders | 5% added to landed cost | No failure rate was found |
| Your time | $30 an hour | Shown separately, never inside the margin |
| Not included | On-site ads, the shop set-up fee, sample prints, income tax, sales tax a supplier may charge you, and Printful's $0.40 holiday surcharge (to 17 January 2027) | Each lowers profit |

## Formulas

```
Etsy fees   = 0.20 + 6.5% × P + 3% × (P × 1.08) + 0.25     (+ 15% or 12% × P if an Offsite Ad made the sale, max $100)
Own shop    = 2.9% × (P × 1.08) + 0.30                     (+ 5% × P on Payhip, or + 10% × P + 0.50 on Gumroad)
Wholesale   = 2.9% × W + 0.30, where W = P ÷ 2             (no sales tax assumed on resale)
Left        = P − fees − landed cost × 1.05
```

Worked example, $49 poster at 18×24: fees 0.20 + 3.185 + 1.588 + 0.25 = $5.22. Print and shipping 18.14 × 1.05 = $19.05. Left: 49 − 5.22 − 19.05 = **$24.73**.

All figures were calculated by script from these formulas.

## Etsy: instant downloads

| Price | Etsy fees | Left | With 15% ad fee | With 12% ad fee | Sales for $100 | Sales for $1,000 |
|---|---|---|---|---|---|---|
| $5 | $0.94 | $4.06 (81%) | $3.31 | $3.46 | 25 | 247 |
| $7 | $1.13 | $5.87 (84%) | $4.82 | $5.03 | 18 | 171 |
| $10 | $1.42 | $8.58 (86%) | $7.08 | $7.38 | 12 | 117 |
| $15 | $1.91 | $13.09 (87%) | $10.84 | $11.29 | 8 | 77 |

High percentages, small money. At $5 to $7, the usual price for race-map files, $1,000 needs 171 to 247 sales from a shop with no reviews.

## Etsy: personalised digital

| Price | Left | With 15% ad fee | With 12% ad fee | Left after 20 min of work | After 40 min | Sales for $100 | Sales for $1,000 |
|---|---|---|---|---|---|---|---|
| $19 | $16.70 (88%) | $13.85 | $14.42 | $6.70 | −$3.30 | 6 | 60 |
| $25 | $22.12 (88%) | $18.37 | $19.12 | $12.12 | $2.12 | 5 | 46 |
| $29 | $25.73 (89%) | $21.38 | $22.25 | $15.73 | $5.73 | 4 | 39 |
| $35 | $31.14 (89%) | $25.89 | $26.94 | $21.14 | $11.14 | 4 | 33 |

The two time columns use the no-ad figure.

## Prints and frames

"Left" shows a range where the landed cost is a range.

| Price | Item | Etsy, no ad | Etsy, 15% ad | Etsy, 12% ad | Own shop |
|---|---|---|---|---|---|
| $39 | 12×16 poster `[assumed cost]` | $16.78 to $19.39 | $10.93 to $13.54 | $12.10 to $14.71 | $19.50 to $22.12 |
| $39 | 16×20 poster | $16.78 (43%) | $10.93 | $12.10 | $19.50 |
| $49 | 18×24 poster | $24.73 (50%) | $17.38 | $18.85 | $28.12 |
| $59 | 18×24 poster | $33.76 (57%) | $24.91 | $26.68 | $37.81 |
| $59 | 24×36 poster | $21.94 to $28.40 | $13.09 to $19.55 | $14.86 to $21.32 | $25.99 to $32.45 |
| $69 | 24×36 poster | $30.97 to $37.43 (45% to 54%) | $20.62 to $27.08 | $22.69 to $29.15 | $35.68 to $42.14 |
| $99 | 8×10 framed | $55.67 (56%) | $40.82 | $43.79 | $62.37 |
| $99 | 11×14 framed | $45.25 (46%) | $30.40 | $33.37 | $51.94 |
| $129 | 18×24 framed `[assumed shipping]` | $45.33 to $55.94 | $25.98 to $36.59 | $29.85 to $40.46 | $54.01 to $64.61 |
| $149 | 18×24 framed `[assumed shipping]` | $63.38 to $73.99 | $41.03 to $51.64 | $45.50 to $56.11 | $73.38 to $83.98 |

$99 for a framed 8×10 is a margin, not a market price. Nothing here shows anyone pays that.

The table prices a print as if no hand work is needed. A **personalised** print needs the same 10 to 40 minutes as a digital file, so take off $5 to $20.

## Your own shop: digital files

| Price | Stripe link | Payhip free | Gumroad direct | Etsy, no ad |
|---|---|---|---|---|
| $10 | $9.39 | $8.89 | $7.89 | $8.58 |
| $25 | $23.92 | $22.67 | $20.92 | $22.12 |
| $35 | $33.60 | $31.85 | $29.60 | $31.14 |

Your own shop saves under $3 on a $35 file. It also brings no visitors. **Etsy's fee is cheap for the traffic, so start there.** Any paid ad must cost less than the "left" figure for each sale. For a $25 file, that means under $24.

Shopify at $39 a month needs two $25 file sales a month just to cover the plan.

## Estate agents and gift shops at half price

You invoice them directly. No Etsy fee.

| Retail | Item | They pay | Left, one copy per address | Left each, five of one design to one address |
|---|---|---|---|---|
| $25 | Digital file | $12.50 | $11.84 | same |
| $35 | Digital file | $17.50 | $16.69 | same |
| $39 | 16×20 poster | $19.50 | $0.66 | $4.75 |
| $49 | 18×24 poster | $24.50 | $4.44 | $8.54 |
| $69 | 24×36 poster | $34.50 | $2.34 to $8.80 | not calculated |
| $99 | 11×14 framed | $49.50 | $4.11 | not calculated |
| $129 | 18×24 framed | $64.50 | −$8.33 to $2.28 | not calculated |
| $149 | 18×24 framed | $74.50 | $1.38 to $11.99 | not calculated |

The five-copy column uses $0.40 shipping for each extra poster.

An agent's closing gift is one design for one address, so the weak "one copy" column is the real one. Better offers to test `[assumption]`:

- Digital file plus a print-shop guide at $25 to $35, no discount.
- Framed 11×14 at $79 to $89, about 10% to 20% off, not 50%.
- A prepaid pack of 10 files.

## Cash needed before the first sale

| Item | Cost | Status |
|---|---|---|
| Etsy set-up fee | $15 to $29 | third parties, conflicting |
| 10 listings | $2.00 | $0.20 each |
| Two sample posters (18×24 and 16×20), full price | $35.26 | from the table; Printful quotes 20% off samples for eligible accounts, frames only at 8×10 `[vendor, search]` |
| One framed 8×10 sample | $31.65 | from the table |
| **Total** | **about $84 to $98** | |

For digital only, it is the set-up fee plus $2.

## Weakest numbers

1. Every print price is second-hand. **Open a free supplier account and copy the real price list before publishing a paper listing.** That needs your approval, since it creates an account.
2. Framed 18×24 rests on one blog and assumed shipping.
3. 24×36 shipping conflicts by $5.90.
4. Minutes per order is a guess. Time the first ten.
5. Prodigi hides prices by size behind a login. No Printify base price by size was found.
