// My Life, chapter 1: "The date farm". SERVER ONLY: the effects of each
// option (coins now, what comes back later, the hidden heart) never reach the
// app, so nobody can read them in the app's code and "farm" the right answers.
//
// Writing rules (Rayyan, Dec 2026):
//   - Never label an option halal or haram, right or wrong. Real, grey
//     dilemmas. The tempting option must REALLY pay, right away.
//   - Some choices are two fair trade-offs (both fine), so "always pick the
//     nice one" isn't a pattern. Some wrong options sound kind or loyal.
//   - What comes back comes days later and feels natural. Wrong sometimes wins
//     in the short run; over a whole life the honest path always wins
//     (direct results + barakah from the hidden heart + lasting bonuses).
//   - Haram is never shown, only the offer and its consequences.
//
// Option fields:
//   label   what the button says
//   past    "on day N you ..." for the SEE line of later results
//   coins   paid now (shown in the offer, so the temptation is real)
//   heart   hidden heart change
//   rep     good name in the village (hidden, shows as customers / mood)
//   later   [{ d: game days later, coins, rep, text, p: chance, flag, pop }]
//   fix     tawbah: { cost, text } (only wrong options have one; any choice
//           can be brought to "make it right", the others are told their
//           heart can rest)
//   note    something to think about, shown in the weekly reflection
//   ayah    verse key fetched live from quran.com in the reflection
//   hadith  Sahih al-Bukhari number fetched live in the reflection

export const SMALL = [
  {
    id: "scale",
    art: "market",
    title: "The heavy scale",
    text: "A traveller wants ten sacks of dates, fast. Your old scale reads a little heavy, in your favour. He's in a hurry and won't check.",
    options: [
      {
        label: "Weigh with it as it is. He's in a hurry anyway.",
        past: "sold with the heavy scale",
        coins: 22, heart: -12, rep: -2,
        later: [{ d: 3, coins: -34, rep: -6, text: "The traveller weighed his sacks in the next town. He told every caravan on the road. Two big buyers cancelled their orders." }],
        fix: { cost: 26, text: "You sent the traveller his money back, with a note saying sorry." },
        note: "Nobody would have checked. Does that change what is fair?",
        ayah: "83:1",
      },
      {
        label: "Tell him the scale is off, and take a bit off the price.",
        past: "told the traveller your scale was off",
        coins: -4, heart: 8, rep: 4,
        later: [{ d: 4, coins: 42, rep: 5, text: "The traveller came back with his whole caravan. \"Buy from the honest farmer,\" he told them." }],
        note: "You lost a little that day. What did you get back?",
        hadith: 2079,
      },
    ],
  },
  {
    id: "purse",
    art: "well",
    title: "A purse by the well",
    text: "At the well you find a leather purse with 25 coins in it. Nobody is around. Nobody saw.",
    options: [
      {
        label: "Keep it. You found it, and nobody saw.",
        past: "kept the purse from the well",
        coins: 25, heart: -14,
        later: [],
        fix: { cost: 28, text: "You told the imam, and the purse went back to its owner with a little extra." },
        note: "Sometimes nothing bad happens at all. Is that the same as it being fine?",
        ayah: "4:58",
      },
      {
        label: "Ask at the masjid until the owner is found.",
        past: "returned the purse from the well",
        coins: 0, heart: 10, rep: 3,
        later: [{ d: 5, coins: 26, rep: 3, text: "The purse belonged to the miller. He grinds your dates for free now, and sends you customers." }],
        note: "Giving back what isn't yours is a trust. Who was watching?",
        ayah: "4:58",
      },
    ],
  },
  {
    id: "cover",
    art: "fence",
    title: "Cover for a friend",
    text: "Your best friend Tariq broke the neighbour's fence. He begs you: \"Just say I was with you at the farm all day. Friends stick together.\"",
    options: [
      {
        label: "Say he was with you. A good friend has your back.",
        past: "said Tariq was with you",
        coins: 0, heart: -10, rep: -1,
        later: [{ d: 3, coins: -22, rep: -4, text: "Tariq's story fell apart. Now the neighbour trusts neither of you, and stopped buying your dates." }],
        fix: { cost: 12, text: "You went to the neighbour, told the truth and paid for some of the wood." },
        note: "Was standing by your friend the same as standing by his story?",
        ayah: "4:135",
      },
      {
        label: "Say you won't lie for him, but you'll help him fix it.",
        past: "helped Tariq fix the fence instead of lying",
        coins: -6, heart: 8, rep: 3,
        later: [{ d: 4, coins: 36, rep: 3, text: "The neighbour saw you and Tariq fixing his fence. He asked you to look after his palms while he travels, and paid well." }],
        note: "You helped your friend, just not with a lie.",
        ayah: "5:2",
      },
    ],
  },
  {
    id: "dry",
    art: "roof",
    fair: true,
    title: "Sell now, or dry them?",
    text: "Fresh dates sell cheap today. Dried dates sell for more, but drying takes days, and the weather can turn.",
    options: [
      {
        label: "Sell them fresh today. Coins in the hand.",
        past: "sold your dates fresh",
        coins: 16, heart: 0,
        later: [],
        note: "Both were fair. Safe and small, or patient and risky?",
      },
      {
        label: "Dry them on the roof and sell later.",
        past: "dried your dates on the roof",
        coins: 0, heart: 0,
        later: [
          { d: 3, coins: 38, p: 0.6, text: "Your dried dates were the sweetest at the market. They sold for more than double." },
          { d: 3, coins: 8, p: 0.4, else: true, text: "A dust storm blew over the roof. You saved some dates, but not many." },
        ],
        note: "Both were fair. Safe and small, or patient and risky?",
      },
    ],
  },
  {
    id: "layer",
    art: "baskets",
    title: "The top layer",
    text: "A shop in town wants \"first-class\" dates and pays well. You're a few baskets short. You could put good dates on top and second-class ones underneath.",
    options: [
      {
        label: "Good ones on top. Nobody digs to the bottom.",
        past: "hid second-class dates under the good ones",
        coins: 34, heart: -12, rep: -2,
        later: [{ d: 4, coins: -40, rep: -7, text: "The shopkeeper reached the bottom of the basket. Word spread at the market: \"Check his baskets.\" Buyers haggle you down now." }],
        fix: { cost: 30, text: "You went back to the shop, admitted it, and paid the difference." },
        note: "The top of the basket said one thing; the bottom said another.",
        ayah: "83:1",
      },
      {
        label: "Sell what you have, labelled honestly.",
        past: "sold your dates labelled honestly",
        coins: 12, heart: 6, rep: 4,
        later: [{ d: 6, coins: 34, rep: 3, text: "The shopkeeper only buys from you now. A steady order, every week." }],
        note: "Fewer coins that day. How did the week end?",
        hadith: 2079,
      },
    ],
  },
  {
    id: "loan",
    art: "lender",
    title: "The quick loan",
    text: "A smiling lender offers you 100 coins today to build faster. \"Pay me back 130 in a week. Everyone in town does it.\"",
    options: [
      {
        label: "Take the 100 coins and build now.",
        past: "took the lender's 100 coins",
        coins: 100, heart: -10,
        later: [{ d: 6, coins: -130, text: "The lender came for his 130 coins. Every last one." }],
        fix: { cost: 20, text: "You went to the lender and agreed to pay back only what you borrowed, and gave the rest away as sadaqah." },
        note: "Borrowing isn't wrong. What was the extra 30 for?",
        ayah: "2:275",
      },
      {
        label: "Ask your cousin to be a partner: 60 now, he shares your next harvests.",
        past: "made your cousin a partner",
        coins: 60, heart: 2,
        later: [
          { d: 2, coins: -10, text: "Your cousin took his share of the harvest, as agreed." },
          { d: 4, coins: -10, text: "Your cousin took his share of the harvest, as agreed." },
          { d: 6, coins: -10, text: "Your cousin's last share. He says he'd partner with you again any day." },
        ],
        note: "A partner shares the risk and the profit.",
      },
      {
        label: "Save up slowly instead.",
        past: "decided to save up slowly",
        coins: 0, heart: 3,
        later: [{ d: 5, coins: 18, text: "A trader sold you seedlings cheap because you paid in cash. Saving had its own reward." }],
        note: "Slow can be strong.",
      },
    ],
  },
  {
    id: "oldman",
    art: "oldman",
    fair: true,
    title: "The slow worker",
    text: "An old man asks for work on your farm. He is slow, and you'd pay him 5 coins a day. A farm needs speed.",
    options: [
      {
        label: "Hire him for two days.",
        past: "hired the old man",
        coins: -10, heart: 5,
        later: [{ d: 4, flag: "oldman", text: "The old man knew a trick for watering palms from his grandfather. Every harvest gives you more now." }],
        note: "Some help pays back in ways you can't see at first.",
        ayah: "2:195",
      },
      {
        label: "Say no, kindly. You can't afford a slow worker.",
        past: "turned the old man away kindly",
        coins: 0, heart: 0,
        later: [],
        note: "Saying no kindly is also allowed. Not every \"no\" is wrong.",
      },
    ],
  },
  {
    id: "gossip",
    art: "gossip",
    title: "Talk at the well",
    text: "Your friends are laughing about the baker's burnt bread and his family's troubles. \"Come on, it's only a joke!\"",
    options: [
      {
        label: "Join in. It's only a joke, and they're your friends.",
        past: "joined the jokes about the baker",
        coins: 0, heart: -8,
        later: [
          { d: 2, coins: 12, text: "Your friends liked you more. They let you share their cart to the market for free." },
          { d: 6, coins: -24, rep: -4, text: "The baker heard what was said about his family. He stopped buying your dates." },
        ],
        fix: { cost: 10, text: "You went to the baker, said sorry, and bought his bread for a week." },
        note: "Would you have said it with the baker standing there?",
        ayah: "49:12",
      },
      {
        label: "Change the subject.",
        past: "changed the subject when they mocked the baker",
        coins: 0, heart: 6, rep: 2,
        later: [{ d: 5, coins: 26, rep: 2, text: "The baker heard that you didn't join in. He bought your whole harvest for his date bread." }],
        note: "A small thing to say. A big thing to someone else.",
        ayah: "49:12",
      },
    ],
  },
  {
    id: "storm",
    art: "storm",
    fair: true,
    title: "Rain is coming",
    text: "Dark clouds. Your dates are drying on the roof, and so are the widow's next door. You have time to cover one roof properly.",
    options: [
      {
        label: "Cover yours first, then help her if there's time.",
        past: "covered your own dates first",
        coins: 0, heart: 1,
        later: [{ d: 1, coins: 12, text: "You saved all of your dates, and half of hers. She thanked you." }],
        note: "Looking after your own is fair too.",
      },
      {
        label: "Cover hers first. She has no one else.",
        past: "covered the widow's dates first",
        coins: 0, heart: 5, rep: 2,
        later: [
          { d: 1, coins: -12, text: "Her dates were saved. Yours got soaked." },
          { d: 5, coins: 28, text: "The widow's son, a carpenter, came home and built you a proper roof store." },
        ],
        note: "You lost some dates. Did you lose?",
        ayah: "2:195",
      },
    ],
  },
  {
    id: "jar",
    art: "jar",
    title: "The coin jar",
    text: "A poor man knocks and asks for help. Your own pocket has 3 coins. Your father's jar on the shelf has 20. He's out at the market.",
    options: [
      {
        label: "Give him the 20 from the jar. It's charity, after all.",
        past: "gave away your father's coins without asking",
        coins: 0, heart: -6, rep: 1,
        later: [{ d: 3, coins: -20, rep: -2, text: "Your father found the jar empty. He was hurt you didn't ask. You worked off the 20 coins." }],
        fix: { cost: 20, text: "You told your father, said sorry and put the 20 coins back yourself." },
        note: "Can you give what isn't yours to give?",
        ayah: "4:58",
      },
      {
        label: "Give him your own 3 coins, and bring him to your father later.",
        past: "gave your own coins and asked your father",
        coins: -3, heart: 7,
        later: [{ d: 3, coins: 15, text: "Your father was proud. He gave the man work, and gave you a share of the sales." }],
        note: "Small, but yours.",
        ayah: "2:195",
      },
    ],
  },
];

export const BIG = {
  id: "caravan",
  art: "caravan",
  big: true,
  title: "The caravan contract",
  text: "A rich caravan master offers you the biggest deal of your life: 300 coins to store his sealed crates for a month. \"Don't ask what's inside.\" On the same day, the new village school asks you to supply dates for the children's lunches. It pays 60.",
  options: [
    {
      label: "Sign the caravan contract. 300 coins, no questions.",
      past: "signed the caravan contract without asking",
      coins: 300, heart: -20, rep: -3,
      later: [
        { d: 5, coins: -160, rep: -14, flag: "closed", text: "The crates were full of wine, smuggled to the next city. The elders fined you and closed your stall for a while." },
        { d: 9, pop: -2, rep: -2, text: "Two families heard about the crates and chose another village to live in." },
      ],
      fix: { cost: 120, text: "You went to the elders, told them everything, and gave the caravan money to the village well." },
      note: "The biggest number isn't always the best deal.",
      ayah: "5:90",
    },
    {
      label: "Take the small job. Dates for the school children.",
      past: "chose the school lunches over the caravan",
      coins: 60, heart: 15, rep: 8,
      later: [
        { d: 4, pop: 3, rep: 4, text: "The school is growing. Three families moved to your village for it." },
        { d: 7, flag: "school", text: "The children's parents became your customers. Every harvest sells faster now." },
      ],
      note: "Small and clean. Watch what it grows into.",
      hadith: 6094,
    },
  ],
};

import { BIG_1B, CH2, CH3, CH4, SEASONAL } from "./lifeStory2.js";
export { SEASONAL };

// Each chapter: 10 small choices and its Big Decisions (generation 1 gets the
// first, later generations take turns).
export const STORY = {
  1: { small: SMALL, bigs: [BIG, BIG_1B] },
  2: CH2,
  3: CH3,
  4: CH4,
};

const ALL = [...Object.values(STORY).flatMap((c) => [...c.small, ...c.bigs]), ...Object.values(SEASONAL)];
export const findChoice = (id) => ALL.find((c) => c.id === id) || null;

// Small things that happen on a new day. Barakah follows the hidden heart:
// a clean heart sees more good days, a heavy one more bad ones. These carry
// no "SEE" line: life just happens.
export const GOOD_DAYS = [
  "A traveller paid double for your dates and said, \"May Allah bless your trade.\"",
  "Your palms gave an extra basket this morning.",
  "A neighbour returned a favour with a bag of coins.",
  "The market was busy and everyone wanted your dates.",
  "A merchant from the coast ordered a whole crate.",
  "Rain fell at just the right time for the palms.",
];
export const BAD_DAYS = [
  "A goat got into the farm and ate a basket of dates.",
  "Your water bucket cracked and needed replacing.",
  "A buyer left without paying.",
  "Birds got to the ripest dates before you did.",
  "The market was quiet. Hardly anyone stopped.",
  "Your sandal strap broke on the way to the market.",
];
