import type { ArcWavePerson } from "./ui/arc-wave";

// The cards in the Arc Wave preview: twenty portrait samples no other preview uses,
// cropped to the card's shape (public/demo/arc-wave) and ordered so neighbours
// contrast. Preview only.
export const arcWaveTeam: ArcWavePerson[] = [
  ["goku", "Goku", "Saiyan raised on Earth"],
  ["kenpachi", "Kenpachi", "Captain of Squad 11"],
  ["nami", "Nami", "Cat Burglar"],
  ["itachi", "Itachi", "Akatsuki"],
  ["sukuna", "Sukuna", "King of Curses"],
  ["garp", "Garp", "Hero of the Marines"],
  ["rengoku", "Rengoku", "Flame Hashira"],
  ["tsunade", "Tsunade", "Fifth Hokage"],
  ["madara", "Madara", "Ghost of the Uchiha"],
  ["yuta", "Yuta", "Special grade sorcerer"],
  ["sanji", "Sanji", "Black Leg"],
  ["igris", "Igris", "The Blood-Red Knight"],
  ["yoriichi", "Yoriichi", "Sun Breather"],
  ["ayanokoji", "Ayanokoji", "Class D"],
  ["eren", "Eren", "Attack Titan"],
  ["saitama", "Saitama", "One-Punch Man"],
  ["yami", "Yami", "Captain of the Black Bulls"],
  ["unohana", "Unohana", "Captain of Squad 4"],
  ["jinwoo", "Jinwoo", "Shadow Monarch"],
  ["akaza", "Akaza", "Upper Rank Three"],
].map(([id, name, role]) => ({ id, name, role, image: `/demo/arc-wave/${id}.webp` }));
