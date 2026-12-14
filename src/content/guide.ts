/**
 * Founder guide: bite-size explainers shown next to the numbers they explain.
 *
 * This file is content, not code. Edit the text freely; keep each `id` stable because
 * the app links to topics by id (see `topic` in src/lib/flags.ts and the `?` buttons).
 */

export interface GuideTopic {
  id: string;
  title: string;
  /** One sentence shown in the topic list. */
  summary: string;
  /** Short paragraphs. */
  body: string[];
  formula?: string;
  example?: { caption: string; lines: string[] };
  mistakes?: string[];
  /** The question a good coach would ask. */
  ask?: string;
  resources?: { label: string; url: string; note: string }[];
  tags: string[];
}

export const GUIDE: GuideTopic[] = [
  {
    id: 'runway',
    title: 'Runway',
    summary: 'How many months you can keep operating before cash hits zero.',
    body: [
      'Runway answers one question: how long until we must be profitable or have raised money?',
      'The app shows two versions. Runway at today\'s burn is the simple formula below. Plan runway follows your plan month by month, so it includes the hires, price changes and grants you have already planned.',
      'When the two differ, quote the plan runway. It is the honest number.',
      'The plan covers eight quarters. If cash lasts beyond that, the app estimates the extra months from the last quarter\'s net burn and shows them with ≈. Treat that part as a rough guide, not a forecast.',
    ],
    formula: 'Runway (months) = Cash in bank ÷ Net monthly burn',
    example: {
      caption: 'Planned hires shorten runway',
      lines: [
        'Cash 3,000,000. Costs 400,000/month. Revenue 100,000/month. Net burn 300,000.',
        'Simple runway: 3,000,000 ÷ 300,000 = 10 months.',
        'Two hires join in month 4 at 120,000/month combined. Months 1–3 use 900,000, leaving 2,100,000.',
        'From month 4, net burn is 420,000: 2,100,000 ÷ 420,000 = 5 more months.',
        'Plan runway: 3 + 5 = 8 months, not 10.',
      ],
    },
    mistakes: ['Quoting runway from today\'s burn while hires are already planned.', 'Counting money that is promised but not received.'],
    ask: 'What will be true when the money runs out, and is that enough to raise the next round or reach break-even?',
    tags: ['cash', 'months', 'burn'],
  },
  {
    id: 'burn',
    title: 'Gross burn and net burn',
    summary: 'Gross burn is what you spend. Net burn is what you lose.',
    body: [
      'Gross burn is everything you spend per month: salaries, rent, tools, marketing, equipment.',
      'Net burn is gross burn minus the cash that comes in each month from customers and grant payouts. Runway is based on net burn.',
      'Investment money does not reduce net burn. It adds to cash; it does not make the business cheaper to run.',
      'The app works in quarters, so every burn figure is already a three-month average. That smooths out noisy single months.',
    ],
    formula: 'Net burn = Gross burn − Revenue − Grant payouts   (per month)',
    example: {
      caption: 'One month',
      lines: ['Costs 400,000 (gross burn).', 'Revenue 100,000.', 'Net burn 300,000.'],
    },
    mistakes: ['Using a single month: one big invoice or one annual licence distorts it. Use a three-month average.', 'Subtracting investment from burn.'],
    ask: 'Is your net burn going down as revenue grows, or up as you hire?',
    tags: ['gross burn', 'net burn', 'costs'],
  },
  {
    id: 'default-alive',
    title: 'Default alive or default dead',
    summary: 'Will you reach break-even on the cash you have, if nothing else changes?',
    body: [
      'A company is default alive if, on its current costs and revenue growth, it reaches break-even before the money runs out. Otherwise it is default dead and depends on raising money.',
      'The margin is often thin. Revenue growing 10% a month can reach break-even with cash to spare, while 8% a month runs out first.',
      'Remove future financing and stress-test sales. Check that cash stays positive until customer receipts sustainably cover costs. A grant or one strong quarter cannot establish this.',
    ],
    ask: 'If no investor says yes, do you survive? What would you cut first?',
    resources: [{ label: 'Paul Graham: Default Alive or Default Dead?', url: 'https://paulgraham.com/aa.html', note: 'The original essay. Five minutes.' }],
    tags: ['break-even', 'profitability', 'growth'],
  },
  {
    id: 'raise-amount',
    title: 'How much to raise',
    summary: 'Work backwards from the runway you need after the round.',
    body: [
      'Raise enough for 18 to 24 months. That covers 12 to 18 months of hitting milestones, plus about 6 months to raise the next round.',
      'Use the net burn you will have after the raise, with the planned hires, not today\'s burn.',
      'Add a buffer of about 20% for things that slip: a later customer, a slower hire, a delayed grant.',
      'The Fundraising panel does this calculation from your plan. Change the burn, months or buffer to test alternatives.',
    ],
    formula: 'Raise = Net burn after raise × Target runway (months) + Buffer',
    example: {
      caption: 'Working backwards',
      lines: ['Planned net burn after raise: 500,000/month.', '× 20 months = 10,000,000.', '+ 20% buffer = 2,000,000.', 'Raise target ≈ 12,000,000.'],
    },
    mistakes: ['Raising for 12 months and starting the next round immediately.', 'Asking for a round size that does not connect to milestones.'],
    ask: 'Which milestone does this money buy, and does reaching it make the next round easy?',
    tags: ['round size', 'investors', 'funding'],
  },
  {
    id: 'raise-timing',
    title: 'When to start investor talks',
    summary: 'Raising takes far longer than founders expect. Start before you need to.',
    body: [
      'From the first investor conversation to money in the bank, a round often takes 9 months or more. Before the active process there are months of relationship-building; the pitching phase itself usually takes 3 to 6 months; then come due diligence, legal work and the transfer.',
      'If you start with less than 6 to 9 months of runway left, investors can see you need the money. You negotiate from weakness.',
      'The app counts back from the month cash runs out on secured money only, using your own lead time. The default is 9 months; set it to match your market and your network.',
    ],
    formula: 'Start talks by = Month cash runs out (secured money) − Lead time',
    mistakes: ['Starting the raise when the money is almost gone.', 'Treating a first meeting as a commitment.'],
    ask: 'Which ten investors should know you before you need them, and when will you meet them?',
    tags: ['investors', 'timing', 'lead time'],
  },
  {
    id: 'secured-money',
    title: 'Count only cash you have',
    summary: 'A term sheet, an approved grant or an unpaid invoice is not cash yet.',
    body: [
      'Mark contracted sales, grants and funding as secured only when the money is committed in writing, and put each amount in the quarter it actually arrives.',
      'Grants often pay in tranches. Put each tranche in its own quarter, not the full amount on the approval date.',
      'Committed runway excludes unsigned sales and unsecured grants and funding. Split mixed contracts into separate rows. M1, M2 and M3 set the receipt month in each quarter.',
    ],
    mistakes: ['Booking a full grant in the month it is approved.', 'Counting a term sheet as closed.'],
    ask: 'If your biggest unsecured amount arrived six months late, what would you do?',
    resources: [
      { label: 'Innovation Fund Denmark (Innovationsfonden)', url: 'https://innovationsfonden.dk', note: 'Innofounder and Innobooster grants.' },
      { label: 'EIFO (Export and Investment Fund of Denmark)', url: 'https://eifo.dk', note: 'State-backed loans and co-investment.' },
    ],
    tags: ['grants', 'term sheet', 'secured'],
  },
  {
    id: 'timing-items',
    title: 'Lumpy payments',
    summary: 'Some costs land all at once and take a big bite out of one month.',
    body: [
      'VAT settlements, annual software licences, insurance, deposits, holiday-pay settlements and equipment purchases do not spread evenly.',
      'Put them in the quarter they are paid. A quarter that looks fine on average can still run dry in the month the big payment goes out.',
      'Time large purchases after the money arrives, and tie each one to a milestone.',
    ],
    mistakes: ['Spreading an annual payment evenly in the plan when the bank sees it all at once.'],
    ask: 'Which three payments next year are biggest, and in which months do they land?',
    resources: [{ label: 'Skat: VAT for businesses', url: 'https://skat.dk', note: 'Danish VAT periods and deadlines.' }],
    tags: ['VAT', 'moms', 'holiday pay', 'capex'],
  },
  {
    id: 'revenue-timing',
    title: 'Revenue is cash when it lands',
    summary: 'Plan revenue in the quarter the customer pays, not when you invoice.',
    body: [
      'With 30-day payment terms, a deal signed in late March is cash in late April or May. Large customers often pay slower than their terms say.',
      'Enter revenue without VAT. VAT collected belongs to the tax authorities.',
      'If you hold inventory, money goes out long before it comes back. Ask customers to pre-pay, or finance the gap.',
    ],
    mistakes: ['Planning revenue on the signature date.', 'Including VAT in revenue.'],
    ask: 'From first meeting to money in the bank, how long does your typical sale take?',
    tags: ['sales cycle', 'payment terms', 'invoicing'],
  },
  {
    id: 'milestones',
    title: 'Tie the money to milestones',
    summary: 'Runway is only valuable when it is tied to what you will have achieved.',
    body: [
      '"Runway is 14 months" means little on its own. What matters is what will be true in month 14.',
      'Use the milestone rows to show what each quarter\'s spending buys: a hire, a product version, a paying customer, a certification.',
      'Hires need lead time. Recruiting and onboarding often take three months before a new person is productive.',
    ],
    ask: 'What will be true when the money runs out, and will an investor pay for that?',
    tags: ['milestones', 'hiring', 'story'],
  },
  {
    id: 'operating-result',
    title: 'Operating result vs. cash',
    summary: 'Operating result shows whether the business pays for itself. Cash shows whether you survive.',
    body: [
      'Operating result is revenue plus grant payouts minus costs. It leaves out investment and loans, as in the original 8Q sheet.',
      'Net cash flow adds funding. Cash at end of quarter is what is in the bank.',
      'A company can have plenty of cash and a poor operating result (just raised) or a good operating result and too little cash (customers pay late).',
    ],
    tags: ['profit', 'cash flow'],
  },
  {
    id: 'stress-test',
    title: 'Stress-test the plan',
    summary: 'Plans are optimistic. See what happens when things are slower or dearer.',
    body: [
      'A useful default test: revenue one quarter later and 20% smaller, costs 10% higher, and unsecured money one quarter later.',
      'If the plan breaks, decide in advance what you would do: which hire you would pause, which cost you would cut, who you would call.',
      'The dials never change your plan. Reset them to go back.',
    ],
    ask: 'Which single assumption, if wrong, would hurt the most?',
    tags: ['scenario', 'risk', 'what if'],
  },
];

export const topicById = (id: string | undefined) => GUIDE.find((t) => t.id === id);
