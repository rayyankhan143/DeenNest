import { LifeIcon, CertIcon, HandshakeIcon, SparkleIcon, LeafCheckIcon, PlateIcon, PrayerMatIcon, LanternIcon, BellIcon, CoinIcon, CrescentIcon, KhatmIcon, StarIcon, CalendarIcon, CompassIcon, MosqueIcon, CapIcon, PeopleIcon, TrophyIcon, BuddyIcon, DuasIcon, GridIcon, HadithIcon, HomeIcon, QuranIcon, SunnahIcon } from "./components/Icons.jsx";

// The five pillars of the app. "piece" is the build step each one arrives in.
export const PILLARS = [
  {
    path: "/quran",
    label: "Quran",
    arabic: "القرآن الكريم",
    icon: QuranIcon,
    piece: 2,
    live: true, // built: src/quran/
    blurb: "Read and listen to all 114 Surahs with translation.",
    coming: [
      "All 114 Surahs and 30 Juz, with instant search",
      "Clean reading view with font size and translation controls",
      "Audio by Mishary Rashid Alafasy and others, highlighting each ayah as it plays",
    ],
  },
  {
    path: "/hadith",
    label: "Hadith",
    arabic: "الحديث الشريف",
    icon: HadithIcon,
    piece: 3,
    live: true,
    blurb: "The six major collections, with a clear grade on every hadith.",
    coming: [
      "Sahih al-Bukhari, Sahih Muslim, Abu Dawud, Tirmidhi, Nasa'i and Ibn Majah",
      "Browse each book chapter by chapter",
      "A clear Sahih, Hasan or Da'if badge on every single hadith",
    ],
  },
  {
    path: "/duas",
    label: "Duas",
    arabic: "الأذكار والأدعية",
    icon: DuasIcon,
    piece: 4,
    live: true,
    blurb: "Morning and evening adhkar with a tap counter.",
    coming: [
      "Morning, evening and after-salah adhkar from Hisn al-Muslim",
      "Arabic, transliteration, meaning and virtue for each one",
      "A big tap counter with a gentle vibration on every count",
    ],
  },
  {
    path: "/sunnah",
    label: "Sunnah",
    arabic: "السنة النبوية",
    icon: SunnahIcon,
    piece: 4,
    live: true,
    blurb: "Small daily habits from the life of the Prophet ﷺ.",
    coming: [
      "Six areas: manners, sleep, eating, mornings, wellness and family",
      "Each sunnah turned into simple steps you can tick off",
      "Your ticks count towards today's progress",
    ],
  },
  {
    path: "/buddy",
    label: "QuranBuddy",
    arabic: "المساعد",
    icon: BuddyIcon,
    piece: 5,
    blurb: "A careful search helper that only quotes the app's own texts.",
    coming: [
      "Ask a question and get matching ayat, hadith and duas with their sources",
      "It never gives its own opinion or rulings",
      "A safety reminder is always shown: for real questions, ask a qualified scholar",
    ],
  },
];

export const HOME = { path: "/home", label: "Home", icon: HomeIcon };
export const ARENA = { path: "/arena", label: "Arena", icon: TrophyIcon };
export const ACADEMY = { path: "/academy", label: "Academy", icon: CapIcon };
export const STORIES = { path: "/stories", label: "Stories", arabic: "قصص الأنبياء", icon: LanternIcon };
export const COMMUNITY = { path: "/community", label: "Community", icon: PeopleIcon };

// Everyday tools (parts 5 to 10 of the redesign).
export const TOOLS = [
  { path: "/calendar", blurb: "Hijri dates, White Days and special days", label: "Hijri calendar", short: "Calendar", arabic: "التقويم", icon: CalendarIcon },
  { path: "/qibla", blurb: "Find the direction of the Kaaba", label: "Qibla", arabic: "القبلة", icon: CompassIcon },
  { path: "/mosques", blurb: "Mosques close to where you are", label: "Mosques near me", short: "Mosques", arabic: "المساجد", icon: MosqueIcon },
  { path: "/reminders", blurb: "Get a notification at each prayer time", label: "Prayer alerts", short: "Alerts", arabic: "الأذان", icon: BellIcon },
  { path: "/ramadan", blurb: "Suhoor and iftar countdown, 30-day tracker", label: "Ramadan", arabic: "رمضان", icon: CrescentIcon },
  { path: "/khatm", blurb: "Plan how to finish the whole Quran", label: "Khatm planner", short: "Khatm", arabic: "ختم القرآن", icon: KhatmIcon },
  { path: "/zakat", blurb: "Work out the zakat you owe", label: "Zakat calculator", short: "Zakat", arabic: "الزكاة", icon: CoinIcon },
  { path: "/qada", blurb: "Count and make up the prayers you missed", label: "Missed prayers (Qada)", short: "Qada", arabic: "القضاء", icon: PrayerMatIcon },
  { path: "/fasts", blurb: "Missed fasts to make up, and fidya to pay", label: "Missed fasts & fidya", short: "Fasts", arabic: "الفدية", icon: PlateIcon },
  { path: "/halal", blurb: "Check E-numbers and ingredients", label: "Halal ingredient checker", short: "Halal check", arabic: "حلال", icon: LeafCheckIcon },
  { path: "/names", blurb: "Learn the 99 Names of Allah", label: "99 Names", arabic: "الأسماء الحسنى", icon: StarIcon },
];

// One "Tools" entry in the menus opens the tools area (/tools).
export const TOOLS_HUB = { path: "/tools", label: "Tools", icon: GridIcon };

// ---------------------------------------------------------------------------
// The 3 main tabs. Each one opens its own page (src/pages/Section.jsx) that
// lists what is inside it. Everything else (bookmarks, certificates, settings,
// levels, help) lives in the profile menu at the bottom-left.
// "match" decides which tab lights up for the page you are on.
const sub = (path, label, blurb, icon, extra = {}) => ({ path, label, blurb, icon, ...extra });

export const SECTIONS = [
  {
    path: "/learn",
    label: "Learn",
    arabic: "تعلّم",
    icon: QuranIcon,
    blurb: "Read the Quran and hadith, follow the stories of the Prophets, and take courses.",
    match: ["/learn", "/quran", "/hadith", "/stories", "/academy", "/sins", "/courses", "/programs"],
    groups: [
      {
        items: [
          sub("/quran", "Quran", "All 114 Surahs with translation and recitation", QuranIcon),
          sub("/hadith", "Hadith", "The six major collections, each hadith graded", HadithIcon),
          sub("/stories", "Stories of the Prophets", "Animated journey from Adam onwards", LanternIcon),
          sub("/academy", "Academy", "Tajweed, Fiqh, Seerah and more, with quizzes", CapIcon),
          sub("/courses", "Courses", "Courses from teachers, with a certificate", CertIcon),
          sub("/sins", "Sins (for children)", "Gentle animated stories parents can share: lying, stealing and more", HandshakeIcon),
        ],
      },
      {
        title: "Guided programs",
        items: [
          sub("/programs/ramadan", "Ramadan in 30 days", "A lesson and three tasks for each day", CrescentIcon),
          sub("/programs/hajj", "Hajj & Umrah", "30 days to get ready for the journey", MosqueIcon),
          sub("/programs/newmuslim", "New Muslim journey", "90 gentle days, with a mentor", SparkleIcon),
        ],
      },
    ],
  },
  {
    path: "/worship",
    label: "Worship",
    arabic: "عبادة",
    icon: DuasIcon,
    blurb: "Your daily adhkar and sunnah, and prayer alerts.",
    match: ["/worship", "/duas", "/sunnah"],
    groups: [
      {
        title: "Every day",
        items: [
          sub("/duas", "Duas & adhkar", "Morning, evening, after salah and sleep", DuasIcon),
          sub("/sunnah", "Sunnah", "Small daily habits to tick off", SunnahIcon),
          TOOLS.find((t) => t.path === "/reminders"),
        ],
      },
      { title: "Tools", items: [{ ...TOOLS_HUB, blurb: "Qibla, Zakat, missed prayers, halal checker and more" }] },
    ],
  },
  {
    path: "/together",
    label: "Community",
    arabic: "مجتمع",
    icon: PeopleIcon,
    blurb: "Compete, climb the leaderboards and learn with friends.",
    match: ["/together", "/arena", "/community", "/stories/leaderboard", "/family", "/classes", "/quiz"],
    groups: [
      {
        title: "Compete",
        items: [
          sub("/arena", "Competitions", "Live quizzes with prizes for the top 10", TrophyIcon),
          sub("/community", "Leaderboard", "See who is earning the most XP", StarIcon),
          sub("/stories/leaderboard", "Stories league", "This week's boss-quiz ranking", LanternIcon),
        ],
      },
      {
        title: "Together",
        items: [
          sub("/family", "Family", "Parent dashboard: children's prayers, Quran, stories; share material", HandshakeIcon),
          sub("/classes", "Classes", "Teacher dashboard: students, tasks, exams, live quiz", CapIcon),
          sub("/community/friends", "Friends", "Find people by name or Deen ID", PeopleIcon),
          sub("/community/groups", "Groups", "Study circles and family groups", PeopleIcon),
          sub("/community/chat", "Chat", "Messages with friends and groups", BuddyIcon),
        ],
      },
    ],
  },
  {
    // My Life: the halal life game (src/life/). Opens the game itself, not a list.
    path: "/life",
    label: "My Life",
    short: "My Life",
    arabic: "حياتي",
    icon: LifeIcon,
    direct: true,
    blurb: "Your own village: work, build, choose, and see what your choices bring.",
    match: ["/life"],
    groups: [
      {
        items: [
          sub("/life", "My village", "Work, build and today's choice", LifeIcon),
          sub("/life/journal", "Journal", "Your choices and the weekly reflection", HadithIcon),
          sub("/life/board", "This week's towns", "Which villages grew the most", TrophyIcon),
          sub("/life/friends", "Friends' towns", "Visit your friends' and family's villages", PeopleIcon),
        ],
      },
    ],
  },
];

// Which main tab a page belongs to ("" = none, e.g. Home or the profile pages).
export function sectionOf(pathname) {
  let best = null, len = 0;
  for (const s of SECTIONS) {
    for (const m of s.match) {
      if ((pathname === m || pathname.startsWith(m + "/")) && m.length > len) { best = s; len = m.length; }
    }
  }
  return best;
}
