import { useState, useRef, useEffect, useCallback } from 'react';
import Board from './components/Board.jsx';
import Sidebar from './components/Sidebar.jsx';
import BattlePopup from './components/BattlePopup.jsx';
import Menu from './components/Menu.jsx';
import { newGame, canAttack, resolveAttack, endTurn } from './game/engine.js';
import { chooseMove } from './ai/bot.js';
import { FACTIONS, isFactionAlive } from './game/board.js';

export default function App() {
  // config: null = di menu. Diisi { numFactions, humanFactions:Set, aiFactions:Set }
  const [config, setConfig] = useState(null);

  // Sumber kebenaran game disimpan di ref supaya tidak basi di dalam closure async.
  const gameRef = useRef(null);
  const [, forceRender] = useState(0);
  const rerender = useCallback(() => forceRender((n) => n + 1), []);

  const [selected, setSelected] = useState(null);
  const [attackable, setAttackable] = useState(new Set());
  const [thinking, setThinking] = useState(false);
  const aiRunning = useRef(false);

  const state = gameRef.current;

  // Mulai game dari konfigurasi menu
  function startGame(cfg) {
    const g = newGame({
      numFactions: cfg.numFactions,
      humanFaction: [...cfg.humanFactions][0] ?? 0,
      seed: Date.now(),
    });
    g.humanFactions = cfg.humanFactions; // Set<number> faksi yang dikontrol manusia
    gameRef.current = g;
    setConfig(cfg);
    setSelected(null);
    aiRunning.current = false;
    rerender();
  }

  function backToMenu() {
    gameRef.current = null;
    setConfig(null);
    setSelected(null);
    aiRunning.current = false;
  }

  const isHuman = (faction) => state?.humanFactions?.has(faction);
  const isHumanTurn =
    state && state.phase === 'play' && isHuman(state.currentPlayer);

  // Hitung wilayah yang bisa diserang dari 'selected'
  useEffect(() => {
    if (!state || selected == null) {
      setAttackable(new Set());
      return;
    }
    const from = state.board.territories[selected];
    const set = new Set();
    for (const n of from.neighbors) {
      if (canAttack(state, selected, n)) set.add(n);
    }
    setAttackable(set);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, state, state?.currentPlayer]);

  function handleSelect(id) {
    if (!isHumanTurn) return;
    const t = state.board.territories[id];

    if (selected != null && attackable.has(id)) {
      resolveAttack(state, selected, id);
      setSelected(null);
      rerender();
      return;
    }
    if (t.owner === state.currentPlayer && t.dice >= 2) {
      setSelected(id === selected ? null : id);
    } else {
      setSelected(null);
    }
  }

  function handleEndTurn() {
    if (!isHumanTurn) return;
    setSelected(null);
    endTurn(state);
    rerender();
  }

  // ---- Loop giliran AI ----
  // Dipicu tiap kali currentPlayer berubah. Membaca gameRef.current (selalu segar).
  useEffect(() => {
    if (!state || state.phase !== 'play') return;
    if (isHuman(state.currentPlayer)) return;
    if (aiRunning.current) return;

    aiRunning.current = true;
    setThinking(true);
    let cancelled = false;

    async function runAiTurn() {
      const g = gameRef.current;
      const ai = g.currentPlayer;
      await sleep(400);

      let safety = 0;
      while (!cancelled && safety < 60) {
        const move = chooseMove(gameRef.current, ai, 0.5);
        if (!move) break;
        resolveAttack(gameRef.current, move.fromId, move.toId);
        rerender();
        await sleep(600);
        if (gameRef.current.phase === 'gameover') break;
        safety++;
      }

      if (!cancelled && gameRef.current.phase === 'play') {
        endTurn(gameRef.current);
        rerender();
      }

      aiRunning.current = false;
      setThinking(false);
    }

    runAiTurn();

    return () => {
      cancelled = true;
      aiRunning.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.currentPlayer, state?.phase]);

  // ---- Render ----
  if (!config || !state) {
    return <Menu onStart={startGame} />;
  }

  return (
    <div className="app">
      <Sidebar
        state={state}
        isHumanTurn={isHumanTurn}
        thinking={thinking}
        onEndTurn={handleEndTurn}
        onNewGame={backToMenu}
      />

      <main className="stage">
        <Board
          board={state.board}
          currentPlayer={state.currentPlayer}
          selected={selected}
          attackable={attackable}
          onSelect={handleSelect}
        />
        <BattlePopup battle={state.lastBattle} />

        {state.phase === 'gameover' && (
          <div className="overlay">
            <div className="overlay-card">
              <div
                className="winner-crest"
                style={{ background: `linear-gradient(180deg, ${FACTIONS[state.winner].color}, ${FACTIONS[state.winner].dark})` }}
              >
                ★
              </div>
              <h2>
                {isHuman(state.winner)
                  ? 'Kemenangan!'
                  : `Faksi ${FACTIONS[state.winner].name} Menang`}
              </h2>
              <p className="overlay-sub">
                {isHuman(state.winner)
                  ? `Kamu menguasai seluruh peta dalam ${state.round} ronde.`
                  : `Peta ditaklukkan dalam ${state.round} ronde.`}
              </p>
              <button className="btn primary big" onClick={backToMenu}>
                Kembali ke Menu
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}
