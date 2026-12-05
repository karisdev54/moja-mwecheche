import { existsSync } from "node:fs";
import path from "node:path";

// If you drop a real photo into public/images, the home page uses it. Otherwise it draws the illustration.
function pick(names: string[]): string | null {
  for (const n of names) {
    try {
      if (existsSync(path.join(process.cwd(), "public", "images", n)))
        return `/images/${n}`;
    } catch {
      // not readable: use the illustration
    }
  }
  return null;
}

export const PHOTOS = {
  hero: pick(["hero-driver.webp", "hero-driver.jpg", "hero-driver.png"]),
  drivers: pick(["driver-cta.webp", "driver-cta.jpg", "driver-cta.png"]),
};
