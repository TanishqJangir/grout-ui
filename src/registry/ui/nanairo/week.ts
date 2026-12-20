export interface Picture {
  src: string;
  title: string;
  /** The top of the picture is too bright for a white clock. */
  darkClock?: boolean;
}

export interface Day {
  id: string;
  name: string;
  kanji: string;
  sign: string;
  text: string;
  color: string;
  ink: string;
  pictures: Picture[];
}

const INK = "#1d1547";
const CREAM = "#fff4ea";

const picture = (name: string, title: string, darkClock?: boolean): Picture => ({
  src: `/demo/nanairo/${name}.webp`,
  title,
  darkClock,
});

// Monday first. Light and dark days alternate, so every change of day is a clear one.
export const WEEK: Day[] = [
  {
    id: "monday",
    name: "Monday",
    kanji: "月",
    sign: "Moon day",
    text: "An Upper Moon, a red cloud and a full page of manga. The week starts in black and white.",
    color: "#dcdce4",
    ink: INK,
    pictures: [
      picture("white/luffy3", "Manga pages"),
      picture("black/kakushibo1", "Upper Moon"),
      picture("white/itachi1", "Red cloud"),
      picture("black/mikey1", "Over the shoulder"),
    ],
  },
  {
    id: "tuesday",
    name: "Tuesday",
    kanji: "火",
    sign: "Fire day, for Mars",
    text: "Mars is the fire star. A red scarf, a blood moon and a curse in flames.",
    color: "#b5121f",
    ink: CREAM,
    pictures: [
      picture("red/mikasa1", "Red scarf"),
      picture("red/madara1", "Blood moon"),
      picture("red/luffy1", "Straw hat"),
      picture("red/sukuna1", "Cursed flames"),
      picture("red/goku1", "Black gi"),
    ],
  },
  {
    id: "wednesday",
    name: "Wednesday",
    kanji: "水",
    sign: "Water day, for Mercury",
    text: "Mercury is the water star. Fresh snow, deep teal and a storm coming in.",
    color: "#a6cbee",
    ink: INK,
    pictures: [
      picture("blue/kilua1", "Fresh snow", true),
      picture("blue/myst1", "Deep teal"),
      picture("blue/hells-paradise1", "Before the storm"),
      picture("girls/hinata2", "Seagulls"),
    ],
  },
  {
    id: "thursday",
    name: "Thursday",
    kanji: "木",
    sign: "Wood day, for Jupiter",
    text: "Jupiter is the wood star. A sword in each hand, then a nap in the grass.",
    color: "#47702c",
    ink: CREAM,
    pictures: [
      picture("green/zoro2", "Green haze"),
      picture("green/greenery1", "Treehouse"),
      picture("green/grass-sleeping", "Nap in the grass"),
    ],
  },
  {
    id: "friday",
    name: "Friday",
    kanji: "金",
    sign: "Gold day, for Venus",
    text: "Venus is the gold star. Embers, golden lightning and clouds on fire.",
    color: "#f7a13d",
    ink: INK,
    pictures: [
      picture("orange/naruto1", "Looking up"),
      picture("orange/sanji1", "Smoke break"),
      picture("orange/ace1", "Embers"),
      picture("yellow/zenetsu1", "Golden thunder"),
      picture("orange/girl-amber1", "Late October"),
    ],
  },
  {
    id: "saturday",
    name: "Saturday",
    kanji: "土",
    sign: "Earth day, for Saturn",
    text: "Saturn is the earth star. Feet on the ground, shades up and nowhere to be.",
    color: "#5b4fa8",
    ink: CREAM,
    pictures: [
      picture("purple/robin1", "Day off"),
      picture("girls/shinobu1", "Butterfly"),
      picture("blue/kempachi1", "Big grin"),
      picture("girls/hinata1", "Pale eyes"),
    ],
  },
  {
    id: "sunday",
    name: "Sunday",
    kanji: "日",
    sign: "Sun day",
    text: "Sun God, sun swordsman and a pink mist. Sit back, the week is done.",
    color: "#f3b6c1",
    ink: INK,
    pictures: [
      picture("pink/shanks1", "Pink mist", true),
      picture("white/luffy5", "Sun God", true),
      picture("red/yurichi1", "Sun swordsman"),
      picture("pink/doflamingo1", "Pink feathers"),
      picture("red/saitama1", "One punch"),
    ],
  },
];

export const PICTURES = WEEK.flatMap((day) => day.pictures.map((shot) => ({ ...shot, day })));

/** Today's place in WEEK. Date counts from Sunday, WEEK from Monday. */
export const todayIndex = () => (new Date().getDay() + 6) % 7;
