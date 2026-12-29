// The figures the UK sets that people ask about most: a limit, a rate, an allowance, a fare, an age. A writer that knows last year's says it as surely
// as this year's, and mostly where nobody asked for it: "what's the difference between a cash ISA and a shares ISA" gave a limit the Budget of October 2026
// had dropped, though asked for the limit itself the same writer looks it up. So the writer of a question that touches one is told its line, and so are both
// looks at the facts of a reel that says anything of it (rules.mjs, which tells them), in the request, so that no other reel pays for it.
//
// Where a line needs two words, its pattern looks for each from the start (`^(?=.*one).*two`): with a `.*` between two words that may stand anywhere, a long text
// takes the square of its length.
//
// 25 at most, each from the page of whoever sets it. `until` is the last day all of a line is true, or, where no end is set, the day it could next change:
// the day after, the line is told to nobody, and a question about it is looked up as it was before there was a sheet. `npm run figures` says which have run
// out, which do soon, and where to read the new one. Where next year's is known, a line has both.

const BUDGET = 'https://www.gov.uk/government/publications/budget-2026-document/budget-2026-html';
const BENEFITS = 'https://www.gov.uk/government/publications/benefit-and-pension-rates-2027-to-2028/proposed-benefit-and-pension-rates-2027-to-2028';

/** The most lines there may be: every one is to be read again, and a long list is read by nobody. */
export const FIGURES_MOST = 25;

/** { id, about, so, page, shows, until }: `about` is what a question or a reel is searched for, in plain small letters, and `shows` words its page must still have (npm run rules). */
export const FIGURES = [
  { id: 'isa', until: '2028-04-05', about: /\bl?isas?\b|\btax free savings?\b/,
    so: 'ISAs in the UK: you must be 18 or over to open one, cash ISAs too (never say 16). You may put in up to £20,000 a tax year, shared across all your ISAs, and all of it may be cash: that stays so after April 2027, as the planned cut to £12,000 of cash for under-65s was dropped in the Budget of 28 October 2026. A Lifetime ISA takes up to £4,000 of it.',
    page: BUDGET, shows: 'the government has decided not to reduce the cash ISA limit' },
  { id: 'minimum wage', until: '2028-03-31', about: /\b(minimum|living) wages?\b|^(?=.*\b(wages?|paid|pay|paying|earn\w*|hourly)\b).*\b((im|i am|am|at|aged?|under|over|turn\w*) (1[5-9]|2[01])|(1[5-9]|2[01]) (years? old|yr old)|younger|an hour|per hour)\b|\bapprentice\w*\b/,
    so: 'Minimum wage in the UK, an hour: from 1 April 2026 it is £12.71 at 21 or over, £10.85 at 18 to 20, and £8 under 18 or as an apprentice; from 1 April 2027 it is £13.21, £11.27 and £8.31. An apprentice of 19 or over gets the rate for their age after the first year.',
    page: 'https://www.gov.uk/national-minimum-wage-rates', shows: 'April 2027 £13.21 £11.27 £8.31 £8.31' },
  { id: 'state pension', until: '2028-03-05', about: /\bstate pensions?\b|\bpension age\b|\bretir\w*\b|\bpensioners?\b/,
    so: 'State Pension in the UK: the full new one is £241.30 a week in 2026 to 2027, and £250.70 from April 2027. The age is 66 for those born before 6 April 1960, 67 for those born from 6 March 1961 to 5 April 1977, and 66 and some months for those born between. GOV.UK has a tool for your own date.',
    page: BENEFITS, shows: 'Full rate 241.30 250.70' },
  { id: 'pension tax', until: '2028-04-05', about: /^(?=.*\b(pension\w*|retir\w*)\b).*\b(tax\w*|allowance)\b/,
    so: 'Tax on the State Pension in the UK: it counts as income. From 6 April 2027 to 5 April 2030 a new Pension Tax Allowance means that a pensioner whose whole income is no more than the full new State Pension pays no tax on it, even where that is above the £12,570 Personal Allowance.',
    page: BUDGET, shows: 'ensuring that pensioners whose total income is up to the value of the full new State Pension' },
  { id: 'income tax', until: '2027-04-05', about: /\b(income tax|tax (bands?|brackets?|codes?|free|rates?)|personal allowance|payslip|national insurance|take home|self employ\w*|sole trader|freelanc\w*|higher rate|basic rate)\b|\b(how much|pay|paying) tax\b/,
    so: 'Income tax in England, Wales and Northern Ireland, 2026 to 2027: nothing on the first £12,570, 20% up to £50,270, 40% up to £125,140 and 45% above; Scotland has its own bands. National Insurance between £12,570 and £50,270 is 8% for an employee and 6% for the self-employed, and 2% above.',
    page: 'https://www.gov.uk/income-tax-rates', shows: '£12,571 to £50,270' },
  { id: 'savings and rent tax', until: '2028-04-05', about: /^(?=.*\btax\w*\b).*\b(savings?|interest|landlords?|rent\w*|let|letting|property)\b/,
    so: 'Tax on savings interest across the UK, and on rent in England, Wales and Northern Ireland, goes up by 2 points on 6 April 2027, to 24% at the basic rate, 44% at the higher and 49% at the additional. It is only on what is above somebody\'s allowances.',
    page: BUDGET, shows: 'The savings basic rate will be 24%, the savings higher rate will be 44%' },
  { id: 'selling and side work', until: '2028-04-05', about: /\b(vinted|ebay|depop|etsy|side hustle|side job|trading allowance|self employ\w*|sole trader|freelanc\w*|car boot)\b|^(?=.*\b(sell|sells|selling|sold)\b).*\b(online|clothes|things|stuff|tax\w*|crafts?|cakes?)\b|^(?=.*\btax\w*\b).*\bhobby\b/,
    so: 'The trading allowance in the UK, what somebody may take from trading in a tax year before any of it is taxed: £1,000 up to 5 April 2027, and £3,000 from 6 April 2027. Give both, with the day. Selling your own old things for less than you paid is not trading.',
    page: BUDGET, shows: 'increase the Trading Allowance from £1,000 to £3,000' },
  { id: 'universal credit', until: '2028-04-05', about: /\buniversal credit\b|\buc\b/,
    so: 'Universal Credit, standard allowance a month in 2026 to 2027: single, £338.58 under 25 and £424.90 from 25; a couple, £528.34 with both under 25, else £666.97. From April 2027: £353.87, £443.21, £551.11 and £695.71. Nobody with more than £16,000 of savings can have it.',
    page: BENEFITS, shows: 'Single 25 or over 424.90 443.21' },
  { id: 'carers allowance', until: '2028-04-05', about: /\bcarers? (allowance|benefits?|money)\b|\b(caring|care) for (my|a|an|his|her|their)\b/,
    so: 'Carer\'s Allowance in England and Wales: £86.45 a week, for 35 hours or more of care a week, for somebody who earns no more than £204 a week after tax and expenses. From April 2027: £89.50 a week, and £212.',
    page: BENEFITS, shows: 'Carer’s Allowance 86.45 89.50' },
  { id: 'child benefit', until: '2027-04-05', about: /\bchild benefits?\b|\bfamily allowance\b/,
    so: 'Child Benefit in the UK, 2026 to 2027: £27.05 a week for the eldest or only child, and £17.90 for each other. It starts to be paid back once either parent earns over £60,000 a year, and all of it is at £80,000.',
    page: 'https://www.gov.uk/child-benefit/what-youll-get', shows: '£27.05' },
  { id: 'sick pay', until: '2028-04-05', about: /\bsick (pay|leave|note)\b|\bssp\b|\boff (work )?sick\b/,
    so: 'Statutory Sick Pay in Great Britain: £123.25 a week, or 80% of what somebody normally earns if that is less, for up to 28 weeks. From April 2027 it is £127.55, or 80%.',
    page: 'https://www.gov.uk/statutory-sick-pay/what-youll-get', shows: '£123.25 a week' },
  { id: 'maternity pay', until: '2028-04-05', about: /\b(maternity|paternity|adoption|parental) (pay|leave)\b|\bsmp\b/,
    so: 'Statutory Maternity Pay in the UK: 90% of usual pay for 6 weeks, then £194.32 a week, or 90% if that is less, for 33 more. From April 2027 it is £201.11 a week. Statutory Paternity Pay is at that same weekly rate.',
    page: 'https://www.gov.uk/maternity-pay-leave/pay', shows: '£194.32' },
  { id: 'mileage', until: '2028-04-05', about: /\b(mileage|per mile|(pence|p) a mile)\b|^(?=.*\b(claim\w*|tax|expenses?|allowance)\b)(?=.*\b(cars?|vans?|driv\w*|miles|petrol|fuel|diesel)\b).*\b(work|jobs?|business|self employed|boss|employers?|clients?)\b/,
    so: 'Using your own car or van for work in the UK: the tax-free rate is 55p a mile for the first 10,000 business miles of a tax year, from 6 April 2026 (it was 45p before that day). Above 10,000 miles it is 25p, and 35p from 6 April 2027.',
    page: 'https://www.gov.uk/expenses-and-benefits-business-travel-mileage/rules-for-tax', shows: '55p from 6 April 2026' },
  { id: 'bus fares', until: '2027-12-31', about: /^(?=.*\b(bus|buses)\b).*(\b(fares?|tickets?|costs?|prices?|how much|pay|caps?|capped|cheap)|£ ?\d)/,
    so: 'Single bus fares in England, outside London: at most £3 until 31 December 2026, and at most £2 from 1 January 2027 to the end of 2027, on the routes that take part.',
    page: 'https://www.gov.uk/guidance/2-bus-fare-cap', shows: 'will be capped at £2 from 1 January 2027' },
  { id: 'energy price cap', until: '2027-03-31', about: /\b(energy|electric\w*|gas|heating) (bills?|price\w*|caps?|costs?|tariffs?)\b|\bprice cap\b|^(?=.*\b(cost|costs|cheap\w*|bill)\b).*\b(electric\w*|gas|heating|kwh)\b/,
    so: 'Ofgem\'s energy price cap in Great Britain, 1 January to 31 March 2027: £2,166 a year for a usual home that pays by Direct Debit, 26% more than in October to December 2026. It caps the price of each unit and the daily charge, not the bill: about 32.69p a unit of electricity (26.32p until 31 December 2026).',
    page: 'https://www.ofgem.gov.uk/information-consumers/energy-advice-households/get-energy-price-cap-standing-charges-and-unit-rates-region', shows: '£2,166 per year' },
  { id: 'stamp duty', until: '2027-10-31', about: /\bstamp duty\b|\bsdlt\b|^(?=.*\b(buy|buying|first)\b).*\b(house|home|flat)\b/,
    so: 'Stamp duty on a home in England and Northern Ireland: nothing on the first £125,000, 2% on the part up to £250,000, 5% up to £925,000, 10% up to £1.5 million, then 12%. A first-time buyer pays nothing up to £300,000 and 5% from there to £500,000; above £500,000 there is no such relief. Scotland and Wales have their own tax.',
    page: 'https://www.gov.uk/stamp-duty-land-tax/residential-property-rates', shows: 'no SDLT up to £300,000' },
  { id: 'inheritance tax', until: '2027-10-31', about: /\binherit\w*\b|^(?=.*\b(estate|will|dies?|died|death)\b).*\btax\w*\b|\bprobate\b/,
    so: 'Inheritance Tax in the UK: 40% of what somebody leaves above £325,000, or above £500,000 where their home goes to their children or grandchildren and the estate is under £2 million. Nothing is due on what goes to a husband, wife or civil partner, whose own limit takes in any left unused. From 6 April 2027 most unused pension money counts too.',
    page: 'https://www.gov.uk/inheritance-tax', shows: '£325,000 threshold' },
  { id: 'student loans', until: '2027-04-05', about: /\bstudent (loans?|finance|debts?)\b|\btuition fees?\b|\bplan [1245]\b|^(?=.*\b(uni|university)\b).*\b(costs?|fees?|pay|loans?|afford)\b/,
    so: 'Student loans, 2026 to 2027: 9% of what somebody earns above £29,385 a year on Plan 2, £25,000 on Plan 5 (courses in England begun since August 2023), £33,795 on Plan 4 (Scotland) and £26,900 on Plan 1. Tuition fees in England are up to £9,790 in the 2026 to 2027 year.',
    page: 'https://www.gov.uk/repaying-your-student-loan/what-you-pay', shows: 'Plan 2 £29,385' },
  { id: 'childcare', until: '2027-08-31', about: /\bchild ?care\b|\bnursery\b|\b(15|30) (free )?hours\b/,
    so: 'Free childcare in England: 30 hours a week, 38 weeks a year, for working parents of a child from 9 months to 4 years old, unless either parent earns over £100,000 a year. All 3 and 4 year olds can have 15 hours. Scotland, Wales and Northern Ireland have their own schemes.',
    page: 'https://www.gov.uk/free-childcare-if-working', shows: '30 hours of free childcare a week' },
  { id: 'rent a room', until: '2027-10-31', about: /\blodgers?\b|\b(spare|rent a|rent out (a|my|our|the)) (spare )?room\b/,
    so: 'Taking in a lodger in the UK: the Rent a Room Scheme lets somebody take up to £7,500 a tax year, tax-free, from letting a furnished room in their own home, or £3,750 each where two share it.',
    page: 'https://www.gov.uk/rent-room-in-your-home/the-rent-a-room-scheme', shows: 'threshold of £7,500 per year' },
  { id: 'learning to drive', until: '2027-10-31', about: /\b(learn\w*|start) to drive\b|\bdriving (test|lessons?|licen[cs]e)\b|\bprovisional\b|\btheory test\b/,
    so: 'Learning to drive a car in Great Britain: a first provisional licence is £34 online or £43 by post, the theory test £23, and the driving test £62, or £75 in an evening, at a weekend or on a bank holiday.',
    page: 'https://www.gov.uk/driving-test-cost', shows: 'the driving test costs £62' },
  { id: 'tv licence', until: '2027-03-31', about: /\b(tv|television) licen[cs]e\b/,
    so: 'A TV licence in the UK is £180 a year until 31 March 2027. It is needed to watch or record live TV on any channel or service, and for BBC iPlayer.',
    page: 'https://www.gov.uk/tv-licence', shows: 'A TV Licence costs £180' },
  { id: 'prescriptions', until: '2027-03-31', about: /\bprescriptions?\b/,
    so: 'An NHS prescription in England is £9.90 an item until 31 March 2027. It is free in Scotland, Wales and Northern Ireland, and for many people in England.',
    page: 'https://www.nhs.uk/nhs-services/prescriptions/nhs-prescription-charges/', shows: '£9.90 per item' },
  { id: 'passport', until: '2027-03-31', about: /\bpassports?\b/,
    so: 'A UK passport applied for online is £102 for somebody of 16 or over and £66.50 for a child, and by paper form £115.50 and £80.',
    page: 'https://www.gov.uk/passport-fees', shows: '£102 £115.50' },
  { id: 'digital id', until: '2027-10-31', about: /\b(digital|national|compulsory|mandatory) (id|ids|identity)\b|\bid cards?\b|\bbrit ?card\b/,
    so: 'The UK government\'s digital ID scheme, announced in September 2025, was cancelled in the Budget of 28 October 2026. Nobody has to have one.',
    page: BUDGET, shows: 'cancelling the Digital ID scheme' }
];

/** The day in London at `at`, as `until` writes one: 2027-03-31. Its own, as today.mjs reaches back to what imports this. */
export const londonDay = (at = Date.now()) => new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Europe/London' }).format(at);

/** What is to be read again, for `npm run figures`: the lines that have run out by `day` (2027-04-01), or do within `within` days of it, soonest first. */
export function figuresDue(day, { within = 14, figures = FIGURES } = {}) {
  const left = (until) => Math.round((Date.parse(until) - Date.parse(day)) / 86_400_000);
  return figures.filter(({ until }) => left(until) <= within).sort((a, b) => (a.until < b.until ? -1 : 1))
    .map(({ id, until, page }) => `${left(until) < 0 ? `RAN OUT ${id}: told to nobody since` : `READ AGAIN ${id}: true until`} ${until}, ${page}`);
}
