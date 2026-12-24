# Is this a business?

**Short answer: a small service or a feature, probably not a software company.** The job is real, dated and required by law. It is also once a year, already free from the EPA, and done for $325 by at least one rural water association.

## What we know

| Fact | Source |
|---|---|
| New rule bites on reports due July 1, 2027 | 40 CFR 141.152 and 141.155, read on eCFR |
| A trade association charges $325 for systems under 10,000 | Delaware Rural Water Association fee schedule |
| A vendor lists $699 to $1,499 per report. Its other pages conflict ($299, or free through launch) | TapWaterData, see RESEARCH.md |
| A free federal tool and at least one free state generator exist | Connecticut DPH, Wisconsin DNR |

## Arithmetic (all assumptions)

- Planned pricing: $149 per report. Assumption, set at under half the $325 fee.
- Small community systems in the US: about 40,000. Assumption from general knowledge, not looked up.
- 1% of them buy: 400 reports, about $60,000 a year, before the cost of reaching 40,000 part-time operators and answering their calls in May and June.
- To reach $250,000 a year needs about 1,700 systems, or 4%. That is hard for a once-a-year purchase with a free alternative.

## Better shapes than selling to operators one by one

1. **Sell to those who already do many reports**: rural water associations, contract operators, small engineering firms. One buyer, dozens of reports. If Delaware charges $325 each, saving two hours a report is worth paying for. Assumption: they do them by hand today.
2. **Certified labs**, as an add-on: they hold the data, so the paste step goes away.
3. **A done-for-you service** at about $250, using this tool behind the scenes. Easiest to test.

## Counter-arguments

- EPA may update iWriter for the new rule. Then the main timing argument goes.
- States hold the compliance data and could send systems a finished draft. Wisconsin is part of the way there.
- An error in a required report hurts the customer and us. Liability, insurance and yearly rule upkeep are real costs. The PFAS and lead rules are both moving now.
- We have no evidence that operators dislike the free tool.

## Kill criterion

Stop if, by **March 15, 2027**, either is true: EPA has released an iWriter that covers the 2027 rule and three of the first five operators asked say it is fine; or fewer than 2 of 25 contacted associations, contract operators or firms agree to pay for a pilot.

## Test for under $100

**Hypothesis:** people who prepare several CCRs a year will pay at least $75 per report to save time on the 2026-data reports.

1. Free: open https://sdwis.epa.gov/ccriwriter, or email the EPA contact on https://www.epa.gov/ccr, and find out whether iWriter covers the 2027 rule. Do this first. EPA's public pages do not say.
2. About 1 hour: have someone who prepares these reports read section 2 of `VERIFY.md` and one sample report.
3. $0: list 25 associations, contract operators and small firms from public directories.
4. $12: a domain. Post the landing page with one form: "Send us last year's lab results and we will return a draft in two days."
5. $0: send 25 messages, make 10 calls.
6. Up to $80: a small listing or newsletter slot with one state association. Price not checked.

**Pass:** 2 or more agree to a paid pilot at $75 or more a report, or 5 or more send real lab data. **Fail:** anything less.

### Interview questions

1. Tell me about the last CCR you did. Who did what?
2. How long did it take, from getting the lab results to sending it out?
3. What did you use? What was annoying about it?
4. Has the state ever sent one back? What for?
5. What do the lab results look like when you get them? Can I see one with the name removed?
6. What have you heard about the 2027 changes?
7. Do you pay anyone for any part of this? How much?
8. How many do you prepare a year?
9. If the free EPA tool covered the new rule, would you need anything else?
10. Who would have to approve a $150 purchase?

### Outreach message: DRAFT, not sent

> Subject: The new CCR rule and your member systems
>
> Hello,
>
> I saw that your association helps small systems with their CCRs. I have a working tool that turns pasted lab results into a draft report with the new summary page, and flags things like unit mix-ups, TTHM averages over the limit and missing sections. It is a prototype, and I am trying to learn whether it would save you time.
>
> Could I have 15 minutes to watch how you do one today? If you have a lab file with the name removed, I will send back a draft at no charge.
