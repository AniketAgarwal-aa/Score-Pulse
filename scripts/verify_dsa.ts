import { SPORTS_CATALOG } from "../src/data/sportsCatalog.ts";
import { INITIAL_MATCHES } from "../src/data/matchesData.ts";
import { INITIAL_RANKINGS } from "../src/data/rankingsData.ts";
import { SportsSearchTrie } from "../src/lib/dsa/trie.ts";
import { extractTopK } from "../src/lib/dsa/heap.ts";
import { predictMatchupElo } from "../src/lib/dsa/elo.ts";

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(`Assertion failed: ${msg}`);
}

// 1. Verify Prefix Trie
const trie = new SportsSearchTrie();
for (const s of SPORTS_CATALOG) {
  trie.insert({ id: `sport-${s.slug}`, label: s.name, subtitle: s.governingBody, sport: s.slug, kind: "SPORT", keywords: s.leagues });
}
for (const r of INITIAL_RANKINGS) {
  trie.insert({ id: r.id, label: r.name, subtitle: r.board, sport: r.sport, kind: "RANKING", keywords: [r.shortCode, r.countryCode] });
}
const searchRes = trie.search("sin");
assert(searchRes.items.some((i) => i.label.includes("Sinner")), "Trie should find Jannik Sinner for prefix 'sin'");

// 2. Verify Min-Heap Top-K
const top5 = extractTopK(INITIAL_RANKINGS, 5, (r) => r.elo);
assert(top5.topK.length === 5, "Top-5 heap must return 5 items");
assert(top5.topK[0].elo >= top5.topK[1].elo, "Top-K must be sorted descending");

// 3. Verify Elo / Glicko-2 + Monte Carlo
const pred = predictMatchupElo({ sport: "tennis", homeElo: 2185, awayElo: 2172, homeAdvantage: 0 });
assert(Math.abs(pred.homeWinProb + pred.awayWinProb + pred.drawProb - 1) < 0.01, "Probabilities must sum to 1");
assert(pred.simulatedHomeWins + pred.simulatedAwayWins + pred.simulatedDraws === 1000, "Monte Carlo must run 1000 trials");

console.log(
  `[DSA VERIFIED] Sports=${SPORTS_CATALOG.length}, Matches=${INITIAL_MATCHES.length}, Rankings=${INITIAL_RANKINGS.length}, ` +
    `TrieNodes=${trie.totalNodes}, Top1Elo=${top5.topK[0].name} (${top5.topK[0].elo}), ` +
    `EloPred(Sinner vs Alcaraz)=${(pred.homeWinProb * 100).toFixed(1)}% / ${(pred.awayWinProb * 100).toFixed(1)}%`
);
