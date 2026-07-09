import { useState } from 'react';
import { FACTIONS } from '../game/board.js';

// Faksi bermain: id 1..4 (Merah, Biru, Hijau, Kuning)
const PLAYABLE = [1, 2, 3, 4];

export default function Menu({ onStart }) {
  const [mode, setMode] = useState('ai');      // 'ai' | 'multi'
  const [numPlayers, setNumPlayers] = useState(2); // total faksi di peta (2..4)
  const [humanColor, setHumanColor] = useState(1); // untuk mode AI: warna manusia
  // untuk mode multiplayer: berapa manusia (sisanya AI). Default semua manusia.
  const [humanCount, setHumanCount] = useState(2);

  // Faksi yang aktif = PLAYABLE[0..numPlayers-1]
  const activeFactions = PLAYABLE.slice(0, numPlayers);

  function handleStart() {
    let humanFactions;
    if (mode === 'ai') {
      humanFactions = new Set([humanColor]);
    } else {
      // multiplayer lokal: humanCount pertama = manusia, sisa = AI
      const humans = activeFactions.slice(0, humanCount);
      humanFactions = new Set(humans);
    }
    onStart({ numFactions: numPlayers, humanFactions });
  }

  // Pastikan pilihan warna & jumlah manusia valid saat numPlayers berubah
  function changeNumPlayers(n) {
    setNumPlayers(n);
    if (humanColor > n) setHumanColor(1);
    if (humanCount > n) setHumanCount(n);
  }

  return (
    <div className="menu">
      <div className="menu-card">
        <h1 className="menu-logo">🎲 Dice Conquest</h1>
        <p className="menu-sub">Kuasai peta dengan taktik probabilitas dadu.</p>

        {/* Mode */}
        <div className="menu-section">
          <label className="menu-label">Mode</label>
          <div className="seg">
            <button
              className={`seg-btn ${mode === 'ai' ? 'on' : ''}`}
              onClick={() => setMode('ai')}
            >
              Lawan AI
            </button>
            <button
              className={`seg-btn ${mode === 'multi' ? 'on' : ''}`}
              onClick={() => setMode('multi')}
            >
              Multiplayer Lokal
            </button>
          </div>
        </div>

        {/* Jumlah pemain */}
        <div className="menu-section">
          <label className="menu-label">Jumlah Faksi</label>
          <div className="seg">
            {[2, 3, 4].map((n) => (
              <button
                key={n}
                className={`seg-btn ${numPlayers === n ? 'on' : ''}`}
                onClick={() => changeNumPlayers(n)}
              >
                {n} Faksi
              </button>
            ))}
          </div>
        </div>

        {/* Mode AI: pilih warna manusia */}
        {mode === 'ai' && (
          <div className="menu-section">
            <label className="menu-label">Warnamu</label>
            <div className="color-picker">
              {activeFactions.map((f) => (
                <button
                  key={f}
                  className={`color-chip ${humanColor === f ? 'on' : ''}`}
                  style={{ background: FACTIONS[f].color }}
                  onClick={() => setHumanColor(f)}
                  title={FACTIONS[f].name}
                >
                  {humanColor === f ? '✓' : ''}
                </button>
              ))}
            </div>
            <p className="menu-note">
              Sisanya ({activeFactions.filter((f) => f !== humanColor).length})
              dikendalikan AI.
            </p>
          </div>
        )}

        {/* Mode multiplayer: berapa manusia */}
        {mode === 'multi' && (
          <div className="menu-section">
            <label className="menu-label">Jumlah Pemain Manusia</label>
            <div className="seg">
              {activeFactions.map((_, i) => {
                const n = i + 1;
                return (
                  <button
                    key={n}
                    className={`seg-btn ${humanCount === n ? 'on' : ''}`}
                    onClick={() => setHumanCount(n)}
                  >
                    {n}
                  </button>
                );
              })}
            </div>
            <div className="color-legend">
              {activeFactions.map((f, i) => (
                <div key={f} className="legend-item">
                  <span
                    className="swatch"
                    style={{ background: FACTIONS[f].color }}
                  />
                  <span>
                    {FACTIONS[f].name} — {i < humanCount ? 'Manusia' : 'AI'}
                  </span>
                </div>
              ))}
            </div>
            <p className="menu-note">
              Pemain bergiliran di perangkat yang sama.
            </p>
          </div>
        )}

        <button className="btn primary big" onClick={handleStart}>
          Mulai Bermain
        </button>
      </div>
    </div>
  );
}
