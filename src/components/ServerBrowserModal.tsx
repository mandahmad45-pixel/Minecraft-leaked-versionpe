import { useCallback, useEffect, useState } from 'react';
import { soundEngine } from '../game/audio.ts';
import type { GameMode, ServerInfo } from '../game/types.ts';

interface ServerBrowserModalProps {
  playerName: string;
  onJoinServer: (server: ServerInfo) => void;
  onClose: () => void;
}

export function ServerBrowserModal({ playerName, onJoinServer, onClose }: ServerBrowserModalProps) {
  const [servers, setServers] = useState<ServerInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const [newName, setNewName] = useState('Shark Cove SMP');
  const [newMotd, setNewMotd] = useState('Swim with sharks & build coral bases');
  const [newMode, setNewMode] = useState<GameMode>('survival');
  const [newSeed, setNewSeed] = useState('90412');
  const [creating, setCreating] = useState(false);

  const fetchServers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/servers');
      if (!res.ok) throw new Error('Failed to reach server list');
      const data = (await res.json()) as { servers: ServerInfo[] };
      setServers(data.servers);
    } catch {
      setError('Could not load multiplayer servers. Please refresh.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchServers();
  }, [fetchServers]);

  const handleHostServer = async (e: React.FormEvent) => {
    e.preventDefault();
    soundEngine.playClick();
    setCreating(true);
    try {
      const res = await fetch('/api/servers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newName.trim() || 'Custom Ocean Server',
          motd: newMotd.trim() || 'MCPE 0.9.0 Ocean World',
          gameMode: newMode,
          seed: Number(newSeed) || Math.floor(Math.random() * 999999),
          maxPlayers: 16,
        }),
      });
      if (!res.ok) throw new Error('Failed to create server');
      const data = (await res.json()) as { server: ServerInfo };
      setAdding(false);
      onJoinServer(data.server);
    } catch {
      setError('Could not create server room.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col mc-dirt-bg text-white">
      <header className="flex items-center justify-between gap-4 px-5 py-3 bg-[#1e1510]/90 border-b-4 border-[#0e0a07]">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            if (adding) setAdding(false);
            else onClose();
          }}
          className="mc-btn px-4 py-2 text-xs whitespace-nowrap shrink-0"
        >
          Back
        </button>

        <h1 className="text-lg md:text-xl font-bold tracking-wide text-center truncate">
          {adding ? 'Host Multiplayer Server' : 'MCPE 0.9.0 Servers'}
        </h1>

        <div className="flex items-center gap-2 shrink-0">
          {!adding && (
            <>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  fetchServers();
                }}
                className="mc-btn px-3 py-2 text-xs whitespace-nowrap"
              >
                Refresh
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setAdding(true);
                }}
                className="mc-btn mc-btn-green px-3 py-2 text-xs whitespace-nowrap"
              >
                Add Server
              </button>
            </>
          )}
        </div>
      </header>

      <main className="flex-1 overflow-y-auto p-4 md:p-6 flex justify-center">
        {adding ? (
          <form onSubmit={handleHostServer} className="w-full max-w-lg mc-panel p-5 flex flex-col gap-4 self-start">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-[#222]">Server Name</span>
              <input
                type="text"
                maxLength={32}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="bg-[#212121] text-white px-3 py-2 border-2 border-[#555] outline-none focus:border-[#facc15] mc-body-font text-xl"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-[#222]">Server MOTD / Description</span>
              <input
                type="text"
                maxLength={64}
                value={newMotd}
                onChange={(e) => setNewMotd(e.target.value)}
                className="bg-[#212121] text-white px-3 py-2 border-2 border-[#555] outline-none focus:border-[#facc15] mc-body-font text-xl"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-[#222]">Ocean World Seed</span>
              <input
                type="text"
                value={newSeed}
                onChange={(e) => setNewSeed(e.target.value)}
                className="bg-[#212121] text-white px-3 py-2 border-2 border-[#555] outline-none focus:border-[#facc15] mc-body-font text-xl"
              />
            </label>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-[#222]">Game Mode</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setNewMode('survival');
                  }}
                  className={`mc-btn py-2.5 text-xs ${newMode === 'survival' ? 'mc-btn-green' : ''}`}
                >
                  Survival
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setNewMode('creative');
                  }}
                  className={`mc-btn py-2.5 text-xs ${newMode === 'creative' ? 'mc-btn-green' : ''}`}
                >
                  Creative
                </button>
              </div>
            </div>

            <button type="submit" disabled={creating} className="mc-btn mc-btn-green py-3 text-sm mt-2">
              {creating ? 'Starting Server...' : 'Launch & Join Server'}
            </button>
          </form>
        ) : (
          <div className="w-full max-w-3xl flex flex-col gap-3">
            <div className="text-xs text-[#d6cbbe] px-1">
              Joining as <span className="text-[#facc15] font-bold">{playerName || 'Steve'}</span> · Live WebSocket Multiplayer Rooms
            </div>

            {error && (
              <div className="bg-[#5c1d1d] border-2 border-[#dc2626] p-3 text-xs text-white">
                {error}
              </div>
            )}

            {loading ? (
              <div className="bg-[#1b1410]/90 border-2 border-[#4d3c2e] p-6 text-center text-sm text-[#d6cbbe]">
                Pinging multiplayer servers...
              </div>
            ) : servers.length === 0 ? (
              <div className="bg-[#1b1410]/90 border-2 border-[#4d3c2e] p-6 text-center text-sm text-[#d6cbbe]">
                No servers found. Click Add Server to host your own!
              </div>
            ) : (
              servers.map((srv) => (
                <div
                  key={srv.id}
                  className="bg-[#1b1410]/90 border-2 border-[#4d3c2e] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex items-center gap-3">
                      <span className="text-base font-bold text-[#fef08a] truncate">{srv.name}</span>
                      <span className="text-xs text-[#9ca3af] tabular-nums shrink-0">
                        {srv.playersOnline}/{srv.maxPlayers} players
                      </span>
                    </div>
                    <div className="mc-body-font text-lg text-[#d6cbbe] truncate">{srv.motd}</div>
                    <div className="text-[11px] text-[#9c8c7e]">
                      {srv.address} · {srv.gameMode === 'survival' ? 'Survival' : 'Creative'} · Seed {srv.seed}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onJoinServer(srv);
                    }}
                    className="mc-btn mc-btn-green px-5 py-2.5 text-xs whitespace-nowrap shrink-0"
                  >
                    Join Server
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
}
