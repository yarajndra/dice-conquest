// engine.js — mekanik invasi (kocok dadu) & manajemen giliran

import {
  createBoard,
  distributeTerritories,
  territoriesOf,
  isFactionAlive,
  largestConnectedArea,
  MAX_DICE,
} from './board.js';

// RNG deterministik (mulberry32) supaya bisa di-seed / di-debug
export function makeRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rollDice(count, rng) {
  const rolls = [];
  let sum = 0;
  for (let i = 0; i < count; i++) {
    const v = Math.floor(rng() * 6) + 1;
    rolls.push(v);
    sum += v;
  }
  return { rolls, sum };
}

// Membuat state game baru
export function newGame({ cols = 8, rows = 6, numFactions = 4, humanFaction = 1, seed = Date.now() } = {}) {
  const rng = makeRng(seed);
  const board = distributeTerritories(createBoard(cols, rows), numFactions, rng);

  return {
    board,
    numFactions,
    humanFaction,
    currentPlayer: 1,
    phase: 'play',        // 'play' | 'gameover'
    winner: null,
    seed,
    _rng: rng,            // RNG hidup untuk sisa game
    log: [],
    lastBattle: null,     // hasil pertempuran terakhir (untuk animasi/notifikasi)
    turnCount: 1,
    round: 1,             // satu ronde = semua faksi jalan sekali
    reserves: {},         // {faction: stok dadu cadangan} — surplus reinforcement disimpan
    conquestsThisRound: 0,// jumlah wilayah berpindah tangan di ronde ini (deteksi buntu)
    lastReinforcement: 0, // jumlah reinforcement giliran terakhir (untuk notifikasi UI)
  };
}

// Ambang mulai "sudden death": setelah ronde ini, reinforcement digenjot
export const SUDDEN_DEATH_ROUND = 12;

// Validasi apakah suatu serangan legal
export function canAttack(state, fromId, toId) {
  const from = state.board.territories[fromId];
  const to = state.board.territories[toId];
  if (!from || !to) return false;
  if (from.owner !== state.currentPlayer) return false;
  if (to.owner === state.currentPlayer) return false;
  if (from.dice < 2) return false;               // butuh minimal 2 dadu untuk menyerang
  if (!from.neighbors.includes(toId)) return false;
  return true;
}

// Eksekusi serangan. Mengubah state secara langsung, mengembalikan hasil pertempuran.
export function resolveAttack(state, fromId, toId) {
  if (!canAttack(state, fromId, toId)) return null;

  const from = state.board.territories[fromId];
  const to = state.board.territories[toId];

  const atk = rollDice(from.dice, state._rng);
  const def = rollDice(to.dice, state._rng);

  const success = atk.sum > def.sum; // seri = bertahan menang

  const battle = {
    fromId,
    toId,
    attacker: state.currentPlayer,
    defender: to.owner,
    atkDice: from.dice,
    defDice: to.dice,
    atkRolls: atk.rolls,
    defRolls: def.rolls,
    atkSum: atk.sum,
    defSum: def.sum,
    success,
  };

  if (success) {
    to.owner = from.owner;
    to.dice = from.dice - 1;  // pasukan bergeser, sisakan 1 di asal
    from.dice = 1;
    state.conquestsThisRound++;
  } else {
    from.dice = 1;            // gagal: pasukan penyerang menyusut jadi 1
  }

  state.lastBattle = battle;
  state.log.unshift(battle);
  if (state.log.length > 30) state.log.pop();

  checkWinner(state);
  return battle;
}

// Reinforcement di akhir giliran.
// Dasar = ukuran area terhubung terbesar + stok cadangan dari giliran lalu.
// Surplus yang tak muat (semua wilayah penuh) disimpan sebagai cadangan.
// Saat sudden death, dapat bonus agar konflik dipaksa pecah.
export function endTurn(state) {
  const player = state.currentPlayer;

  let bonus = largestConnectedArea(state.board, player);

  // Sudden death: tambah bonus progresif per ronde melewati ambang
  if (state.round > SUDDEN_DEATH_ROUND) {
    bonus += Math.min(8, state.round - SUDDEN_DEATH_ROUND);
  }

  const carried = state.reserves[player] || 0;
  const toPlace = bonus + carried;
  const leftover = addReinforcements(state, player, toPlace);
  state.reserves[player] = leftover; // simpan surplus (dibatasi di dalam fungsi)
  state.lastReinforcement = toPlace - leftover;

  // Pindah ke pemain berikutnya yang masih hidup
  let next = player;
  for (let i = 0; i < state.numFactions; i++) {
    next = (next % state.numFactions) + 1;
    if (isFactionAlive(state.board, next)) break;
  }

  // Deteksi pergantian ronde (kembali ke faksi hidup pertama)
  if (next <= player) {
    state.turnCount++;
    state.round++;
    state.conquestsThisRound = 0;
  }

  state.currentPlayer = next;
  state.lastBattle = null;
  return state.lastReinforcement;
}

// Menaruh sejumlah dadu ke wilayah faksi. Mengembalikan sisa yang tak tertampung.
function addReinforcements(state, faction, amount) {
  const owned = territoriesOf(state.board, faction).filter((t) => t.dice < MAX_DICE);
  let remaining = amount;
  let guard = 0;
  while (remaining > 0 && owned.length > 0 && guard < 10000) {
    const idx = Math.floor(state._rng() * owned.length);
    const t = owned[idx];
    t.dice++;
    remaining--;
    if (t.dice >= MAX_DICE) owned.splice(idx, 1);
    guard++;
  }
  // Batasi cadangan agar tidak menumpuk tanpa batas (maks = jumlah wilayah)
  const cap = territoriesOf(state.board, faction).length;
  return Math.min(remaining, cap);
}

function checkWinner(state) {
  const alive = [];
  for (let f = 1; f <= state.numFactions; f++) {
    if (isFactionAlive(state.board, f)) alive.push(f);
  }
  if (alive.length === 1) {
    state.phase = 'gameover';
    state.winner = alive[0];
  }
}
