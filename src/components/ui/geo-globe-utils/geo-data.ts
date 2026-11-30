/** Demo data for GeoGlobe when no locations or connections are passed, and a seeded random source. */

export interface DemoCity {
  readonly name: string;
  /** Relative traffic, 0–1. */
  readonly weight: number;
}

export interface DemoRegion {
  readonly id: string;
  readonly label: string;
  readonly lat: number;
  readonly lon: number;
  /** Name of the city in DEMO_CITIES it takes its traffic weight from. */
  readonly city: string;
}

export const DEMO_CITIES: readonly DemoCity[] = [
  { name: "Ashburn", weight: 1 },
  { name: "Frankfurt", weight: 0.85 },
  { name: "Singapore", weight: 0.8 },
  { name: "Tokyo", weight: 0.75 },
  { name: "São Paulo", weight: 0.5 },
  { name: "Sydney", weight: 0.45 },
  { name: "Mumbai", weight: 0.7 },
  { name: "Dubai", weight: 0.5 },
  { name: "London", weight: 0.85 },
  { name: "Oregon", weight: 0.7 },
  { name: "Johannesburg", weight: 0.35 },
  { name: "Seoul", weight: 0.55 },
];

export const DEMO_REGIONS: readonly DemoRegion[] = [
  { id: "us-east", label: "US East", lat: 39.04, lon: -77.49, city: "Ashburn" },
  { id: "eu-central", label: "EU Central", lat: 50.11, lon: 8.68, city: "Frankfurt" },
  { id: "ap-southeast", label: "Asia Southeast", lat: 1.35, lon: 103.82, city: "Singapore" },
  { id: "ap-northeast", label: "Asia Northeast", lat: 35.68, lon: 139.69, city: "Tokyo" },
  { id: "sa-east", label: "South America East", lat: -23.55, lon: -46.63, city: "São Paulo" },
  { id: "ap-southeast-2", label: "Australia East", lat: -33.87, lon: 151.21, city: "Sydney" },
  { id: "ap-south", label: "Asia South", lat: 19.08, lon: 72.88, city: "Mumbai" },
  { id: "me-central", label: "Middle East", lat: 25.2, lon: 55.27, city: "Dubai" },
  { id: "eu-west", label: "EU West", lat: 51.51, lon: -0.13, city: "London" },
  { id: "us-west", label: "US West", lat: 45.84, lon: -119.7, city: "Oregon" },
  { id: "af-south", label: "Africa South", lat: -26.2, lon: 28.05, city: "Johannesburg" },
  { id: "ap-northeast-2", label: "Asia Northeast 2", lat: 37.57, lon: 126.98, city: "Seoul" },
];

/** A seeded PRNG (mulberry32 over an FNV hash of the seed). */
export function createRandom(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One item, chosen with probability proportional to its weight. */
export function pickWeighted<T>(random: () => number, items: readonly T[], weight: (item: T) => number): T {
  let total = 0;
  for (const item of items) total += Math.max(0, weight(item));
  let pick = random() * total;
  for (const item of items) {
    pick -= Math.max(0, weight(item));
    if (pick <= 0) return item;
  }
  return items[items.length - 1];
}
