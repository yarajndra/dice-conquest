import { FACTIONS, territoriesOf, largestConnectedArea } from '../game/board.js';
import { SUDDEN_DEATH_ROUND } from '../game/engine.js';

export default function Sidebar({ state, isHumanTurn, thinking, onEndTurn, onNewGame }) {
  const { board, numFactions, currentPlayer, round } = state;
  const humanFactions = state.humanFactions ?? new Set();
  const reserves = state.reserves ?? {};

  const totalTerr = Object.keys(board.territories).length;

  const stats = [];
  for (let f = 1; f <= numFactions; f++) {
    const terrs = territoriesOf(board, f);
    const dice = terrs.reduce((s, t) => s + t.dice, 0);
    stats.push({
      faction: f,
      count: terrs.length,
      dice,
      area: largestConnectedArea(board, f),
      reserve: reserves[f] || 0,
    });
  }
  const cur = FACTIONS[currentPlayer];
  const sudden = round > SUDDEN_DEATH_ROUND;

  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark">◆</span>
        <h1 className="logo">DICE CONQUEST</h1>
      </div>

      <div className="turn-banner" style={{ borderColor: cur.color }}>
        <span className="turn-dot" style={{ background: cur.color }} />
        <span className="turn-text">
          {cur.name}
          <span className="turn-who">
            {humanFactions.has(currentPlayer) ? 'giliranmu' : 'AI bergerak'}
          </span>
        </span>
        <span className="turn-round">R{round}</span>
      </div>

      {sudden && (
        <div className="sudden-banner">⚡ Sudden Death — pasukan digenjot</div>
      )}

      {/* Bar keseimbangan kekuatan */}
      <div className="power-bar">
        {stats
          .filter((s) => s.count > 0)
          .map((s) => (
            <div
              key={s.faction}
              className="power-seg"
              style={{
                flex: s.count,
                background: FACTIONS[s.faction].color,
              }}
              title={`${FACTIONS[s.faction].name}: ${s.count}/${totalTerr}`}
            />
          ))}
      </div>

      <div className="stats">
        {stats.map((s) => {
          const f = FACTIONS[s.faction];
          const dead = s.count === 0;
          const active = s.faction === currentPlayer;
          return (
            <div
              key={s.faction}
              className={`stat-row ${dead ? 'dead' : ''} ${active ? 'active' : ''}`}
            >
              <span className="swatch" style={{ background: f.color }} />
              <span className="stat-name">
                {f.name}
                {humanFactions.has(s.faction) && <span className="you-tag">KAMU</span>}
              </span>
              {dead ? (
                <span className="stat-nums">tersingkir</span>
              ) : (
                <span className="stat-nums">
                  <b>{s.count}</b> wil · {s.dice} psk
                  {s.reserve > 0 && <span className="reserve">+{s.reserve}◆</span>}
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="controls">
        <button
          className="btn primary"
          disabled={!isHumanTurn || thinking}
          onClick={onEndTurn}
        >
          {thinking ? 'AI berpikir…' : 'Akhiri Giliran'}
        </button>
        <button className="btn ghost" onClick={onNewGame}>
          Menu
        </button>
      </div>

      <div className="hint">
        <p className="hint-title">Cara main</p>
        <p>Pilih wilayahmu (min. 2 pasukan), lalu serang tetangga musuh yang menyala.</p>
        <p>Total dadumu harus melebihi lawan — seri berarti kalah.</p>
        <p>Akhiri giliran untuk memperoleh pasukan sebanyak wilayah terhubung terbesarmu. Kelebihan disimpan sebagai cadangan (◆).</p>
      </div>
    </aside>
  );
}
