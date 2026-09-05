/**
 * Verification test for Planet Placement Meanings Adapter.
 */
import { getPlanetInSign, getPlanetInHouse } from "./planetPlacementMeanings";

const planets = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto", "Lilith"];
const signs = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const houses = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

console.log("=== VERIFYING PLANET PLACEMENTS ===");

// 1. Check all 11 planets exist
if (planets.length !== 11) {
  throw new Error(`Expected 11 planets, got ${planets.length}`);
}

// 2. Check all planets have complete data for signs and houses
for (const p of planets) {
  for (const s of signs) {
    const val = getPlanetInSign(p, s);
    if (!val || typeof val !== "string" || val.trim() === "") {
      throw new Error(`Missing or empty sign interpretation for ${p} in ${s}`);
    }
  }
  for (const h of houses) {
    const val = getPlanetInHouse(p, h);
    if (!val || typeof val !== "string" || val.trim() === "") {
      throw new Error(`Missing or empty house interpretation for ${p} in house ${h}`);
    }
  }
}

// 3. Specifically verify Venus + Scorpio and Venus + 7
const venusScorpio = getPlanetInSign("Venus", "Scorpio");
const venusHouse7 = getPlanetInHouse("Venus", 7);

console.log("Venus in Scorpio:", venusScorpio);
console.log("Venus in 7th House:", venusHouse7);

if (!venusScorpio) {
  throw new Error("Venus + Scorpio lookup failed!");
}
if (!venusHouse7) {
  throw new Error("Venus + 7 lookup failed!");
}

console.log("ALL PLACEMENT VERIFICATIONS PASSED SUCCESSFULLY!");
