import { FACTIONS } from '../game/board.js';

const HEX_W = 66;
const HEX_H = 58;
const V_SPACING = HEX_H * 0.76;

function hexPoints(cx, cy, w, h) {
  const dx = w / 2;
  const dy = h / 2;
  return [
    [cx, cy - dy],
    [cx + dx, cy - dy / 2],
    [cx + dx, cy + dy / 2],
    [cx, cy + dy],
    [cx - dx, cy + dy / 2],
    [cx - dx, cy - dy / 2],
  ]
    .map((p) => p.join(','))
    .join(' ');
}

export default function Board({ board, currentPlayer, selected, attackable, onSelect }) {
  const width = board.cols * HEX_W + HEX_W;
  const height = board.rows * V_SPACING + HEX_H;

  const cells = Object.values(board.territories).map((t) => {
    const offset = t.row % 2 === 0 ? 0 : HEX_W / 2;
    const cx = t.col * HEX_W + offset + HEX_W / 2;
    const cy = t.row * V_SPACING + HEX_H / 2;
    return { ...t, cx, cy };
  });

  return (
    <svg
      className="board-svg"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        {Object.values(FACTIONS).map((f) => (
          <linearGradient key={f.id} id={`grad-${f.id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={f.color} />
            <stop offset="100%" stopColor={f.dark} />
          </linearGradient>
        ))}

        <filter id="glow-white" x="-50%" y="-50%" width="200%" height="200%">
          <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#ffffff" floodOpacity="0.9" />
        </filter>
        <filter id="glow-attack" x="-50%" y="-50%" width="200%" height="200%">
          <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#ff5a5f" floodOpacity="0.95" />
        </filter>
        <filter id="hex-shadow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#000" floodOpacity="0.45" />
        </filter>
      </defs>

      {cells.map((t) => {
        const isSelected = selected === t.id;
        const isAttackable = attackable.has(t.id);
        const isMine = t.owner === currentPlayer;

        let stroke = 'rgba(0,0,0,0.4)';
        let strokeW = 2;
        let filter = 'url(#hex-shadow)';
        let cls = 'hex';

        if (isSelected) {
          stroke = '#ffffff';
          strokeW = 3.5;
          filter = 'url(#glow-white)';
          cls = 'hex selected';
        } else if (isAttackable) {
          stroke = '#ff8b8f';
          strokeW = 3;
          filter = 'url(#glow-attack)';
          cls = 'hex attackable';
        }

        return (
          <g
            key={t.id}
            className={cls}
            onClick={() => onSelect(t.id)}
            style={{ cursor: isMine || isAttackable ? 'pointer' : 'default' }}
          >
            <polygon
              points={hexPoints(t.cx, t.cy, HEX_W - 4, HEX_H - 4)}
              fill={`url(#grad-${t.owner})`}
              stroke={stroke}
              strokeWidth={strokeW}
              filter={filter}
            />
            <polygon
              points={hexPoints(t.cx, t.cy - 1, HEX_W - 10, HEX_H - 12)}
              fill="none"
              stroke="rgba(255,255,255,0.18)"
              strokeWidth="1.5"
              pointerEvents="none"
            />
            <text x={t.cx} y={t.cy + 6} textAnchor="middle" className="hex-dice">
              {t.dice}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
