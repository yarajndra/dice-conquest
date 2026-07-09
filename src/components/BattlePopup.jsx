import { FACTIONS } from '../game/board.js';

// Posisi pip untuk tiap nilai dadu (grid 3x3, koordinat 0..2)
const PIPS = {
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [2, 0], [0, 2], [2, 2]],
  5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
  6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
};

function Die({ value, color, delay }) {
  return (
    <div className="die3d" style={{ borderColor: color, animationDelay: `${delay}ms` }}>
      <div className="die-face">
        {PIPS[value].map(([c, r], i) => (
          <span
            key={i}
            className="pip"
            style={{ gridColumn: c + 1, gridRow: r + 1, background: color }}
          />
        ))}
      </div>
    </div>
  );
}

function DiceRow({ rolls, color }) {
  return (
    <div className="dice-row">
      {rolls.map((v, i) => (
        <Die key={i} value={v} color={color} delay={i * 70} />
      ))}
    </div>
  );
}

export default function BattlePopup({ battle }) {
  if (!battle) return null;
  const atkColor = FACTIONS[battle.attacker].color;
  const defColor = FACTIONS[battle.defender].color;

  return (
    <div
      key={`${battle.fromId}-${battle.toId}-${battle.atkSum}-${battle.defSum}`}
      className={`battle-popup ${battle.success ? 'win' : 'lose'}`}
    >
      <div className="battle-side">
        <div className="battle-label" style={{ color: atkColor }}>
          {FACTIONS[battle.attacker].name}
        </div>
        <DiceRow rolls={battle.atkRolls} color={atkColor} />
        <div className="battle-sum" style={{ color: atkColor }}>{battle.atkSum}</div>
      </div>

      <div className="battle-vs">
        <div className="vs-text">VS</div>
        <div className={`battle-result ${battle.success ? 'win' : 'lose'}`}>
          {battle.success ? 'DIREBUT' : 'GAGAL'}
        </div>
      </div>

      <div className="battle-side">
        <div className="battle-label" style={{ color: defColor }}>
          {FACTIONS[battle.defender].name}
        </div>
        <DiceRow rolls={battle.defRolls} color={defColor} />
        <div className="battle-sum" style={{ color: defColor }}>{battle.defSum}</div>
      </div>
    </div>
  );
}
