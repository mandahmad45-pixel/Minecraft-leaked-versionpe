import { useState } from 'react';
import { soundEngine } from '../game/audio.ts';
import type { GameMode, WorldConfig } from '../game/types.ts';

interface WorldSelectModalProps {
  worlds: WorldConfig[];
  onPlayWorld: (world: WorldConfig) => void;
  onCreateWorld: (world: WorldConfig) => void;
  onDeleteWorld: (id: string) => void;
  onOpenServers: () => void;
  onClose: () => void;
}

export function WorldSelectModal({
  worlds,
  onPlayWorld,
  onCreateWorld,
  onDeleteWorld,
  onOpenServers,
  onClose,
}: WorldSelectModalProps) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('Biome & Coral World');
  const [seedInput, setSeedInput] = useState('90412');
  const [gameMode, setGameMode] = useState<GameMode>('survival');
  const [fantasyMode, setFantasyMode] = useState(false);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    soundEngine.playClick();
    const parsedSeed = Number(seedInput);
    const seed = Number.isFinite(parsedSeed) && seedInput.trim() !== ''
      ? Math.floor(parsedSeed)
      : Math.floor(Math.random() * 999999);

    const newWorld: WorldConfig = {
      id: `world-${Date.now()}`,
      name: name.trim() || 'My Minecraft World',
      seed,
      gameMode,
      fantasyMode,
      createdAt: Date.now(),
    };
    onCreateWorld(newWorld);
    setCreating(false);
    onPlayWorld(newWorld);
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col mc-dirt-bg text-white">
      {/* Classic MCPE 0.9.0 Top Header */}
      <header className="flex items-center justify-between gap-4 px-5 py-3 bg-[#1e1510]/90 border-b-4 border-[#0e0a07]">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            if (creating) setCreating(false);
            else onClose();
          }}
          className="mc-btn px-4 py-2 text-xs whitespace-nowrap shrink-0"
        >
          Back
        </button>

        <h1 className="text-lg md:text-xl font-bold tracking-wide text-center truncate">
          {creating ? 'Create New World' : 'Select World'}
        </h1>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenServers();
            }}
            className="mc-btn px-3 py-2 text-xs whitespace-nowrap"
          >
            Servers
          </button>
          {!creating && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setCreating(true);
              }}
              className="mc-btn mc-btn-green px-3 py-2 text-xs whitespace-nowrap"
            >
              New
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 overflow-y-auto p-4 md:p-6 flex justify-center">
        {creating ? (
          <form onSubmit={handleCreate} className="w-full max-w-lg mc-panel p-5 flex flex-col gap-4 self-start">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-[#222]">World Name</span>
              <input
                type="text"
                maxLength={28}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="bg-[#212121] text-white px-3 py-2 border-2 border-[#555] outline-none focus:border-[#facc15] mc-body-font text-xl"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-[#222]">World Seed</span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={seedInput}
                  onChange={(e) => setSeedInput(e.target.value)}
                  placeholder="Random"
                  className="flex-1 bg-[#212121] text-white px-3 py-2 border-2 border-[#555] outline-none focus:border-[#facc15] mc-body-font text-xl"
                />
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setSeedInput(String(Math.floor(Math.random() * 999999)));
                  }}
                  className="mc-btn px-3 py-2 text-xs whitespace-nowrap"
                >
                  Random
                </button>
              </div>
            </label>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-[#222]">Game Mode</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setGameMode('survival');
                  }}
                  className={`mc-btn py-2.5 text-xs ${gameMode === 'survival' ? 'mc-btn-green' : ''}`}
                >
                  Survival (Sharks &amp; O2)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setGameMode('creative');
                  }}
                  className={`mc-btn py-2.5 text-xs ${gameMode === 'creative' ? 'mc-btn-green' : ''}`}
                >
                  Creative (Fly &amp; Build)
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-xs font-bold text-[#222]">Fantasy Mode (Dragons, Fairies &amp; Crystals)</span>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setFantasyMode((v) => !v);
                }}
                className={`mc-btn px-4 py-1.5 text-xs ${fantasyMode ? 'mc-btn-green' : ''}`}
              >
                {fantasyMode ? 'Fantasy: ON' : 'Fantasy: OFF'}
              </button>
            </div>

            <button type="submit" className="mc-btn mc-btn-green py-3 text-sm mt-2">
              Create World!
            </button>
          </form>
        ) : (
          <div className="w-full max-w-3xl flex flex-col gap-3">
            {worlds.map((w) => (
              <div
                key={w.id}
                className="bg-[#1b1410]/90 border-2 border-[#4d3c2e] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex flex-col gap-1">
                  <div className="text-base font-bold text-[#fef08a]">{w.name}</div>
                  <div className="text-xs text-[#b7a99a] mc-body-font text-lg">
                    {w.gameMode === 'survival' ? 'Survival Mode' : 'Creative Mode'} · Seed {w.seed} · Ocean World 0.9.0
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onPlayWorld(w);
                    }}
                    className="mc-btn mc-btn-green px-5 py-2 text-xs whitespace-nowrap"
                  >
                    Play
                  </button>
                  {worlds.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onDeleteWorld(w.id);
                      }}
                      className="mc-btn px-3 py-2 text-xs text-[#fca5a5] whitespace-nowrap"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
