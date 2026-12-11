import type { WorldVenuePin } from "@/types/sports";
import type { WeightedEdge } from "@/lib/dsa/graph";

/**
 * 2D Equirectangular Venue Coordinates (x: 0..1000, y: 0..500)
 * Strictly 2D flat cartographic projection — zero 3D.
 */
export const WORLD_VENUES: WorldVenuePin[] = [
  { id: "chepauk", name: "M.A. Chidambaram Stadium", city: "Chennai", country: "India", flag: "🇮🇳", sport: "cricket", x: 722, y: 214, capacity: 38200, notableEvent: "IPL · CSK Fortress & Test Cricket", indiaHub: true },
  { id: "wankhede", name: "Wankhede Stadium", city: "Mumbai", country: "India", flag: "🇮🇳", sport: "cricket", x: 702, y: 197, capacity: 33108, notableEvent: "2011 ODI World Cup Final Venue", indiaHub: true },
  { id: "eden", name: "Eden Gardens", city: "Kolkata", country: "India", flag: "🇮🇳", sport: "cricket", x: 745, y: 187, capacity: 68000, notableEvent: "Historic Test & IPL Finals", indiaHub: true },
  { id: "kalinga", name: "Kalinga Stadium", city: "Bhubaneswar", country: "India", flag: "🇮🇳", sport: "fieldhockey", x: 738, y: 194, capacity: 16000, notableEvent: "FIH Hockey World Cup & Pro League Hub", indiaHub: true },
  { id: "ahmedabad", name: "Narendra Modi Stadium", city: "Ahmedabad", country: "India", flag: "🇮🇳", sport: "cricket", x: 701, y: 186, capacity: 132000, notableEvent: "World's Largest Cricket Stadium", indiaHub: true },
  { id: "london", name: "Emirates & Wimbledon", city: "London", country: "United Kingdom", flag: "🇬🇧", sport: "football", x: 499, y: 107, capacity: 60704, notableEvent: "Premier League & Wimbledon Championships" },
  { id: "madrid", name: "Santiago Bernabéu", city: "Madrid", country: "Spain", flag: "🇪🇸", sport: "football", x: 489, y: 137, capacity: 81044, notableEvent: "UEFA Champions League Landmark" },
  { id: "turin", name: "Inalpi Arena", city: "Turin", country: "Italy", flag: "🇮🇹", sport: "tennis", x: 521, y: 124, capacity: 15657, notableEvent: "ATP Finals Championship Venue" },
  { id: "abudhabi", name: "Yas Marina Circuit", city: "Abu Dhabi", country: "UAE", flag: "🇦🇪", sport: "formula1", x: 651, y: 182, capacity: 60000, notableEvent: "F1 Season Finale Twilight GP" },
  { id: "mcg", name: "Melbourne Cricket Ground", city: "Melbourne", country: "Australia", flag: "🇦🇺", sport: "cricket", x: 902, y: 355, capacity: 100024, notableEvent: "Boxing Day Test & Iconic Arena" },
  { id: "boston", name: "TD Garden", city: "Boston", country: "USA", flag: "🇺🇸", sport: "basketball", x: 302, y: 132, capacity: 19156, notableEvent: "NBA 18x Champions Home Court" },
  { id: "la", name: "Dodger Stadium", city: "Los Angeles", country: "USA", flag: "🇺🇸", sport: "baseball", x: 171, y: 155, capacity: 56000, notableEvent: "MLB & LA 2028 Olympic Hub" },
  { id: "singapore", name: "Singapore Sports Hub", city: "Singapore", country: "Singapore", flag: "🇸🇬", sport: "tabletennis", x: 788, y: 246, capacity: 55000, notableEvent: "WTT Grand Smash & FIDE World Chess 2024" },
  { id: "seoul", name: "Riot Games Arena", city: "Seoul", country: "South Korea", flag: "🇰🇷", sport: "esports", x: 852, y: 145, capacity: 450, notableEvent: "Global Esports Capital · VCT & LCK" },
];

/**
 * Flight-distance graph (km) connecting global sports venues for Dijkstra Shortest-Path Lab
 */
export const VENUE_TRAVEL_GRAPH: Record<string, WeightedEdge[]> = {
  Chennai: [
    { to: "Mumbai", weightKm: 1033 },
    { to: "Kolkata", weightKm: 1366 },
    { to: "Singapore", weightKm: 2918 },
    { to: "Abu Dhabi", weightKm: 2940 },
  ],
  Mumbai: [
    { to: "Chennai", weightKm: 1033 },
    { to: "Abu Dhabi", weightKm: 1965 },
    { to: "London", weightKm: 7190 },
    { to: "Kolkata", weightKm: 1654 },
  ],
  Kolkata: [
    { to: "Chennai", weightKm: 1366 },
    { to: "Mumbai", weightKm: 1654 },
    { to: "Singapore", weightKm: 2896 },
    { to: "Seoul", weightKm: 4160 },
  ],
  "Abu Dhabi": [
    { to: "Mumbai", weightKm: 1965 },
    { to: "Chennai", weightKm: 2940 },
    { to: "London", weightKm: 5510 },
    { to: "Turin", weightKm: 4720 },
    { to: "Singapore", weightKm: 5840 },
  ],
  London: [
    { to: "Madrid", weightKm: 1264 },
    { to: "Turin", weightKm: 917 },
    { to: "Boston", weightKm: 5265 },
    { to: "Abu Dhabi", weightKm: 5510 },
  ],
  Madrid: [
    { to: "London", weightKm: 1264 },
    { to: "Turin", weightKm: 1052 },
    { to: "Boston", weightKm: 5480 },
  ],
  Turin: [
    { to: "London", weightKm: 917 },
    { to: "Madrid", weightKm: 1052 },
    { to: "Abu Dhabi", weightKm: 4720 },
  ],
  Boston: [
    { to: "London", weightKm: 5265 },
    { to: "Los Angeles", weightKm: 4180 },
    { to: "Madrid", weightKm: 5480 },
  ],
  "Los Angeles": [
    { to: "Boston", weightKm: 4180 },
    { to: "Seoul", weightKm: 9590 },
    { to: "Melbourne", weightKm: 12750 },
  ],
  Singapore: [
    { to: "Chennai", weightKm: 2918 },
    { to: "Kolkata", weightKm: 2896 },
    { to: "Melbourne", weightKm: 6040 },
    { to: "Seoul", weightKm: 4670 },
  ],
  Melbourne: [
    { to: "Singapore", weightKm: 6040 },
    { to: "Los Angeles", weightKm: 12750 },
    { to: "Seoul", weightKm: 8550 },
  ],
  Seoul: [
    { to: "Singapore", weightKm: 4670 },
    { to: "Kolkata", weightKm: 4160 },
    { to: "Los Angeles", weightKm: 9590 },
    { to: "Melbourne", weightKm: 8550 },
  ],
};

export interface HistoricalMilestone {
  year: number;
  decade: string;
  sport: string;
  title: string;
  location: string;
  summary: string;
  verifiedRecord: string;
  indiaRelated?: boolean;
}

export const HISTORICAL_ARCHIVE: HistoricalMilestone[] = [
  {
    year: 1983,
    decade: "1980s",
    sport: "Cricket",
    title: "India Wins First Cricket World Cup at Lord's",
    location: "London, UK",
    summary: "Kapil Dev's underdog India side defended 183 against two-time defending champions West Indies, transforming global cricket economics forever.",
    verifiedRecord: "India 183 all out beat West Indies 140 all out by 43 runs",
    indiaRelated: true,
  },
  {
    year: 2008,
    decade: "2000s",
    sport: "Athletics",
    title: "Usain Bolt Shatters 100m & 200m World Records in Beijing",
    location: "Beijing, China",
    summary: "Usain Bolt ran 9.69s (later 9.58s in Berlin 2009) and 19.30s, redefining human sprint biomechanics.",
    verifiedRecord: "9.58s (100m WR, Berlin 2009) · 19.19s (200m WR)",
  },
  {
    year: 2011,
    decade: "2010s",
    sport: "Cricket",
    title: "MS Dhoni Finishes 2011 ICC World Cup Final at Wankhede",
    location: "Mumbai, India",
    summary: "India chased 275 against Sri Lanka to become the first host nation to lift the ODI World Cup on home soil.",
    verifiedRecord: "India 277/4 (48.2 ov) · Dhoni 91* (79)",
    indiaRelated: true,
  },
  {
    year: 2021,
    decade: "2020s",
    sport: "Athletics",
    title: "Neeraj Chopra Wins Historic Olympic Javelin Gold",
    location: "Tokyo, Japan",
    summary: "Neeraj Chopra threw 87.58m to win India's first-ever Olympic athletics gold medal.",
    verifiedRecord: "87.58m (Tokyo 2020) · 89.45m (Paris 2024 Silver)",
    indiaRelated: true,
  },
  {
    year: 2022,
    decade: "2020s",
    sport: "Football",
    title: "Argentina vs France — Greatest World Cup Final",
    location: "Lusail, Qatar",
    summary: "A 3-3 classic featuring Kylian Mbappé's hat-trick and Lionel Messi's brace decided 4-2 on penalties.",
    verifiedRecord: "3-3 AET (Argentina won 4-2 on penalties)",
  },
  {
    year: 2024,
    decade: "2020s",
    sport: "Chess",
    title: "D. Gukesh Becomes Youngest Undisputed World Chess Champion",
    location: "Singapore",
    summary: "At age 18, Dommaraju Gukesh defeated Ding Liren 7.5–6.5 in Game 14 to eclipse Garry Kasparov's age record.",
    verifiedRecord: "18 years, 6 months, 14 days · 7.5–6.5 vs Ding Liren",
    indiaRelated: true,
  },
  {
    year: 2024,
    decade: "2020s",
    sport: "Cricket",
    title: "India Wins Unbeaten ICC Men's T20 World Cup",
    location: "Bridgetown, Barbados",
    summary: "India defended 176/7 against South Africa with Jasprit Bumrah's death-over spell and Suryakumar Yadav's boundary catch.",
    verifiedRecord: "8 wins, 0 losses · Beat South Africa by 7 runs",
    indiaRelated: true,
  },
];

export const INDIA_SPORTS_SPOTLIGHT = [
  { league: "IPL & WPL", sport: "Cricket", governing: "BCCI", highlight: "World's most-watched T20 franchise leagues; 10 men's & 5 women's franchises." },
  { league: "Pro Kabaddi League (PKL)", sport: "Kabaddi", governing: "AKFI / Mashal", highlight: "India's indigenous raid-and-tackle spectacle across 12 city franchises." },
  { league: "Indian Super League (ISL)", sport: "Football", governing: "AIFF", highlight: "Top-tier Indian club football with promotion-relegation pathway from I-League." },
  { league: "FIDE Chess & Olympiad", sport: "Chess", governing: "AICF / FIDE", highlight: "Chennai & India's Golden Generation: D. Gukesh, R. Praggnanandhaa, Arjun Erigaisi, Koneru Humpy." },
  { league: "FIH Hockey & HIL", sport: "Field Hockey", governing: "Hockey India", highlight: "Back-to-back Olympic medals (Tokyo 2020 & Paris 2024) anchored at Kalinga Stadium." },
  { league: "Ultimate Kho Kho", sport: "Kho Kho", governing: "KKFI", highlight: "High-speed traditional Indian tag sport modernized with mat arenas & Dream Runs." },
];
