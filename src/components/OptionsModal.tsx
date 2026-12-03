import { soundEngine } from '../game/audio.ts';
import type { PlayerOptions } from '../game/types.ts';

interface OptionsModalProps {
  options: PlayerOptions;
  onChange: (next: PlayerOptions) => void;
  onClose: () => void;
}

const SKIN_COLORS = [
  { name: 'Classic Teal', hex: '#06b6d4' },
  { name: 'Coral Pink', hex: '#ec4899' },
  { name: 'Ocean Blue', hex: '#2563eb' },
  { name: 'Kelp Green', hex: '#16a34a' },
  { name: 'Golden Sun', hex: '#eab308' },
  { name: 'Crimson', hex: '#dc2626' },
];

export function OptionsModal({ options, onChange, onClose }: OptionsModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center mc-dirt-bg p-4">
      <div className="w-full max-w-xl mc-panel p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b-2 border-[#7b7b7b] pb-3">
          <h2 className="text-xl font-bold text-[#1f1f1f]">Options</h2>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="mc-btn px-4 py-1.5 text-xs whitespace-nowrap"
          >
            Back
          </button>
        </div>

        <div className="flex flex-col gap-4 text-sm text-[#1e1e1e]">
          {/* Player Name */}
          <label className="flex flex-col gap-1.5">
            <span className="font-bold">Player Name (Multiplayer)</span>
            <input
              type="text"
              maxLength={18}
              value={options.playerName}
              onChange={(e) => onChange({ ...options, playerName: e.target.value })}
              className="bg-[#212121] text-white px-3 py-2 border-2 border-[#555] outline-none focus:border-[#facc15] mc-body-font text-xl"
              placeholder="Steve"
            />
          </label>

          {/* Skin / Tunic Color */}
          <div className="flex flex-col gap-1.5">
            <span className="font-bold">Avatar Shirt Color</span>
            <div className="flex flex-wrap gap-2">
              {SKIN_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onChange({ ...options, skinColor: c.hex });
                  }}
                  className={`px-3 py-1.5 text-xs border-2 flex items-center gap-2 cursor-pointer ${
                    options.skinColor === c.hex
                      ? 'bg-[#2c2c2c] text-[#facc15] border-[#facc15]'
                      : 'bg-[#8b8b8b] text-white border-[#444]'
                  }`}
                >
                  <span className="w-3.5 h-3.5 inline-block border border-black" style={{ backgroundColor: c.hex }} />
                  <span>{c.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Render Distance */}
          <div className="flex items-center justify-between gap-4">
            <span className="font-bold">Render Distance: {options.renderDistance} Chunks</span>
            <div className="flex gap-1.5">
              {[2, 3, 4, 5].map((dist) => (
                <button
                  key={dist}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onChange({ ...options, renderDistance: dist });
                  }}
                  className={`mc-btn px-3 py-1 text-xs ${
                    options.renderDistance === dist ? 'mc-btn-green' : ''
                  }`}
                >
                  {dist}
                </button>
              ))}
            </div>
          </div>

          {/* Mobile Touch Controls */}
          <div className="flex items-center justify-between gap-4">
            <span className="font-bold">Mobile Controls</span>
            <div className="flex gap-1.5">
              {(['on', 'auto', 'off'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onChange({ ...options, touchControls: mode });
                  }}
                  className={`mc-btn px-3 py-1 text-xs uppercase ${
                    options.touchControls === mode ? 'mc-btn-green' : ''
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {/* Mobile Auto-Jump */}
          <div className="flex items-center justify-between gap-4">
            <span className="font-bold">Auto-Jump (Mobile)</span>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onChange({ ...options, autoJump: options.autoJump === false });
              }}
              className={`mc-btn px-4 py-1.5 text-xs ${options.autoJump !== false ? 'mc-btn-green' : ''}`}
            >
              {options.autoJump !== false ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* FOV */}
          <div className="flex items-center justify-between gap-4">
            <span className="font-bold">Field of View: {options.fov}°</span>
            <input
              type="range"
              min={60}
              max={95}
              value={options.fov}
              onChange={(e) => onChange({ ...options, fov: Number(e.target.value) })}
              className="w-40 accent-[#3b8526]"
            />
          </div>

          {/* Sound */}
          <div className="flex items-center justify-between gap-4">
            <span className="font-bold">Game Audio</span>
            <button
              type="button"
              onClick={() => {
                const next = !options.soundEnabled;
                soundEngine.enabled = next;
                if (next) soundEngine.playClick();
                onChange({ ...options, soundEnabled: next });
              }}
              className={`mc-btn px-4 py-1.5 text-xs ${options.soundEnabled ? 'mc-btn-green' : ''}`}
            >
              {options.soundEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onClose();
          }}
          className="mc-btn mc-btn-green w-full py-2.5 text-sm mt-2"
        >
          Done
        </button>
      </div>
    </div>
  );
}
