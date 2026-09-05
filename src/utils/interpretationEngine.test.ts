/**
 * Test script for Universal Natal Interpretation Engine.
 */
import { interpretPlacement } from "./interpretationEngine";

const testCases = [
  { planet: "Venus", sign: "Aries", house: 1 },
  { planet: "Venus", sign: "Scorpio", house: 7 },
  { planet: "Venus", sign: "Pisces", house: 12 },
  { planet: "Sun", sign: "Leo", house: 10 },
  { planet: "Moon", sign: "Cancer", house: 4 },
  { planet: "Mercury", sign: "Gemini", house: 3 },
  { planet: "Mars", sign: "Capricorn", house: 10 },
  { planet: "Jupiter", sign: "Sagittarius", house: 9 },
  { planet: "Saturn", sign: "Capricorn", house: 10 },
  { planet: "Uranus", sign: "Aquarius", house: 11 },
  { planet: "Neptune", sign: "Pisces", house: 12 },
  { planet: "Pluto", sign: "Scorpio", house: 8 },
  { planet: "Lilith", sign: "Scorpio", house: 8 },
];

console.log("=== RUNNING UNIVERSAL INTERPRETER TESTS ===");

for (const tc of testCases) {
  const result = interpretPlacement(tc.planet, tc.sign, tc.house);
  console.log(`\n--- Test: ${tc.planet} in ${tc.sign}, House ${tc.house} ---`);
  console.log(`Planet Meaning Found: ${!!result.planetMeaning}`);
  console.log(`Sign Meaning Found: ${!!result.signMeaning}`);
  console.log(`House Meanings Count: ${result.houseMeaning.classicalMeanings.length}`);
  console.log(`Planet in Sign Meaning: ${result.placementMeaning.planetInSign}`);
  console.log(`Planet in House Meaning: ${result.placementMeaning.planetInHouse}`);
  console.log(`Synthesis preview: ${result.synthesis.slice(0, 120)}...`);

  if (!result.planetMeaning || !result.signMeaning || !result.placementMeaning.planetInSign || !result.placementMeaning.planetInHouse) {
    throw new Error(`Test failed for ${tc.planet} + ${tc.sign} + ${tc.house}`);
  }
}

console.log("\nALL UNIVERSAL INTERPRETER TESTS PASSED SUCCESSFULLY!");
