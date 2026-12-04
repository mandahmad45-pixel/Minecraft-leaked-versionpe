import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../game/audio.ts';
import { MinecraftEngine, type HudSnapshot } from '../game/MinecraftEngine.ts';
import {
  BLOCK_DEFS,
  BlockId,
  DEFAULT_HOTBAR,
  PLACEABLE_BLOCKS,
  WORLD_TYPE_OPTIONS,
  type BlockType,
  type CameraPerspective,
  type ChatMessage,
  type GameMode,
  type PlayerOptions,
  type RemotePlayer,
  type ServerInfo,
  type SharkEntityState,
  type WorldConfig,
  type WorldType,
} from '../game/types.ts';
import { OptionsModal } from './OptionsModal.tsx';
import { SkinEditorModal } from './SkinEditorModal.tsx';

interface GameViewProps {
  world: WorldConfig;
  server: ServerInfo | null;
  options: PlayerOptions;
  onUpdateOptions: (next: PlayerOptions) => void;
  onUpdateWorld?: (next: WorldConfig) => void;
  onExit: () => void;
}

const PERSPECTIVE_LABEL: Record<CameraPerspective, string> = {
  first: '1st Person',
  third: '3rd Person',
  fourth: '4th Person',
};

export function GameView({ world, server, options, onUpdateOptions, onUpdateWorld, onExit }: GameViewProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<MinecraftEngine | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const dpadRef = useRef<HTMLDivElement | null>(null);
  const dpadPointerRef = useRef<number | null>(null);
  const breakRepeatRef = useRef<number | null>(null);
  const placeRepeatRef = useRef<number | null>(null);
  const attackRepeatRef = useRef<number | null>(null);
  const touchLookRef = useRef<{
    id: number;
    x: number;
    y: number;
    startX: number;
    startY: number;
    startTime: number;
    moved: boolean;
  } | null>(null);

  const [hotbar, setHotbar] = useState<BlockType[]>(DEFAULT_HOTBAR);
  const [selectedSlot, setSelectedSlot] = useState(0);
  const [holdingHand, setHoldingHand] = useState(false);
  const [mobileSprint, setMobileSprint] = useState(false);
  const [dpadDir, setDpadDir] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [icons, setIcons] = useState<Record<number, string>>({});
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [inventoryTab, setInventoryTab] = useState<'all' | 'blocks' | 'spawn_eggs'>('all');
  const [paused, setPaused] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [showSkinEditor, setShowSkinEditor] = useState(false);
  const [showWorldEditor, setShowWorldEditor] = useState(false);
  const [draftWorldName, setDraftWorldName] = useState(world.name);
  const [draftWorldType, setDraftWorldType] = useState<WorldType>(world.worldType || 'normal');
  const [draftGameMode, setDraftGameMode] = useState<GameMode>(world.gameMode);
  const [draftFantasy, setDraftFantasy] = useState<boolean>(Boolean(world.fantasyMode || options.fantasyMode));
  const [damageFlash, setDamageFlash] = useState(false);
  const [fantasyOn, setFantasyOn] = useState(Boolean(world.fantasyMode || options.fantasyMode));
  const [perspective, setPerspective] = useState<CameraPerspective>('first');
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1024,
  );

  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [onlinePlayers, setOnlinePlayers] = useState<RemotePlayer[]>([]);
  const [showPlayerList, setShowPlayerList] = useState(false);
  const [connectionLost, setConnectionLost] = useState(false);

  const [hud, setHud] = useState<HudSnapshot>({
    health: 20,
    maxHealth: 20,
    oxygen: 20,
    maxOxygen: 20,
    isUnderwater: false,
    isSwimming: false,
    isFlying: false,
    x: 0,
    y: 26,
    z: 0,
    biome: 'Plains',
    perspective: 'first',
    fantasyMode: Boolean(world.fantasyMode || options.fantasyMode),
    targetBlockName: null,
    targetSharkHp: null,
    targetWardenHp: null,
    targetMob: null,
    deathReason: null,
    pointerLocked: false,
  });

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const isTouchDevice =
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0 || viewportWidth <= 1024);
  const showTouchControls =
    options.touchControls === 'on' || (options.touchControls === 'auto' && isTouchDevice);

  const gameMode: GameMode = server ? server.gameMode : world.gameMode;
  const seed = server ? server.seed : world.seed;
  const isMultiplayer = Boolean(server);

  useEffect(() => {
    const blockId = holdingHand ? BlockId.Air : hotbar[selectedSlot];
    engineRef.current?.setHeldBlock(blockId);
  }, [hotbar, selectedSlot, holdingHand]);

  useEffect(() => {
    engineRef.current?.setOptions({
      renderDistance: options.renderDistance,
      fov: options.fov,
      soundEnabled: options.soundEnabled,
      autoJump: options.autoJump !== false,
    });
  }, [options.renderDistance, options.fov, options.soundEnabled, options.autoJump]);

  useEffect(() => {
    engineRef.current?.setSkin(options.skin);
  }, [options.skin]);

  useEffect(() => {
    const anyModal = paused || inventoryOpen || chatOpen || showOptions || showSkinEditor || showWorldEditor;
    engineRef.current?.setPaused(anyModal);
    if (anyModal) {
      if (breakRepeatRef.current) {
        clearInterval(breakRepeatRef.current);
        breakRepeatRef.current = null;
      }
      if (placeRepeatRef.current) {
        clearInterval(placeRepeatRef.current);
        placeRepeatRef.current = null;
      }
      if (attackRepeatRef.current) {
        clearInterval(attackRepeatRef.current);
        attackRepeatRef.current = null;
      }
      dpadPointerRef.current = null;
      setDpadDir({ x: 0, y: 0 });
    }
  }, [paused, inventoryOpen, chatOpen, showOptions, showSkinEditor, showWorldEditor]);

  useEffect(() => {
    return () => {
      if (breakRepeatRef.current) clearInterval(breakRepeatRef.current);
      if (placeRepeatRef.current) clearInterval(placeRepeatRef.current);
      if (attackRepeatRef.current) clearInterval(attackRepeatRef.current);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const active = document.activeElement;
      if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) return;
      if (e.code >= 'Digit1' && e.code <= 'Digit9') {
        const idx = Number(e.code.replace('Digit', '')) - 1;
        setHoldingHand(false);
        setSelectedSlot(idx);
      } else if (e.code === 'Digit0' || e.code === 'KeyH') {
        setHoldingHand((v) => !v);
      } else if (e.code === 'KeyI' || e.code === 'Tab') {
        e.preventDefault();
        setInventoryOpen((v) => !v);
      }
    };
    const onWheel = (e: WheelEvent) => {
      if (paused || inventoryOpen || chatOpen || showSkinEditor || showWorldEditor) return;
      setHoldingHand(false);
      setSelectedSlot((prev) => (e.deltaY > 0 ? (prev + 1) % 9 : (prev + 8) % 9));
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('wheel', onWheel);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('wheel', onWheel);
    };
  }, [paused, inventoryOpen, chatOpen, showSkinEditor, showWorldEditor]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const initialFantasy = Boolean(world.fantasyMode || options.fantasyMode);
    const engine = new MinecraftEngine(mount, {
      seed,
      gameMode,
      worldType: world.worldType || 'normal',
      renderDistance: options.renderDistance,
      fov: options.fov,
      fantasyMode: initialFantasy,
      skin: options.skin,
      isMultiplayer,
      autoJump: options.autoJump !== false,
      onDamageFlash: () => {
        setDamageFlash(true);
        window.setTimeout(() => setDamageFlash(false), 260);
      },
      callbacks: {
        onHudUpdate: (snap) => setHud(snap),
        onIconsReady: (iconMap) => setIcons(iconMap),
        onPerspectiveChange: (p) => setPerspective(p),
        onChatKey: () => setChatOpen(true),
        onPauseKey: () => {
          setInventoryOpen(false);
          setChatOpen(false);
          setShowSkinEditor(false);
          setShowWorldEditor(false);
          setPaused((p) => !p);
        },
        onBlockSet: (x, y, z, blockId) => {
          if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ type: 'block:set', x, y, z, blockId }));
          }
        },
        onPlayerMove: (st) => {
          if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ type: 'player:move', ...st }));
          }
        },
        onSharkHit: (sharkId, damage) => {
          if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ type: 'shark:hit', sharkId, damage }));
          }
        },
      },
    });
    engineRef.current = engine;
    engine.setHeldBlock(DEFAULT_HOTBAR[0]);

    let reconnectTimer: number | null = null;
    let closedByUser = false;

    const connectWebSocket = () => {
      if (!server || closedByUser) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnectionLost(false);
        ws.send(
          JSON.stringify({
            type: 'join',
            serverId: server.id,
            playerName: options.playerName || 'Steve',
            skinColor: options.skin.shirtColor || options.skinColor || '#06b6d4',
            skin: options.skin,
          }),
        );
      };

      ws.onmessage = (ev) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(ev.data as string) as Record<string, unknown>;
        } catch {
          return;
        }

        const type = String(msg.type || '');
        if (type === 'init') {
          const players = (msg.players as RemotePlayer[]) || [];
          const changes = (msg.blockChanges as Array<{ key: string; blockId: BlockType }>) || [];
          const sharks = (msg.sharks as SharkEntityState[]) || [];
          const chat = (msg.chat as ChatMessage[]) || [];

          setOnlinePlayers(players);
          for (const p of players) engine.upsertRemotePlayer(p);
          if (changes.length > 0) engine.applyRemoteBlockUpdates(changes);
          engine.syncServerSharks(sharks);
          setChatMessages(chat);
        } else if (type === 'player:joined') {
          const p = msg.player as RemotePlayer;
          engine.upsertRemotePlayer(p);
          setOnlinePlayers((prev) => (prev.some((x) => x.id === p.id) ? prev : [...prev, p]));
        } else if (type === 'player:left') {
          const pid = String(msg.playerId);
          engine.removeRemotePlayer(pid);
          setOnlinePlayers((prev) => prev.filter((x) => x.id !== pid));
        } else if (type === 'player:moved') {
          const p = msg.player as RemotePlayer;
          engine.upsertRemotePlayer(p);
        } else if (type === 'block:updated') {
          engine.setBlockFromNetwork(
            Number(msg.x),
            Number(msg.y),
            Number(msg.z),
            Number(msg.blockId) as BlockType,
          );
        } else if (type === 'entities:state') {
          const sharks = (msg.sharks as SharkEntityState[]) || [];
          engine.syncServerSharks(sharks);
        } else if (type === 'player:damaged') {
          engine.applyExternalDamage(
            Number(msg.amount) || 4,
            String(msg.source || 'shark'),
            Number(msg.knockbackX) || 0,
            Number(msg.knockbackZ) || 0,
          );
        } else if (type === 'chat:message') {
          const cm = msg.message as ChatMessage;
          setChatMessages((prev) => [...prev.slice(-39), cm]);
        }
      };

      ws.onclose = () => {
        if (!closedByUser) {
          setConnectionLost(true);
          reconnectTimer = window.setTimeout(connectWebSocket, 2500);
        }
      };
    };

    if (server) {
      connectWebSocket();
    }

    return () => {
      closedByUser = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      wsRef.current?.close();
      wsRef.current = null;
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed, isMultiplayer, server?.id]);

  const openWorldEditor = () => {
    soundEngine.playClick();
    engineRef.current?.exitPointerLock();
    setDraftWorldName(world.name);
    setDraftWorldType(world.worldType || 'normal');
    setDraftGameMode(world.gameMode);
    setDraftFantasy(fantasyOn);
    setShowWorldEditor(true);
  };

  const applyWorldEdit = (e: React.FormEvent) => {
    e.preventDefault();
    soundEngine.playClick();
    if (!isMultiplayer) {
      const nextWorld: WorldConfig = {
        ...world,
        name: draftWorldName.trim() || world.name,
        worldType: draftWorldType,
        gameMode: draftGameMode,
        fantasyMode: draftFantasy,
      };
      engineRef.current?.setWorldConfig({
        worldType: draftWorldType,
        fantasyMode: draftFantasy,
        gameMode: draftGameMode,
      });
      setFantasyOn(draftFantasy);
      onUpdateOptions({ ...options, fantasyMode: draftFantasy });
      onUpdateWorld?.(nextWorld);
    }
    setShowWorldEditor(false);
    setPaused(false);
  };

  const toggleFantasy = () => {
    soundEngine.playClick();
    const next = !fantasyOn;
    setFantasyOn(next);
    engineRef.current?.setFantasyMode(next);
    onUpdateOptions({ ...options, fantasyMode: next });
    if (!isMultiplayer) {
      onUpdateWorld?.({ ...world, fantasyMode: next });
    }
  };

  const cycleCam = () => {
    soundEngine.playClick();
    if (engineRef.current) {
      const next = engineRef.current.cyclePerspective();
      setPerspective(next);
    }
  };

  const sendChat = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const text = chatInput.trim();
      if (!text) {
        setChatOpen(false);
        return;
      }
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'chat:send', text }));
      } else {
        setChatMessages((prev) => [
          ...prev.slice(-39),
          {
            id: `local-${Date.now()}`,
            sender: options.playerName || 'Steve',
            text,
            timestamp: Date.now(),
          },
        ]);
      }
      setChatInput('');
      setChatOpen(false);
    },
    [chatInput, options.playerName],
  );

  const handleTouchStart = (e: React.TouchEvent) => {
    if (paused || inventoryOpen || chatOpen || showSkinEditor || showWorldEditor || hud.deathReason) return;
    if (touchLookRef.current === null && e.changedTouches.length > 0) {
      const t = e.changedTouches[0];
      touchLookRef.current = {
        id: t.identifier,
        x: t.clientX,
        y: t.clientY,
        startX: t.clientX,
        startY: t.clientY,
        startTime: Date.now(),
        moved: false,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchLookRef.current) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === touchLookRef.current.id) {
        const dx = t.clientX - touchLookRef.current.x;
        const dy = t.clientY - touchLookRef.current.y;
        touchLookRef.current.x = t.clientX;
        touchLookRef.current.y = t.clientY;
        if (Math.hypot(t.clientX - touchLookRef.current.startX, t.clientY - touchLookRef.current.startY) > 10) {
          touchLookRef.current.moved = true;
        }
        engineRef.current?.addLookDelta(dx, dy);
        break;
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchLookRef.current) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === touchLookRef.current.id) {
        const elapsed = Date.now() - touchLookRef.current.startTime;
        if (!touchLookRef.current.moved && elapsed < 240) {
          engineRef.current?.triggerBreak();
        }
        touchLookRef.current = null;
        break;
      }
    }
  };

  const updateDpadFromClientPos = (clientX: number, clientY: number) => {
    const el = dpadRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((clientY - rect.top) / rect.height) * 2 - 1;
    const dead = 0.24;
    const moveX = Math.abs(nx) < dead ? 0 : Math.max(-1, Math.min(1, nx * 1.45));
    const moveY = Math.abs(ny) < dead ? 0 : Math.max(-1, Math.min(1, -ny * 1.45));
    setDpadDir({
      x: Math.abs(nx) < dead ? 0 : nx > 0 ? 1 : -1,
      y: Math.abs(ny) < dead ? 0 : ny < 0 ? 1 : -1,
    });
    engineRef.current?.setVirtualInput({ moveX, moveY });
  };

  const clearDpad = () => {
    dpadPointerRef.current = null;
    setDpadDir({ x: 0, y: 0 });
    engineRef.current?.setVirtualInput({ moveX: 0, moveY: 0 });
  };

  const startHoldBreak = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    engineRef.current?.triggerBreak();
    if (breakRepeatRef.current) clearInterval(breakRepeatRef.current);
    breakRepeatRef.current = window.setInterval(() => {
      engineRef.current?.triggerBreak();
    }, 250);
  };

  const stopHoldBreak = () => {
    if (breakRepeatRef.current) {
      clearInterval(breakRepeatRef.current);
      breakRepeatRef.current = null;
    }
  };

  const startHoldPlace = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    engineRef.current?.triggerPlace();
    if (placeRepeatRef.current) clearInterval(placeRepeatRef.current);
    placeRepeatRef.current = window.setInterval(() => {
      engineRef.current?.triggerPlace();
    }, 250);
  };

  const stopHoldPlace = () => {
    if (placeRepeatRef.current) {
      clearInterval(placeRepeatRef.current);
      placeRepeatRef.current = null;
    }
  };

  const startHoldAttack = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    engineRef.current?.triggerAttack();
    if (attackRepeatRef.current) clearInterval(attackRepeatRef.current);
    attackRepeatRef.current = window.setInterval(() => {
      engineRef.current?.triggerAttack();
    }, 320);
  };

  const stopHoldAttack = () => {
    if (attackRepeatRef.current) {
      clearInterval(attackRepeatRef.current);
      attackRepeatRef.current = null;
    }
  };

  const heartsCount = Math.ceil(hud.health / 2);
  const bubblesCount = Math.ceil(hud.oxygen / 2);
  const recentChat = chatMessages.slice(-5);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0a2338] select-none touch-none">
      <div
        ref={mountRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        className="w-full h-full touch-none"
      />

      {hud.isUnderwater && (
        <div
          className="pointer-events-none fixed inset-0"
          style={{
            background:
              'radial-gradient(circle at center, rgba(14,116,144,0.12) 45%, rgba(7,52,82,0.52) 100%)',
          }}
        />
      )}

      {damageFlash && <div className="pointer-events-none fixed inset-0 bg-[#dc2626]/40" />}

      {!paused && !inventoryOpen && !showSkinEditor && !hud.deathReason && (
        <div className="pointer-events-none fixed inset-0 flex items-center justify-center">
          <div className="relative w-5 h-5">
            <div className="absolute left-1/2 top-0 -translate-x-1/2 w-[2px] h-5 bg-white/85 shadow-[0_0_2px_#000]" />
            <div className="absolute top-1/2 left-0 -translate-y-1/2 h-[2px] w-5 bg-white/85 shadow-[0_0_2px_#000]" />
          </div>
        </div>
      )}

      {/* Top-Left Compact MCPE Action Bar + Biome/Coords */}
      <div
        onMouseDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        className="fixed top-3 left-3 z-30 flex flex-col gap-2 pointer-events-auto"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setPaused(true);
            }}
            className="mc-btn px-3 py-1.5 text-xs whitespace-nowrap"
          >
            Pause
          </button>
          {!isMultiplayer && (
            <button
              type="button"
              onClick={openWorldEditor}
              className="mc-btn px-3 py-1.5 text-xs whitespace-nowrap"
              title="Edit World Type & Settings"
            >
              World
            </button>
          )}
          <button
            type="button"
            onClick={cycleCam}
            className="mc-btn px-3 py-1.5 text-xs whitespace-nowrap"
            title="Cycle Camera (C or F5)"
          >
            {PERSPECTIVE_LABEL[perspective]}
          </button>
          <button
            type="button"
            onClick={toggleFantasy}
            className={`mc-btn px-3 py-1.5 text-xs whitespace-nowrap ${
              fantasyOn ? 'bg-[#7e22ce] border-t-[#c084fc] border-l-[#c084fc] text-[#fde047]' : ''
            }`}
          >
            Fantasy {fantasyOn ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onUpdateOptions({
                ...options,
                touchControls: showTouchControls ? 'off' : 'on',
              });
            }}
            className={`mc-btn px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs whitespace-nowrap ${
              showTouchControls ? 'mc-btn-green' : ''
            }`}
            title="Toggle Mobile Touch Controls"
          >
            Mobile {showTouchControls ? 'ON' : 'OFF'}
          </button>
          {!showTouchControls && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                engineRef.current?.togglePointerLock();
              }}
              className={`mc-btn px-3 py-1.5 text-xs whitespace-nowrap ${
                hud.pointerLocked ? 'mc-btn-green' : ''
              }`}
              title="Toggle FPS Mouse Lock (L)"
            >
              {hud.pointerLocked ? 'FPS Lock ON' : 'FPS Aim (L)'}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              engineRef.current?.exitPointerLock();
              setChatOpen((v) => !v);
            }}
            className="mc-btn px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs whitespace-nowrap"
          >
            Chat
          </button>
          {isMultiplayer && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setShowPlayerList((v) => !v);
              }}
              className="mc-btn px-3 py-1.5 text-xs whitespace-nowrap tabular-nums"
            >
              Players ({onlinePlayers.length + 1})
            </button>
          )}
        </div>

        <div className="bg-black/55 px-2.5 py-1 text-[11px] text-[#e2e8f0] tabular-nums w-fit">
          {hud.biome} · XYZ: {hud.x}, {hud.y}, {hud.z}
          {hud.isUnderwater
            ? ' · Underwater'
            : hud.isSwimming
              ? ' · Swimming'
              : hud.isFlying
                ? ' · Flying'
                : ''}
          {connectionLost ? ' · Reconnecting...' : ''}
        </div>

        {showPlayerList && isMultiplayer && (
          <div className="bg-black/75 border border-white/25 p-2.5 text-xs text-white min-w-[180px]">
            <div className="font-bold text-[#facc15] mb-1">{server?.name}</div>
            <div className="text-[#86efac]">{options.playerName || 'Steve'} (You)</div>
            {onlinePlayers.map((p) => (
              <div key={p.id} className="text-[#e2e8f0]">{p.name}</div>
            ))}
          </div>
        )}
      </div>

      {/* Top-Right Compact Controls Hint */}
      {!paused && !inventoryOpen && !chatOpen && !showSkinEditor && !hud.deathReason && !showTouchControls && (
        <div className="fixed top-3 right-3 z-20 pointer-events-none bg-black/55 px-3 py-1.5 text-[11px] text-[#f1f5f9] text-right">
          {hud.pointerLocked ? (
            <span>FPS Lock ON · Press L or ESC to unlock cursor · C Camera (1st/3rd/4th)</span>
          ) : (
            <span className="text-[#fef08a]">Drag to Look · Click Break / RMB Place · Press L for FPS Lock</span>
          )}
        </div>
      )}

      {!chatOpen && recentChat.length > 0 && (
        <div className="pointer-events-none fixed left-3 bottom-44 md:bottom-24 z-10 max-w-sm flex flex-col gap-0.5">
          {recentChat.map((m) => (
            <div key={m.id} className="bg-black/50 px-2 py-0.5 text-xs text-white mc-body-font text-base">
              {m.system ? (
                <span className="text-[#fde047]">{m.text}</span>
              ) : (
                <>
                  <span className="text-[#7dd3fc]">&lt;{m.sender}&gt;</span> {m.text}
                </>
              )}
            </div>
          ))}
        </div>
      )}

      {chatOpen && (
        <div className="fixed left-3 bottom-24 z-30 w-[min(92vw,440px)] bg-black/80 border-2 border-[#555] p-3 flex flex-col gap-2">
          <div className="max-h-40 overflow-y-auto flex flex-col gap-1 mc-body-font text-lg">
            {chatMessages.map((m) => (
              <div key={m.id} className="text-white">
                {m.system ? (
                  <span className="text-[#fde047]">{m.text}</span>
                ) : (
                  <>
                    <span className="text-[#7dd3fc]">&lt;{m.sender}&gt;</span> {m.text}
                  </>
                )}
              </div>
            ))}
          </div>
          <form onSubmit={sendChat} className="flex gap-2">
            <input
              type="text"
              autoFocus
              maxLength={140}
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Type chat message..."
              className="flex-1 bg-[#1e1e1e] text-white px-2.5 py-1.5 border border-[#666] outline-none mc-body-font text-lg"
            />
            <button type="submit" className="mc-btn mc-btn-green px-3 py-1 text-xs">
              Send
            </button>
          </form>
        </div>
      )}

      {/* Mobile PE Touch D-Pad & Action Controls */}
      {showTouchControls && !paused && !inventoryOpen && !chatOpen && !showSkinEditor && !showWorldEditor && !hud.deathReason && (
        <>
          {/* Left Side: Continuous Slide-Capable MCPE Cross D-Pad + Sprint */}
          <div
            ref={dpadRef}
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              dpadPointerRef.current = e.pointerId;
              e.currentTarget.setPointerCapture(e.pointerId);
              updateDpadFromClientPos(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (dpadPointerRef.current !== e.pointerId) return;
              e.preventDefault();
              e.stopPropagation();
              updateDpadFromClientPos(e.clientX, e.clientY);
            }}
            onPointerUp={(e) => {
              if (dpadPointerRef.current === e.pointerId) {
                e.stopPropagation();
                clearDpad();
              }
            }}
            onPointerCancel={clearDpad}
            className="fixed bottom-20 left-3 sm:left-5 z-30 grid grid-cols-3 grid-rows-3 gap-1 w-36 h-36 sm:w-40 sm:h-40 pointer-events-auto touch-none select-none"
          >
            <div className={`border border-white/25 flex items-center justify-center text-[10px] text-white/60 ${dpadDir.x < 0 && dpadDir.y > 0 ? 'bg-white/35' : 'bg-black/30'}`}>↖</div>
            <div className={`border-2 border-white/50 text-white text-base font-bold flex items-center justify-center ${dpadDir.y > 0 ? 'bg-white/40' : 'bg-black/50'}`}>▲</div>
            <div className={`border border-white/25 flex items-center justify-center text-[10px] text-white/60 ${dpadDir.x > 0 && dpadDir.y > 0 ? 'bg-white/35' : 'bg-black/30'}`}>↗</div>

            <div className={`border-2 border-white/50 text-white text-base font-bold flex items-center justify-center ${dpadDir.x < 0 ? 'bg-white/40' : 'bg-black/50'}`}>◀</div>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                const next = !mobileSprint;
                setMobileSprint(next);
                engineRef.current?.setVirtualInput({ sprint: next });
              }}
              className={`border-2 text-[10px] font-bold flex items-center justify-center ${
                mobileSprint ? 'bg-[#3b8526]/85 border-[#fef08a] text-[#fef08a]' : 'bg-black/45 border-white/35 text-white/80'
              }`}
              title="Toggle Sprint"
            >
              {mobileSprint ? 'RUN' : 'WALK'}
            </button>
            <div className={`border-2 border-white/50 text-white text-base font-bold flex items-center justify-center ${dpadDir.x > 0 ? 'bg-white/40' : 'bg-black/50'}`}>▶</div>

            <div className={`border border-white/25 flex items-center justify-center text-[10px] text-white/60 ${dpadDir.x < 0 && dpadDir.y < 0 ? 'bg-white/35' : 'bg-black/30'}`}>↙</div>
            <div className={`border-2 border-white/50 text-white text-base font-bold flex items-center justify-center ${dpadDir.y < 0 ? 'bg-white/40' : 'bg-black/50'}`}>▼</div>
            <div className={`border border-white/25 flex items-center justify-center text-[10px] text-white/60 ${dpadDir.x > 0 && dpadDir.y < 0 ? 'bg-white/35' : 'bg-black/30'}`}>↘</div>
          </div>

          {/* Right Side: Mobile Break, Place, Jump/Up, Dive/Down & Creative Fly */}
          <div
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            className="fixed bottom-20 right-3 sm:right-5 z-30 flex flex-col gap-2 items-end pointer-events-auto touch-none select-none"
          >
            <div className="flex gap-2 items-center">
              <button
                type="button"
                onPointerDown={startHoldAttack}
                onPointerUp={stopHoldAttack}
                onPointerCancel={stopHoldAttack}
                onPointerLeave={stopHoldAttack}
                className="w-16 h-12 bg-[#991b1b]/90 border-2 border-[#fca5a5] text-[#fef08a] text-xs font-bold active:bg-[#ef4444]"
              >
                Attack
              </button>
              {gameMode === 'creative' && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    engineRef.current?.toggleFlying();
                  }}
                  className={`px-3 h-10 border-2 text-[11px] font-bold ${
                    hud.isFlying
                      ? 'bg-[#0284c7]/85 border-[#bae6fd] text-white'
                      : 'bg-black/55 border-white/45 text-white'
                  }`}
                >
                  {hud.isFlying ? 'Fly ON' : 'Fly OFF'}
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onPointerDown={startHoldBreak}
                onPointerUp={stopHoldBreak}
                onPointerCancel={stopHoldBreak}
                onPointerLeave={stopHoldBreak}
                className="w-16 h-13 bg-[#7f1d1d]/80 border-2 border-white/55 text-white text-xs font-bold active:bg-[#ef4444]"
              >
                Break
              </button>
              <button
                type="button"
                onPointerDown={startHoldPlace}
                onPointerUp={stopHoldPlace}
                onPointerCancel={stopHoldPlace}
                onPointerLeave={stopHoldPlace}
                className="w-16 h-13 bg-[#14532d]/80 border-2 border-white/55 text-white text-xs font-bold active:bg-[#22c55e]"
              >
                Place
              </button>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  engineRef.current?.setVirtualInput({ dive: true });
                }}
                onPointerUp={() => engineRef.current?.setVirtualInput({ dive: false })}
                onPointerCancel={() => engineRef.current?.setVirtualInput({ dive: false })}
                onPointerLeave={() => engineRef.current?.setVirtualInput({ dive: false })}
                className="w-16 h-12 bg-black/55 border-2 border-white/50 text-white text-xs font-bold active:bg-white/30"
              >
                {hud.isFlying ? 'Down' : 'Dive'}
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  engineRef.current?.setVirtualInput({ jump: true });
                }}
                onPointerUp={() => engineRef.current?.setVirtualInput({ jump: false })}
                onPointerCancel={() => engineRef.current?.setVirtualInput({ jump: false })}
                onPointerLeave={() => engineRef.current?.setVirtualInput({ jump: false })}
                className="w-16 h-12 bg-black/55 border-2 border-white/50 text-white text-xs font-bold active:bg-white/30"
              >
                {hud.isSwimming || hud.isFlying ? 'Up' : 'Jump'}
              </button>
            </div>
          </div>
        </>
      )}

      {!showTouchControls && !paused && !inventoryOpen && !chatOpen && !showSkinEditor && !showWorldEditor && !hud.deathReason && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          className="fixed bottom-20 right-4 z-30 pointer-events-auto"
        >
          <button
            type="button"
            onPointerDown={startHoldAttack}
            onPointerUp={stopHoldAttack}
            onPointerCancel={stopHoldAttack}
            onPointerLeave={stopHoldAttack}
            title="Melee Attack (Q)"
            className="px-3.5 py-2.5 bg-[#991b1b]/90 border-2 border-[#fca5a5] text-[#fef08a] text-xs font-bold active:bg-[#ef4444]"
          >
            Attack (Q)
          </button>
        </div>
      )}

      {/* Bottom HUD */}
      <div
        onMouseDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        className="fixed bottom-3 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-1.5 pointer-events-auto"
      >
        {(hud.targetMob !== null || hud.targetWardenHp !== null || hud.targetSharkHp !== null || hud.targetBlockName) && (
          <div className="bg-black/65 px-2.5 py-0.5 text-[11px] text-white">
            {hud.targetMob !== null ? (
              <span className={hud.targetMob.hostile ? 'text-[#f87171] font-bold' : 'text-[#fde047]'}>
                {hud.targetMob.name} HP: {hud.targetMob.hp}/{hud.targetMob.maxHp}
                {hud.targetMob.hostile ? ' · ANGRY!' : ' (Attack!)'}
              </span>
            ) : hud.targetWardenHp !== null ? (
              <span className="text-[#67e8f9]">Warden HP: {hud.targetWardenHp}/60 (Attack!)</span>
            ) : hud.targetSharkHp !== null ? (
              <span className="text-[#fca5a5]">Shark HP: {hud.targetSharkHp}/20 (Attack!)</span>
            ) : (
              <span>{hud.targetBlockName}</span>
            )}
          </div>
        )}

        <div className="flex items-center justify-between w-full px-1 gap-4">
          {gameMode === 'survival' ? (
            <div className="flex items-center gap-0.5" aria-label="Health">
              {Array.from({ length: 10 }).map((_, idx) => (
                <span
                  key={idx}
                  className={`inline-block w-3.5 h-3.5 text-center leading-none text-sm ${
                    idx < heartsCount ? 'text-[#ef4444]' : 'text-[#334155]'
                  }`}
                >
                  ♥
                </span>
              ))}
            </div>
          ) : (
            <span className="text-[11px] text-[#fef08a] bg-black/50 px-2 py-0.5">
              Creative Mode (F to Fly)
            </span>
          )}

          {(hud.isUnderwater || hud.oxygen < 20) && gameMode === 'survival' && (
            <div className="flex items-center gap-0.5" aria-label="Oxygen">
              {Array.from({ length: 10 }).map((_, idx) => (
                <span
                  key={idx}
                  className={`inline-block w-3 h-3 rounded-full border ${
                    idx < bubblesCount
                      ? 'bg-[#38bdf8] border-[#e0f2fe]'
                      : 'bg-transparent border-[#475569]'
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-0.5 sm:gap-1 bg-[#2b2b2b] p-1 border-2 border-[#111] shadow-lg max-w-[98vw] overflow-x-auto">
          <button
            type="button"
            title="Empty Hand / Custom Arm (H)"
            onClick={() => {
              soundEngine.playClick();
              setHoldingHand((v) => !v);
            }}
            className={`w-8 h-9 sm:w-11 sm:h-11 shrink-0 flex items-center justify-center cursor-pointer text-[9px] sm:text-[10px] font-bold ${
              holdingHand ? 'mc-slot-active text-[#fde047]' : 'mc-slot text-[#111]'
            }`}
          >
            Arm
          </button>

          {hotbar.map((blockId, idx) => (
            <button
              key={idx}
              type="button"
              title={BLOCK_DEFS[blockId].name}
              onClick={() => {
                soundEngine.playClick();
                setHoldingHand(false);
                setSelectedSlot(idx);
              }}
              className={`w-8 h-9 sm:w-11 sm:h-11 shrink-0 flex items-center justify-center cursor-pointer ${
                !holdingHand && selectedSlot === idx ? 'mc-slot-active' : 'mc-slot'
              }`}
            >
              {icons[blockId] ? (
                <img
                  src={icons[blockId]}
                  alt={BLOCK_DEFS[blockId].name}
                  className="w-6 h-6 sm:w-8 sm:h-8"
                  style={{ imageRendering: 'pixelated' }}
                />
              ) : (
                <span className="text-[9px] text-white">{BLOCK_DEFS[blockId].name.slice(0, 3)}</span>
              )}
            </button>
          ))}

          <button
            type="button"
            title="Block Inventory (I)"
            onClick={() => {
              soundEngine.playClick();
              engineRef.current?.exitPointerLock();
              setInventoryOpen((v) => !v);
            }}
            className="mc-btn w-8 h-9 sm:w-11 sm:h-11 shrink-0 flex items-center justify-center text-xs sm:text-sm font-bold"
          >
            •••
          </button>
        </div>
      </div>

      {inventoryOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4">
          <div className="w-full max-w-2xl mc-panel p-4 flex flex-col gap-3 max-h-[85vh]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#7b7b7b] pb-2">
              <h2 className="text-base font-bold text-[#1e1e1e] whitespace-nowrap">
                Select Item for Slot {selectedSlot + 1}
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setInventoryTab('all');
                  }}
                  className={`mc-btn px-2.5 py-1 text-[11px] whitespace-nowrap ${
                    inventoryTab === 'all' ? 'mc-btn-green' : ''
                  }`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setInventoryTab('blocks');
                  }}
                  className={`mc-btn px-2.5 py-1 text-[11px] whitespace-nowrap ${
                    inventoryTab === 'blocks' ? 'mc-btn-green' : ''
                  }`}
                >
                  Blocks
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setInventoryTab('spawn_eggs');
                  }}
                  className={`mc-btn px-2.5 py-1 text-[11px] whitespace-nowrap ${
                    inventoryTab === 'spawn_eggs' ? 'mc-btn-green' : ''
                  }`}
                >
                  Spawn Eggs
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setInventoryOpen(false);
                  }}
                  className="mc-btn px-3 py-1 text-xs whitespace-nowrap ml-1"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 overflow-y-auto p-1">
              {PLACEABLE_BLOCKS.filter((bid) => {
                const isEgg = BLOCK_DEFS[bid].category === 'spawn_egg';
                if (inventoryTab === 'spawn_eggs') return isEgg;
                if (inventoryTab === 'blocks') return !isEgg;
                return true;
              }).map((bid) => (
                <button
                  key={bid}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setHoldingHand(false);
                    setHotbar((prev) => {
                      const next = [...prev];
                      next[selectedSlot] = bid;
                      return next;
                    });
                    setInventoryOpen(false);
                  }}
                  className="mc-slot hover:bg-[#a6a6a6] p-2 flex flex-col items-center gap-1 cursor-pointer"
                >
                  {icons[bid] && (
                    <img
                      src={icons[bid]}
                      alt={BLOCK_DEFS[bid].name}
                      className="w-9 h-9"
                      style={{ imageRendering: 'pixelated' }}
                    />
                  )}
                  <span className="text-[10px] text-[#111] text-center leading-tight line-clamp-2">
                    {BLOCK_DEFS[bid].name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {hud.deathReason && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#7f1d1d]/75 p-4">
          <div className="w-full max-w-md mc-panel p-6 flex flex-col items-center gap-4 text-center">
            <h2 className="text-2xl font-bold text-[#991b1b]">You Died!</h2>
            <p className="mc-body-font text-xl text-[#222]">{hud.deathReason}</p>
            <div className="flex flex-col w-full gap-2.5 mt-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  engineRef.current?.respawnPlayer();
                }}
                className="mc-btn mc-btn-green py-2.5 text-sm"
              >
                Respawn
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onExit();
                }}
                className="mc-btn py-2.5 text-sm"
              >
                Quit to Title
              </button>
            </div>
          </div>
        </div>
      )}

      {paused && !showOptions && !showSkinEditor && !showWorldEditor && !hud.deathReason && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4">
          <div className="w-full max-w-sm mc-panel p-5 flex flex-col gap-3">
            <h2 className="text-lg font-bold text-center text-[#1f1f1f]">Game Menu</h2>
            <div className="text-xs text-center text-[#444] mc-body-font text-lg">
              {server ? `Server: ${server.name}` : `World: ${world.name}`}
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setPaused(false);
              }}
              className="mc-btn mc-btn-green py-2.5 text-sm whitespace-nowrap"
            >
              Back to Game
            </button>
            {!isMultiplayer && (
              <button
                type="button"
                onClick={openWorldEditor}
                className="mc-btn py-2.5 text-sm whitespace-nowrap"
              >
                Edit World
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setShowSkinEditor(true);
              }}
              className="mc-btn py-2.5 text-sm whitespace-nowrap"
            >
              Skin &amp; Entity Editor
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setShowOptions(true);
              }}
              className="mc-btn py-2.5 text-sm whitespace-nowrap"
            >
              Options
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onExit();
              }}
              className="mc-btn py-2.5 text-sm whitespace-nowrap"
            >
              {server ? 'Disconnect' : 'Quit to Title'}
            </button>
          </div>
        </div>
      )}

      {showWorldEditor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 overflow-y-auto">
          <form onSubmit={applyWorldEdit} className="w-full max-w-lg mc-panel p-5 flex flex-col gap-3.5 my-auto">
            <div className="flex items-center justify-between gap-2 border-b-2 border-[#7b7b7b] pb-2">
              <h2 className="text-base font-bold text-[#1e1e1e] whitespace-nowrap">Edit World</h2>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setShowWorldEditor(false);
                }}
                className="mc-btn px-3 py-1 text-xs whitespace-nowrap"
              >
                Close
              </button>
            </div>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-bold text-[#222]">World Name</span>
              <input
                type="text"
                maxLength={28}
                value={draftWorldName}
                onChange={(e) => setDraftWorldName(e.target.value)}
                className="bg-[#212121] text-white px-3 py-1.5 border-2 border-[#555] outline-none focus:border-[#facc15] mc-body-font text-xl"
              />
            </label>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-[#222]">World Type</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {WORLD_TYPE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setDraftWorldType(opt.id);
                    }}
                    className={`mc-btn px-3 py-2 text-left flex flex-col gap-0.5 ${
                      draftWorldType === opt.id ? 'mc-btn-green' : ''
                    } ${opt.id === 'aether' ? 'sm:col-span-2' : ''}`}
                  >
                    <span className="text-xs font-bold whitespace-nowrap">{opt.label}</span>
                    <span className="text-[10px] opacity-85 leading-tight">{opt.description}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-[#222]">Game Mode</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setDraftGameMode('survival');
                  }}
                  className={`mc-btn py-2 text-xs whitespace-nowrap ${
                    draftGameMode === 'survival' ? 'mc-btn-green' : ''
                  }`}
                >
                  Survival
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setDraftGameMode('creative');
                  }}
                  className={`mc-btn py-2 text-xs whitespace-nowrap ${
                    draftGameMode === 'creative' ? 'mc-btn-green' : ''
                  }`}
                >
                  Creative
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-xs font-bold text-[#222]">Fantasy Mode</span>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setDraftFantasy((v) => !v);
                }}
                className={`mc-btn px-4 py-1.5 text-xs whitespace-nowrap ${draftFantasy ? 'mc-btn-green' : ''}`}
              >
                {draftFantasy ? 'Fantasy: ON' : 'Fantasy: OFF'}
              </button>
            </div>

            <button type="submit" className="mc-btn mc-btn-green py-2.5 text-sm mt-1 whitespace-nowrap">
              Save &amp; Apply World
            </button>
          </form>
        </div>
      )}

      {showOptions && (
        <OptionsModal
          options={options}
          onChange={onUpdateOptions}
          onClose={() => setShowOptions(false)}
        />
      )}

      {showSkinEditor && (
        <SkinEditorModal
          skin={options.skin}
          onChange={(nextSkin) =>
            onUpdateOptions({ ...options, skin: nextSkin, skinColor: nextSkin.shirtColor })
          }
          onClose={() => setShowSkinEditor(false)}
        />
      )}
    </div>
  );
}
