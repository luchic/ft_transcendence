import { useEffect, useRef } from "react";

export default function App() {
  const gameRootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let mounted = true;
    let destroyGame: (() => void) | null = null;

    if (!gameRootRef.current) {
      return;
    }

    void import("./game/createGame").then(({ createGame }) => {
      if (!mounted || !gameRootRef.current) {
        return;
      }

      const game = createGame(gameRootRef.current);
      destroyGame = () => {
        game.destroy(true);
      };
    });

    return () => {
      mounted = false;
      destroyGame?.();
    };
  }, []);

  return (
    <main className="app-shell">
      <section className="game-panel">
        <div className="hud">
          <span className="hud__pill">Top-down prototype</span>
          <span className="hud__pill">Server movement</span>
          <span className="hud__pill">React + Phaser + Go</span>
        </div>
        <div ref={gameRootRef} className="game-root" />
      </section>
    </main>
  );
}
