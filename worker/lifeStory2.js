// My Life, chapters 2 to 4, the second Big Decision of each chapter (used by
// later generations), and the season choices. SERVER ONLY, same rules as
// worker/lifeStory.js.

// A Big Decision for chapter 1 in later generations.
export const BIG_1B = {
  id: "festival",
  art: "field",
  big: true,
  title: "The night festival",
  text: "A man from the city wants to rent your empty field for a week-long night festival, with wine stalls and gambling tents. He'll pay 350 coins up front. The masjid also asks for the field, for the children's Quran competition. They can pay 40.",
  options: [
    {
      label: "Rent it to the festival. 350 coins for one week.",
      past: "rented your field to the night festival",
      coins: 350, heart: -20, rep: -4,
      later: [
        { d: 4, coins: -150, rep: -12, flag: "closed", text: "Fights broke out at the festival and the field was wrecked. The elders made you pay for the damage, and buyers stayed away from your stall." },
        { d: 8, pop: -2, text: "Two families moved away. \"Not the place we want to raise our children,\" they said." },
      ],
      fix: { cost: 120, text: "You gave the festival money to repair the village and apologised to the elders." },
      note: "350 coins for a week. What did the village pay for it?",
      ayah: "5:90",
    },
    {
      label: "Give it to the masjid's Quran competition.",
      past: "gave your field to the children's Quran competition",
      coins: 40, heart: 15, rep: 8,
      later: [
        { d: 3, pop: 2, rep: 3, text: "Families came from three villages to watch their children recite. Two of them stayed." },
        { d: 7, flag: "school", text: "The parents remember your field. They buy from you whenever they pass." },
      ],
      note: "Small money, a field full of children reciting.",
      hadith: 6094,
    },
  ],
};

export const CH2 = {
  small: [
    {
      id: "stale", art: "bakery", title: "Yesterday's bread",
      text: "Ten loaves are left from yesterday. They look fine. A customer asks, \"Is it fresh?\"",
      options: [
        { label: "\"Baked this morning!\" It looks fresh anyway.", past: "sold yesterday's bread as fresh", coins: 20, heart: -10, rep: -1,
          later: [{ d: 3, coins: -26, rep: -5, text: "A mother noticed the stale bread and told the whole street. Your morning queue got shorter." }],
          fix: { cost: 18, text: "You gave that customer free fresh bread for a week and told her the truth." }, note: "It looked fresh. Was it?", hadith: 2079 },
        { label: "\"It's yesterday's. Half price.\"", past: "sold yesterday's bread at half price, honestly", coins: 6, heart: 7, rep: 3,
          later: [{ d: 4, coins: 28, rep: 2, text: "Poor families now come every evening for your half-price bread. Their neighbours come in the morning." }], note: "Less money, but a new kind of customer.", ayah: "9:119" },
      ],
    },
    {
      id: "recipe", art: "bakery", title: "The master's recipe",
      text: "A rival baker whispers: \"Tell me your master's secret recipe and I'll give you 45 coins. He'll never know.\"",
      options: [
        { label: "Sell it. 45 coins and nobody will know.", past: "sold your master's recipe", coins: 45, heart: -12, rep: -1,
          later: [{ d: 4, coins: -40, rep: -5, text: "The rival's bread suddenly tasted just like your master's. Your master worked it out, and cut your share." }],
          fix: { cost: 30, text: "You told your master what you did and worked extra days without pay." }, note: "A secret you were trusted with.", ayah: "4:58" },
        { label: "Refuse. It isn't yours to sell.", past: "refused to sell your master's recipe", coins: 0, heart: 8, rep: 2,
          later: [{ d: 5, flag: "recipe", text: "Your master heard about the offer you refused. He taught you his other secret recipes. Your bread sells better now." }], note: "Trust is worth more than one offer.", ayah: "4:58" },
      ],
    },
    {
      id: "rumour", art: "market", title: "The rival's flour",
      text: "A new bakery opened across the street and your queue is shrinking. A friend says: \"Tell people his flour has weevils. They'll come back to you.\"",
      options: [
        { label: "Spread it. Just a little word here and there.", past: "spread a rumour about the new bakery", coins: 0, heart: -12,
          later: [{ d: 2, coins: 22, text: "Your queue came back. The new bakery's was empty." }, { d: 6, coins: -36, rep: -7, text: "The rumour was traced back to you. People now wonder what else you say about them." }],
          fix: { cost: 20, text: "You went to the new baker, said sorry, and told people the truth." }, note: "It worked for a few days.", ayah: "49:12" },
        { label: "Buy better flour and bake better bread.", past: "bought better flour to compete fairly", coins: -10, heart: 5, rep: 2,
          later: [{ d: 4, coins: 30, rep: 2, text: "People say your bread is the best in town. Even the new baker buys from you on Fridays." }], note: "You beat him by being better.", ayah: "5:2" },
      ],
    },
    {
      id: "jumuah", art: "market", title: "The busiest hour",
      text: "Friday at noon is the busiest hour of the week at the market. Everyone else is closing for Jumu'ah. \"Stay open,\" says your helper, \"you'll be the only baker selling!\"",
      options: [
        { label: "Stay open. Pray Dhuhr later instead.", past: "stayed open during Jumu'ah", coins: 28, heart: -14,
          later: [], fix: { cost: 10, text: "You closed every Friday after that, and gave that day's earnings to the masjid." }, note: "The busiest hour, or the best hour?", ayah: "62:9" },
        { label: "Close and go to the masjid.", past: "closed for Jumu'ah", coins: 0, heart: 10, rep: 2,
          later: [{ d: 1, coins: 30, text: "After Jumu'ah, half the masjid walked to your stall together. You sold out." }], note: "Leave trade when the call comes. Then go back to it.", ayah: "62:10" },
      ],
    },
    {
      id: "hire", art: "bakery", fair: true, title: "Who to hire",
      text: "You need a helper. Your cousin needs work, but he's slow. A skilled stranger asks for the same job.",
      options: [
        { label: "Hire your cousin. Family comes first.", past: "hired your cousin", coins: 0, heart: 3,
          later: [{ d: 3, coins: 10, rep: 2, text: "Your cousin is slow, but your aunt tells everyone how kind you are. A few more customers came." }], note: "Both were fair choices." },
        { label: "Hire the skilled stranger.", past: "hired the skilled stranger", coins: 0, heart: 0,
          later: [{ d: 3, coins: 16, text: "The stranger is fast. You baked more and sold more." }], note: "Both were fair choices." },
      ],
    },
    {
      id: "goldcoin", art: "market", title: "Gold or silver?",
      text: "An old man pays for his bread and hurries off. He gave you a gold coin, thinking it was silver. That's 30 coins extra.",
      options: [
        { label: "Keep it. He gave it to you himself.", past: "kept the old man's gold coin", coins: 30, heart: -12,
          later: [{ d: 5, p: 0.5, coins: -20, rep: -4, text: "The old man's son came asking about a gold coin. Others saw you take it. You gave it back, red-faced." }, { d: 5, else: true, rep: 0, text: "The old man never came back for his coin. Nobody ever knew." }],
          fix: { cost: 32, text: "You found the old man and gave him his gold coin back." }, note: "He gave it by mistake. Did that make it yours?", ayah: "4:58" },
        { label: "Run after him and give it back.", past: "ran after the old man with his gold coin", coins: 0, heart: 10, rep: 3,
          later: [{ d: 4, coins: 34, rep: 2, text: "The old man was a retired judge. He tells everyone at the masjid about the honest baker." }], note: "You ran. He remembered.", ayah: "4:58" },
      ],
    },
    {
      id: "smaller", art: "bakery", title: "Smaller loaves",
      text: "Flour is expensive this month. You could make each loaf a little smaller and keep the price. Nobody measures bread.",
      options: [
        { label: "Make them a bit smaller. Nobody will notice.", past: "made your loaves smaller at the same price", coins: 26, heart: -10, rep: -1,
          later: [{ d: 4, coins: -30, rep: -5, text: "A customer put your loaf next to the old one. \"Smaller!\" The whole queue heard." }],
          fix: { cost: 20, text: "You went back to full-size loaves and gave a free loaf to every regular." }, note: "Nobody measures. Somebody always notices.", ayah: "83:1" },
        { label: "Raise the price a little, and say why.", past: "raised the price honestly", coins: 10, heart: 5, rep: 1,
          later: [{ d: 4, coins: 18, rep: 2, text: "Customers grumbled for a day, then thanked you for telling them straight." }], note: "Telling people the truth costs less than you think.", ayah: "83:3" },
      ],
    },
    {
      id: "rude", art: "market", title: "The rude customer",
      text: "A customer shouts that your bread is terrible, in front of everyone. You could make the crowd laugh at him with one sharp joke.",
      options: [
        { label: "Make the crowd laugh at him.", past: "made the crowd laugh at the rude customer", coins: 0, heart: -8,
          later: [{ d: 2, coins: 10, text: "The crowd enjoyed the show and bought extra bread." }, { d: 6, coins: -26, rep: -3, text: "The rude customer was the cook for the governor's house. He took the governor's order elsewhere." }],
          fix: { cost: 12, text: "You found him, apologised and gave him your best bread." }, note: "The crowd laughed. Did you win?", ayah: "49:11" },
        { label: "Answer gently and offer him another loaf.", past: "answered the rude customer gently", coins: -2, heart: 7, rep: 2,
          later: [{ d: 5, coins: 40, rep: 2, text: "The rude customer came back, embarrassed. He ordered all the bread for his daughter's wedding." }], note: "A soft answer turns anger away.", ayah: "41:34" },
      ],
    },
    {
      id: "boy", art: "bakery", fair: true, title: "The hungry boy",
      text: "A thin boy looks at your bread every morning. You could give him a loaf each day, or give a whole sack of flour to the masjid kitchen once.",
      options: [
        { label: "A loaf for the boy, every morning.", past: "gave the hungry boy bread every day", coins: -6, heart: 6,
          later: [{ d: 6, coins: 20, text: "The boy started sweeping your stall each morning without being asked. Your stall has never looked so clean." }], note: "Two good ways to give." },
        { label: "A sack of flour for the masjid kitchen.", past: "gave flour to the masjid kitchen", coins: -6, heart: 6, rep: 2,
          later: [{ d: 6, coins: 20, text: "The imam thanked you after Jumu'ah. Many people heard and came to your stall." }], note: "Two good ways to give." },
      ],
    },
    {
      id: "spot", art: "market", title: "The spot by the gate",
      text: "The best stall spot, by the market gate, is free. The inspector hints that a \"small gift\" of 20 coins would get it for you today. Others are waiting their turn.",
      options: [
        { label: "Give him the \"gift\". Everyone does it.", past: "paid the inspector for the gate spot", coins: -20, heart: -12,
          later: [{ d: 2, coins: 34, text: "The spot by the gate is amazing. Everyone passes your stall." }, { d: 7, coins: -45, rep: -6, text: "The inspector was caught taking gifts. Everyone who paid him lost their spot and was fined." }],
          fix: { cost: 15, text: "You told the market elder about the gift and gave up the spot." }, note: "A gift that buys someone else's turn.", ayah: "2:188" },
        { label: "Wait your turn.", past: "waited your turn for a stall spot", coins: 0, heart: 6, rep: 1,
          later: [{ d: 6, coins: 18, rep: 2, text: "A good spot came free, fairly. The other stall-holders trust you." }], note: "Waiting cost you a few days. It cost you nothing else.", ayah: "2:188" },
      ],
    },
  ],
  bigs: [
    {
      id: "bills", art: "bakery", big: true, title: "The rich man's order",
      text: "A rich trader orders 400 coins of sweets for a feast. There's one condition: write the bill for 900, so he can charge his partners more. \"They're rich, they won't miss it.\" On the same day, the orphanage asks for bread every month. It pays 70.",
      options: [
        { label: "Write the 900 bill. 400 coins for you.", past: "wrote the rich trader a false bill", coins: 400, heart: -20, rep: -3,
          later: [{ d: 5, coins: -210, rep: -14, flag: "closed", text: "His partners found the false bills. Your name was on every one. The judge fined you and closed your stall." }, { d: 9, pop: -2, text: "Shops stopped trusting your bills. Two families moved their trade away." }],
          fix: { cost: 140, text: "You went to the partners, confessed and paid back what you could." }, note: "Whose money was it?", ayah: "2:188" },
        { label: "Take the orphanage's bread order.", past: "chose the orphanage's bread over the false bill", coins: 70, heart: 15, rep: 8,
          later: [{ d: 4, pop: 2, rep: 4, text: "The orphanage's patron, a wealthy merchant, heard about you. He moved to your village." }, { d: 8, flag: "patron", text: "The patron became your biggest customer. Every shift pays more now." }],
          note: "Small and clean. Watch what it grows into.", ayah: "93:9" },
      ],
    },
    {
      id: "hoard", art: "market", big: true, title: "The dry year",
      text: "No rain this year. You could buy up all the flour in the market today and sell it at three times the price next month: 380 coins. Or keep selling bread at the normal price: 50.",
      options: [
        { label: "Buy all the flour. Sell later at triple.", past: "hoarded the flour in the dry year", coins: 380, heart: -20, rep: -4,
          later: [{ d: 5, coins: -190, rep: -15, flag: "closed", text: "People went hungry while your store was full. The elders forced you to sell at cost and closed your stall for a while." }, { d: 9, pop: -2, text: "Two families who went hungry that year left the village." }],
          fix: { cost: 130, text: "You opened your store and gave flour to every family that went short." }, note: "Whose hunger paid for it?", ayah: "59:7" },
        { label: "Keep selling at the normal price.", past: "kept your prices fair in the dry year", coins: 50, heart: 15, rep: 9,
          later: [{ d: 4, pop: 2, rep: 4, text: "Families from dry villages came to the baker who didn't raise his prices. Two stayed." }, { d: 8, flag: "patron", text: "When the rains came, every family bought from you first." }],
          note: "Fair in the hard year.", hadith: 6094 },
      ],
    },
  ],
};

export const CH3 = {
  small: [
    {
      id: "lame", art: "caravan", title: "The camel's leg",
      text: "You're selling a camel. It has a bad back leg that only shows on long trips. The buyer is ready to pay 60.",
      options: [
        { label: "Sell it and say nothing. He didn't ask.", past: "sold the lame camel without telling", coins: 60, heart: -12, rep: -2,
          later: [{ d: 4, coins: -60, rep: -6, text: "The camel went lame halfway to Damascus. The buyer told every merchant on the road." }],
          fix: { cost: 40, text: "You found the buyer and paid him for the camel's leg." }, note: "He didn't ask. Did that make it fair?", hadith: 2079 },
        { label: "Tell him about the leg. Sell it for less.", past: "told the buyer about the camel's leg", coins: 25, heart: 8, rep: 3,
          later: [{ d: 4, coins: 44, rep: 3, text: "The buyer told everyone: \"He told me the camel's faults himself.\" Three merchants asked to trade with you." }], note: "He bought less of a camel, and more of you.", hadith: 2079 },
      ],
    },
    {
      id: "ledger", art: "lender", title: "Your partner's mistake",
      text: "Your partner added up the accounts wrong. You'd get 40 coins more than your share. He'll never check.",
      options: [
        { label: "Say nothing. It was his mistake.", past: "kept your partner's adding mistake", coins: 40, heart: -12,
          later: [{ d: 6, coins: -30, rep: -4, text: "Your partner checked the books at the end of the season. He ended the partnership." }],
          fix: { cost: 42, text: "You showed your partner the mistake and gave back the 40 coins." }, note: "His mistake, your choice.", ayah: "4:29" },
        { label: "Show him the mistake.", past: "showed your partner his mistake", coins: 0, heart: 9, rep: 2,
          later: [{ d: 5, coins: 48, rep: 2, text: "Your partner offered you a bigger share of the next caravan. \"I trust your accounts more than mine.\"" }], note: "Trust grew out of 40 coins.", ayah: "4:29" },
      ],
    },
    {
      id: "deal", art: "caravan", fair: true, title: "The big buyer",
      text: "A big merchant offers you a steady deal if you sell only to him. Or you can keep selling to everyone, small and steady.",
      options: [
        { label: "Take the big merchant's deal.", past: "took the big merchant's deal", coins: 30, heart: 0,
          later: [{ d: 5, coins: 10, text: "The big merchant pays on time. Quiet, steady money." }], note: "Both were fair choices." },
        { label: "Keep selling to everyone.", past: "kept selling to everyone", coins: 0, heart: 0,
          later: [{ d: 5, coins: 38, text: "A busy week at the market: lots of small buyers." }], note: "Both were fair choices." },
      ],
    },
    {
      id: "promise", art: "market", title: "The old price",
      text: "You promised a widow spices at last month's price. Prices have doubled since. Selling them to the market instead would earn 30 more.",
      options: [
        { label: "Sell to the market. Prices changed.", past: "broke your promise to the widow", coins: 30, heart: -10, rep: -1,
          later: [{ d: 4, coins: -32, rep: -5, text: "The widow told her neighbours you broke your word. Promises at the market are your whole business." }],
          fix: { cost: 25, text: "You took the spices to the widow at the old price, with a gift." }, note: "A promise when prices are low is easy.", ayah: "17:34" },
        { label: "Keep your promise.", past: "kept your promise to the widow", coins: 0, heart: 9, rep: 3,
          later: [{ d: 5, coins: 40, rep: 2, text: "The widow's son is a ship's captain. He now carries your goods at half price." }], note: "Your word held when it cost you.", ayah: "17:34" },
      ],
    },
    {
      id: "cloth", art: "market", title: "\"Damascus\" cloth",
      text: "A supplier sells you cheap local cloth that looks just like fine Damascus cloth. Call it \"Damascus\" and it sells for twice as much.",
      options: [
        { label: "Call it Damascus cloth. It looks the same.", past: "sold local cloth as Damascus cloth", coins: 42, heart: -12, rep: -2,
          later: [{ d: 4, coins: -46, rep: -6, text: "A real cloth merchant from Damascus came through the market. He laughed at your \"Damascus\" cloth, loudly." }],
          fix: { cost: 30, text: "You told your buyers the truth and gave them back the difference." }, note: "It looked the same. It wasn't.", ayah: "83:1" },
        { label: "Sell it as good local cloth.", past: "sold the cloth as local cloth", coins: 14, heart: 6, rep: 2,
          later: [{ d: 5, coins: 26, rep: 2, text: "Local weavers heard you praise their cloth. They now sell only through you." }], note: "Honest names build honest trade.", hadith: 2079 },
      ],
    },
    {
      id: "zakat", art: "lender", title: "Zakat time",
      text: "Your savings have been above the nisab for a whole year. Zakat is due: 25 coins. Business is slow. \"Pay it next year,\" says your partner.",
      options: [
        { label: "Wait until next year. Business is slow.", past: "put off your zakat", coins: 0, heart: -14,
          later: [], fix: { cost: 30, text: "You paid your zakat, with a little extra for the delay." }, note: "It wasn't the coins that were slow.", ayah: "9:103" },
        { label: "Pay the 25 coins now.", past: "paid your zakat on time", coins: -25, heart: 12, rep: 2,
          later: [{ d: 5, coins: 36, text: "The families your zakat helped opened small shops. They buy their goods from you." }], note: "Zakat purifies. Then it grows.", ayah: "9:103" },
      ],
    },
    {
      id: "lost", art: "desert", title: "The lost caravan",
      text: "On the road, you meet a caravan that has lost its way. Guiding them to the well means a day's delay and spoiled fruit: 20 coins lost.",
      options: [
        { label: "Point the way and hurry on.", past: "pointed the lost caravan the way and hurried on", coins: 0, heart: 0,
          later: [{ d: 2, coins: 12, text: "You reached the market first and sold your fruit fresh." }], note: "Pointing the way is help too." },
        { label: "Guide them to the well yourself.", past: "guided the lost caravan to the well", coins: -20, heart: 6, rep: 3,
          later: [{ d: 5, coins: 50, rep: 3, text: "The lost caravan belonged to the governor's family. He sent you a letter of thanks, and an order." }], note: "A day lost, a friend found.", ayah: "2:195" },
      ],
    },
    {
      id: "guide", art: "desert", fair: true, title: "A guide or alone?",
      text: "The desert crossing. A guide costs 15 coins. Going alone is free, but riskier.",
      options: [
        { label: "Pay the guide.", past: "paid a guide for the crossing", coins: -15, heart: 0,
          later: [{ d: 2, coins: 6, text: "The guide knew a short cut. You arrived a day early." }], note: "Both were fair choices." },
        { label: "Go alone.", past: "crossed the desert alone", coins: 0, heart: 0,
          later: [{ d: 2, p: 0.6, coins: 0, text: "The crossing went well. You saved the guide's fee." }, { d: 2, else: true, coins: -25, text: "A sandstorm blew you off course. You lost some goods." }], note: "Both were fair choices." },
      ],
    },
    {
      id: "sunk", art: "port", title: "The sunken ship",
      text: "Your rival's ship sank and he died. His widow must sell his warehouse goods fast. She'd take a tenth of what they're worth: 70 coins profit for you.",
      options: [
        { label: "Buy at a tenth. She wants to sell.", past: "bought the widow's goods at a tenth of their worth", coins: 70, heart: -12, rep: -3,
          later: [{ d: 5, coins: -40, rep: -5, text: "The market heard how little you paid her. Merchants started bargaining extra hard with you." }],
          fix: { cost: 50, text: "You went back to the widow and paid her a fair price." }, note: "She agreed. Was it fair?", ayah: "4:29" },
        { label: "Pay her a fair price.", past: "paid the widow a fair price", coins: 12, heart: 9, rep: 4,
          later: [{ d: 6, coins: 40, rep: 2, text: "The widow's brothers are merchants in Basra. They now trade only with you." }], note: "A fair price when nobody made you.", ayah: "4:29" },
      ],
    },
    {
      id: "judge", art: "hall", title: "The judge's gift",
      text: "A dispute about a shipment goes to the judge. A \"gift\" of 20 coins and you'll surely win the 80. Without it, who knows.",
      options: [
        { label: "Send the judge a gift.", past: "sent the judge a gift", coins: -20, heart: -14,
          later: [{ d: 2, coins: 80, text: "You won the case. The full 80 coins." }, { d: 7, coins: -100, rep: -7, text: "The judge was removed for taking gifts. Every case he judged was reopened, yours too." }],
          fix: { cost: 40, text: "You told the new judge and gave back what you won unfairly." }, note: "It was called a gift.", ayah: "2:188" },
        { label: "Trust the case as it is.", past: "trusted your case without a gift", coins: 0, heart: 8, rep: 1,
          later: [{ d: 3, p: 0.6, coins: 70, text: "You won the case fairly." }, { d: 3, else: true, coins: 20, rep: 2, text: "The judge split the shipment. Not everything, but clean." }], note: "Win or lose, it was clean.", ayah: "2:188" },
      ],
    },
  ],
  bigs: [
    {
      id: "swords", art: "caravan", big: true, title: "The raiders' order",
      text: "A stranger wants 200 swords from your caravan, and pays 520 coins. Everyone knows he works for the raiders who attack villages. On the same day, a famine town asks for grain at a fair price. It pays 90.",
      options: [
        { label: "Sell him the swords. Business is business.", past: "sold swords to the raiders' man", coins: 520, heart: -22, rep: -3,
          later: [{ d: 5, coins: -240, rep: -15, flag: "closed", text: "The raiders struck a nearby village with swords from your caravan. The governor's men fined you and closed your trade for a while." }, { d: 9, pop: -3, text: "Families from the attacked village told everyone whose swords they were. Three families left." }],
          fix: { cost: 180, text: "You gave the sword money to rebuild the attacked village." }, note: "The biggest deal of your life. Who paid for it?", ayah: "5:2" },
        { label: "Send grain to the famine town.", past: "sent grain to the famine town", coins: 90, heart: 16, rep: 9,
          later: [{ d: 4, pop: 3, rep: 4, text: "Three families from the famine town moved to your village. They never forgot." }, { d: 8, flag: "governor", text: "The governor made you the town's grain merchant. Every shift pays more now." }],
          note: "You fed a town.", ayah: "5:32" },
      ],
    },
    {
      id: "copper", art: "hall", big: true, title: "The copper coins",
      text: "A coin-maker offers you a share in his workshop: coins that look like silver but are half copper. 480 coins this year. Or keep your small honest shop: 80.",
      options: [
        { label: "Take the share. Nobody can tell.", past: "joined the copper coin workshop", coins: 480, heart: -22, rep: -3,
          later: [{ d: 5, coins: -230, rep: -15, flag: "closed", text: "The copper showed through. The coins were traced to the workshop and to you. Heavy fine." }, { d: 9, pop: -3, text: "Three families lost their savings in fake coins, and left." }],
          fix: { cost: 170, text: "You paid back every family who lost money to the coins." }, note: "Silver on the outside.", ayah: "83:1" },
        { label: "Keep the honest shop.", past: "kept your honest shop", coins: 80, heart: 16, rep: 9,
          later: [{ d: 4, pop: 3, rep: 4, text: "When the fake coins were found, everyone wanted to trade with the honest shop. Three families moved closer." }, { d: 8, flag: "governor", text: "The governor trusts your scales. Every shift pays more now." }],
          note: "Real silver all the way through.", hadith: 6094 },
      ],
    },
  ],
};

// Chapter 4: you are now the one giving advice. Your apprentice Hamza asks
// you; what you advise is your choice (he follows it).
export const CH4 = {
  small: [
    {
      id: "madinah", art: "market", title: "\"From Madinah\"",
      text: "Hamza asks: \"Can I say my dates are from Madinah? They're not, but everyone says it and they sell for double.\"",
      options: [
        { label: "\"Say it. That's just how the market works.\"", past: "told Hamza to say his dates were from Madinah", coins: 20, heart: -10,
          later: [{ d: 4, coins: -26, rep: -5, text: "A pilgrim back from Madinah tasted Hamza's dates. \"Not from Madinah!\" Hamza said you told him to." }],
          fix: { cost: 18, text: "You told Hamza you were wrong, and helped him make it right with his buyers." }, note: "What did you teach him?", ayah: "9:119" },
        { label: "\"Sell them as what they are.\"", past: "told Hamza to sell his dates as they are", coins: 0, heart: 8, rep: 2,
          later: [{ d: 5, coins: 30, rep: 2, text: "Hamza's honest name grew fast. He sends his buyers to you as well." }], note: "You taught him by example.", hadith: 6094 },
      ],
    },
    {
      id: "hloan", art: "lender", title: "Hamza's loan",
      text: "Hamza wants to grow fast: \"The lender gives me 200 now, I pay back 260. Should I?\"",
      options: [
        { label: "\"Take it. You have to grow fast.\"", past: "told Hamza to take the lender's loan", coins: 0, heart: -10,
          later: [{ d: 6, coins: -30, rep: -3, text: "Hamza couldn't pay the lender back. You lent him 30 to cover it." }],
          fix: { cost: 30, text: "You helped Hamza pay back what he borrowed and found him a real partner." }, note: "Growing fast, or growing well?", ayah: "2:275" },
        { label: "\"Find a partner who shares the risk.\"", past: "told Hamza to find a partner", coins: 0, heart: 6,
          later: [{ d: 5, coins: 24, text: "Hamza found a partner. Their shop is doing well, and they buy from you." }], note: "Share the risk, share the profit.", ayah: "2:275" },
      ],
    },
    {
      id: "study", art: "school", fair: true, title: "Work or study?",
      text: "Hamza asks: \"Should I work every day, or study with the scholar in the mornings?\"",
      options: [
        { label: "\"Work. You learn by doing.\"", past: "told Hamza to keep working", coins: 10, heart: 0,
          later: [{ d: 3, coins: 10, text: "Hamza is quick at the stall now. He pays you back for the lessons with a share." }], note: "Both were fair advice." },
        { label: "\"Study in the mornings.\"", past: "told Hamza to study in the mornings", coins: 0, heart: 2,
          later: [{ d: 5, coins: 22, text: "Hamza learned the rules of trade from the scholar. He now helps you with your contracts." }], note: "Both were fair advice." },
      ],
    },
    {
      id: "pot", art: "market", title: "The broken pot",
      text: "Hamza broke a customer's pot by accident. \"Nobody saw. Should I just say nothing?\"",
      options: [
        { label: "\"Say nothing. It was an accident.\"", past: "told Hamza to say nothing about the pot", coins: 0, heart: -8,
          later: [{ d: 3, coins: -14, rep: -3, text: "The customer found the broken pot and asked around. Hamza's silence looked worse than the pot." }],
          fix: { cost: 10, text: "You went with Hamza to tell the customer and pay for a new pot." }, note: "An accident isn't a sin. Hiding it?", ayah: "4:135" },
        { label: "\"Tell him and pay for it.\"", past: "told Hamza to own up to the pot", coins: -5, heart: 6, rep: 2,
          later: [{ d: 4, coins: 18, text: "The customer was so surprised at Hamza's honesty that he became a regular." }], note: "Owning up costs a pot.", ayah: "9:119" },
      ],
    },
    {
      id: "father", art: "house", title: "Hamza and his father",
      text: "Hamza is angry: \"My father wants me home every evening. I'm grown up! Should I just ignore him?\"",
      options: [
        { label: "\"You're grown. Live your own life.\"", past: "told Hamza to ignore his father", coins: 0, heart: -10,
          later: [{ d: 4, coins: -18, rep: -4, text: "Hamza's father stopped buying from you. \"You turned my son against me.\"" }],
          fix: { cost: 10, text: "You visited Hamza's father with a gift and told Hamza to make peace." }, note: "Grown, and still his son.", ayah: "17:23" },
        { label: "\"Be gentle with him. Talk to him kindly.\"", past: "told Hamza to be gentle with his father", coins: 0, heart: 8, rep: 2,
          later: [{ d: 5, coins: 26, text: "Hamza and his father made peace. His father, a carpenter, built you new shelves for free." }], note: "Kindness to parents.", ayah: "17:23" },
      ],
    },
    {
      id: "sign", art: "market", title: "Copying the sign",
      text: "Hamza wants to paint his shop sign exactly like the famous spice shop's, so buyers mix them up.",
      options: [
        { label: "\"Clever! Their buyers will come to you.\"", past: "told Hamza to copy the famous sign", coins: 12, heart: -8,
          later: [{ d: 4, coins: -20, rep: -4, text: "The spice shop's owner took it to the market elder. Hamza had to repaint, and you were named too." }],
          fix: { cost: 12, text: "You paid for Hamza's new sign and apologised to the spice shop." }, note: "Whose name was he selling?", ayah: "4:29" },
        { label: "\"Make your own name.\"", past: "told Hamza to make his own name", coins: 0, heart: 5,
          later: [{ d: 5, coins: 20, text: "Hamza's own sign, with a little camel on it, became famous in the market." }], note: "His own name, his own way.", ayah: "5:2" },
      ],
    },
    {
      id: "where", art: "market", fair: true, title: "Old town or new road?",
      text: "Hamza can open his shop in the busy old town, or on the new caravan road where rent is cheap.",
      options: [
        { label: "\"The old town. Busy is good.\"", past: "sent Hamza to the old town", coins: 0, heart: 0,
          later: [{ d: 4, coins: 16, text: "The old town is busy. Hamza sells a lot, and you get your share." }], note: "Both were fair advice." },
        { label: "\"The new road. Cheap is good.\"", past: "sent Hamza to the new caravan road", coins: 0, heart: 0,
          later: [{ d: 4, p: 0.5, coins: 30, text: "The caravans love Hamza's new shop. Business is booming." }, { d: 4, else: true, coins: 4, text: "The new road is slow so far. Hamza is patient." }], note: "Both were fair advice." },
      ],
    },
    {
      id: "witness", art: "hall", title: "Just a signature",
      text: "Hamza's friend wants him to sign as a witness for a deal he never saw. \"It's just a signature, he'll owe me one.\"",
      options: [
        { label: "\"Sign it. Help your friend.\"", past: "told Hamza to sign as a witness for something he never saw", coins: 0, heart: -12,
          later: [{ d: 5, coins: -30, rep: -6, text: "The deal was a fraud. The judge asked Hamza what he saw. He saw nothing." }],
          fix: { cost: 20, text: "You went with Hamza to the judge and told the truth." }, note: "A witness of what?", ayah: "2:283" },
        { label: "\"Only witness what you saw.\"", past: "told Hamza to witness only what he saw", coins: 0, heart: 9, rep: 2,
          later: [{ d: 5, coins: 24, rep: 2, text: "The market elders now ask Hamza, and you, to witness their contracts." }], note: "A witness is a trust.", ayah: "2:283" },
      ],
    },
    {
      id: "allgive", art: "masjid", title: "Give everything?",
      text: "Hamza is moved by a talk at the masjid: \"I want to give away ALL my savings today, even what my family needs. Allah will provide!\"",
      options: [
        { label: "\"Yes! Give it all. That's real faith.\"", past: "told Hamza to give away everything, even his family's share", coins: 0, heart: -6,
          later: [{ d: 3, coins: -20, text: "Hamza's family had nothing for the month. You paid for their food." }],
          fix: { cost: 12, text: "You helped Hamza's family through the month and explained the middle way." }, note: "It sounded like faith. Was it wise?", ayah: "17:29" },
        { label: "\"Give a good part, and keep what your family needs.\"", past: "told Hamza to give, but keep his family's share", coins: 0, heart: 8,
          later: [{ d: 4, coins: 16, text: "Hamza now gives a little every week. His family is fine, and the masjid fund grows." }], note: "The middle way.", ayah: "17:29" },
      ],
    },
    {
      id: "quickpray", art: "masjid", title: "The queue at prayer time",
      text: "Hamza's queue is long when the adhan is called. \"Can I just pray quickly later, after the customers?\"",
      options: [
        { label: "\"Serve them first. Pray when it's quiet.\"", past: "told Hamza to serve customers through the prayer time", coins: 14, heart: -12,
          later: [], fix: { cost: 10, text: "You told Hamza you were wrong, and closed your own shop at every adhan." }, note: "Which comes first?", ayah: "24:37" },
        { label: "\"Close the shop and pray. They'll wait.\"", past: "told Hamza to close for the prayer", coins: 0, heart: 10, rep: 2,
          later: [{ d: 3, coins: 22, text: "Customers waited outside Hamza's shop, and many prayed with him. Now they come back every day." }], note: "Trade that doesn't distract from remembering Allah.", ayah: "24:37" },
      ],
    },
  ],
  bigs: [
    {
      id: "inn", art: "hall", big: true, title: "The council vote",
      text: "You sit on the village council now. A rich investor wants to build an inn on the caravan road that serves wine and has a gambling hall: 600 coins to you, and big taxes for the village. The other plan is a free guesthouse for travellers. You get 0, but your vote decides.",
      options: [
        { label: "Vote for the investor's inn. 600 coins.", past: "voted for the inn with wine and gambling", coins: 600, heart: -22, rep: -4,
          later: [{ d: 5, coins: -260, rep: -15, flag: "closed", text: "Fights, debts and thefts started around the inn. The village blamed the councillor who brought it. Your trade suffered." }, { d: 9, pop: -3, text: "Three families with young children moved away from the noise." }],
          fix: { cost: 200, text: "You stood up at the council, admitted you were wrong and paid to turn the inn into a guesthouse." }, note: "The biggest number again.", ayah: "5:90" },
        { label: "Vote for the free guesthouse.", past: "voted for the free guesthouse", coins: 0, heart: 18, rep: 10,
          later: [{ d: 4, pop: 4, rep: 4, text: "Travellers spread the name of the village with the free guesthouse. Four families moved in." }, { d: 8, flag: "guesthouse", text: "Caravans stop in your village now. Every shift pays more." }],
          note: "Generosity to the traveller.", hadith: 6094 },
      ],
    },
    {
      id: "seat", art: "school", big: true, title: "The last seat",
      text: "The madrasa has one place left. A rich man offers you 550 coins to give it to his lazy son, ahead of a poor orphan who passed the test.",
      options: [
        { label: "Give the seat to the rich man's son.", past: "sold the madrasa seat to the rich man's son", coins: 550, heart: -22, rep: -4,
          later: [{ d: 5, coins: -240, rep: -15, flag: "closed", text: "The orphan's teacher told the judge. You had to pay back everything, and the madrasa lost its good name." }, { d: 9, pop: -3, text: "Families stopped sending their children from other villages." }],
          fix: { cost: 180, text: "You gave the seat back to the orphan and paid his fees yourself." }, note: "Who earned the seat?", ayah: "4:58" },
        { label: "Give it to the orphan who passed.", past: "gave the madrasa seat to the orphan", coins: 0, heart: 18, rep: 10,
          later: [{ d: 4, pop: 4, rep: 4, text: "Word spread: \"At that madrasa, only merit counts.\" Four families moved in." }, { d: 8, flag: "guesthouse", text: "Students from far away come to the village. Every shift pays more." }],
          note: "Give trusts to whom they are due.", ayah: "4:58" },
      ],
    },
  ],
};

// Once per season per Hijri year, before the day's normal choice.
export const SEASONAL = {
  ramadan: {
    id: "iftar", art: "market", season: true, title: "Iftar at the stall",
    text: "It's Ramadan. Fasting travellers stop at your stall just before Maghrib, hungry. You could sell iftar food at double the price, or give dates and water for free.",
    options: [
      { label: "Double price. They'll pay anything at iftar.", past: "sold iftar at double price in Ramadan", coins: 40, heart: -12,
        later: [{ d: 3, coins: -20, rep: -4, text: "Travellers talked about the stall that doubled its price at iftar." }],
        fix: { cost: 30, text: "You gave free iftar for the rest of Ramadan." }, note: "Who were they?", ayah: "2:183" },
      { label: "Free dates and water for every fasting traveller.", past: "gave free iftar to travellers in Ramadan", coins: -12, heart: 12, rep: 4,
        later: [{ d: 4, coins: 45, rep: 2, text: "A traveller you fed came back after Eid with a huge order, and a story about your stall." }], note: "Feeding others, for the sake of Allah.", ayah: "76:8" },
    ],
  },
  eid: {
    id: "eidgift", art: "village", season: true, fair: true, title: "Eid money",
    text: "Eid Mubarak! You have 20 coins put aside. New clothes for the neighbours' children, or a new awning for your stall?",
    options: [
      { label: "Clothes for the neighbours' children.", past: "bought Eid clothes for the neighbours' children", coins: -20, heart: 6, rep: 4,
        later: [{ d: 3, coins: 16, text: "The children's parents brought you sweets and a basket of oranges, and told everyone." }], note: "Two good ways to spend Eid money." },
      { label: "A new awning for your stall.", past: "bought a new awning for your stall at Eid", coins: -20, heart: 0,
        later: [{ d: 3, coins: 30, text: "The bright new awning draws every eye at the market." }], note: "Two good ways to spend Eid money." },
    ],
  },
  hajj: {
    id: "deposit", art: "caravan", season: true, title: "The pilgrim's savings",
    text: "A neighbour leaves for Hajj and gives you his savings to keep safe: 100 coins. You could trade with them while he's away and give them back before he returns.",
    options: [
      { label: "Trade with them. He'll get them back.", past: "traded with the pilgrim's savings", coins: 0, heart: -12,
        later: [{ d: 4, p: 0.5, coins: 40, text: "The trade went well. You kept the profit and put his coins back." }, { d: 4, else: true, coins: -40, rep: -3, text: "The trade went badly. You had to cover his savings with your own coins." }],
        fix: { cost: 20, text: "You told your neighbour what you did, and gave him the profit too." }, note: "It was given to keep, not to use.", ayah: "4:58" },
      { label: "Keep them safe and untouched.", past: "kept the pilgrim's savings safe", coins: 0, heart: 10, rep: 3,
        later: [{ d: 6, coins: 25, rep: 2, text: "Your neighbour came home from Hajj and brought you a gift from Makkah. Now the whole street trusts you with their savings." }], note: "A trust kept.", ayah: "4:58" },
    ],
  },
};
