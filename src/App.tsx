import { useEffect, useState } from 'react';
import { GameView } from './components/GameView.tsx';
import { OptionsModal } from './components/OptionsModal.tsx';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton.tsx';
import { ServerBrowserModal } from './components/ServerBrowserModal.tsx';
import { SkinEditorModal } from './components/SkinEditorModal.tsx';
import { TitlePanorama } from './components/TitlePanorama.tsx';
import { WorldSelectModal } from './components/WorldSelectModal.tsx';
import { soundEngine } from './game/audio.ts';
import {
  DEFAULT_SKIN,
  SKIN_PRESETS,
  type PlayerOptions,
  type ServerInfo,
  type WorldConfig,
} from './game/types.ts';

const SPLASHES = [
  'Watch out for Sharks!',
  'Plains, Deserts & Snowy Taiga!',
  'Try Fantasy Mode!',
  'New Skin & Entity Editor!',
  '3rd & 4th Person Camera!',
  'Multiplayer Servers Live!',
];

const DEFAULT_WORLDS: WorldConfig[] = [
  {
    id: 'ocean-survival',
    name: 'Biome & Coral Survival',
    seed: 90412,
    gameMode: 'survival',
    worldType: 'normal',
    fantasyMode: false,
    createdAt: Date.now() - 86400000,
  },
  {
    id: 'fantasy-kingdom',
    name: 'Fantasy Dragon Isles',
    seed: 55109,
    gameMode: 'creative',
    worldType: 'normal',
    fantasyMode: true,
    createdAt: Date.now() - 43200000,
  },
];

const DEFAULT_OPTIONS: PlayerOptions = {
  playerName: `Diver${Math.floor(100 + Math.random() * 900)}`,
  skinColor: '#06b6d4',
  skin: DEFAULT_SKIN,
  renderDistance: 3,
  touchControls: 'on',
  autoJump: true,
  soundEnabled: true,
  fov: 74,
  fantasyMode: false,
};

type Screen = 'title' | 'worlds' | 'servers' | 'options' | 'skins' | 'playing';

export default function App() {
  const [screen, setScreen] = useState<Screen>('title');
  const [splashIdx] = useState(() => Math.floor(Math.random() * SPLASHES.length));

  const [worlds, setWorlds] = useState<WorldConfig[]>(() => {
    try {
      const saved = localStorage.getItem('mcpe_090_worlds');
      if (saved) {
        const parsed = JSON.parse(saved) as WorldConfig[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_WORLDS;
  });

  const [options, setOptions] = useState<PlayerOptions>(() => {
    try {
      const v2 = localStorage.getItem('mcpe_090_options_v2');
      if (v2) {
        const parsed = JSON.parse(v2) as Partial<PlayerOptions>;
        return {
          ...DEFAULT_OPTIONS,
          ...parsed,
          skin: { ...DEFAULT_SKIN, ...(parsed.skin || {}) },
        };
      }
      const legacy = localStorage.getItem('mcpe_090_options');
      if (legacy) {
        const parsed = JSON.parse(legacy) as Partial<PlayerOptions>;
        return {
          ...DEFAULT_OPTIONS,
          ...parsed,
          touchControls: parsed.touchControls === 'off' ? 'off' : 'on',
          autoJump: parsed.autoJump ?? true,
          skin: { ...DEFAULT_SKIN, ...(parsed.skin || {}) },
        };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_OPTIONS;
  });

  const [activeWorld, setActiveWorld] = useState<WorldConfig>(worlds[0]);
  const [activeServer, setActiveServer] = useState<ServerInfo | null>(null);

  useEffect(() => {
    soundEngine.enabled = options.soundEnabled;
    try {
      localStorage.setItem('mcpe_090_options_v2', JSON.stringify(options));
    } catch {
      // ignore
    }
  }, [options]);

  useEffect(() => {
    try {
      localStorage.setItem('mcpe_090_worlds', JSON.stringify(worlds));
    } catch {
      // ignore
    }
  }, [worlds]);

  const handlePlayWorld = (w: WorldConfig) => {
    setActiveServer(null);
    setActiveWorld(w);
    setScreen('playing');
  };

  const handleLaunchFantasy = () => {
    soundEngine.playClick();
    setOptions((prev) => ({ ...prev, fantasyMode: true }));
    setActiveServer(null);
    setActiveWorld({
      id: `fantasy-${Date.now()}`,
      name: 'Fantasy Realm',
      seed: 55109,
      gameMode: 'creative',
      worldType: 'normal',
      fantasyMode: true,
      createdAt: Date.now(),
    });
    setScreen('playing');
  };

  const handleJoinServer = (srv: ServerInfo) => {
    setActiveServer(srv);
    setActiveWorld({
      id: `srv-${srv.id}`,
      name: srv.name,
      seed: srv.seed,
      gameMode: srv.gameMode,
      worldType: srv.worldType || 'normal',
      fantasyMode: srv.fantasyMode ?? options.fantasyMode,
      createdAt: Date.now(),
      isMultiplayer: true,
      serverId: srv.id,
    });
    setScreen('playing');
  };

  if (screen === 'playing') {
    return (
      <GameView
        world={activeWorld}
        server={activeServer}
        options={options}
        onUpdateOptions={setOptions}
        onUpdateWorld={(updated) => {
          setActiveWorld(updated);
          setWorlds((prev) => prev.map((w) => (w.id === updated.id ? updated : w)));
        }}
        onExit={() => {
          setActiveServer(null);
          setScreen('title');
        }}
      />
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#1e3a5f]">
      <OfflineIndicator />
      <TitlePanorama />

      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at center, rgba(10, 22, 38, 0.15) 20%, rgba(10, 22, 38, 0.58) 100%)',
        }}
      />

      {screen === 'title' && (
        <div className="relative z-20 w-full h-full overflow-y-auto flex flex-col items-center justify-between gap-6 p-4 sm:p-6">
          <div className="w-full flex justify-between items-start text-xs text-white/90">
            <span className="bg-black/45 px-2.5 py-1">v0.9.0 alpha · Biomes &amp; Ocean</span>
            <span className="bg-black/45 px-2.5 py-1">
              {options.playerName} · {SKIN_PRESETS[options.skin.preset]?.label || 'Custom'}
            </span>
          </div>

          <div className="flex flex-col items-center gap-7 max-w-md w-full">
            <div className="relative flex flex-col items-center select-none">
              <div
                className="text-4xl sm:text-6xl font-bold tracking-wider text-[#dcdcdc] text-center leading-none"
                style={{
                  textShadow:
                    '0 4px 0 #3f3f3f, 0 7px 0 #1f1f1f, 3px 3px 0 #2b2b2b, -2px -2px 0 #5c5c5c',
                }}
              >
                MINECRAFT
              </div>
              <div
                className="mt-1.5 text-sm sm:text-base tracking-[0.28em] font-bold text-[#e5e7eb] uppercase"
                style={{ textShadow: '2px 2px 0 #1f2937' }}
              >
                POCKET EDITION
              </div>

              <div
                className="mc-splash mt-3 sm:absolute sm:-right-10 sm:-bottom-5 text-xs sm:text-sm font-bold text-[#facc15] whitespace-nowrap"
                style={{ textShadow: '2px 2px 0 #3f3000' }}
              >
                {SPLASHES[splashIdx]}
              </div>
            </div>

            <div className="flex flex-col gap-2.5 w-full max-w-xs mt-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setScreen('worlds');
                }}
                className="mc-btn mc-btn-green py-3 text-base font-bold tracking-wide"
              >
                Play
              </button>

              <button
                type="button"
                onClick={handleLaunchFantasy}
                className="mc-btn py-3 text-base font-bold tracking-wide bg-[#7e22ce] border-t-[#c084fc] border-l-[#c084fc] border-r-[#4c1d95] border-b-[#3b0764] text-[#fef08a]"
              >
                Fantasy
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setScreen('servers');
                }}
                className="mc-btn py-3 text-base font-bold tracking-wide"
              >
                Multiplayer Servers
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setScreen('skins');
                  }}
                  className="mc-btn py-2.5 text-xs font-bold tracking-wide"
                >
                  Skin Editor
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setScreen('options');
                  }}
                  className="mc-btn py-2.5 text-xs font-bold tracking-wide"
                >
                  Options
                </button>
              </div>

              <PWAInstallButton />
            </div>
          </div>

          <div className="w-full flex flex-wrap justify-between items-center gap-2 text-[11px] text-white/85">
            <span className="bg-black/45 px-2.5 py-1">
              Biomes · Caves · Fantasy Dragons · Sharks · 3rd/4th Person
            </span>
            <span className="bg-black/45 px-2.5 py-1">
              Classic 0.9.0 Web Sandbox
            </span>
          </div>
        </div>
      )}

      {screen === 'worlds' && (
        <WorldSelectModal
          worlds={worlds}
          onPlayWorld={handlePlayWorld}
          onCreateWorld={(w) => setWorlds((prev) => [w, ...prev])}
          onUpdateWorld={(updated) => setWorlds((prev) => prev.map((w) => (w.id === updated.id ? updated : w)))}
          onDeleteWorld={(id) => setWorlds((prev) => prev.filter((w) => w.id !== id))}
          onOpenServers={() => setScreen('servers')}
          onClose={() => setScreen('title')}
        />
      )}

      {screen === 'servers' && (
        <ServerBrowserModal
          playerName={options.playerName}
          onJoinServer={handleJoinServer}
          onClose={() => setScreen('title')}
        />
      )}

      {screen === 'skins' && (
        <SkinEditorModal
          skin={options.skin}
          onChange={(nextSkin) =>
            setOptions((prev) => ({
              ...prev,
              skin: nextSkin,
              skinColor: nextSkin.shirtColor,
            }))
          }
          onClose={() => setScreen('title')}
        />
      )}

      {screen === 'options' && (
        <OptionsModal
          options={options}
          onChange={setOptions}
          onClose={() => setScreen('title')}
        />
      )}
    </div>
  );
}
