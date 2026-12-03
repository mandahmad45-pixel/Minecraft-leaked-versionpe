import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { createFishMesh, createSharkMesh } from '../game/entities.ts';
import { createAtlasTexture } from '../game/textures.ts';
import { VoxelWorld, type ChunkRenderData } from '../game/worldGen.ts';

export function TitlePanorama() {
  const mountRef = useRef<HTMLDivElement | null>(null);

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

    const renderer = new THREE.WebGLRenderer({ antialias: !isSoftwareGl, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x7cc3f8);
    scene.fog = new THREE.Fog(0x7cc3f8, 20, 56);

    const camera = new THREE.PerspectiveCamera(
      68,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.1,
      120,
    );

    scene.add(new THREE.HemisphereLight(0xd9f0ff, 0x204d70, 1.0));
    const sun = new THREE.DirectionalLight(0xfff4d6, 1.3);
    sun.position.set(24, 42, 18);
    scene.add(sun);

    const atlas = createAtlasTexture(renderer);
    const world = new VoxelWorld(90412);
    const chunks: ChunkRenderData[] = [];
    for (let cx = 1; cx <= 3; cx++) {
      for (let cz = -1; cz <= 1; cz++) {
        const c = world.buildChunkRenderData(cx, cz, atlas.opaqueMaterial, atlas.cutoutMaterial, atlas.waterMaterial);
        chunks.push(c);
        scene.add(c.group);
      }
    }

    const shark = createSharkMesh('title-shark', 'great_white');
    scene.add(shark.group);

    const fish1 = createFishMesh('clownfish');
    const fish2 = createFishMesh('bluetang');
    scene.add(fish1.group, fish2.group);

    let disposed = false;
    let frameId = 0;
    const clock = new THREE.Clock();

    const onResize = () => {
      if (disposed) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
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
      clock.getDelta();
      const t = clock.elapsedTime;
      atlas.waterTimeUniform.value = t;
      atlas.plantTimeUniform.value = t;

      // Iconic MCPE 0.9.0 slowly panning panorama around the coast, coral bay & big ocean
      const angle = t * 0.08;
      const focusX = 36;
      camera.position.set(focusX + Math.cos(angle) * 16, 31 + Math.sin(t * 0.3) * 1.2, Math.sin(angle) * 16);
      camera.lookAt(focusX, 24, 0);

      // Circling shark visible through clear ocean water
      const sAngle = t * 0.45;
      shark.group.position.set(focusX + 8 + Math.cos(sAngle) * 12, 22.8, Math.sin(sAngle) * 12);
      shark.group.rotation.y = -sAngle;
      shark.tailPivot.rotation.y = Math.sin(t * 7) * 0.35;

      fish1.group.position.set(focusX + 4 + Math.cos(t * 0.9) * 8, 22.2, Math.sin(t * 0.9) * 8);
      fish1.group.rotation.y = -t * 0.9;
      fish1.tailPivot.rotation.y = Math.sin(t * 11) * 0.4;

      fish2.group.position.set(focusX + 4 + Math.cos(t * 0.85 + 1.8) * 10, 21.8, Math.sin(t * 0.85 + 1.8) * 10);
      fish2.group.rotation.y = -(t * 0.85 + 1.8);
      fish2.tailPivot.rotation.y = Math.sin(t * 11 + 1) * 0.4;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      frameId = window.setTimeout(tick, 20);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      for (const c of chunks) {
        c.opaqueMesh?.geometry.dispose();
        c.cutoutMesh?.geometry.dispose();
        c.waterMesh?.geometry.dispose();
      }
      atlas.opaqueMaterial.dispose();
      atlas.cutoutMaterial.dispose();
      atlas.waterMaterial.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className="absolute inset-0 w-full h-full pointer-events-none" />;
}
