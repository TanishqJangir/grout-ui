import { existsSync } from "node:fs";
import { join } from "node:path";

export type Thumbnail = { light: string; dark: string };

// Stills made by `npm run thumbnails`. Found on disk, so a component needs no
// extra metadata, and one without stills yet falls back to its name.
export function thumbnailOf(slug: string): Thumbnail | null {
  const light = `/thumbnails/${slug}-light.webp`;
  const dark = `/thumbnails/${slug}-dark.webp`;
  const exists = (path: string) => existsSync(join(process.cwd(), "public", path));
  return exists(light) && exists(dark) ? { light, dark } : null;
}
