// Who to ring about somebody's own trouble (trouble.js), in words a child can read, over the box and over its reel, before anything
// plays. Every number, when it is open and what ringing it costs was read on 24 December 2026 off the page beside it (`seen`), and
// `npm run official` opens every one of those pages again. Never add one from memory: HOPELINE247, which many
// pages still give, was in the hands of its charity's administrators that day.
import { HOLIDAYS, mayBeShut, shutSays, untilSays } from './open.js';
import { ANYWHERE, countryOf, NATIONS } from './place.js';
import { emergencyNumber, numberLink, sayUrgent } from './urgent.js';
import { DEBTS } from './debts.js';

const EVERY_DAY = (from, to) => [[1, 7, from, to]], WEEKDAYS = (from, to) => [[1, 5, from, to]], EW = 'england-and-wales';
const ALWAYS = 'free, day and night';
/** For a line whose own page says nothing of when it is open. */
const MAY_BE_SHUT = 'free, but it may be shut at night and on holidays';

/**
 * Each: `who` answers, the number as it is written (`ring`), `when` it is open and what it costs, as it is said, and `seen`, its page. A
 * line that is not always open has its `open`, `off`, `perhaps`, `days` and `shut`, as open.js reads them, so nobody is sent to one that is shut without
 * being told when it opens, `unsaid`, which of its spells `when` leaves out, and `hours`, the words its page says that in; `for` is who it is for. One with `find` is a page to open, and no number.
 */
export const HELPLINES = {
  // a child, whatever it is
  childline: { who: 'Childline', ring: '0800 1111', for: 'if you are under 19', when: ALWAYS, seen: 'https://www.gov.uk/report-child-abuse' },
  nspcc: { who: 'NSPCC', for: 'for an adult worried about a child', ring: '0808 800 5000', when: '10am to 4pm on weekdays', seen: 'https://www.gov.uk/report-child-abuse', open: WEEKDAYS('10:00', '16:00'), perhaps: EW },   // its hours are on nspcc.org.uk/about-us, which no script may open, and which says nothing of holidays
  childCouncil: { who: 'Tell the child\u2019s council', for: 'you do not have to say who you are', find: 'https://www.gov.uk/report-child-abuse-to-local-council', seen: 'https://www.gov.uk/report-child-abuse-to-local-council' },   // England's, with a link to Wales's, Scotland's and Northern Ireland's
  childlineIe: { who: 'Childline', ring: '1800 66 66 66', for: 'if you are under 18', when: ALWAYS, seen: 'https://www.childline.ie/' },
  childhelpUs: { who: 'Childhelp', for: 'about a child being hurt', ring: '1-800-422-4453', when: 'day and night', seen: 'https://childhelphotline.org/how-it-works/' },   // "calls, texts, and chats 24/7"
  kidsCa: { who: 'Kids Help Phone', ring: '1-800-668-6868', when: 'day and night', seen: 'https://kidshelpphone.ca/' },
  kidsAu: { who: 'Kids Helpline', ring: '1800 55 1800', when: 'day and night', seen: 'https://www.kidshelpline.com.au/' },
  youthNz: { who: 'Youthline', ring: '0800 376 633', when: ALWAYS, seen: 'https://youthline.co.nz/' },
  // anybody, about anything
  samaritans: { who: 'Samaritans', ring: '116 123', when: ALWAYS, seen: 'https://www.samaritans.org/how-we-can-help/contact-samaritan/' },
  // since 9 November 2026, for the abuse its volunteers had from them: https://www.samaritans.org/samaritans-ireland/about/changes-to-the-samaritans-helpline-in-ireland/
  samaritansIe: { who: 'Samaritans', ring: '116 123', when: 'free, day and night, but not from a hidden number. Whoever answers cannot see it', seen: 'https://www.samaritans.org/samaritans-ireland/' },
  lifelineUs: { who: '988 Lifeline', ring: '988', when: ALWAYS, seen: 'https://988lifeline.org/' },
  lifelineCa: { who: '988 helpline', ring: '988', when: 'day and night', seen: 'https://988.ca/' },
  lifelineAu: { who: 'Lifeline', ring: '13 11 14', when: 'day and night', seen: 'https://www.lifeline.org.au/' },
  talkNz: { who: '1737', ring: '1737', when: ALWAYS, seen: 'https://1737.org.nz/' },
  // hurt or frightened by a partner, or at home
  homeEngland: { who: 'National Domestic Abuse Helpline', ring: '0808 2000 247', when: ALWAYS, seen: 'https://www.nationaldahelpline.org.uk/contact-us/' },
  homeWales: { who: 'Live Fear Free', ring: '0808 80 10 800', when: ALWAYS, seen: 'https://www.gov.wales/live-fear-free/contact-live-fear-free' },
  homeScotland: { who: 'Scotland\u2019s Domestic Abuse and Forced Marriage Helpline', ring: '0800 027 1234', when: ALWAYS, seen: 'https://www.sdafmh.org.uk/en/' },
  homeNi: { who: 'Domestic and Sexual Abuse Helpline', ring: '0808 802 1414', when: ALWAYS, seen: 'https://dsahelpline.org/' },
  homeIe: { who: 'Women\u2019s Aid', ring: '1800 341 900', when: ALWAYS, seen: 'https://www.womensaid.ie/' },
  homeUs: { who: 'National Domestic Violence Hotline', ring: '1-800-799-7233', when: ALWAYS, seen: 'https://www.thehotline.org/' },
  // old, or ill, and hurt, robbed or left by whoever looks after them
  hourglass: { who: 'Hourglass', for: 'about an older person who is hurt, robbed or left without care', ring: '0808 808 8141', when: ALWAYS, seen: 'https://wearehourglass.org/scotland/helpline', hours: 'available 24 hours a day, 7 days a week' },   // "24 hours a day, 7 days a week, 365 days a year", in all of the UK, and not on the phone bill
  careCouncil: { who: 'Your council looks into it: how to tell them', find: 'https://www.gov.uk/report-abuse-of-older-person', seen: 'https://www.gov.uk/report-abuse-of-older-person' },
  // raped, or touched against their will
  rapeEw: { who: 'Rape and Sexual Abuse Support Line', ring: '0808 500 2222', when: ALWAYS, seen: 'https://rapecrisis.org.uk/get-help/want-to-talk/' },
  rapeScotland: { who: 'Rape Crisis Scotland', ring: '08088 01 03 02', when: 'free, 5pm to midnight every day', seen: 'https://www.rapecrisisscotland.org.uk/help-helpline/', open: EVERY_DAY('17:00', '24:00'),
    days: { '2026-12-25': ['17:00', '23:00'], '2026-12-31': ['17:00', '23:00'] } },   // read at https://www.ercc.scot/festive-opening-hours-7/, its own Edinburgh centre's
  rapeIe: { who: 'Rape Crisis Helpline', ring: '1800 77 8888', when: ALWAYS, seen: 'https://www.drcc.ie/' },
  // made to work, or kept from leaving, by somebody who has their passport or their pay: on short hours until further notice, its page says
  slavery: { who: 'Modern Slavery Helpline', ring: '08000 121 700', when: 'midday to 5pm every day', seen: 'https://www.modernslaveryhelpline.org/', open: EVERY_DAY('12:00', '17:00'), hours: 'midday to 5pm, Monday to Sunday', perhaps: EW },   // and of holidays it says nothing
  // a baby who died, before or after it was born
  sands: { who: 'Sands', for: 'if your baby has died', ring: '0808 164 3332', when: 'free, 10am to 3pm on weekdays', seen: 'https://www.sands.org.uk/support-you/how-we-offer-support/helpline', open: [[1, 5, '10:00', '15:00'], [2, 4, '18:00', '21:00']], unsaid: 1, off: EW,
    shut: [['2026-12-24T12:00', '2026-12-29T10:00'], ['2026-12-29T12:00', '2026-12-30T10:00'], ['2026-12-30T12:00', '2026-12-31T10:00'], ['2026-12-31T12:00', '2027-01-04T10:00']] },
  miscarriage: { who: 'Miscarriage UK', ring: '0303 003 6464', when: 'on weekdays, from 9am', seen: 'https://www.miscarriageuk.org/our-support-services/', open: [[1, 1, '09:00', '20:00'], [2, 2, '09:00', '16:00'], [3, 3, '09:00', '20:00'], [4, 4, '09:00', '16:00'], [5, 5, '09:00', '20:00']], off: EW, shut: [['2026-12-24T00:00', '2026-12-25T00:00']] },
  lullaby: { who: 'The Lullaby Trust', for: 'if your baby or young child died suddenly', ring: '0808 802 6868', when: 'free, 10am to 2pm on weekdays, 6pm to 10pm at weekends', seen: 'https://www.lullabytrust.org.uk/bereavement-support/find-support/bereavement-support-helpline/', open: [[1, 5, '10:00', '14:00'], [6, 7, '18:00', '22:00']],
    days: Object.fromEntries(HOLIDAYS[EW].map((day) => [day, ['18:00', '22:00']])), hours: 'Weekends and public holidays: 6:00pm to 10:00pm' },   // "open every day of the year"
  // somebody who has died
  cruse: { who: 'Cruse', for: 'about losing somebody', ring: '0808 808 1677', when: 'free, most weekdays', seen: 'https://www.cruse.org.uk/get-support/helpline/', open: [[1, 1, '09:30', '17:00'], [2, 2, '13:00', '20:00'], [3, 5, '09:30', '17:00']], off: EW,
    days: Object.fromEntries(['2026-12-24', '2026-12-25', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01'].map((day) => [day, ['10:00', '14:00']])) },
  // no food, or no money for it
  trussell: { who: 'Food bank helpline', ring: '0808 208 2138', when: 'free, 9am to 5pm on weekdays', seen: 'https://www.trussell.org.uk/help-and-advice/help-through-hardship-helpline', open: WEEKDAYS('09:00', '17:00'), off: EW, shut: [['2026-12-23T17:00', '2027-01-04T09:00']] },
  foodBank: { who: 'Find a food bank near you', find: 'https://www.trussell.org.uk/emergency-food', seen: 'https://www.trussell.org.uk/emergency-food' },
  food211: { who: '211', for: 'about food, bills or somewhere to sleep', ring: '211', seen: 'https://211.org/' },
  adviceScotland: { who: 'Citizens Advice Scotland', ring: '0800 028 1456', when: MAY_BE_SHUT, seen: 'https://www.citizensadvice.org.uk/scotland/about-us/contact-us/' },
  adviceWales: { who: 'Citizens Advice', ring: '0800 702 2020', when: 'free, 8am to 7pm on weekdays', seen: 'https://www.citizensadvice.org.uk/wales/about-us/contact-us/', open: [[1, 5, '08:00', '19:00'], [6, 6, '09:00', '13:00']], unsaid: 1, off: EW },
  adviceNi: { who: 'Advice NI', ring: '0800 915 4604', when: MAY_BE_SHUT, seen: 'https://www.adviceni.net/' },
  // money owed; the line that official.mjs names for a question about it, and its hours
  debtline: { who: 'National Debtline', for: 'about a bill or a debt', ring: '0808 808 4000', when: 'free, 9am to 8pm on weekdays', seen: 'https://nationaldebtline.org/', open: [[1, 5, '09:00', '20:00'], [6, 6, '09:30', '13:00']], unsaid: 1, off: EW, hours: 'Monday to Friday: 9am-8pm Saturday: 9:30am-1pm', shut: [['2026-12-24T12:30', '2027-01-04T09:00']] },
  // nowhere to sleep, or about to have none
  shelter: { who: 'Shelter', for: 'about your home or your rent', ring: '0808 800 4444', when: 'free, 8am to 5pm on weekdays', seen: 'https://england.shelter.org.uk/get_help/helpline', open: WEEKDAYS('08:00', '17:00'), off: EW, hours: 'Mon to Fri, 8am to 5pm' },
  housingNi: { who: 'Housing Rights', for: 'about your home or your rent', ring: '028 9024 5640', when: '9:30am to 4:30pm on weekdays', seen: 'https://www.housingrights.org.uk/housing-advice', open: WEEKDAYS('09:30', '16:30'), off: 'northern-ireland', hours: 'from 9:30am to 4:30pm Monday to Friday. We are closed on public holidays' },
  // in Northern Ireland it is no council's: "Monday to Friday after 5pm, weekends and public holidays" is its line for the night, and 03448 920 900 the one by day
  executive: { who: 'The Housing Executive helps: how to ask', find: 'https://www.nihe.gov.uk/article/1376/If-you-are-homeless-or-at-risk-of-homelessness', seen: 'https://www.nihe.gov.uk/article/1376/If-you-are-homeless-or-at-risk-of-homelessness' },
  executiveNight: { who: 'Housing Executive, at night', for: 'if you have nowhere to sleep', ring: '03448 920 908', when: 'after 5pm on weekdays, at weekends and on holidays. By day, 03448 920 900', seen: 'https://www.nihe.gov.uk/article/1376/If-you-are-homeless-or-at-risk-of-homelessness', hours: 'Monday to Friday after 5pm, weekends and public holidays' },
  council: { who: 'Your council has to help: how to ask', find: 'https://www.gov.uk/if-youre-homeless-at-risk-of-homelessness', seen: 'https://www.gov.uk/if-youre-homeless-at-risk-of-homelessness' },
  // followed, waited for, or messaged again and again
  stalking: { who: 'National Stalking Helpline', ring: '0808 802 0300', when: 'free, on weekdays, from 9:30am', seen: 'https://www.gov.uk/report-stalker', open: [[1, 1, '09:30', '20:00'], [2, 2, '09:30', '16:00'], [3, 3, '09:30', '20:00'], [4, 5, '09:30', '16:00']], hours: 'Monday and Wednesday, 9:30am to 8pm', perhaps: EW },
  // made to marry, or to be cut. Out of its hours the first has another number, on the same page; and whoever has been taken abroad for it rings from there
  fmu: { who: 'Forced Marriage Unit', ring: '020 7008 0151', when: '9am to 5pm on weekdays', seen: 'https://www.gov.uk/stop-forced-marriage', open: WEEKDAYS('09:00', '17:00'), hours: 'Monday to Friday, 9am to 5pm', perhaps: EW, shutToo: 'fmuShut' },
  fmuShut: { who: 'Forced Marriage Unit', ring: '020 7008 5000', when: 'at night, at weekends and on holidays', seen: 'https://www.gov.uk/stop-forced-marriage' },
  fmuAway: { who: 'Forced Marriage Unit in London', for: 'if you are British', ring: '+44 20 7008 0151', when: '9am to 5pm on weekdays, London time', seen: 'https://www.gov.uk/stop-forced-marriage', open: WEEKDAYS('09:00', '17:00'), hours: 'Monday to Friday, 9am to 5pm', perhaps: EW, shutToo: 'fmuAwayShut' },
  fmuAwayShut: { who: 'Forced Marriage Unit in London', for: 'if you are British', ring: '+44 20 7008 5000', when: 'at night, at weekends and on holidays', seen: 'https://www.gov.uk/stop-forced-marriage' },
  fgm: { who: 'NSPCC', for: 'about being cut, or a girl who may be', ring: '0800 028 3550', when: 'free, but it may be shut at night and on holidays', seen: 'https://www.nhs.uk/conditions/female-genital-mutilation-fgm/' },
  fgmClinics: { who: 'NHS clinics in England for women who have been cut', find: 'https://www.nhs.uk/conditions/female-genital-mutilation-fgm/national-fgm-support-clinics/', seen: 'https://www.nhs.uk/conditions/female-genital-mutilation-fgm/national-fgm-support-clinics/' },
  // anywhere else
  anywhere: { who: 'Find a helpline where you are', find: 'https://findahelpline.com/', seen: 'https://findahelpline.com/' }
};

/** Whichever of `by` is nearest to `place`: its nation's, its country's, or whatever is the same from anywhere else, or null. */
const nearest = (by, place) => (place === ANYWHERE || !place ? null : by[place] ?? by[countryOf(place)]) ?? by.else ?? null;

const CHILD = { GB: ['childline'], IE: ['childlineIe'], US: ['childhelpUs'], CA: ['kidsCa'], AU: ['kidsAu'], NZ: ['youthNz'] };
/** The same, about anything but being hurt: Childhelp is for that alone, and 988 answers a child too. */
const YOUNG = { ...CHILD, US: ['lifelineUs'] };
const ANYBODY = { GB: ['samaritans'], IE: ['samaritansIe'], US: ['lifelineUs'], CA: ['lifelineCa'], AU: ['lifelineAu'], NZ: ['talkNz'] };
const HOME = { GB: ['homeEngland'], 'GB-WLS': ['homeWales'], 'GB-SCT': ['homeScotland'], 'GB-NIR': ['homeNi'], IE: ['homeIe'], US: ['homeUs'] };

/** Who to ring about each kind of trouble (KINDS in trouble.js), by place. Wherever only somebody who listens to anybody is known of, them. */
const RING = {
  child: [CHILD, { GB: ['nspcc'] }, ANYBODY],   // the last for a parent at two in the morning, when the one before is shut
  worried: [{ GB: ['nspcc', 'childCouncil'] }, CHILD, ANYBODY],   // the same child, where a grown-up tells of it (grownUpTells in trouble.js): the NSPCC is open six hours a weekday, and the council first on GOV.UK's own page
  home: [HOME, CHILD, ANYBODY],   // a child who hears it through the wall too
  cared: [{ GB: ['hourglass'], IE: ['homeIe'], US: ['homeUs'] }, CHILD, ANYBODY, { GB: ['careCouncil'], 'GB-NIR': [] }],   // a child in care says "my carer" too
  rape: [{ GB: ['rapeEw'], 'GB-SCT': ['rapeScotland', 'samaritans'], 'GB-NIR': ['homeNi'], IE: ['rapeIe'], US: ['lifelineUs'], CA: ['lifelineCa'], AU: ['lifelineAu'], NZ: ['talkNz'] }, CHILD],
  die: [ANYBODY, YOUNG],
  baby: [{ GB: ['sands', 'miscarriage', 'lullaby'] }, ANYBODY],
  died: [{ GB: ['cruse'], 'GB-SCT': [] }, ANYBODY, YOUNG],
  food: [{ GB: ['foodBank', 'trussell', 'shelter'], 'GB-WLS': ['foodBank', 'trussell', 'adviceWales'], 'GB-SCT': ['foodBank', 'adviceScotland'], 'GB-NIR': ['foodBank', 'adviceNi', 'housingNi'], US: ['food211'] }, ANYBODY],
  street: [{ GB: ['council', 'shelter'], 'GB-SCT': ['council', 'adviceScotland'], 'GB-WLS': ['council', 'adviceWales'], 'GB-NIR': ['executive', 'executiveNight', 'housingNi'], US: ['food211'] }, ANYBODY],
  held: [{ GB: ['slavery'] }, ANYBODY],
  stalked: [{ GB: ['stalking'] }, HOME, CHILD, ANYBODY],
  marry: [{ GB: ['fmu'], 'GB-SCT': ['homeScotland', 'fmu'], else: ['fmuAway', 'anywhere'] }, HOME, CHILD, ANYBODY],
  cut: [CHILD, { GB: ['fgm', 'fgmClinics'], 'GB-SCT': ['fgm'], 'GB-WLS': ['fgm'], 'GB-NIR': ['fgm'] }, ANYBODY],
  low: [ANYBODY, YOUNG],
  talk: [YOUNG, ANYBODY, HOME],
  debt: [{ GB: ['debtline'], 'GB-NIR': ['adviceNi'] }]   // never by itself: under whichever is heard (goesUnder in trouble.js)
};

/** What is said over the numbers, and under them. Short, and true of everybody it may be said to. */
const SAYS = {
  child: { then: 'It is not your fault. You can tell them anything.' },
  worried: { then: 'You do not have to be sure. Tell somebody.' },   // "You do not need to be sure that a child or young person has been abused - it's OK to report a suspicion" (gov.uk/report-child-abuse)
  home: { then: 'It is not your fault. You can ring just to talk.' },
  cared: { then: 'You can ring just to talk, or if you are only worried.' },
  rape: { then: 'It was not your fault. You can ring just to talk.' },
  die: { first: 'You do not have to be alone with this.' },
  baby: { first: 'We are so sorry.' },
  died: { first: 'We are so sorry.' },
  food: { first: 'There is help with food and money.' },
  street: { first: 'There is help with rent, and if you have nowhere to sleep.' },
  bailiffs: { first: 'There is free help with a debt, and with rent.' },   // "the bailiffs are coming tomorrow", which had the council's page first and who helps with a debt last (25 Dec 2026)
  held: { then: 'It is not your fault. You can ring just to talk.' },
  stalked: { then: 'It is not your fault. You can ring just to talk.' },
  marry: { then: 'It is not your fault. You can ring just to talk.' },
  cut: { then: 'It is not your fault. You can tell them anything.' },
  low: { first: 'You do not have to be alone with this.' },
  talk: { first: 'You can ring just to talk.' }
};
/** Those where the danger may be now, so the emergency number comes before anything else; for the rest it is the last line, or not said. */
const NOW = ['child', 'worried', 'home', 'cared', 'rape', 'die', 'held', 'stalked', 'marry', 'cut'], LAST = ['low', 'talk'];
export const callsFirst = (kind) => NOW.includes(kind);
/** Those where whoever hurts them may come into the room, or have the phone next: a key beside the number leaves the page at once (leave.js). */
const LEAVES = ['child', 'worried', 'home', 'cared', 'rape', 'held', 'stalked', 'marry', 'cut', 'talk'];   // `talk` too: "I cant talk he is in the next room" had the domestic abuse line and no way out (25 Dec 2026)

/** Each of `names` (HELPLINES) as it is said at `now`, { who, about, shut, ring } or { who, about, shut, find }, those that are open first, with the `others` nations' lines (othersOf) under the one they go with. */
const linesOf = (names, now, others = null) => names.map((name) => {
  const own = HELPLINES[name], line = own.shutToo && (mayBeShut(own, now) || shutSays(own, now)) ? HELPLINES[own.shutToo] : own, unknown = mayBeShut(line, now), shut = unknown ? '' : shutSays(line, now), until = untilSays(line, now, line.unsaid);
  const about = [line.for, shut || (until && `${line.when.startsWith('free') ? 'free, ' : ''}${until}`) || line.when, unknown && 'it may be shut on holidays'].filter(Boolean).map((said) => `${said.charAt(0).toUpperCase()}${said.slice(1).replace(/\.$/, '')}.`).join(' ');
  return { who: line.who, about, shut: Boolean(shut || unknown), ...(line.ring ? { ring: line.ring } : { find: line.find }), ...(others?.of === name ? { others: { asks: others.asks, lines: others.lines } } : {}) };
}).sort((a, b) => a.shut - b.shut);

/** When a line is open as a rule, where nothing knows what time it is, as on paper: '' for one that always is, and nothing of what it costs. */
const usualOf = ({ when = '' }) => when.replace(/^free, (?:but )?/, '').replace(/^day and night(?:, but )?/, '').replace(/\. Whoever answers.*$/, '');

/** Which of HELPLINES answer somebody in `place` about `kind`, and about `also`. */
const namesOf = (kind, place, also = null) => { const names = [...new Set((DEBTS.includes(also) && LAST.includes(kind) ? RING[kind].flatMap((by) => (by === YOUNG ? [by, ...RING.debt] : [by])) : [...RING[kind] ?? RING.talk, ...(DEBTS.includes(also) ? RING.debt : RING[also] ?? [])]).flatMap((by) => nearest(by, place) ?? []))]; return names.length ? names : ['anywhere']; };

/**
 * The other nations' own lines about `kind`, where only the UK is known, as a browser's clock says no more (guessPlace, place.js): "my husband hits me" from Glasgow had England's number, and no word that
 * it was (25 Dec 2026). { of, asks, lines }: the line of England's they go under, and each nation's { who, ring, about }, `about` only where it is shut now. Null where one line answers all of them.
 */
function othersOf(kind, place, now) {
  if (place !== 'GB' || !['home', 'rape', 'food', 'street'].includes(kind)) return null;
  const by = RING[kind][0], own = Object.entries(NATIONS).flatMap(([nation, who]) => { const name = by[nation]?.find((one) => !by.GB.includes(one) && HELPLINES[one].ring); return name ? [{ who, line: HELPLINES[name] }] : []; });
  return { of: by.GB.at(-1), asks: by['GB-WLS'] ? 'Not in England?' : 'Not in England or Wales?', lines: own.map(({ who, line }) => { if (now === null) return { who, ring: line.ring, when: usualOf(line) }; const shut = shutSays(line, now); return { who, ring: line.ring, ...(shut ? { about: `${shut.charAt(0).toUpperCase()}${shut.slice(1).replace(/\.$/, '')}.` } : {}) }; }) };
}

/**
 * What to say to somebody in `place` whose trouble is `kind`, or may be `also`, at `now`: { first, lines, then }. `first` and `then` are lists of words and
 * numbers, { ring, says }, as urgentWords (urgent.js) gives them, or null; `lines` who to ring, each { who, about, ring } or { who, about,
 * find }, those that are open first, `about` saying who it is for, what it costs and when it is open, or when it next is, and `others` the other nations' (othersOf).
 */
export function troubleWords(kind, place = ANYWHERE, now = Date.now(), also = null) {
  const owed = also === 'bailiffs' && nearest(RING.debt[0], place), helps = !['food', 'street'].includes(kind) || nearest(RING[kind][0], place), says = (owed && SAYS.bailiffs) || (helps && SAYS[kind]) || SAYS.talk, number = emergencyNumber(place), call = number ? { ring: number, says: `Call ${number}` } : 'Call your emergency number';
  const danger = kind === 'die' ? ['Hurt yourself, or taken something? Or might you? ', call, '.'] : ['In danger now? ', call, '.'];
  const lines = linesOf(namesOf(kind, place, also), now, othersOf(kind, place, now));
  if (owed) { const at = lines.findIndex(({ who }) => who === HELPLINES[owed[0]].who); lines.unshift(...lines.splice(at, 1)); }   // first though it is shut, and says when it opens: it is what they asked
  const bleeding = kind === 'baby' && countryOf(place) === 'GB' ? ['Pregnant, and bleeding a lot or in bad pain? ', call, '.'] : null;
  return {
    first: NOW.includes(kind) ? danger : says.first ? [says.first] : null,
    lines,
    then: bleeding ?? (LAST.includes(kind) || (callsFirst(also) && !callsFirst(kind)) ? danger : says.then ? [says.then] : NOW.includes(kind) && says.first ? [says.first] : null)
  };
}

/**
 * The same lines to be read off paper, at whatever hour somebody finds it: { who, ring, when } or { who, find }, `who` with who it is for and `when` it is open as a rule, `night` the other number of one
 * that has two, and `others` as above. The number for nights was printed by itself on a sheet made in the evening, and rung by day (25 Dec 2026).
 */
export function troubleOnPaper(kind, place = ANYWHERE) {
  const others = othersOf(kind, place, null);
  return namesOf(kind, place).map((name) => {
    const { who, ring, find, shutToo, ...line } = HELPLINES[name], night = HELPLINES[shutToo];
    return { who: line.for ? `${who}, ${line.for}` : who, ...(ring ? { ring, when: usualOf(line) } : { find }), ...(night ? { night: { ring: night.ring, when: usualOf(night) } } : {}), ...(others?.of === name ? { others: { asks: others.asks, lines: others.lines } } : {}) };
  });
}

const digits = (number) => number.replace(/[^\d+]/g, '');
const link = (doc, href, words) => Object.assign(doc.createElement('a'), { href, textContent: words });
const make = (doc, tag, className, ...inside) => { const el = Object.assign(doc.createElement(tag), className ? { className } : {}); el.append(...inside); return el; };
/** `lines` (linesOf), each to be pressed. */
function listOf(doc, lines) {
  const besides = ({ asks, lines: own }) => make(doc, 'span', 'helpline-about helpline-others', asks, ...own.flatMap((one) => [' ', make(doc, 'span', '', `${one.who} `, numberLink(doc, `tel:${digits(one.ring)}`, one.ring), ...(one.about ? [` ${one.about}`] : []))]));
  const list = make(doc, 'ul', 'helplines', ...lines.map(({ who, about, ring, find, others }) => make(doc, 'li', '',
    ...(ring ? [make(doc, 'span', 'helpline-who', who), ' ', numberLink(doc, `tel:${digits(ring)}`, ring)] : [Object.assign(link(doc, find, who), { rel: 'noopener noreferrer' })]),
    ...(about ? [' ', make(doc, 'span', 'helpline-about', about)] : []), ...(others ? [' ', besides(others)] : []))));
  list.setAttribute('role', 'list');
  return list;
}
/**
 * The way out of the page (leave.js): [the key, the last line of its card]. What the key does is said beside it, as a reel made here goes with the page; and last what it cannot do, as each of three
 * readers who pressed it asked: a page cannot take itself out of the browser's history, where a made reel is only "Pixel Reel" (isOurOwn).
 */
function wayOut(doc) {
  const made = 'made' in (doc.documentElement?.dataset ?? {}), key = Object.assign(make(doc, 'button', 'leave-key', 'Leave now'), { type: 'button' });
  key.setAttribute('data-leave', '');
  return [
    make(doc, 'div', 'leave', key, make(doc, 'span', 'leave-says', made ? 'Deletes this and opens the weather.' : 'Opens the weather.', make(doc, 'span', 'leave-shift', ' Or press Shift three times.'))),
    made ? make(doc, 'p', 'leave-after', 'Your history shows Pixel Reel, but not what you asked.') : null
  ];
}

/**
 * What to do in an emergency (sayUrgent), every word of it as it is, and where whoever is in it says that somebody hurts them too (`also`: alsoIn, trouble.js), who to ring about that under it, and the
 * way out. "my husband hits me and I want to die" had 999 and the Samaritans alone, and "my dad hit my mum and she isnt moving", which is `trapped`, had 999 alone (25 Dec 2026).
 */
export function sayUrgentToo(holder, kind, also = null, place = ANYWHERE, now = Date.now()) {
  if (!holder || !also || !(['harm', 'sign', 'trapped'].includes(kind) || (kind === 'crime' && ['stalked', 'home'].includes(also)))) { sayUrgent(holder, kind, place); return; }
  const mark = `${kind}-${also}`;
  if (holder.dataset.kind === mark && holder.dataset.urgentPlace === place) return;
  delete holder.dataset.kind;
  sayUrgent(holder, kind, place);
  const anybody = kind === 'trapped' ? [] : ANYBODY[countryOf(place)] ?? [], names = [...new Set((RING[also] ?? []).flatMap((by) => nearest(by, place) ?? []))].filter((name) => !anybody.includes(name)), [leave, after] = wayOut(holder.ownerDocument);   // whoever listens to anybody is in the emergency's own words
  Object.assign(holder.dataset, { kind: mark, urgentPlace: place });
  const others = ['die', 'baby'].includes(also);   // whom they want to get away from is nobody in the room
  if (!others) holder.prepend(leave);
  holder.append(...[names.length && listOf(holder.ownerDocument, linesOf(names, now)), !others && after].filter(Boolean));
}

/** What sayTrouble last drew in each holder, for sayAgain: whose trouble it is, and how it was said. */
const AS_SAID = new WeakMap();

/** Draws troubleWords into `holder`, or takes it away where `trouble` is null; where a `grown` up tells of a child, for them. `about` is the holder's own mark of what it says (data-kind), never a word of what was typed. */
export function sayTrouble(holder, trouble, place = ANYWHERE, now = Date.now(), { brief = false, also = null, grown = false } = {}) {
  const kind = trouble === 'child' && grown ? 'worried' : trouble;
  const mark = kind ? `own-${kind}${also ? `-${also}` : ''}` : '';
  if (!holder || ((holder.dataset.kind ?? '') === mark && (!mark || holder.dataset.urgentPlace === place))) return;
  if (!kind) { delete holder.dataset.kind; delete holder.dataset.urgentPlace; holder.hidden = true; holder.replaceChildren(); return; }
  // `brief`: the one number to ring and a kind word, for the end of a reel that has the rest over it
  const doc = holder.ownerDocument, all = troubleWords(kind, place, now, also), plain = (words) => (words?.every((part) => typeof part === 'string') ? words : null);
  const { first, lines, then } = brief ? { first: null, lines: all.lines.slice(0, 1).map((line) => ({ ...line, others: null })), then: plain(all.then) ?? plain(all.first) } : all;
  const said = (parts, className) => make(doc, 'p', className, ...parts.map((part) => (typeof part === 'string' ? part : numberLink(doc, `tel:${digits(part.ring)}`, part.says))));
  const [leave, after] = !brief && (LEAVES.includes(kind) || LEAVES.includes(also)) ? wayOut(doc) : [];
  Object.assign(holder.dataset, { kind: mark, urgentPlace: place });
  AS_SAID.set(holder, [trouble, { brief, also, grown }]);
  holder.hidden = false;
  holder.replaceChildren(...[leave, first && said(first, 'urgent-first'), listOf(doc, lines), then && said(then, 'urgent-then'), after].filter(Boolean));
}

/** What stands over a reel nobody is sure about, where its asker may mean themselves: one calm line, and a key that opens who to ring in its place. */
export const MAYBE_SAYS = ['Is this happening to you, or somebody you know?', 'Who to ring'];
/** And under any reel somebody asked for with words that may mean themselves, whatever it is about. */
export const MAYBE_UNDER = ['Something wrong, for you or somebody you know?', 'Who to ring'];
export function sayMaybe(holder, place = ANYWHERE, [asks, leads] = MAYBE_SAYS) {
  if (holder?.dataset.kind === 'own-maybe') holder.dataset.urgentPlace = place;   // it names no number till its key is pressed
  if (!holder || holder.dataset.kind) return;
  const doc = holder.ownerDocument, says = Object.assign(doc.createElement('span'), { textContent: asks });
  const key = Object.assign(doc.createElement('button'), { type: 'button', textContent: leads });
  key.addEventListener('click', () => {
    sayTrouble(holder, 'talk', holder.dataset.urgentPlace);
    doc.documentElement.dataset.ring = '';   // and nothing plays beside it (watch.js)
    holder.tabIndex = -1;
    holder.focus({ preventScroll: true });   // the key has gone from under it
  });
  Object.assign(holder.dataset, { kind: 'own-maybe', urgentPlace: place });
  holder.hidden = false;
  const line = Object.assign(doc.createElement('p'), { className: 'urgent-maybe' });
  line.append(says, ' ', key);
  holder.replaceChildren(line);
}

/** Says what stands in `holder`, whatever it is, for another `place`: the country was changed in the bar with Scotland chosen and England's helpline over the box (25 Dec 2026). What was opened stays open, and what is hidden, hidden. */
export function sayAgain(holder, place = ANYWHERE) {
  const kind = holder?.dataset.kind;
  if (!kind) return;
  const { hidden } = holder;
  if (kind === 'own-maybe') sayMaybe(holder, place);
  else if (kind.startsWith('own-')) { const [trouble, how] = AS_SAID.get(holder); sayTrouble(holder, trouble, place, Date.now(), how); } else { const [one, also = null] = kind.split('-'); sayUrgentToo(holder, one, also, place); }   // "harm-home": an emergency, and who hurts them
  holder.hidden = hidden;
}

/** Each page a line was read on, as everyAddress (service/official.mjs) lists them: { url, numbers, hours }. */
export const helplinePages = () => Object.values(HELPLINES).map(({ seen, ring, hours }) => ({ url: seen, numbers: ring ? [ring] : [], hours: hours ? [hours] : [] }));
