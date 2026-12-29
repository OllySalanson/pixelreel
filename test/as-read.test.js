// What the voice is given for a line with figures in it (scripts/as-read.mjs). Each was read aloud wrong as it was written, or is one that must stay as it is.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { asRead } from '../scripts/as-read.mjs';
import { clipFile } from '../scripts/voices.mjs';

const reads = (pairs) => { for (const [line, said = line] of pairs) assert.equal(asRead(line), said); };

describe('a line as the voice is given it', () => {
  it('has the number to ring said digit by digit', () => reads([
    ['Call 999 now.', 'Call nine nine nine now.'],
    ['Ring 111 or your GP surgery now.', 'Ring one one one or your GP surgery now.'],
    ['In an emergency, call 999.', 'In an emergency, call nine nine nine.'],
    ['A high temperature alone is not a 999 emergency.', 'A high temperature alone is not a nine nine nine emergency.'],
    ['Ring the police on 101, or ring 159.', 'Ring the police on one oh one, or ring one five nine.'],
    ['Text PAC to 65075 for a free code.', 'Text PAC to six five oh seven five for a free code.'],
    ['Smell gas? Ring 0800 111 999.', 'Smell gas? Ring oh eight hundred, one one one, nine nine nine.'],
    ['Ring 01632 960123, or 08456580590.', 'Ring oh one six three two, nine six oh one two three, or oh eight four five six, five eight oh, five nine oh.'],
    ['From abroad, ring +44 203 284 1576.', 'From abroad, ring plus four four, two oh three, two eight four, one five seven six.'],
    ['There were 999 people and 111 dogs.', 'There were nine hundred and ninety-nine people and one hundred and eleven dogs.'], ['Most 999 calls are answered at once.'], ['The 111 website asks a few questions.'], ['He called 150 people.', 'He called one hundred and fifty people.'], ['It is 911 miles away.', 'It is nine hundred and eleven miles away.']
  ]));
  it('has a sum of money in words, where the voice stopped dead', () => reads([
    ['Pay £212.40 by Friday.', 'Pay two hundred and twelve pounds forty by Friday.'],
    ['It was £1, and is now £1.20.', 'It was one pound, and is now one pound twenty.'],
    ['You owe £1,250, then £93.05 a month.', 'You owe one thousand two hundred and fifty pounds, then ninety-three pounds and five pence a month.'],
    ['A stamp is £0.85.', 'A stamp is eighty-five pence.'],
    ['A £60 penalty, or a £100 energy payment.', 'A sixty pound penalty, or a one hundred pound energy payment.'],
    ['It is £30 a ticket.', 'It is thirty pounds a ticket.'],
    ['Tickets are £5-£10, or £12-15 at weekends.', 'Tickets are five pounds to ten pounds, or twelve pounds to fifteen pounds at weekends.'],
    // and a number of something after a sum is no sum itself
    ['The council gave £500 to 14 families.', 'The council gave five hundred pounds to 14 families.'],
    ['You owe £60 - 14 days to pay it.', 'You owe sixty pounds - 14 days to pay it.'],
    ['It fell from £200 to 10 per cent of your income.', 'It fell from two hundred pounds to 10 per cent of your income.'],
    ['It is £500 to 700 after tax, or £50 to 75 (more in London).', 'It is five hundred pounds to seven hundred pounds after tax, or fifty pounds to seventy-five pounds (more in London).'],
    ['We sent £60 to 1,000 people.', 'We sent sixty pounds to one thousand people.'],
    ['Drivers face £70 to 130 fines, and £12 to 15 covers the coach.', 'Drivers face seventy pounds to one hundred and thirty pounds fines, and twelve pounds to fifteen pounds covers the coach.'],
    ['It cost £20 to 30 two years ago, and £50 to 70 most months.', 'It cost twenty pounds to thirty pounds two years ago, and fifty pounds to seventy pounds most months.'],
    ['Swimming is £4-5 adults, £2 to 3 children.', 'Swimming is four pounds to five pounds adults, two pounds to three pounds children.'],
    ['They take £20 to 30 of your benefit.', 'They take twenty pounds to thirty pounds of your benefit.'],
    ['It gave £500 to 3 primary schools, and £20 to 30 is a family ticket.', 'It gave five hundred pounds to 3 primary schools, and twenty pounds to thirty pounds is a family ticket.'],
    ['It is £8 - 100 reels a month.', 'It is eight pounds - one hundred reels a month.'],
    ['It is £12 - 14 January is the last day.', 'It is twelve pounds - the fourteenth of January is the last day.'],
    ['It costs £10 to 20 a month, or £5-10 for a child.', 'It costs ten pounds to twenty pounds a month, or five pounds to ten pounds for a child.'],
    ['It cost £2.3m, $3 billion or €2.50.', 'It cost two point three million pounds, three billion dollars or two euros fifty.']
  ]));
  it('has whose dollars they are, and the pence of an old bill after a dash', () => reads([
    ['It costs C$180.', 'It costs one hundred and eighty Canadian dollars.'],
    ['HK$250 and S$12.40, or A$1.', 'two hundred and fifty Hong Kong dollars and twelve Singapore dollars forty, or one Australian dollar.'],
    ['NZ$20-NZ$30, US$3 million, a CA$60 fine.', 'twenty New Zealand dollars to thirty New Zealand dollars, three million US dollars, a sixty Canadian dollar fine.'],
    ['It costs $180.', 'It costs one hundred and eighty dollars.'],
    ['You owe £1,204-36.', 'You owe one thousand two hundred and four pounds thirty-six.'],
    ['It was £1,204.36, and is £120-14 days to pay it.', 'It was one thousand two hundred and four pounds thirty-six, and is one hundred and twenty pounds-14 days to pay it.'],
    ['Tickets are £12-15, or £100-150 for a box.', 'Tickets are twelve pounds to fifteen pounds, or one hundred pounds to one hundred and fifty pounds for a box.'],
    ['Quote ref 0455217789.', 'Quote ref oh four five five two, one seven seven, eight nine.']
  ]));

  it('has a helpline as its own number, whatever number comes after it', () => reads([
    ['Childline is 0800 1111 24 hours a day.', 'Childline is oh eight hundred, one one one one, 24 hours a day.'], ['Ring 0800 1111 9am to 3am.', 'Ring oh eight hundred, one one one one, 9am to 3am.'],
    ['Ring 0800 111 999 24 hours a day.', 'Ring oh eight hundred, one one one, nine nine nine, 24 hours a day.'], ['Ring 0300 123 6600 8am to 8pm.', 'Ring oh three hundred, one two three, six six oh oh, 8am to 8pm.'],
    ['Ring +44 20 7946 0958 now.', 'Ring plus four four, two oh, seven nine four six, oh nine five eight now.']
  ]));
  it('has a time as a time, and nothing else as one', () => reads([
    ['The coach leaves at 8.45 sharp.', 'The coach leaves at eight forty-five sharp.'],
    ['The bin lorry comes at 7.00.', "The bin lorry comes at seven o'clock."],
    ['The train goes at 10:05.', 'The train goes at ten oh five.'],
    // the half of the day was run into it, "ten thirtyam" and "ten o'clockam", and 10:00-16:00 was no time from one to another (25 Dec 2026)
    ['Your appointment is at 10:30am, or 7:05 PM.', 'Your appointment is at ten thirty am, or seven oh five PM.'], ['Arrive at 10:00am.', 'Arrive at ten am.'], ['Be there by 9:00 a.m. on Monday.', 'Be there by nine a.m. on Monday.'],
    ['Open 10:00-16:00.', "Open ten o'clock to sixteen hundred."], ['Open 9:00am - 5:30pm, but come between 9:30 and 10:30am.', 'Open nine am to five thirty pm, but come between nine thirty and ten thirty am.'], ['It is 10:30. Amy is late.', 'It is ten thirty. Amy is late.'],
    ['Open 9am-5:30pm, the club is 6-7:30pm.', 'Open 9am to five thirty pm, the club is 6 to seven thirty pm.'], ['Open 8.30am-6.30pm.', 'Open eight thirty am to six thirty pm.'], ['Your slot is 10:00 – 11:30.', "Your slot is ten o'clock to eleven thirty."],
    // but a dash that is a breath, or a minus, stays one
    ['It leaves at 10:05 - 10:20 is the next.', 'It leaves at ten oh five - ten twenty is the next.'], ['Doors 19:00 - 19:30 show.', 'Doors nineteen hundred - nineteen thirty show.'],
    ['Doors open at 6.30pm, 1.12 to 1.24pm is free.', 'Doors open at six thirty pm, one twelve to one twenty-four pm is free.'],
    ['Arrive by 10.25 for a 10.40 appointment.', 'Arrive by ten twenty-five for a ten forty appointment.'],
    ['It grew by 4.25 per cent, to 4.15.'], ['A fever over 101.5 is high.'], ['It is about 3.45 metres long.']
  ]));
  it('has halves, ranges, degrees below nothing, measures and powers as they are said', () => reads([
    ['Take 2½ tablets, or 1 1/2.', 'Take two and a half tablets, or one and a half.'],
    ['Leave ½ a cup, and add 3/4 of the flour.', 'Leave half a cup, and add three quarters of the flour.'],
    ['Allow 5-7 working days.', 'Allow 5 to 7 working days.'], ['It is for ages 5–11.', 'It is for ages 5 to 11.'], ['Open Monday to Friday, 9-5.', 'Open Monday to Friday, nine to five.'],
    ['It fell to -5°C.', 'It fell to minus 5°C.'],
    ['A 5km run, a 30mph limit and 2kg of flour.', 'A 5 kilometre run, a 30 mile an hour limit and 2 kilograms of flour.'],
    ['The area is 25 m², and x² is nine.', 'The area is 25 square metres, and x squared is nine.'],
    ['There are 10⁶, or 10⁻³.', 'There are 10 to the six, or 10 to the minus three.'], ['Plants need CO₂ and H₂O.', 'Plants need CO two and H two O.'],
    ['They won it 3-2.'], ['It is open 24/7.'], ['Your phone needs 5G.']
  ]));
  it('has what a sum is paid by as it is said', () => reads([
    ['Your rent is £73.90pw.', 'Your rent is seventy-three pounds ninety a week.'], ['It is £950pcm, or £219 pw.', 'It is nine hundred and fifty pounds a month, or two hundred and nineteen pounds a week.'],
    ['You are paid £12.21 p/h.', 'You are paid twelve pounds twenty-one an hour.'], ['It is £30,000 p.a. before tax.', 'It is thirty thousand pounds a year before tax.'], ['It costs £5 pm to 6pm.', 'It costs five pounds pm to 6pm.']
  ]));
  it('has the dots of a website\'s address said, which Peter left out', () => reads([
    ['Check it on gov.uk before you pay.', 'Check it on gov dot UK before you pay.'], ['Apply at www.gov.uk, and nowhere else.', 'Apply at gov dot UK, and nowhere else.'],
    ['Go to nhs.uk.', 'Go to NHS dot UK.'], ['Ask rspca.org.uk.', 'Ask RSPCA dot org dot UK.'], ['It\'s on https://www.moneyhelper.org.uk/ for free.', 'It\'s on moneyhelper dot org dot UK for free.'],
    ['Pay at gov.uk/pay-dartford-crossing-charge, by 10 January.', 'Pay at gov dot UK slash pay-dartford-crossing-charge, by the tenth of January.'],
    ['Open excalidraw.com: it\'s free.', 'Open excalidraw dot com: it\'s free.'], ['Send it to report@phishing.gov.uk today.', 'Send it to report at phishing dot gov dot UK today.'],
    ['Try 111.nhs.uk first.', 'Try one one one dot NHS dot UK first.'], ['The real ones end in .gov.uk.', 'The real ones end in dot gov dot UK.'], ['It had a ".com" on it.', 'It had a "dot com" on it.'],
    ['Write to jane.smith@citizensadvice.org.uk.', 'Write to jane dot smith at citizensadvice dot org dot UK.'], ['It\'s on tiktok.com/@martinlewis.', 'It\'s on tiktok dot com slash at martinlewis.'], ['It said parcel-help.top/?id=48.', 'It said parcel-help dot top/?id=48.'],
    ['GOV.UK says so.', 'gov dot UK says so.'], ['Look at the bill.Info on it is free.'], ['Ask your bank first.UK banks never text.'], ['It costs £4.99.UK orders only.', 'It costs four pounds ninety-nine.UK orders only.'],
    ['Read the README.md, or Node.js itself.'], ['He paid.In the end it came.'], ['At 5 p.m. it shuts, e.g. on Sundays.']
  ]));

  it('has the day of a month as a day', () => reads([
    ['Send it by 20 November.', 'Send it by the twentieth of November.'], ['On Friday 11 December 2026, bring a coat.', 'On Friday the eleventh of December twenty twenty-six, bring a coat.'],
    // with slashes in it, only past the twelfth: 3/4 is another day to an American, and three quarters of a cup
    ['Pay by 31/12, or it goes up.', 'Pay by the thirty-first of December, or it goes up.'], ['The hearing is on 25/3/26.', 'The hearing is on the twenty-fifth of March twenty twenty-six.'], ['Cut the dose by 1/2.', 'Cut the dose by a half.'],
    ['The hearing is on 3/4/26.'], ['You got 13/20 on the test.'], ['We are here on 24/7.'],
    ['The 21st December deadline.', 'The twenty-first of December deadline.'], ['We are full on 3 and 10 May.'], ['May 2 of you come?']
  ]));
  // of 40 lines read as figures, each twice, 14 were heard wrong by two listeners; in words, none
  it('has every plain number from a hundred up in words, a year among them', () => reads([
    ['Only 180 are left.', 'Only one hundred and eighty are left.'], ['There are 206 bones in your body.', 'There are two hundred and six bones in your body.'],
    ['At about 180 Celsius, or 356 Fahrenheit, it gives way.', 'At about one hundred and eighty Celsius, or three hundred and fifty-six Fahrenheit, it gives way.'],
    ['Iron melts at 1538 Celsius.', 'Iron melts at one thousand five hundred and thirty-eight Celsius.'], ['Heat it to 180°C.', 'Heat it to one hundred and eighty degrees Celsius.'],
    ['It falls to -180°C at night.', 'It falls to minus one hundred and eighty degrees Celsius at night.'], ['You have 180 days.', 'You have one hundred and eighty days.'],
    ['He was born in 1809.', 'He was born in eighteen oh nine.'], ['Pay it by 1809.', 'Pay it by eighteen oh nine.'], ['William won in 1066, and stayed.', 'William won in ten sixty-six, and stayed.'],
    ['Abraham Lincoln won in 1860, with his team.', 'Abraham Lincoln won in eighteen sixty, with his team.'], ['Your 24-month contract ends in 2027.', 'Your 24-month contract ends in twenty twenty-seven.'],
    ['You used 3,215 kilowatt hours in 91 days.', 'You used three thousand two hundred and fifteen kilowatt hours in 91 days.'], ['The number of stairs is 1,665.', 'The number of stairs is one thousand six hundred and sixty-five.']
  ]));

  it('has a number that is a name said figure by figure, as people say it', () => reads([
    ['Your account ending 4821 is closed.', 'Your account ending four eight two one is closed.'], ['It ends in 4821.', 'It ends in four eight two one.'], ['Your code is 4021.', 'Your code is four oh two one.'],
    ['Quote reference 48213.', 'Quote reference four eight two one three.'], ['Room 204 is upstairs.', 'Room two oh four is upstairs.'], ['Write to PO Box 2106.', 'Write to PO Box two one oh six.'], ['Flight 370 was lost.', 'Flight three seven oh was lost.'],
    ['Pay into account 1234 5678 today.', 'Pay into account one two three four, five six seven eight today.'], ['Error 404 means the page is gone.', 'Error four oh four means the page is gone.'], ['Room 204 has a view.', 'Room two oh four has a view.'], ['Look for number 4821.', 'Look for number four eight two one.'], ['The number 101 is the police, not in a hurry.', 'The number one oh one is the police, not in a hurry.'],
    // and what only looks like one
    ['It is number 180 on the list.', 'It is number one hundred and eighty on the list.'], ['It is in a room 200 metres long.', 'It is in a room two hundred metres long.'], ['Type 500 words.', 'Type five hundred words.'],
    ['Contracts for the year ending 2027.', 'Contracts for the year ending twenty twenty-seven.'], ['111 people came.', 'one hundred and eleven people came.'], ['It is 105 degrees.', 'It is one hundred and five degrees.']
  ]));

  it('has what is measured or counted as a sum, and never as a year is said', () => reads([
    ['Your loan is 1250 pounds.', 'Your loan is one thousand two hundred and fifty pounds.'],   // "twelve fifty pounds" is £12.50 to whoever hears it
    // a dose, and what is owed or paid with no sign for its money, were read as twelve and a half (26 Dec 2026)
    ['It is 1250 units of insulin.', 'It is one thousand two hundred and fifty units of insulin.'],
    ['Take 1250 milligrams, or 1500 micrograms.', 'Take one thousand two hundred and fifty milligrams, or one thousand five hundred micrograms.'],
    ['Take 1250 twice a day.', 'Take one thousand two hundred and fifty twice a day.'],
    ['You owe 1250 by Friday.', 'You owe one thousand two hundred and fifty by Friday.'],
    ['The total is 1950, and you paid about 1175.', 'The total is one thousand nine hundred and fifty, and you paid about one thousand one hundred and seventy-five.'],
    ['Your reading was 1845.', 'Your reading was one thousand eight hundred and forty-five.'],
    ['Contact the 988 Lifeline. 988 people did.', 'Contact the 988 Lifeline. nine hundred and eighty-eight people did.'],
    ['The rent is 1250 a month.', 'The rent is one thousand two hundred and fifty a month.'],
    ['The bill is 1250. They want 1350 from you.', 'The bill is one thousand two hundred and fifty. They want one thousand three hundred and fifty from you.'],
    ['Take 1250 in the morning.', 'Take one thousand two hundred and fifty in the morning.'],
    ['The rent goes up to 1250 a month, and you will get 1175 back.', 'The rent goes up to one thousand two hundred and fifty a month, and you will get one thousand one hundred and seventy-five back.'],
    // but a year is a year
    ['There is no 2026 increase. Council tax bill 2026 to 2027.', 'There is no twenty twenty-six increase. Council tax bill twenty twenty-six to twenty twenty-seven.'],
    ['By 1969 they had walked on the Moon. Before 1914 he was a clerk.', 'By nineteen sixty-nine they had walked on the Moon. Before nineteen fourteen he was a clerk.'],
    ['After 1945 we built houses. Until 1971 you paid in shillings. From 1933 they wore them.', 'After nineteen forty-five we built houses. Until nineteen seventy-one you paid in shillings. From nineteen thirty-three they wore them.'],
    ['The 1250 you owe was cut by 1175 you had paid. Out of 1950 letters, 12 were wrong.', 'The one thousand two hundred and fifty you owe was cut by one thousand one hundred and seventy-five you had paid. Out of one thousand nine hundred and fifty letters, 12 were wrong.'],
    ['1759: he died. The Great Fire of 1666.', 'seventeen fifty-nine: he died. The Great Fire of sixteen sixty-six.'],
    ['He paid in 1950. By 1950 every person had a fine 1950 car.', 'He paid in nineteen fifty. By nineteen fifty every person had a fine nineteen fifty car.'],
    ['You will pay 1950 prices.', 'You will pay nineteen fifty prices.'],
    ['Drink 1250ml a day.', 'Drink one thousand two hundred and fifty millilitres a day.'],
    ['1250 people came, 1250 years ago.', 'one thousand two hundred and fifty people came, one thousand two hundred and fifty years ago.'],
    ['In 1945 people danced in the streets.', 'In nineteen forty-five people danced in the streets.'],
    ['From 1 April 2026 customers will pay more.', 'From the first of April twenty twenty-six customers will pay more.'],
    ['From 1914 to 1918 women worked. The 1966 winners. 1500 people came.', 'From nineteen fourteen to nineteen eighteen women worked. The nineteen sixty-six winners. fifteen hundred people came.'],
    ['In 1952 days of smog hid London. It is worth 40 pounds in 1990 dollars.', 'In nineteen fifty-two days of smog hid London. It is worth 40 pounds in nineteen ninety dollars.'],
    ['After 1066 people had a new king, seen by 1250 people. In June 1480 pounds is due.', 'After ten sixty-six people had a new king, seen by one thousand two hundred and fifty people. In June one thousand four hundred and eighty pounds is due.'],
    ['Eat nothing after 2200. By 2100 the sea is higher.', 'Eat nothing after twenty-two hundred. By twenty-one hundred the sea is higher.'],
    ['In the US the number is 988, and in Australia the emergency number is 000.', 'In the US the number is nine eight eight, and in Australia the emergency number is oh oh oh.'],
    ['In 1724 Fahrenheit made his scale. Iron melts at 1538 Celsius.', 'In seventeen twenty-four Fahrenheit made his scale. Iron melts at one thousand five hundred and thirty-eight Celsius.'],
    ['Arrive by 2130, or at 2105.', 'Arrive by twenty-one thirty, or at twenty-one oh five.']
  ]));

  it('has the figures of a card or an account as they are written, and no reading, sum or date taken for a name', () => reads([
    ['Your card ending in 4821 was used.', 'Your card ending in four eight two one was used.'],
    ['Your NHS number is 943 476 5919.', 'Your NHS number is nine four three, four seven six, five nine one nine.'],
    ['Your fixed deal, ending 2027, is safe.', 'Your fixed deal, ending twenty twenty-seven, is safe.'],
    ['If the top number is 140 or more, see your GP.', 'If the top number is one hundred and forty or more, see your GP.'],
    ['The Atlantic began to form 180 million years ago.', 'The Atlantic began to form one hundred and eighty million years ago.'],
    ['Diamonds form 150 to 200 kilometres down.', 'Diamonds form one hundred and fifty to two hundred kilometres down.'],
    ['It is a flat 500 pound fee, but Flat 204.', 'It is a flat five hundred pound fee, but Flat two oh four.'],
    ['Use a box 120cm wide.', 'Use a box one hundred and twenty centimetres wide.'],
    ['Call (212) 555-0190.']
  ]));

  it('has no number so that is rung, is money, or stands with something it goes with', () => reads([
    ['You owe £180 by 1 May.', 'You owe one hundred and eighty pounds by the first of May.'], ['Ring 0300 123 1809.', 'Ring oh three hundred, one two three, one eight oh nine.'],
    ['Ring 159, or 0800 1111.', 'Ring one five nine, or oh eight hundred, one one one one.'], ['The 999 operator asks where you are.'], ['The NHS 111 website says so.'],
    ['Ring them on 1800 555 0190, to talk.'],
    ['It is 180% of it.'], ['Take 500mg, or 500 mg.'], ['No more than 4,000 mg in a day.'], ['It weighs 1,665.5 kilograms.'], ['2024/25 was dry.'], ['From 1809-1865 he lived.'], ['Boeing 747s fly.'], ['A 200m race.']
  ]));

  it('says a tax code as people say theirs, and is no tank of water', () => reads([
    ['Tax code 1257L means the usual amount.', 'Tax code twelve fifty-seven L means the usual amount.'], ['Your code is S1100L, or 1205M.', 'Your code is S eleven hundred L, or twelve oh five M.'],
    ['Plain 1257L? Check your code.', 'Plain twelve fifty-seven L? Check your code.'], ['The tank holds 1500L.']
  ]));

  it('is the line itself where there is nothing to put right', () => reads([
    ['First, find it. Gas meters often live outside.'], ['You used 91 kilowatt hours in 9 days.'], ['Your 24-month contract ends soon.']
  ]));
});

describe('the recording of such a line', () => {
  const peter = { engine: 'pocket', voice: 'peter_yearsley' };
  it('is a new one, and one in another language, or by a voice that reads figures well, is left as it is', () => {
    assert.equal(clipFile('Call 999.', peter), clipFile('Call nine nine nine.', peter));
    const imogen = { engine: 'speechify', voice: 'imogen_32', model: 'simba-3.5' };
    assert.notEqual(clipFile('Call 999.', imogen), clipFile('Call nine nine nine.', imogen));
    assert.notEqual(clipFile('Appelez le 112.', { ...peter, lang: 'french' }), clipFile('Appelez le one one two.', { ...peter, lang: 'french' }));
  });
});
