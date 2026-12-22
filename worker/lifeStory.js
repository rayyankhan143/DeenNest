// My Life, Act 1: server-only moral dilemmas for BOTH settings:
//   - Ottoman town (Anatolia, c. 1850)
//   - Punjab town (near old Lahore, c. 1850)
// SERVER ONLY: never import this into src/, so option consequences stay hidden.
import { STORY as OTTOMAN_STORY, CAMPAIGN as OTTOMAN_CAMPAIGN, GOOD_DAYS as OTTOMAN_GOOD, BAD_DAYS as OTTOMAN_BAD } from "./lifeStoryOttoman.js";

export const PUNJAB_STORY = [
  {
    id: "p_mandi_scale",
    art: "market",
    title: "Wet cotton at the Lahore mandi",
    text: "Mian Allah Ditta weighs your cotton bales at the mandi. Another farmer whispers: \"Sprinkle water inside the middle bale before sunrise — it weighs six seers heavier and nobody opens the middle.\"",
    options: [
      {
        label: "Dampen the middle bale. Everyone at the mandi does tricks.",
        past: "dampened the middle cotton bale to make it weigh heavier",
        coins: 22, name: -4, lie: 1,
        later: [{ d: 3, coins: -34, name: -5, know: { grain: -16 }, text: "The damp cotton mildewed in Mian Allah Ditta's godown. He opened the bale, saw your mark, and docked your account in front of the whole mandi." }],
        fix: { cost: 26, text: "You brought Mian Allah Ditta dry clean cotton to replace the damp bale and asked his forgiveness." },
        note: "Water hidden inside cotton adds weight on earth. What does it weigh later?",
        ayah: "83:1",
      },
      {
        label: "Keep every bale bone-dry and honest.",
        past: "delivered dry, honest cotton to the mandi",
        coins: 0, name: 3, know: { grain: 10 },
        later: [{ d: 3, coins: 24, know: { grain: 6 }, text: "A Kashmiri shawl buyer praised your clean dry cotton. Mian Allah Ditta now pays you first-grade rates without even untying your bales." }],
        note: "Trust takes longer to grow than cotton, and pays every harvest.",
        hadith: 2079,
      },
    ],
  },
  {
    id: "p_pouch",
    art: "well",
    title: "Rupees by the Ravi ferry",
    text: "Near the tonga stand by the Ravi crossing, you find a stitched cloth pouch holding 40 silver rupees. A Amritsar kafila left an hour ago.",
    options: [
      {
        label: "Pocket it quietly. The kafila is miles away.",
        past: "kept the silver pouch from the Ravi crossing",
        coins: 40, name: -3, lie: 1,
        later: [{ d: 4, name: -6, know: { khanci: -14 }, text: "A merchant rode back looking for his mother's medicine money. A stable boy had seen you stoop by the post. Munshi Ghulam Rasool barely greets you now." }],
        fix: { cost: 44, text: "You handed the 40 rupees to Munshi Ghulam Rasool to send by fast rider to the merchant, with an apology." },
        note: "When nobody sees you pick something up, is it really unseen?",
        ayah: "4:58",
      },
      {
        label: "Give it to Maulana Abdul Hakeem to announce after Jumu'ah.",
        past: "entrusted the lost rupee pouch to the imam",
        coins: 0, name: 4, know: { imam: 9 },
        later: [{ d: 3, coins: 16, know: { khanci: 10 }, text: "The merchant returned in tears for his pouch and insisted Munshi Ghulam Rasool give you 16 rupees as shukrana. The whole serai heard of your amanah." }],
        note: "Returning a trust builds a name silver cannot buy.",
        ayah: "4:58",
      },
    ],
  },
  {
    id: "p_chacha_roof",
    art: "roof",
    title: "Chacha Iqbal's roof before the monsoon",
    text: "Dark monsoon clouds are gathering over Lahore. Chacha Iqbal's mud-and-beam roof needs fresh earth before tonight's downpour. You had planned an extra shift at the tandoor.",
    options: [
      {
        label: "\"Main aata hoon, Chacha.\" Climb up and help him plaster it.",
        past: "helped Chacha Iqbal seal his roof before the rain",
        coins: -6, name: 3, know: { farmer: 13 },
        later: [{ d: 2, coins: 18, know: { farmer: 5 }, text: "After the storm, Chacha Iqbal brought his bullocks and ploughed your plot in half an hour. \"Neighbours are arms and shoulders to each other,\" he smiled." }],
        note: "A lost shift returned as two bullocks and a lifelong friend.",
        ayah: "4:36",
      },
      {
        label: "\"Zaroor, right after noon!\" (Then stay at the tandoor.)",
        past: "promised Chacha Iqbal help and never showed up",
        coins: 8, name: -5, lie: 1,
        later: [{ d: 1, name: -3, know: { farmer: -16 }, text: "Chacha Iqbal waited alone on his ladder until the rain ruined his stored grain. He walks past your verandah in silence now." }],
        fix: { cost: 14, text: "You carried a sack of dry wheat to Chacha Iqbal's courtyard and spent the afternoon mending his roof beams." },
        note: "Why is a false 'yes' heavier than an honest 'no'?",
        hadith: 33,
      },
      {
        label: "Tell him plainly you must work at noon, and come at Asr.",
        past: "told Chacha Iqbal honestly when you could come",
        coins: 6, name: 2, know: { farmer: 4 },
        later: [{ d: 2, know: { farmer: 4 }, text: "Chacha Iqbal covered the grain with his nephew at noon, and at Asr you helped finish the parapet. \"Your word is straight,\" he told the lane." }],
        note: "Clear words keep brotherhood intact.",
      },
    ],
  },
  {
    id: "p_sood",
    art: "lender",
    title: "Sardar Zafarullah's advance",
    text: "Sardar Zafarullah sits on his velvet takht: \"Take 200 rupees today for a horse or seed. Pay me back 260 next week. Half the district takes my advance.\"",
    options: [
      {
        label: "Take the 200 rupees.",
        past: "took Sardar Zafarullah's loan with extra sood on top",
        coins: 200, name: -3,
        later: [{ d: 6, coins: -260, name: -2, know: { rival: 5 }, text: "Sardar Zafarullah's munshi collected 260 rupees at your door. Seven days of sweat vanished into his ledger." }],
        note: "Fast money with sood arrives smiling and leaves taking the furniture.",
        ayah: "2:275",
      },
      {
        label: "Decline politely: \"Allah's barakah in slow earnings is enough.\"",
        past: "refused Sardar Zafarullah's interest loan",
        coins: 0, name: 3, know: { rival: -3 },
        later: [{ d: 4, coins: 15, know: { baker: 5 }, text: "Ustad Fazal Din heard you refused Sardar Zafarullah's ledger. He gave you the Friday kulcha rush with extra pay." }],
        note: "A small purse that belongs to you beats a heavy purse with chains.",
      },
    ],
  },
  {
    id: "p_khooh_talk",
    art: "gossip",
    title: "Laughter at the brick khooh",
    text: "Around the Persian wheel at the khooh, people are mocking Sakina Bibi — how her boys wear patched kurtas and how she buys broken rice. Someone nudges you to join in.",
    options: [
      {
        label: "Smile and add a joke so you fit in.",
        past: "joined the mockery of Sakina Bibi at the well",
        coins: 0, name: -3, know: { midwife: 2 },
        later: [{ d: 3, name: -2, know: { widow: -16 }, text: "Sakina Bibi's eldest boy heard every word from behind the peepal tree. Haleema Bibi scolded the whole lane the next morning." }],
        fix: { cost: 12, text: "You apologised at Sakina Bibi's door and left fresh rotis and gur for her children." },
        note: "Words spoken lightly at a well echo inside a home for weeks.",
        ayah: "49:12",
      },
      {
        label: "Remind them she raises three orphans with dignity, and change the topic.",
        past: "defended Sakina Bibi's honour at the well",
        coins: 0, name: 4, know: { widow: 8, midwife: 4 },
        later: [{ d: 3, know: { widow: 6 }, text: "Haleema Bibi told the elders how you silenced the backbiting. Sakina Bibi prays for your household after Fajr." }],
        note: "Defending someone absent is one of the truest tests of character.",
        ayah: "49:12",
      },
    ],
  },
  {
    id: "p_eid_jutti",
    art: "jar",
    title: "Three pairs of juttis",
    text: "Winter mornings are frosty on the brick lanes, and Sakina Bibi's three children walk barefoot to the maktab. The mochi asks 30 rupees for three warm leather juttis.",
    options: [
      {
        label: "Pay the mochi secretly and ask him not to name you.",
        past: "paid secretly for the orphans' winter juttis",
        coins: -30, name: 2, know: { widow: 8 },
        later: [{ d: 4, coins: 38, text: "An unexpected buyer from Multan bought all your sarson seed above market rate. Quiet barakah filled your storeroom." }],
        note: "When the left hand doesn't boast of the right hand's gift.",
        hadith: 1,
      },
      {
        label: "Buy the juttis and mention it at the serai bench.",
        past: "bought the juttis and told people at the serai",
        coins: -30, name: 4, know: { widow: 4, khanci: 3 },
        note: "The children's feet are warm — whose praise was your heart seeking?",
        hadith: 1,
      },
      {
        label: "Hold onto your rupees for your own house.",
        past: "saved your rupees for your own plans",
        coins: 0, name: 0,
        note: "Looking after your own roof is permitted; generosity is a step higher.",
        ayah: "2:263",
      },
    ],
  },
  {
    id: "p_tandoor_flour",
    art: "bakery",
    title: "Old flour at the tandoor",
    text: "Ustad Fazal Din finds a sack of slightly sour flour at the back. \"Mix it half-and-half into the evening naans — with sesame on top, travellers won't notice. Half the profit is yours.\"",
    options: [
      {
        label: "Mix it in for the evening rush.",
        past: "mixed sour flour into the evening naans",
        coins: 15, name: -4, lie: 1, know: { baker: 4 },
        later: [{ d: 2, name: -3, know: { midwife: -8 }, text: "Haleema Bibi tasted the sour naan at supper and warned half the mohalla. Evening sales dropped all week." }],
        fix: { cost: 16, text: "You baked fresh pure-wheat naans for the families on the lane at your own expense." },
        note: "Sesame hides sour dough from eyes, not from taste or truth.",
        hadith: 2079,
      },
      {
        label: "\"Let's bake the fresh sack for people, and sell the old sack cheap as cattle feed.\"",
        past: "kept the tandoor bread pure and sold old flour honestly as feed",
        coins: 5, name: 3, know: { baker: -1 },
        later: [{ d: 3, coins: 14, know: { baker: 9 }, text: "Tonga drivers bought the feed sack right away, and travellers line up at Fazal Din's tandoor for the sweetest naan in Lahore." }],
        note: "Honest craft builds the longest queue in the bazaar.",
      },
    ],
  },
  {
    id: "p_mela_mare",
    art: "caravan",
    title: "The limping mare at the horse mela",
    text: "Malik Sher Khan rubbed oil on an old mare's stiff knee. \"Tell the villager from Kasur she only stepped on a pebble this morning. Thirty rupees dasturi for you.\"",
    options: [
      {
        label: "Back up Malik Sher Khan's story for the 30 rupees.",
        past: "helped pass off a stiff-kneed mare as sound",
        coins: 30, name: -5, lie: 1, know: { horse: 6 },
        later: [{ d: 3, name: -5, know: { smith: -12 }, text: "The mare buckled pulling a tonga outside the gate. The buyer was Ustad Bashir Lohar's brother-in-law. The forge remembers." }],
        fix: { cost: 34, text: "You walked to Ustad Bashir's forge, confessed your part, and returned the 30 rupees plus shoeing money for the buyer." },
        note: "A commission earned by hiding a fault burns the pocket it enters.",
        hadith: 2079,
      },
      {
        label: "Refuse: \"Point out her knee and price her fairly as a light pack horse.\"",
        past: "insisted on disclosing the mare's stiff knee",
        coins: 0, name: 4, know: { horse: -3, smith: 6 },
        later: [{ d: 4, coins: 12, know: { horse: 9 }, text: "A potter bought the mare cheap for light clay baskets and sent two cousins to Malik Sher Khan for tonga horses. Malik handed you 12 rupees grinning." }],
        note: "Disclosing a flaw brings barakah to both buyer and seller.",
      },
    ],
  },
  {
    id: "p_wat_boundary",
    art: "fence",
    title: "The mud wat between the fields",
    text: "Heavy canal water softened the earthen wat ridge between your plot and Chacha Iqbal's mustard field while he is visiting Gujranwala. Shovelling it one foot over gives you a rich extra furrow.",
    options: [
      {
        label: "Shift the ridge a foot while the mud is soft.",
        past: "shifted the field ridge into Chacha Iqbal's land",
        coins: 12, name: -6, lie: 1,
        later: [
          { d: 5, p: 0.72, name: -6, know: { farmer: -20 }, text: "Chacha Iqbal measured from the old mulberry stump when he returned. Every farmer along the khal saw where the ridge had moved." },
          { d: 5, else: true, name: -2, text: "Nobody measured the ridge, yet every time you water that furrow your chest feels tight." },
        ],
        fix: { cost: 15, text: "You dug the wat ridge back to the mulberry line, told Chacha Iqbal, and gave him the mustard from that row." },
        note: "Taking even a hand-span of land unjustly is a heavy collar.",
        ayah: "83:1",
      },
      {
        label: "Pack the ridge firm and straight on its true mark.",
        past: "packed the boundary ridge firmly on its true line",
        coins: 0, name: 3, know: { farmer: 5 },
        note: "Integrity is keeping the line straight when the neighbour is away.",
      },
    ],
  },
  {
    id: "p_chungi",
    art: "caravan",
    title: "Shawls past the octroi chungi",
    text: "A trader at the serai offers 60 rupees if you drive two bundles of Kashmiri shawls through the orchard lane after Isha, bypassing the town chungi (toll post).",
    options: [
      {
        label: "Drive the tonga through the orchard lane at night.",
        past: "drove untaxed bundles past the town chungi at night",
        coins: 60, name: -5, lie: 1,
        later: [
          { d: 3, p: 0.52, coins: -92, name: -8, text: "Watchmen stopped the tonga by the canal bridge. The fine wiped out your 60 rupees and more, and word reached the Bari Haveli." },
          { d: 3, else: true, name: -3, know: { khanci: -9 }, text: "You slipped through, but Munshi Ghulam Rasool learned of it and stopped trusting you with official mail bags." },
        ],
        fix: { cost: 64, text: "You paid the unpaid octroi dues at the chungi post and vowed only to haul clean cargo." },
        note: "Shortcuts in the dark rarely lead where they promise.",
        ayah: "4:58",
      },
      {
        label: "Refuse: \"My cart goes through the main gate in daylight.\"",
        past: "refused to smuggle bundles past the chungi",
        coins: 0, name: 3, know: { khanci: 6 },
        later: [{ d: 4, coins: 24, know: { khanci: 7 }, text: "Munshi Ghulam Rasool recommended you to carry a magistrate's trunks from the serai — clean daylight work at generous pay." }],
        note: "Daylight work lets a driver sleep soundly.",
      },
    ],
  },
  {
    id: "p_panchayat_witness",
    art: "hall",
    title: "Witness before the elders",
    text: "Two shopkeepers argued over a torn bolt of silk in Anarkali Bazaar. Sheikh Kareem Bakhsh, who hires you, whispers: \"Tell the elders you saw the dyer tear it first.\" You arrived only after it tore.",
    options: [
      {
        label: "Say what Sheikh Kareem Bakhsh wants — he gives you work.",
        past: "testified to something you hadn't witnessed in the bazaar",
        coins: 12, name: -7, lie: 1, know: { cloth: 9 },
        later: [{ d: 3, name: -6, know: { imam: -9, cloth: -6 }, text: "An apprentice produced the bolt's workshop tag showing an old tear. Your words collapsed before Maulana Abdul Hakeem, and Kareem Bakhsh looked away." }],
        fix: { cost: 18, text: "You went before Maulana Abdul Hakeem and the dyer, admitted you hadn't seen the tear happen, and paid toward the damaged cloth." },
        note: "Standing firm as a witness for Allah, even when an employer leans on you.",
        ayah: "4:135",
      },
      {
        label: "State only what you actually saw when you walked up.",
        past: "spoke only what you truly witnessed before the elders",
        coins: 0, name: 5, know: { cloth: -6, imam: 6 },
        later: [{ d: 4, know: { cloth: 7 }, text: "Sheikh Kareem Bakhsh cooled down after three days: \"A helper who won't lie for me won't steal from me either. Come run the counter tomorrow.\"" }],
        note: "Truth stings for an hour and earns trust for years.",
        ayah: "4:135",
      },
    ],
  },
  {
    id: "p_hail_debt",
    art: "field",
    title: "Seed debt after a hailstorm",
    text: "A young tenant farmer owes you 20 rupees from autumn seed. Unseasonal hail flattened half his sarson crop. With lowered eyes, he asks until next harvest.",
    options: [
      {
        label: "Demand the 20 rupees today — a deal is a deal.",
        past: "pressed a hail-struck farmer for immediate payment",
        coins: 20, name: -2, know: { farmer: -5 },
        note: "Collecting your due is legal; granting ease in hardship is beloved.",
        ayah: "2:280",
      },
      {
        label: "Give him until the wheat harvest with no extra charge.",
        past: "granted time to a farmer after the hailstorm",
        coins: 0, name: 3, know: { farmer: 6 },
        later: [{ d: 5, coins: 28, text: "At harvest the young farmer repaid every rupee and insisted on leaving a basket of golden gur from his uncle's press." }],
        ayah: "2:280",
      },
    ],
  },
  {
    id: "p_maktab_verandah",
    art: "school",
    title: "Mats and roof for the maktab",
    text: "Hafiz Noor Muhammad asks the mohalla for help: the maktab verandah roof leaks over the children's reed mats, and there are no funds.",
    options: [
      {
        label: "Spend your afternoon weaving reed mats and laying tiles.",
        past: "spent an afternoon repairing the maktab verandah",
        coins: -10, name: 4, know: { teacher: 13 },
        note: "Every letter recited under a dry roof carries quiet reward.",
        hadith: 13,
      },
      {
        label: "Contribute 12 rupees for new mats.",
        past: "donated rupees for the maktab mats",
        coins: -12, name: 2, know: { teacher: 6 },
        note: "Some give sweat, some give silver — both shade the children.",
      },
      {
        label: "Pass this time — you're saving every rupee.",
        past: "passed on helping with the maktab repair",
        coins: 0, name: -1, know: { teacher: -3 },
        note: "A town's future sits cross-legged on those reed mats.",
      },
    ],
  },
  {
    id: "p_goat_sarson",
    art: "oldman",
    title: "A goat in your mustard shoots",
    text: "Chacha Iqbal's spotted goat slipped its tether and nibbled a corner of your tender sarson shoots.",
    options: [
      {
        label: "Shout across the chowk and make him pay 10 rupees in front of everyone.",
        past: "shamed Chacha Iqbal in public over his goat",
        coins: 10, name: -2, know: { farmer: -9 },
        note: "You got ten rupees and lost the warmth across the hedge.",
      },
      {
        label: "Lead the goat gently back to his courtyard and forgive the shoots.",
        past: "led Chacha Iqbal's goat home quietly and forgave the damage",
        coins: 0, name: 3, know: { farmer: 7 },
        later: [{ d: 2, coins: 13, text: "Chacha Iqbal mended his tether and left a jug of fresh lassi and prime cotton seed on your doorstep." }],
        note: "Gentleness turns small mishaps into deeper kinship.",
        ayah: "4:36",
      },
    ],
  },
  {
    id: "p_warabandi",
    art: "storm",
    title: "Night turn on the water khal",
    text: "Hot dry winds blow across the plains. Canal water runs by strict warabandi turns — thirty minutes per plot. At midnight nobody is watching the wooden spade-gate, and your cotton wants another ten minutes.",
    options: [
      {
        label: "Hold the gate open ten extra minutes in the dark.",
        past: "took extra canal water during another neighbour's night turn",
        coins: 15, name: -5, lie: 1,
        later: [{ d: 2, name: -5, know: { widow: -8, farmer: -7 }, text: "Sakina Bibi's vegetable bed at the tail of the khal ran dry before her turn ended. Wet mud marks around your gate told the whole lane why." }],
        fix: { cost: 16, text: "You gave up half of your next water turn to fill Sakina Bibi's bed first and apologised to the lane." },
        note: "In Punjab, water shared fairly is life; water stolen dries hearts.",
        hadith: 13,
      },
      {
        label: "Close your gate on the exact minute so the tail-end plot gets full flow.",
        past: "closed the irrigation gate right on time",
        coins: 0, name: 4, know: { farmer: 4 },
        later: [{ d: 3, coins: 12, text: "Cool rain followed two days later, and the canal mirab praised your honesty before the whole biradari." }],
        note: "Fairness when alone at midnight is true taqwa.",
        hadith: 6011,
      },
    ],
  },
  {
    id: "p_musafir",
    art: "house",
    title: "A weary musafir after Isha",
    text: "Fog rolls off the fields after Isha. A traveller from Peshawar knocks: the serai gate is bolted, and he shivers in a thin shawl. Sharing your dal and charpai leaves little for breakfast.",
    options: [
      {
        label: "Welcome him in with hot dal, roti and a quilt.",
        past: "sheltered and fed a shivering traveller after Isha",
        coins: -8, name: 3, know: { khanci: 4 },
        later: [{ d: 3, coins: 42, text: "The musafir was a dried-fruit trader heading to Delhi. A crate of almonds and 42 rupees arrived for you at Munshi Ghulam Rasool's serai." }],
        note: "A guest enters with his own rizq and leaves behind forgiveness.",
        hadith: 6018,
      },
      {
        label: "Walk him to the masjid hujra where the caretaker keeps spare quilts.",
        past: "guided the traveller safely to the masjid caretaker",
        coins: 0, name: 1, know: { imam: 2 },
        note: "Guiding someone to safety is good; opening your own hearth is unforgettable.",
      },
    ],
  },
];

export const PUNJAB_CAMPAIGN = {
  id: "p_campaign",
  art: "village",
  title: "The night before the biradari vote",
  text: "Tomorrow the elders and households gather at the Bari Haveli to choose the new Chaudhry. Your cousin whispers: \"Send ten households 10 rupees each tonight as 'sweet money'. Sardar Zafarullah is sending trays already.\"",
  big: true,
  options: [
    {
      label: "Send the 100 rupees to lock in those ten households.",
      past: "sent money to households on the eve of the vote",
      coins: -100, name: -8, lie: 2,
      fix: { cost: 30, text: "You visited the households before dawn and asked them to vote freely by conscience, not because of any gift." },
      note: "Authority bought with silver is sold again the next week.",
      ayah: "2:188",
    },
    {
      label: "Walk lane by lane after Maghrib, greeting elders and listening.",
      past: "walked every lane listening to neighbours before the vote",
      coins: 0, name: 2, campaign: 1,
      note: "A leader who listens before winning is trusted after winning.",
    },
    {
      label: "Promise every household free canal water and zero dues forever.",
      past: "made grand promises you knew couldn't be kept",
      coins: 0, name: -3, lie: 1,
      note: "Sweet promises that break tomorrow sour a whole town.",
      hadith: 33,
    },
  ],
};

export const PUNJAB_GOOD = [
  "A Lahore hakim bought your whole basket of fresh sarson greens without bargaining.",
  "Ustad Fazal Din needed extra hands for a wedding order of kulchas and paid generously.",
  "Someone left a pot of desi ghee and seed by your door: \"For the neighbour who stands by us.\"",
  "Cotton prices jumped at the mandi as riverboats loaded for Multan.",
  "Haleema Bibi sent hot yakhni soup when she heard you worked through the chill.",
];

export const PUNJAB_BAD = [
  "A wooden spoke cracked on a cart wheel in the mud; the carpenter's mend cost you.",
  "Weevils got into a corner of your grain bin.",
  "Your coin pouch tore crossing the canal plank and a few rupees sank.",
  "Dust fever kept you resting indoors; herbs from Haleema Bibi cost a few rupees.",
];

export const storyFor = (setting) => (setting === "punjab" ? PUNJAB_STORY : OTTOMAN_STORY);
export const campaignFor = (setting) => (setting === "punjab" ? PUNJAB_CAMPAIGN : OTTOMAN_CAMPAIGN);
export const goodDaysFor = (setting) => (setting === "punjab" ? PUNJAB_GOOD : OTTOMAN_GOOD);
export const badDaysFor = (setting) => (setting === "punjab" ? PUNJAB_BAD : OTTOMAN_BAD);

const ALL_CHOICES = [...OTTOMAN_STORY, OTTOMAN_CAMPAIGN, ...PUNJAB_STORY, PUNJAB_CAMPAIGN];
export const STORY = OTTOMAN_STORY;
export const CAMPAIGN = OTTOMAN_CAMPAIGN;
export const findChoice = (id) => ALL_CHOICES.find((c) => c.id === id) || null;
