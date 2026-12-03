import express from 'express';
import { createServer } from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { getTerrainHeight } from './src/game/noise.ts';
import {
  BlockId,
  SEA_LEVEL,
  type BlockType,
  type ChatMessage,
  type GameMode,
  type RemotePlayer,
  type ServerInfo,
  type SharkEntityState,
} from './src/game/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface ClientConnection {
  id: string;
  ws: WebSocket;
  player: RemotePlayer;
}

interface ServerRoom {
  info: ServerInfo;
  clients: Map<string, ClientConnection>;
  blockChanges: Map<string, BlockType>;
  sharks: SharkEntityState[];
  sharkRespawnTimers: Map<string, number>;
  chat: ChatMessage[];
}

const rooms = new Map<string, ServerRoom>();

function spawnSharksForSeed(seed: number): SharkEntityState[] {
  const sharks: SharkEntityState[] = [];
  const angles = [0.4, 1.7, 2.9, 4.1, 5.4];
  for (let i = 0; i < angles.length; i++) {
    const angle = angles[i];
    const radius = 24 + i * 7;
    const sx = Math.cos(angle) * radius;
    const sz = Math.sin(angle) * radius;
    const terrain = getTerrainHeight(Math.round(sx), Math.round(sz), seed);
    const waterDepth = Math.max(2, SEA_LEVEL - terrain.height);
    const sy = Math.min(SEA_LEVEL - 1.5, terrain.height + Math.max(1.5, waterDepth * 0.55));
    sharks.push({
      id: `shark-${i + 1}`,
      x: sx,
      y: sy,
      z: sz,
      yaw: angle + Math.PI / 2,
      pitch: 0,
      hp: 20,
      maxHp: 20,
      state: 'patrol',
      targetPlayerId: null,
      biteTimer: 0,
      species: i % 2 === 0 ? 'great_white' : 'reef_shark',
    });
  }
  return sharks;
}

function createRoom(params: {
  id: string;
  name: string;
  motd: string;
  address: string;
  gameMode: GameMode;
  seed: number;
  maxPlayers: number;
  official: boolean;
}): ServerRoom {
  const room: ServerRoom = {
    info: {
      id: params.id,
      name: params.name,
      motd: params.motd,
      address: params.address,
      gameMode: params.gameMode,
      seed: params.seed,
      playersOnline: 0,
      maxPlayers: params.maxPlayers,
      official: params.official,
    },
    clients: new Map(),
    blockChanges: new Map(),
    sharks: spawnSharksForSeed(params.seed),
    sharkRespawnTimers: new Map(),
    chat: [
      {
        id: `sys-${Date.now()}`,
        sender: 'Server',
        text: `Welcome to ${params.name} (MCPE 0.9.0 Ocean Edition)!`,
        system: true,
        timestamp: Date.now(),
      },
    ],
  };
  rooms.set(params.id, room);
  return room;
}

// Pre-seeded official MCPE 0.9.0 multiplayer servers
createRoom({
  id: 'coral-bay',
  name: 'Coral Bay Survival',
  motd: 'Explore vibrant coral reefs, swim & survive sharks!',
  address: 'play.coralbay.pe:19132',
  gameMode: 'survival',
  seed: 90412,
  maxPlayers: 16,
  official: true,
});

createRoom({
  id: 'shark-reef',
  name: 'Shark Reef Arena',
  motd: 'Deep ocean waters teeming with Great White Sharks!',
  address: 'reef.sharkcraft.net:19132',
  gameMode: 'survival',
  seed: 77219,
  maxPlayers: 16,
  official: true,
});

createRoom({
  id: 'classic-builders',
  name: '0.9.0 Ocean Builders',
  motd: 'Creative mode · Build underwater bases & coral cities',
  address: 'build.mcpe090.org:19132',
  gameMode: 'creative',
  seed: 33108,
  maxPlayers: 20,
  official: true,
});

createRoom({
  id: 'deep-sea',
  name: 'Deep Trench Expedition',
  motd: 'Sunken prismarine ruins, kelp forests & sea lanterns',
  address: 'trench.peworlds.io:19132',
  gameMode: 'survival',
  seed: 55804,
  maxPlayers: 12,
  official: true,
});

function broadcastToRoom(room: ServerRoom, payload: unknown, excludeId?: string) {
  const raw = JSON.stringify(payload);
  for (const [cid, client] of room.clients.entries()) {
    if (excludeId && cid === excludeId) continue;
    if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(raw);
    }
  }
}

function pushChat(room: ServerRoom, msg: ChatMessage) {
  room.chat.push(msg);
  if (room.chat.length > 40) {
    room.chat.shift();
  }
  broadcastToRoom(room, { type: 'chat:message', message: msg });
}

// Server-authoritative shark AI tick (10 Hz)
setInterval(() => {
  const dt = 0.1;
  const now = Date.now();

  for (const room of rooms.values()) {
    if (room.clients.size === 0) continue;

    // Handle shark respawns
    for (const [sharkId, respawnAt] of room.sharkRespawnTimers.entries()) {
      if (now >= respawnAt) {
        room.sharkRespawnTimers.delete(sharkId);
        const angle = Math.random() * Math.PI * 2;
        const r = 28 + Math.random() * 14;
        const sx = Math.cos(angle) * r;
        const sz = Math.sin(angle) * r;
        const t = getTerrainHeight(Math.round(sx), Math.round(sz), room.info.seed);
        const sy = Math.min(SEA_LEVEL - 1.5, Math.max(t.height + 2, SEA_LEVEL - 4));
        room.sharks.push({
          id: sharkId,
          x: sx,
          y: sy,
          z: sz,
          yaw: angle,
          pitch: 0,
          hp: 20,
          maxHp: 20,
          state: 'patrol',
          targetPlayerId: null,
          biteTimer: 0,
          species: Math.random() > 0.5 ? 'great_white' : 'reef_shark',
        });
      }
    }

    for (const shark of room.sharks) {
      shark.biteTimer = Math.max(0, shark.biteTimer - dt);

      // Find nearest swimming survival player within 20 blocks
      let nearest: ClientConnection | null = null;
      let nearestDist = 20;

      if (room.info.gameMode === 'survival') {
        for (const client of room.clients.values()) {
          const p = client.player;
          if (p.health <= 0 || p.y > SEA_LEVEL + 0.5) continue;
          const dx = p.x - shark.x;
          const dy = p.y - shark.y;
          const dz = p.z - shark.z;
          const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (d < nearestDist) {
            nearestDist = d;
            nearest = client;
          }
        }
      }

      let speed = 3.2;
      if (nearest) {
        shark.state = nearestDist < 2.6 ? 'bite' : 'chase';
        shark.targetPlayerId = nearest.id;
        const dx = nearest.player.x - shark.x;
        const dy = nearest.player.y + 0.4 - shark.y;
        const dz = nearest.player.z - shark.z;
        const desiredYaw = Math.atan2(dx, dz);
        let diff = desiredYaw - shark.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        shark.yaw += diff * 0.25;
        shark.pitch = Math.max(-0.5, Math.min(0.5, -Math.atan2(dy, Math.sqrt(dx * dx + dz * dz))));
        speed = 5.6;

        if (nearestDist < 2.3 && shark.biteTimer <= 0) {
          shark.biteTimer = 1.4;
          if (nearest.ws.readyState === WebSocket.OPEN) {
            nearest.ws.send(
              JSON.stringify({
                type: 'player:damaged',
                amount: 4,
                source: 'shark',
                sharkId: shark.id,
                knockbackX: Math.sin(shark.yaw) * 0.35,
                knockbackZ: Math.cos(shark.yaw) * 0.35,
              }),
            );
          }
        }
      } else {
        shark.state = 'patrol';
        shark.targetPlayerId = null;
        // Gentle patrol circle around origin ocean
        const distOrigin = Math.sqrt(shark.x * shark.x + shark.z * shark.z);
        if (distOrigin > 52 || distOrigin < 16) {
          const toRing = Math.atan2(-shark.x, -shark.z);
          let diff = toRing - shark.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          shark.yaw += diff * 0.12;
        } else {
          shark.yaw += (Math.sin(now * 0.0008 + shark.id.length) * 0.08);
        }
        shark.pitch *= 0.85;
      }

      const nextX = shark.x + Math.sin(shark.yaw) * speed * dt;
      const nextZ = shark.z + Math.cos(shark.yaw) * speed * dt;
      const nextY = shark.y - Math.sin(shark.pitch) * speed * dt;

      // Ensure shark stays in ocean water (not beaching onto islands)
      const terrain = getTerrainHeight(Math.round(nextX), Math.round(nextZ), room.info.seed);
      const blockOverride = room.blockChanges.get(`${Math.round(nextX)},${Math.round(nextY)},${Math.round(nextZ)}`);
      const hitsSolidOverride = blockOverride !== undefined && blockOverride !== BlockId.Air && blockOverride !== BlockId.Water;

      if (terrain.height >= SEA_LEVEL - 1 || hitsSolidOverride) {
        shark.yaw += Math.PI * 0.65;
      } else {
        shark.x = nextX;
        shark.z = nextZ;
        const minY = terrain.height + 1.2;
        const maxY = SEA_LEVEL - 1.1;
        shark.y = Math.max(minY, Math.min(maxY, nextY));
      }
    }

    broadcastToRoom(room, { type: 'entities:state', sharks: room.sharks });
  }
}, 100);

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  app.get('/api/servers', (_req, res) => {
    const list: ServerInfo[] = [];
    for (const room of rooms.values()) {
      list.push({
        ...room.info,
        playersOnline: room.clients.size,
      });
    }
    res.json({ servers: list });
  });

  app.post('/api/servers', (req, res) => {
    const body = req.body as Partial<{
      name: string;
      motd: string;
      address: string;
      gameMode: GameMode;
      seed: number;
      maxPlayers: number;
    }>;

    const cleanName = (body.name || 'Custom Ocean Server').trim().slice(0, 32);
    const id = `${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 20)}-${Math.floor(1000 + Math.random() * 9000)}`;
    const room = createRoom({
      id,
      name: cleanName,
      motd: (body.motd || 'Custom MCPE 0.9.0 Ocean World').trim().slice(0, 64),
      address: (body.address || `${id}.mcpe.local:19132`).trim().slice(0, 48),
      gameMode: body.gameMode === 'creative' ? 'creative' : 'survival',
      seed: typeof body.seed === 'number' && Number.isFinite(body.seed) ? Math.floor(body.seed) : Math.floor(Math.random() * 999999),
      maxPlayers: Math.max(2, Math.min(32, Number(body.maxPlayers) || 16)),
      official: false,
    });

    res.status(201).json({ server: room.info });
  });

  const httpServer = createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on('upgrade', (req, socket, head) => {
    try {
      const pathname = new URL(req.url || '/', 'http://localhost').pathname;
      if (pathname === '/ws') {
        wss.handleUpgrade(req, socket, head, (ws) => {
          wss.emit('connection', ws, req);
        });
      }
    } catch {
      socket.destroy();
    }
  });

  wss.on('connection', (ws) => {
    let joinedRoom: ServerRoom | null = null;
    let clientId = `p-${Math.random().toString(36).slice(2, 10)}`;

    ws.on('message', (rawData) => {
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(rawData.toString()) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = String(data.type || '');

      if (type === 'join') {
        const serverId = String(data.serverId || 'coral-bay');
        const room = rooms.get(serverId);
        if (!room) {
          ws.send(JSON.stringify({ type: 'error', message: 'Server room not found.' }));
          return;
        }
        if (room.clients.size >= room.info.maxPlayers) {
          ws.send(JSON.stringify({ type: 'error', message: 'Server is full.' }));
          return;
        }

        // Leave previous room if any
        if (joinedRoom) {
          joinedRoom.clients.delete(clientId);
          joinedRoom.info.playersOnline = joinedRoom.clients.size;
          broadcastToRoom(joinedRoom, { type: 'player:left', playerId: clientId });
        }

        joinedRoom = room;
        const playerName = String(data.playerName || 'Steve').trim().slice(0, 18) || 'Steve';
        const skinColor = String(data.skinColor || '#3b82f6').slice(0, 16);
        const skin = (data.skin && typeof data.skin === 'object') ? data.skin as RemotePlayer['skin'] : undefined;

        const player: RemotePlayer = {
          id: clientId,
          name: playerName,
          skinColor,
          skin,
          x: 0,
          y: SEA_LEVEL + 6,
          z: 0,
          yaw: 0,
          pitch: 0,
          isSwimming: false,
          heldBlock: BlockId.Cobblestone,
          swinging: false,
          health: 20,
        };

        const conn: ClientConnection = { id: clientId, ws, player };
        room.clients.set(clientId, conn);
        room.info.playersOnline = room.clients.size;

        const existingPlayers: RemotePlayer[] = [];
        for (const [cid, c] of room.clients.entries()) {
          if (cid !== clientId) existingPlayers.push(c.player);
        }

        const blockChanges: Array<{ key: string; blockId: BlockType }> = [];
        for (const [key, blockId] of room.blockChanges.entries()) {
          blockChanges.push({ key, blockId });
        }

        ws.send(
          JSON.stringify({
            type: 'init',
            playerId: clientId,
            server: { ...room.info, playersOnline: room.clients.size },
            players: existingPlayers,
            blockChanges,
            sharks: room.sharks,
            chat: room.chat,
          }),
        );

        broadcastToRoom(room, { type: 'player:joined', player }, clientId);
        pushChat(room, {
          id: `join-${Date.now()}-${clientId}`,
          sender: 'Server',
          text: `${playerName} joined the game`,
          system: true,
          timestamp: Date.now(),
        });
        return;
      }

      if (!joinedRoom) return;
      const client = joinedRoom.clients.get(clientId);
      if (!client) return;

      if (type === 'player:move') {
        const p = client.player;
        if (typeof data.x === 'number') p.x = data.x;
        if (typeof data.y === 'number') p.y = data.y;
        if (typeof data.z === 'number') p.z = data.z;
        if (typeof data.yaw === 'number') p.yaw = data.yaw;
        if (typeof data.pitch === 'number') p.pitch = data.pitch;
        if (typeof data.isSwimming === 'boolean') p.isSwimming = data.isSwimming;
        if (typeof data.heldBlock === 'number') p.heldBlock = data.heldBlock as BlockType;
        if (typeof data.swinging === 'boolean') p.swinging = data.swinging;
        if (typeof data.health === 'number') p.health = data.health;

        broadcastToRoom(
          joinedRoom,
          {
            type: 'player:moved',
            player: p,
          },
          clientId,
        );
      } else if (type === 'block:set') {
        const x = Math.round(Number(data.x));
        const y = Math.round(Number(data.y));
        const z = Math.round(Number(data.z));
        const blockId = Number(data.blockId) as BlockType;
        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z) || y < 1 || y >= 63) {
          return;
        }
        const key = `${x},${y},${z}`;
        joinedRoom.blockChanges.set(key, blockId);
        broadcastToRoom(joinedRoom, {
          type: 'block:updated',
          x,
          y,
          z,
          blockId,
          actorId: clientId,
        });
      } else if (type === 'chat:send') {
        const text = String(data.text || '').trim().slice(0, 140);
        if (!text) return;
        pushChat(joinedRoom, {
          id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          sender: client.player.name,
          text,
          system: false,
          timestamp: Date.now(),
        });
      } else if (type === 'shark:hit') {
        const sharkId = String(data.sharkId || '');
        const damage = Math.max(1, Math.min(10, Number(data.damage) || 5));
        const idx = joinedRoom.sharks.findIndex((s) => s.id === sharkId);
        if (idx !== -1) {
          const shark = joinedRoom.sharks[idx];
          shark.hp -= damage;
          // Push shark away slightly
          const dx = shark.x - client.player.x;
          const dz = shark.z - client.player.z;
          const len = Math.max(0.1, Math.sqrt(dx * dx + dz * dz));
          shark.x += (dx / len) * 1.4;
          shark.z += (dz / len) * 1.4;

          if (shark.hp <= 0) {
            joinedRoom.sharks.splice(idx, 1);
            joinedRoom.sharkRespawnTimers.set(sharkId, Date.now() + 18000);
            pushChat(joinedRoom, {
              id: `kill-${Date.now()}`,
              sender: 'Server',
              text: `${client.player.name} defeated a ${shark.species === 'great_white' ? 'Great White Shark' : 'Reef Shark'}!`,
              system: true,
              timestamp: Date.now(),
            });
          }
          broadcastToRoom(joinedRoom, { type: 'entities:state', sharks: joinedRoom.sharks });
        }
      }
    });

    ws.on('close', () => {
      if (joinedRoom) {
        const leaving = joinedRoom.clients.get(clientId);
        joinedRoom.clients.delete(clientId);
        joinedRoom.info.playersOnline = joinedRoom.clients.size;
        broadcastToRoom(joinedRoom, { type: 'player:left', playerId: clientId });
        if (leaving) {
          pushChat(joinedRoom, {
            id: `leave-${Date.now()}-${clientId}`,
            sender: 'Server',
            text: `${leaving.player.name} left the game`,
            system: true,
            timestamp: Date.now(),
          });
        }
      }
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        allowedHosts: true,
        ws: {
          server: httpServer,
          path: '/vite-ws',
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`MCPE 0.9.0 Ocean Multiplayer Server running on http://0.0.0.0:${port}`);
  });
}

startServer();
