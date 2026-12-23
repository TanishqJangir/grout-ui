import type { WheelCard } from "../deal-wheel";

export type Night = {
  day: string;
  date: string;
  title: string;
  line: string;
  colour: string;
  // Text on that colour.
  on: string;
  events: { time: string; name: string; note: string }[];
};

export const NIGHTS: Night[] = [
  {
    day: "Thu",
    date: "5 Aug",
    title: "Lantern night",
    line: "Two thousand paper lanterns go up along the bank. At eight they are all lit at once.",
    colour: "#ff5a3c",
    on: "#17163b",
    events: [
      { time: "17:00", name: "Stalls open", note: "Whole park" },
      { time: "20:00", name: "The lighting, all at once", note: "Main gate" },
      { time: "20:30", name: "Paint your own lantern", note: "Craft tent" },
    ],
  },
  {
    day: "Fri",
    date: "6 Aug",
    title: "Drum night",
    line: "Taiko teams from nine towns, then the golden shrine is carried down to the river.",
    colour: "#ff9d2e",
    on: "#17163b",
    events: [
      { time: "18:00", name: "Try a drum yourself", note: "Lower bank" },
      { time: "19:10", name: "Nine teams, nine drums each", note: "Bridge stage" },
      { time: "21:00", name: "The shrine comes down to the water", note: "River road" },
    ],
  },
  {
    day: "Sat",
    date: "7 Aug",
    title: "Dance night",
    line: "Bon dances around the tower, in yukata or in jeans. Nobody minds if you get the steps wrong.",
    colour: "#3fc7b4",
    on: "#17163b",
    events: [
      { time: "17:30", name: "Yukata to borrow, tied for you", note: "Main gate" },
      { time: "18:30", name: "Learn the three easy dances", note: "The tower" },
      { time: "19:30", name: "Everybody in the circle", note: "The tower" },
    ],
  },
  {
    day: "Sun",
    date: "8 Aug",
    title: "Feast night",
    line: "Every stall cooks its best dish at half size, so you can try twice as many.",
    colour: "#ff6f9c",
    on: "#17163b",
    events: [
      { time: "17:00", name: "Half plates, half prices", note: "All stalls" },
      { time: "19:00", name: "The takoyaki race", note: "Bridge stage" },
      { time: "20:30", name: "Goldfish scooping final", note: "Lower bank" },
    ],
  },
  {
    day: "Mon",
    date: "9 Aug",
    title: "Fireworks night",
    line: "Set a paper lantern on the river with a wish on it. Then the lights go out, and look up.",
    colour: "#b8a0ff",
    on: "#17163b",
    events: [
      { time: "18:45", name: "Lanterns set on the water", note: "Lower bank" },
      { time: "20:55", name: "The park goes dark", note: "Whole park" },
      { time: "21:00", name: "Six thousand fireworks", note: "Over the bridge" },
    ],
  },
];

// Photo, what it shows and its night (from 0), in the order the cards sit on the wheel. The first is on
// top. The nights take turns, so no two pictures of a kind sit side by side.
const SIGHTS: [photo: string, title: string, night: number][] = [
  ["fireworks-yukata", "Fireworks", 4],
  ["lanterns-striped", "Paper lanterns", 0],
  ["yukata-dusk", "Yukata walk", 2],
  ["food-ice", "Shaved ice", 3],
  ["drums-row", "Taiko drums", 1],
  ["fireworks-gold", "Fireworks", 4],
  ["lanterns-round", "Paper lanterns", 0],
  ["dance-yukata", "Bon dance", 2],
  ["food-stall", "Takoyaki stall", 3],
  ["mikoshi-gold", "Golden shrine", 1],
  ["river-lanterns", "River lanterns", 4],
  ["lanterns-dusk", "Paper lanterns", 0],
  ["dance-hands", "Bon dance", 2],
  ["food-lanterns", "Skewer alley", 3],
  ["drums-team", "Taiko teams", 1],
  ["fireworks-crowd", "Fireworks", 4],
  ["lanterns-gold", "Lantern wall", 0],
  ["dance-stage", "Tower dance", 2],
  ["food-scoop", "Goldfish scooping", 3],
  ["drums-tower", "Taiko tower", 1],
  ["river-stream", "River lanterns", 4],
  ["lanterns-torii", "Lantern gate", 0],
  ["dance-circle", "Bon dance", 2],
  ["food-griddle", "Takoyaki", 3],
  ["drums-shrine", "The great drum", 1],
  ["fireworks-flower", "Fireworks", 4],
  ["lanterns-stage", "Lantern stage", 0],
  ["yukata-friends", "Yukata walk", 2],
  ["food-alley", "Food alley", 3],
  ["mikoshi-forest", "Golden shrine", 1],
  ["lanterns-white", "Paper lanterns", 0],
  ["fireworks-pink", "Fireworks", 4],
  ["food-takoyaki", "Takoyaki", 3],
  ["dance-hats", "Flower hat dance", 2],
];

const photo = (name: string) => `/demo/hanabi/cards/${name}.webp`;

export const CARDS: (WheelCard & { night: number })[] = SIGHTS.map(([name, title, night]) => ({
  image: photo(name),
  title,
  note: `${NIGHTS[night].day} ${NIGHTS[night].date}`,
  tint: NIGHTS[night].colour,
  night,
}));

// Four photos of each night, from the back of the fan to the front. The front one is on the ticket.
export const PHOTOS = [
  ["lanterns-gold", "lanterns-dusk", "lanterns-striped", "lanterns-round"],
  ["drums-tower", "drums-team", "mikoshi-gold", "drums-row"],
  ["dance-stage", "yukata-dusk", "dance-hats", "dance-hands"],
  ["food-lanterns", "food-stall", "food-takoyaki", "food-ice"],
  ["fireworks-gold", "river-lanterns", "fireworks-pink", "fireworks-yukata"],
].map((night) => night.map(photo));

export const PRICE = { night: 3200, all: 12000 };
export const yen = (amount: number) => `¥${amount.toLocaleString("en-US")}`;
