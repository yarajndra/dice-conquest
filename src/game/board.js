// board.js — pembuatan peta, adjacency, dan util wilayah

export const FACTIONS = {
  0: { id: 0, name: 'Netral', color: '#3a3f4b', dark: '#242832' },
  1: { id: 1, name: 'Merah', color: '#f04a4f', dark: '#a11d24' },
  2: { id: 2, name: 'Biru', color: '#3d8bff', dark: '#1b4ba8' },
  3: { id: 3, name: 'Hijau', color: '#2bd46f', dark: '#137a3c' },
  4: { id: 4, name: 'Kuning', color: '#f5c025', dark: '#a37908' },
};

export const MAX_DICE = 8; // maksimum tumpukan dadu per wilayah

// Membuat grid hex-like berbasis offset. Tiap sel = satu wilayah.
export function createBoard(cols = 8, rows = 6) {
  const territories = {};
  let id = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      territories[id] = {
        id,
        row: r,
        col: c,
        owner: 0,      // 0 = netral (belum dibagi)
        dice: 1,
        neighbors: [],
      };
      id++;
    }
  }

  // Hitung tetangga (hex offset: even-r horizontal layout)
  for (const t of Object.values(territories)) {
    t.neighbors = getHexNeighbors(t.row, t.col, cols, rows)
      .map(([nr, nc]) => nr * cols + nc);
  }

  return { territories, cols, rows };
}

function getHexNeighbors(row, col, cols, rows) {
  const even = row % 2 === 0;
  const deltas = even
    ? [[-1, -1], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 0]]
    : [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0], [1, 1]];
  const out = [];
  for (const [dr, dc] of deltas) {
    const nr = row + dr;
    const nc = col + dc;
    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) out.push([nr, nc]);
  }
  return out;
}

// Membagi peta ke sejumlah faksi secara acak-merata + menaruh pasukan awal
export function distributeTerritories(board, numFactions, rng) {
  const ids = Object.keys(board.territories).map(Number);
  shuffle(ids, rng);

  const factionIds = [];
  for (let i = 1; i <= numFactions; i++) factionIds.push(i);

  // bagi rata
  ids.forEach((tid, idx) => {
    board.territories[tid].owner = factionIds[idx % numFactions];
    board.territories[tid].dice = 1;
  });

  // Sebar pasukan tambahan per faksi (rata-rata ~3 dadu/wilayah)
  for (const f of factionIds) {
    const owned = ids.filter((tid) => board.territories[tid].owner === f);
    let reserve = owned.length * 2; // total dadu ekstra untuk dibagikan
    let guard = 0;
    while (reserve > 0 && guard < 10000) {
      const tid = owned[Math.floor(rng() * owned.length)];
      if (board.territories[tid].dice < MAX_DICE) {
        board.territories[tid].dice++;
        reserve--;
      }
      guard++;
    }
  }
  return board;
}

function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

// Ambil semua wilayah milik faksi
export function territoriesOf(board, faction) {
  return Object.values(board.territories).filter((t) => t.owner === faction);
}

// Cek apakah faksi masih hidup
export function isFactionAlive(board, faction) {
  return territoriesOf(board, faction).length > 0;
}

// Hitung ukuran wilayah terhubung terbesar (untuk bonus reinforcement)
export function largestConnectedArea(board, faction) {
  const owned = new Set(
    territoriesOf(board, faction).map((t) => t.id)
  );
  const visited = new Set();
  let best = 0;

  for (const startId of owned) {
    if (visited.has(startId)) continue;
    let size = 0;
    const stack = [startId];
    visited.add(startId);
    while (stack.length) {
      const cur = stack.pop();
      size++;
      for (const n of board.territories[cur].neighbors) {
        if (owned.has(n) && !visited.has(n)) {
          visited.add(n);
          stack.push(n);
        }
      }
    }
    best = Math.max(best, size);
  }
  return best;
}
