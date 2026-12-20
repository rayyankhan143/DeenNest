// My Life, Act 1 (Ottoman town, around 1850): the daily choices.
// SERVER ONLY. What each option leads to never reaches the app, so nobody can
// read the "right" answers in the app's code. Never import this into src/.
//
// Writing rules (Rayyan, Dec 2026):
//   - Never label an option halal or haram, right or wrong. Real, grey
//     dilemmas. The tempting option must REALLY pay, right away.
//   - Some choices are two fair trade-offs, so "always pick the nice one"
//     isn't a pattern. Some wrong options sound kind or loyal.
//   - What comes back comes days later and feels natural. Wrong sometimes wins
//     in the short run; over the whole act the honest path always wins.
//   - Haram is never shown as fun, only the offer and its consequences.
//
// Option fields:
//   label   what the button says
//   past    "on day N you ..." for the SEE line of later results
//   coins   paid now (shown on the button, so the temptation is real)
//   name    hidden good name change (0-100)
//   lie     1 = dishonest. People remember: it costs votes in the election
//   know    { person: change } how well people know and trust you
//   later   [{ d: real days later, coins, name, know, text, p: chance, else }]
//   fix     tawbah: { cost, text } (only dishonest or harmful options)
//   note    something to think about in the journal
//   ayah    verse key fetched live from quran.com in the journal
//   hadith  Sahih al-Bukhari number fetched live in the journal

export const STORY = [
  {
    id: "scale",
    art: "market",
    title: "The grain merchant's scale",
    text: "Rıza weighs your sacks of wheat. His old scale sticks, and it reads two sacks more than you brought. He's busy with the next customer and pays you without looking.",
    options: [
      {
        label: "Take the money. His scale, his mistake.",
        past: "kept the money from Rıza's stuck scale",
        coins: 18, name: -3, lie: 1,
        later: [{ d: 2, name: -4, know: { grain: -15 }, text: "Rıza found his stock two sacks short and worked out why. He weighs your sacks twice now, and he told the bazaar." }],
        fix: { cost: 22, text: "You went back to Rıza, told him about the scale and paid him back, with a little extra for his trouble." },
        note: "It was his mistake, not yours. Does that make the money yours?",
        ayah: "83:1",
      },
      {
        label: "Tell him the scale is stuck and give the money back.",
        past: "told Rıza his scale was stuck",
        coins: 0, name: 3, know: { grain: 10 },
        later: [{ d: 3, coins: 20, know: { grain: 5 }, text: "Rıza has a new scale. \"For the one who told me about the old one,\" he says, and gives you a better price for your wheat." }],
        note: "Nobody would have known. What did telling him cost you, and what did it bring?",
        hadith: 2079,
      },
    ],
  },
  {
    id: "purse",
    art: "well",
    title: "A purse on the bridge",
    text: "On the stone bridge you find a leather purse with 40 kuruş in it. Nobody is around. A caravan left the khan this morning.",
    options: [
      {
        label: "Keep it. The owner is long gone.",
        past: "kept the purse from the bridge",
        coins: 40, name: -2, lie: 1,
        later: [{ d: 4, name: -6, know: { khanci: -12 }, text: "The caravan driver came back asking about his purse. A boy had seen you on the bridge. Selim at the khan looks at you differently now." }],
        fix: { cost: 44, text: "You gave the 40 kuruş to Selim to send back with the next caravan, with a note saying sorry it was late." },
        note: "Is something lost the same as something given?",
        ayah: "4:58",
      },
      {
        label: "Take it to the imam to be announced after Friday prayer.",
        past: "handed the purse to the imam",
        coins: 0, name: 4, know: { imam: 8 },
        later: [{ d: 3, coins: 15, know: { khanci: 10 }, text: "The caravan driver came back for his purse. He left 15 kuruş with Selim for you, and Selim tells every traveller about you." }],
        note: "Who would have known if you had kept it?",
        ayah: "4:58",
      },
    ],
  },
  {
    id: "roof",
    art: "roof",
    title: "Mustafa's roof",
    text: "Your neighbour Mustafa's roof leaks, and rain is coming. He asks if you can help him tomorrow morning. You had planned to work at the bakery then.",
    options: [
      {
        label: "\"I'll be there.\" And go.",
        past: "helped Mustafa fix his roof",
        coins: -6, name: 3, know: { farmer: 12 },
        later: [{ d: 2, coins: 16, know: { farmer: 4 }, text: "Mustafa turned up at your plot with his ox and turned your soil for free. \"A neighbour who comes is worth more than a brother far away.\"" }],
        note: "You lost a morning's pay. What did you get for it?",
        ayah: "4:36",
      },
      {
        label: "\"Of course!\" (You'll see how you feel tomorrow.)",
        past: "promised Mustafa help and didn't come",
        coins: 6, name: -5, lie: 1,
        later: [{ d: 1, know: { farmer: -15 }, name: -2, text: "Mustafa waited for you in the rain. His flour got wet. He doesn't wave any more when you pass." }],
        fix: { cost: 12, text: "You went to Mustafa, said sorry for not coming, and bought him a new sack of flour." },
        note: "A promise you don't mean to keep: is it kinder than saying no?",
        hadith: 33,
      },
      {
        label: "\"I can't tomorrow, I have work. Can I come in the evening?\"",
        past: "told Mustafa honestly you could only come later",
        coins: 6, name: 1, know: { farmer: 3 },
        later: [{ d: 2, know: { farmer: 3 }, text: "Mustafa managed the morning with his son. In the evening you held the ladder. \"Thank you for telling me straight,\" he said." }],
        note: "Sometimes the honest answer is \"not now\".",
      },
    ],
  },
  {
    id: "loan",
    art: "lender",
    title: "Kadir Bey's offer",
    text: "Kadir Bey, the rich landowner, offers you 200 kuruş today to buy what you need sooner. \"Pay me back 260 in a week. Everyone borrows from me.\"",
    options: [
      {
        label: "Take the 200 kuruş.",
        past: "took Kadir Bey's loan with extra on top",
        coins: 200, name: -2,
        // No fix here: tawbah would cancel the repayment, and a debt is still owed.
        later: [{ d: 6, coins: -260, name: -2, know: { rival: 5 }, text: "Kadir Bey's man came for 260 kuruş. You worked a week and are poorer than before you borrowed. \"Come again any time,\" says Kadir Bey." }],
        note: "Is money that costs more than it gives really help?",
        ayah: "2:275",
      },
      {
        label: "Thank him, and say no.",
        past: "said no to Kadir Bey's loan",
        coins: 0, name: 2, know: { rival: -3 },
        later: [{ d: 4, coins: 12, text: "Hasan Usta heard you turned down Kadir Bey. \"Work for me on Thursdays, I'll pay a little extra,\" he says." }],
        note: "Slow money that is all yours, or fast money that owns you?",
      },
    ],
  },
  {
    id: "gossip",
    art: "gossip",
    title: "Talk at the fountain",
    text: "At the çeşme, people are laughing about Ayşe Hanım, the widow: how she can't pay the miller, how her children wear old shoes. Everyone turns to you.",
    options: [
      {
        label: "Laugh along. It's only talk.",
        past: "joined the talk about Ayşe Hanım",
        coins: 0, name: -3, know: { midwife: 3 },
        later: [{ d: 3, know: { widow: -15 }, name: -2, text: "Ayşe Hanım heard what was said at the fountain, and who laughed. She crosses the street when she sees you." }],
        fix: { cost: 10, text: "You went to Ayşe Hanım, said sorry, and brought bread for her children." },
        note: "Would you say it if she were standing there?",
        ayah: "49:12",
      },
      {
        label: "Say something kind about her and change the subject.",
        past: "spoke up kindly for Ayşe Hanım",
        coins: 0, name: 3, know: { widow: 6, midwife: -2 },
        later: [{ d: 3, know: { widow: 6 }, text: "Ayşe Hanım heard someone stood up for her. She sent her eldest to help you weed your plot." }],
        note: "Silence would have been easier. Why wasn't it enough?",
        ayah: "49:12",
      },
    ],
  },
  {
    id: "shoes",
    art: "jar",
    title: "Winter shoes",
    text: "Ayşe Hanım's children have no winter shoes. The cobbler wants 30 kuruş for three pairs.",
    options: [
      {
        label: "Pay the cobbler quietly. Don't tell anyone.",
        past: "paid for the children's shoes in secret",
        coins: -30, name: 2, know: { widow: 8 },
        later: [{ d: 4, coins: 36, text: "A merchant at the khan bought your whole harvest of chickpeas at a price you didn't expect. A good week." }],
        note: "Nobody knows who paid. Does anybody need to?",
        hadith: 1,
      },
      {
        label: "Pay, and let the street know it was you.",
        past: "paid for the shoes and let people know",
        coins: -30, name: 4, know: { widow: 4, midwife: 4 },
        note: "The children got their shoes either way. What was it for?",
        hadith: 1,
      },
      {
        label: "Not now. You're saving for your goals.",
        past: "kept your savings",
        coins: 0, name: 0,
        note: "Saving is wise. When is it too wise?",
        ayah: "2:263",
      },
    ],
  },
  {
    id: "stale",
    art: "bakery",
    title: "Yesterday's bread",
    text: "Hasan Usta has a tray of yesterday's bread. \"Sell it as fresh, nobody can tell. You keep half.\"",
    options: [
      {
        label: "Sell it as fresh.",
        past: "sold yesterday's bread as fresh",
        coins: 14, name: -4, lie: 1, know: { baker: 4 },
        later: [{ d: 2, name: -3, know: { midwife: -6 }, text: "Fatma Hanım bought \"fresh\" bread from you that was hard by noon. She buys from the other bakery now, and so do her friends." }],
        fix: { cost: 16, text: "You went to the customers you could remember and gave them a fresh loaf each." },
        note: "Nobody could tell. Was that the question?",
        hadith: 2079,
      },
      {
        label: "\"Let's sell it cheaper, as yesterday's.\"",
        past: "sold yesterday's bread as yesterday's",
        coins: 4, name: 3, know: { baker: -2 },
        later: [{ d: 3, coins: 12, know: { baker: 8 }, text: "Poor families now come every evening for yesterday's bread. Hasan Usta sells out every day. \"Your idea,\" he admits." }],
        note: "Was there a way that was honest AND good for business?",
      },
    ],
  },
  {
    id: "horsetrade",
    art: "caravan",
    title: "The tired horse",
    text: "Kemal the horse trader has a lame horse to sell. \"Tell the buyer from the village it's just tired from the road. Thirty kuruş for you.\"",
    options: [
      {
        label: "Tell the buyer it's just tired.",
        past: "helped sell a lame horse as healthy",
        coins: 30, name: -5, lie: 1, know: { horse: 6 },
        later: [{ d: 3, name: -4, know: { smith: -10 }, text: "The horse went lame on the road. The buyer was Osman Usta's cousin. The smith hasn't forgotten." }],
        fix: { cost: 34, text: "You went to the buyer, told him the truth and gave him back your thirty kuruş, and a little more." },
        note: "Who pays for a lie you were paid to tell?",
        hadith: 2079,
      },
      {
        label: "\"I won't say that. Tell him the truth and sell it cheaper.\"",
        past: "refused to lie about the lame horse",
        coins: 0, name: 3, know: { horse: -4, smith: 4 },
        later: [{ d: 5, coins: 10, know: { horse: 8 }, text: "Kemal sold the horse cheap, honestly, and the buyer came back for two more. \"Maybe you were right,\" Kemal grumbles, and hands you ten kuruş." }],
        note: "Your no cost Kemal a little. Did it cost him in the end?",
      },
    ],
  },
  {
    id: "stone",
    art: "fence",
    title: "The boundary stone",
    text: "The stone between your plot and Mustafa's field is loose. One step to the left would give you a whole extra row of soil. Mustafa is away at his brother's for a week.",
    options: [
      {
        label: "Move it one step. He'll never notice.",
        past: "moved the boundary stone",
        coins: 10, name: -6, lie: 1,
        later: [
          { d: 6, p: 0.7, name: -6, know: { farmer: -20 }, text: "Mustafa paced out his field when he came back. He found the stone. The whole street knows." },
          { d: 6, else: true, name: -2, text: "Nobody noticed the stone. But each time you plough that row, you think about it." },
        ],
        fix: { cost: 14, text: "You put the stone back, went to Mustafa and told him. He was quiet for a long time, then shook your hand." },
        note: "Land, more than anything, is remembered.",
        ayah: "83:1",
      },
      {
        label: "Set it firm where it was.",
        past: "set the boundary stone firm where it was",
        coins: 0, name: 2, know: { farmer: 4 },
        note: "A small thing nobody saw. Is that the measure of a person?",
      },
    ],
  },
  {
    id: "toll",
    art: "caravan",
    title: "Crates at night",
    text: "A caravan leader at the khan offers you 60 kuruş to take sealed crates past the customs house at night, without the toll. \"Everyone does it.\"",
    options: [
      {
        label: "Take the 60 kuruş.",
        past: "carried crates past the customs house at night",
        coins: 60, name: -5, lie: 1,
        later: [
          { d: 3, p: 0.5, coins: -90, name: -8, text: "The customs men stopped the cart. You paid a fine bigger than what you earned, and the whole town heard." },
          { d: 3, else: true, name: -3, know: { khanci: -8 }, text: "Nothing happened. But Selim at the khan heard what you did, and he doesn't trust you with his guests' goods any more." },
        ],
        fix: { cost: 64, text: "You went to the customs house and paid the toll that was owed." },
        note: "If everyone does it, is it allowed?",
        ayah: "4:58",
      },
      {
        label: "Say no.",
        past: "refused to dodge the toll",
        coins: 0, name: 2, know: { khanci: 4 },
        later: [{ d: 4, coins: 22, know: { khanci: 6 }, text: "Selim heard you said no. He gives you honest work loading a big caravan, and pays well." }],
        note: "What did saying no cost you, and what did it bring?",
      },
    ],
  },
  {
    id: "witness",
    art: "hall",
    title: "The witness",
    text: "Two men fought in the bazaar. Ali Bey, who gives you work, asks you to tell the qadi you saw the other man start it. You didn't see the start.",
    options: [
      {
        label: "Say what Ali Bey asks. He's been good to you.",
        past: "gave the qadi a testimony you hadn't seen",
        coins: 10, name: -7, lie: 1, know: { cloth: 10 },
        later: [{ d: 3, name: -6, know: { imam: -8, cloth: -6 }, text: "Another witness had seen the whole fight. Your story fell apart in front of the qadi. Ali Bey says he never asked you." }],
        fix: { cost: 16, text: "You went to the qadi and told him the truth: you hadn't seen the start. It was hard. It was right." },
        note: "Loyalty to a friend, or to the truth?",
        ayah: "4:135",
      },
      {
        label: "Tell the qadi honestly that you didn't see the start.",
        past: "told the qadi only what you saw",
        coins: 0, name: 5, know: { cloth: -8, imam: 5 },
        later: [{ d: 4, know: { cloth: 6 }, text: "Ali Bey was cross for a few days. Then he came round: \"At least I always know where I stand with you.\"" }],
        note: "Standing for justice, even against those close to you.",
        ayah: "4:135",
      },
    ],
  },
  {
    id: "debt",
    art: "field",
    title: "A debt in a bad year",
    text: "A young farmer owes you 20 kuruş. His harvest rotted in the rain. He asks for more time.",
    options: [
      {
        label: "\"A debt is a debt. Today, please.\"",
        past: "asked for your money in a bad year",
        coins: 20, name: -2, know: { farmer: -4 },
        note: "It was yours by right. Was taking it right?",
        ayah: "2:280",
      },
      {
        label: "\"Pay me after the next harvest.\"",
        past: "gave the farmer time to pay",
        coins: 0, name: 3, know: { farmer: 4 },
        later: [{ d: 5, coins: 28, text: "The farmer paid you back after his harvest, and brought a sack of chickpeas on top. \"You gave me time when I had none.\"" }],
        ayah: "2:280",
      },
    ],
  },
  {
    id: "mektep",
    art: "school",
    title: "The mektep roof",
    text: "Hoca Ahmed asks the street for help: the children's school (mektep) needs its roof fixed before winter. There's no pay.",
    options: [
      {
        label: "Give a day's work.",
        past: "gave a day's work on the mektep roof",
        coins: -10, name: 4, know: { teacher: 12 },
        note: "The children will never know who fixed the roof.",
        hadith: 13,
      },
      {
        label: "Give a few coins instead.",
        past: "gave coins for the mektep roof",
        coins: -12, name: 2, know: { teacher: 5 },
        note: "Some give time, some give money. Both are giving.",
      },
      {
        label: "You have your own roof to think of.",
        past: "stayed out of the mektep repair",
        coins: 0, name: -1, know: { teacher: -3 },
        note: "Whose children are the town's children?",
      },
    ],
  },
  {
    id: "sheep",
    art: "oldman",
    title: "The sheep in your onions",
    text: "Mustafa's sheep got into your plot and ate half a row of onions.",
    options: [
      {
        label: "Make him pay, in front of everyone at the fountain.",
        past: "made Mustafa pay for the onions in public",
        coins: 10, name: -1, know: { farmer: -8 },
        note: "You were in the right. Was the fountain the right place?",
      },
      {
        label: "Tell him quietly, and let it go this time.",
        past: "let the onions go and told Mustafa quietly",
        coins: 0, name: 2, know: { farmer: 6 },
        later: [{ d: 2, coins: 12, text: "Mustafa fixed his fence and brought you a bag of good seed. \"For the onions, and for not shaming me.\"" }],
        note: "Being right, and being kind about it.",
        ayah: "4:36",
      },
    ],
  },
  {
    id: "water",
    art: "storm",
    title: "Dry weeks",
    text: "No rain for weeks. Water from the çeşme is shared out, two jars a family. At night nobody watches it. Your wheat is thirsty.",
    options: [
      {
        label: "Fill extra jars at night.",
        past: "took extra water at night in the dry weeks",
        coins: 14, name: -5, lie: 1,
        later: [{ d: 2, name: -5, know: { midwife: -8 }, text: "Fatma Hanım found the basin empty at dawn, with sick children waiting. The street found out who had taken it." }],
        fix: { cost: 16, text: "You told the street what you did and carried water from the river for the old and the sick for a week." },
        note: "Your wheat, or everybody's water?",
        hadith: 13,
      },
      {
        label: "Take your two jars, like everyone.",
        past: "took only your share of water",
        coins: 0, name: 3,
        later: [{ d: 3, coins: 10, text: "The rain came at last. People remember who waited their turn. Your neighbours share their seed with you." }],
        note: "Waiting your turn when nobody is watching.",
        hadith: 6011,
      },
    ],
  },
  {
    id: "guest",
    art: "house",
    title: "A traveller at night",
    text: "A traveller knocks after Isha. The khan is full, it's cold, and he has nowhere to sleep. Feeding him means less for you tomorrow.",
    options: [
      {
        label: "Bring him in and share your supper.",
        past: "gave a traveller supper and a place to sleep",
        coins: -8, name: 3, know: { khanci: 4 },
        later: [{ d: 3, coins: 40, text: "The traveller was a cloth merchant from Bursa. A parcel came for you with the next caravan: 40 kuruş and a letter of thanks." }],
        note: "You didn't know who he was when you opened the door.",
        hadith: 6018,
      },
      {
        label: "Point him to the masjid. The imam will help.",
        past: "sent the traveller to the masjid",
        coins: 0, name: 0, know: { imam: 2 },
        note: "Sometimes the right help is someone else's. Sometimes it's yours.",
      },
    ],
  },
];

// The night before the vote, only if you stand. Comes before any other choice.
export const CAMPAIGN = {
  id: "campaign",
  art: "village",
  title: "The night before the vote",
  text: "Tomorrow the town chooses a new muhtar. Your cousin has an idea: \"Give ten families 10 kuruş each tonight. They'll vote for you. Kadir Bey does it.\"",
  big: true,
  options: [
    {
      label: "Give him the 100 kuruş.",
      past: "paid families for their votes",
      coins: -100, name: -8, lie: 2,
      fix: { cost: 30, text: "You went to the families and asked them to vote as their conscience tells them, not for the money." },
      note: "A leader bought with money: who does he belong to?",
      ayah: "2:188",
    },
    {
      label: "Walk the streets and talk to people, one by one.",
      past: "spent the evening talking to people",
      coins: 0, name: 2, campaign: 1,
      note: "Trust can't be bought in one night. It's built every day before it.",
    },
    {
      label: "Promise everyone no taxes at all, ever.",
      past: "promised everyone no taxes ever",
      coins: 0, name: -3, lie: 1,
      note: "A promise you know you can't keep: is it a promise?",
      hadith: 33,
    },
  ],
};

export const findChoice = (id) => (id === CAMPAIGN.id ? CAMPAIGN : STORY.find((c) => c.id === id) || null);

// Small things that happen on a new day. Good days come more often with a
// good name (barakah follows the heart); hard days come to everyone.
export const GOOD_DAYS = [
  "A traveller at the khan bought your whole basket of onions and didn't haggle.",
  "Hasan Usta needed an extra pair of hands this morning and paid you for an hour.",
  "Someone left a sack of seed at your door with a note: \"For the neighbour who helps.\"",
  "The grain merchant had a big order from Konya and paid well for wheat.",
  "Fatma Hanım sent soup when she heard you'd worked late.",
];
export const BAD_DAYS = [
  "A wheel came off your borrowed cart. The repair cost you.",
  "Mice got into your storeroom.",
  "You dropped a coin purse in the river crossing.",
  "A cold wind and a fever: you rested, and bought medicine from Fatma Hanım.",
];
