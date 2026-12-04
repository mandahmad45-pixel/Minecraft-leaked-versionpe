import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { soundEngine } from '../game/audio.ts';
import {
  createCustomArmGroup,
  createPlayerAvatar,
  type PlayerAvatarRig,
} from '../game/entities.ts';
import {
  SKIN_PRESETS,
  type ArmStyle,
  type MorphType,
  type SkinAccessory,
  type SkinConfig,
  type SkinPresetId,
} from '../game/types.ts';

interface SkinEditorModalProps {
  skin: SkinConfig;
  onChange: (next: SkinConfig) => void;
  onClose: () => void;
}

const ACCESSORIES: Array<{ id: SkinAccessory; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'crown', label: 'Crown' },
  { id: 'horns', label: 'Horns' },
  { id: 'goggles', label: 'Scuba' },
  { id: 'shark_fin', label: 'Shark Fin' },
  { id: 'wings', label: 'Wings' },
];

const MORPHS: Array<{ id: MorphType; label: string }> = [
  { id: 'humanoid', label: 'Human' },
  { id: 'dinosaur', label: 'T-Rex Dino' },
  { id: 'raptor', label: 'Raptor' },
  { id: 'bird', label: 'Eagle Bird' },
  { id: 'dragon', label: 'Dragon' },
  { id: 'shark', label: 'Shark' },
  { id: 'dolphin', label: 'Dolphin' },
  { id: 'octopus', label: 'Octopus' },
  { id: 'turtle', label: 'Sea Turtle' },
  { id: 'carp', label: 'Carp' },
  { id: 'fish', label: 'Fish' },
  { id: 'axolotl', label: 'Axolotl' },
  { id: 'crab', label: 'Crab' },
  { id: 'frog', label: 'Swamp Frog' },
  { id: 'fox', label: 'Fox' },
  { id: 'wolf', label: 'Wolf' },
  { id: 'panda', label: 'Panda' },
  { id: 'polar_bear', label: 'Polar Bear' },
  { id: 'cow', label: 'Cow' },
  { id: 'pig', label: 'Pig' },
  { id: 'sheep', label: 'Sheep' },
  { id: 'penguin', label: 'Penguin' },
  { id: 'bee', label: 'Bee' },
  { id: 'skeleton', label: 'Skeleton' },
  { id: 'enderman', label: 'Enderman' },
  { id: 'creeper', label: 'Creeper' },
  { id: 'golem', label: 'Iron Golem' },
  { id: 'warden', label: 'Warden' },
  { id: 'stalker', label: 'Stalker' },
  { id: 'sculk_hound', label: 'Sculk Hound' },
  { id: 'sculk_wraith', label: 'Sculk Wraith' },
  { id: 'sculk_brute', label: 'Sculk Brute' },
  { id: 'sculk_lurker', label: 'Sculk Lurker' },
  { id: 'sculk_titan', label: 'Sculk Titan' },
  { id: 'aether_moa', label: 'Aether Moa' },
  { id: 'sky_ray', label: 'Sky Ray' },
];

const ARM_STYLES: Array<{ id: ArmStyle; label: string }> = [
  { id: 'classic', label: 'Classic' },
  { id: 'slim', label: 'Slim' },
  { id: 'armored', label: 'Armored' },
  { id: 'clawed', label: 'Clawed' },
  { id: 'crystal', label: 'Crystal' },
];

export function SkinEditorModal({ skin, onChange, onClose }: SkinEditorModalProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const avatarRef = useRef<PlayerAvatarRig | null>(null);
  const armPreviewRef = useRef<THREE.Group | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  const [previewMode, setPreviewMode] = useState<'entity' | 'arm'>('entity');
  const [bodySpin, setBodySpin] = useState(0.35);
  const [headYaw, setHeadYaw] = useState(0);
  const [headPitch, setHeadPitch] = useState(0);

  const headYawRef = useRef(headYaw);
  const headPitchRef = useRef(headPitch);
  const bodySpinRef = useRef(bodySpin);
  const previewModeRef = useRef(previewMode);

  useEffect(() => {
    headYawRef.current = headYaw;
    headPitchRef.current = headPitch;
    bodySpinRef.current = bodySpin;
    previewModeRef.current = previewMode;
  }, [headYaw, headPitch, bodySpin, previewMode]);

  // Setup 3D Skin & Arm Preview Renderer once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({ antialias: !isSoftwareGl, alpha: true });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth || 260, container.clientHeight || 280);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      42,
      (container.clientWidth || 260) / (container.clientHeight || 280),
      0.1,
      50,
    );
    camera.position.set(0, 1.35, -3.5);
    camera.lookAt(0, 1.05, 0);
    cameraRef.current = camera;

    scene.add(new THREE.HemisphereLight(0xffffff, 0x334155, 1.15));
    const key = new THREE.DirectionalLight(0xfffbeb, 1.25);
    key.position.set(2, 4, -3);
    scene.add(key);

    const rig = createPlayerAvatar(skin);
    scene.add(rig.group);
    avatarRef.current = rig;

    const armPivot = new THREE.Group();
    const arm = createCustomArmGroup(skin);
    arm.position.set(-0.5365, 0.5909, 0.6356);
    armPivot.add(arm);
    armPivot.visible = false;
    scene.add(armPivot);
    armPreviewRef.current = armPivot;

    let disposed = false;
    let frameId = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const isArm = previewModeRef.current === 'arm';
      if (cameraRef.current) {
        if (isArm) {
          cameraRef.current.position.set(0, 0, 1.05);
          cameraRef.current.lookAt(0, 0, 0);
        } else {
          cameraRef.current.position.set(0, 1.35, -3.5);
          cameraRef.current.lookAt(0, 1.05, 0);
        }
      }
      if (avatarRef.current) {
        avatarRef.current.group.visible = !isArm;
        avatarRef.current.group.rotation.y = bodySpinRef.current;
        avatarRef.current.headPivot.rotation.y = headYawRef.current;
        avatarRef.current.headPivot.rotation.x = headPitchRef.current;
      }
      if (armPreviewRef.current) {
        armPreviewRef.current.visible = isArm;
        armPreviewRef.current.rotation.y = bodySpinRef.current - 0.35;
      }
      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) frameId = window.setTimeout(tick, 20);
    else frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Rebuild 3D preview avatar & arm whenever skin config updates
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (avatarRef.current) {
      scene.remove(avatarRef.current.group);
    }
    const nextRig = createPlayerAvatar(skin);
    nextRig.group.visible = previewMode === 'entity';
    scene.add(nextRig.group);
    avatarRef.current = nextRig;

    if (armPreviewRef.current) {
      scene.remove(armPreviewRef.current);
    }
    const nextArmPivot = new THREE.Group();
    const nextArm = createCustomArmGroup(skin);
    nextArm.position.set(-0.5365, 0.5909, 0.6356);
    nextArmPivot.add(nextArm);
    nextArmPivot.visible = previewMode === 'arm';
    scene.add(nextArmPivot);
    armPreviewRef.current = nextArmPivot;
  }, [skin, previewMode]);

  const presetKeys = Object.keys(SKIN_PRESETS) as SkinPresetId[];
  const currentMorph: MorphType = skin.morph || 'humanoid';
  const currentArmStyle: ArmStyle = skin.armStyle || 'classic';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center mc-dirt-bg p-3 sm:p-4">
      <div className="w-full max-w-5xl mc-panel p-4 sm:p-5 flex flex-col gap-4 max-h-[94vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b-2 border-[#7b7b7b] pb-3">
          <h2 className="text-lg sm:text-xl font-bold text-[#1f1f1f]">
            Skin, Morphs &amp; Arm Editor
          </h2>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="mc-btn mc-btn-green px-5 py-1.5 text-xs"
          >
            Save &amp; Back
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
          {/* Left: Live 3D Model / Arm Preview & Head-Look Tester */}
          <div className="md:col-span-5 bg-[#1b2230] border-2 border-[#3f3f46] p-3 flex flex-col items-center justify-between gap-3">
            <div className="w-full flex items-center justify-between gap-2">
              <span className="text-xs text-[#fde047] font-bold">
                {MORPHS.find((m) => m.id === currentMorph)?.label || 'Human'} ·{' '}
                {SKIN_PRESETS[skin.preset]?.label || 'Custom'}
              </span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setPreviewMode('entity');
                  }}
                  className={`mc-btn px-2 py-0.5 text-[10px] ${
                    previewMode === 'entity' ? 'mc-btn-green' : ''
                  }`}
                >
                  Morph
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setPreviewMode('arm');
                  }}
                  className={`mc-btn px-2 py-0.5 text-[10px] ${
                    previewMode === 'arm' ? 'mc-btn-green' : ''
                  }`}
                >
                  Arm
                </button>
              </div>
            </div>

            <div ref={mountRef} className="w-full h-64 flex items-center justify-center" />

            <div className="w-full flex flex-col gap-1.5 text-[11px] text-[#e2e8f0]">
              <label className="flex items-center justify-between gap-2">
                <span>Body Turn</span>
                <input
                  type="range"
                  min={-3.14}
                  max={3.14}
                  step={0.05}
                  value={bodySpin}
                  onChange={(e) => setBodySpin(Number(e.target.value))}
                  className="w-32 accent-[#3b8526]"
                />
              </label>
              <label className="flex items-center justify-between gap-2">
                <span>Head Look L/R</span>
                <input
                  type="range"
                  min={-0.95}
                  max={0.95}
                  step={0.05}
                  value={headYaw}
                  onChange={(e) => setHeadYaw(Number(e.target.value))}
                  className="w-32 accent-[#06b6d4]"
                />
              </label>
              <label className="flex items-center justify-between gap-2">
                <span>Head Look Up/Dn</span>
                <input
                  type="range"
                  min={-0.7}
                  max={0.7}
                  step={0.05}
                  value={headPitch}
                  onChange={(e) => setHeadPitch(Number(e.target.value))}
                  className="w-32 accent-[#06b6d4]"
                />
              </label>
            </div>
          </div>

          {/* Right: Morphs, Arm Style, Skins/Entities, Custom Colors, Accessories */}
          <div className="md:col-span-7 flex flex-col gap-3.5 text-xs text-[#1f1f1f]">
            {/* Morphs Section */}
            <div>
              <div className="font-bold mb-1.5">Morphs ({MORPHS.length} Transformations)</div>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                {MORPHS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onChange({ ...skin, morph: m.id });
                    }}
                    className={`mc-btn py-1.5 px-2 text-[11px] font-bold ${
                      currentMorph === m.id ? 'mc-btn-green' : ''
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Arm Customization Section */}
            <div>
              <div className="font-bold mb-1.5">1st-Person &amp; Avatar Arm</div>
              <div className="flex flex-wrap items-center gap-1.5">
                {ARM_STYLES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onChange({ ...skin, armStyle: st.id });
                    }}
                    className={`mc-btn px-2.5 py-1.5 text-[11px] ${
                      currentArmStyle === st.id ? 'mc-btn-green' : ''
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
                <label className="flex items-center gap-2 bg-[#a8a8a8] border border-[#555] px-2.5 py-1 ml-auto">
                  <span className="text-[11px] font-bold">Arm Color</span>
                  <input
                    type="color"
                    value={skin.armColor || skin.skinTone}
                    onChange={(e) => onChange({ ...skin, armColor: e.target.value })}
                    className="w-7 h-5 cursor-pointer bg-transparent border-0"
                  />
                </label>
              </div>
            </div>

            {/* Game Entity & Classic Skins */}
            <div>
              <div className="font-bold mb-1.5">Skins &amp; Game Entities</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {presetKeys.map((key) => {
                  const p = SKIN_PRESETS[key];
                  const active = skin.preset === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onChange({ ...p.config, morph: currentMorph });
                      }}
                      className={`mc-btn p-1.5 flex flex-col items-center gap-1 text-center ${
                        active ? 'mc-btn-green' : ''
                      }`}
                    >
                      <span
                        className="w-5 h-5 border border-black inline-block"
                        style={{ backgroundColor: p.config.shirtColor }}
                      />
                      <span className="text-[11px] font-bold leading-tight">{p.label}</span>
                      <span className="text-[9px] opacity-80">{p.category}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Body Part Colors */}
            <div>
              <div className="font-bold mb-1.5">Custom Body Colors</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <label className="flex items-center justify-between bg-[#a8a8a8] border border-[#555] px-2.5 py-1">
                  <span>Skin / Head</span>
                  <input
                    type="color"
                    value={skin.skinTone}
                    onChange={(e) => onChange({ ...skin, skinTone: e.target.value })}
                    className="w-7 h-5 cursor-pointer bg-transparent border-0"
                  />
                </label>
                <label className="flex items-center justify-between bg-[#a8a8a8] border border-[#555] px-2.5 py-1">
                  <span>Hair / Cap</span>
                  <input
                    type="color"
                    value={skin.hairColor}
                    onChange={(e) => onChange({ ...skin, hairColor: e.target.value })}
                    className="w-7 h-5 cursor-pointer bg-transparent border-0"
                  />
                </label>
                <label className="flex items-center justify-between bg-[#a8a8a8] border border-[#555] px-2.5 py-1">
                  <span>Shirt / Body</span>
                  <input
                    type="color"
                    value={skin.shirtColor}
                    onChange={(e) => onChange({ ...skin, shirtColor: e.target.value })}
                    className="w-7 h-5 cursor-pointer bg-transparent border-0"
                  />
                </label>
                <label className="flex items-center justify-between bg-[#a8a8a8] border border-[#555] px-2.5 py-1">
                  <span>Pants / Legs</span>
                  <input
                    type="color"
                    value={skin.pantsColor}
                    onChange={(e) => onChange({ ...skin, pantsColor: e.target.value })}
                    className="w-7 h-5 cursor-pointer bg-transparent border-0"
                  />
                </label>
                <label className="flex items-center justify-between bg-[#a8a8a8] border border-[#555] px-2.5 py-1">
                  <span>Eyes</span>
                  <input
                    type="color"
                    value={skin.eyeColor}
                    onChange={(e) => onChange({ ...skin, eyeColor: e.target.value })}
                    className="w-7 h-5 cursor-pointer bg-transparent border-0"
                  />
                </label>
              </div>
            </div>

            {/* Accessories */}
            <div>
              <div className="font-bold mb-1.5">3D Accessories</div>
              <div className="flex flex-wrap gap-1.5">
                {ACCESSORIES.map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onChange({ ...skin, accessory: acc.id });
                    }}
                    className={`mc-btn px-3 py-1 text-xs ${
                      skin.accessory === acc.id ? 'mc-btn-green' : ''
                    }`}
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
