// bot.js — AI penyerang. Mengevaluasi peluang menang sebelum menyerang.

import { canAttack } from '../game/engine.js';
import { territoriesOf } from '../game/board.js';

// Probabilitas jumlah N dadu > jumlah M dadu (dihitung via distribusi konvolusi).
// Di-cache agar cepat.
const winProbCache = new Map();

function diceSumDistribution(n) {
  // distribusi[jumlah] = peluang; jumlah dari n dadu d6
  let dist = { 0: 1 };
  for (let i = 0; i < n; i++) {
    const next = {};
    for (const s in dist) {
      for (let face = 1; face <= 6; face++) {
        const key = +s + face;
        next[key] = (next[key] || 0) + dist[s] / 6;
      }
    }
    dist = next;
  }
  return dist;
}

export function winProbability(atkDice, defDice) {
  const key = `${atkDice}-${defDice}`;
  if (winProbCache.has(key)) return winProbCache.get(key);

  const A = diceSumDistribution(atkDice);
  const D = diceSumDistribution(defDice);
  let p = 0;
  for (const a in A) {
    for (const d in D) {
      if (+a > +d) p += A[a] * D[d]; // penyerang menang bila strictly lebih besar
    }
  }
  winProbCache.set(key, p);
  return p;
}

// Kumpulkan semua serangan legal untuk faksi tertentu, diberi skor.
function candidateMoves(state, faction) {
  const moves = [];
  for (const from of territoriesOf(state.board, faction)) {
    if (from.dice < 2) continue;
    for (const nId of from.neighbors) {
      const to = state.board.territories[nId];
      if (to.owner === faction) continue;
      if (!canAttack({ ...state, currentPlayer: faction }, from.id, nId)) continue;

      const p = winProbability(from.dice, to.dice);
      // Bonus: menyerang wilayah kuat (dadu tinggi) & memaksimalkan gain
      const value = p * (1 + to.dice * 0.15) + (from.dice === 8 ? 0.05 : 0);
      moves.push({ fromId: from.id, toId: nId, prob: p, value });
    }
  }
  return moves;
}

// Pilih satu langkah terbaik. Return null bila AI memutuskan berhenti.
// Threshold: AI hanya menyerang kalau peluang menang >= ambang (agresivitas).
export function chooseMove(state, faction, aggressiveness = 0.5) {
  const moves = candidateMoves(state, faction);
  if (moves.length === 0) return null;

  // Ambang dasar. Makin agresif → makin rela ambil risiko.
  let threshold = 0.55 - aggressiveness * 0.15; // 0.4..0.55

  // Anti-buntu: makin lama game berjalan, AI makin agresif agar konflik pecah.
  // Mulai mengendur menjelang sudden death, lalu makin nekat setelahnya.
  const round = state.round || 1;
  if (round > 6) {
    const extra = Math.min(0.3, (round - 6) * 0.035);
    threshold -= extra; // ronde 6→0, makin nekat setelahnya
  }

  const viable = moves.filter((m) => m.prob >= threshold);

  if (viable.length === 0) {
    // Tidak ada serangan cukup aman. Makin tinggi ronde, makin rela judi.
    if (round > 16) {
      // Fase akhir: ambil serangan terbaik apa pun untuk memaksa resolusi.
      const best = [...moves].sort((a, b) => b.prob - a.prob);
      if (best[0] && best[0].prob >= 0.35) return best[0];
    } else if (round > 9) {
      const gamble = moves
        .filter((m) => m.prob >= 0.45)
        .sort((a, b) => b.prob - a.prob);
      if (gamble.length) return gamble[0];
    }
    return null;
  }

  viable.sort((a, b) => b.value - a.value);
  return viable[0];
}
