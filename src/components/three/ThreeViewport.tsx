import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { HotspotInfo, Language } from '../../types';
import { ProceduralSceneResult, SimState } from './microcontrollerBuilders';
import { soundEngine } from '../../utils/soundEngine';

interface ThreeViewportProps {
  sceneKey: string;
  buildScene: () => ProceduralSceneResult;
  hotspots?: HotspotInfo[];
  activeHotspotId?: string | null;
  onSelectHotspot?: (hotspot: HotspotInfo) => void;
  simState?: SimState;
  lang: Language;
  heightClass?: string;
  cameraPosition?: [number, number, number];
  cameraTarget?: [number, number, number];
  minDistance?: number;
  maxDistance?: number;
  disableFloat?: boolean;
  showGrid?: boolean;
  gridY?: number;
  hintText?: string;
}

function checkWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(window.WebGLRenderingContext);
  } catch {
    return false;
  }
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

const TEXTURE_MAP_KEYS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'emissiveMap',
  'alphaMap',
  'aoMap',
  'bumpMap',
  'specularMap',
  'lightMap'
] as const;

function disposeSceneResources(scene: THREE.Scene) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  scene.traverse((obj) => {
    const withGeo = obj as THREE.Mesh & { geometry?: THREE.BufferGeometry };
    if (withGeo.geometry && typeof withGeo.geometry.dispose === 'function') {
      geometries.add(withGeo.geometry);
    }

    const withMat = obj as THREE.Mesh & { material?: THREE.Material | THREE.Material[] };
    if (withMat.material) {
      const matList = Array.isArray(withMat.material) ? withMat.material : [withMat.material];
      matList.forEach((m) => {
        if (!m) return;
        materials.add(m);
        const record = m as unknown as Record<string, unknown>;
        TEXTURE_MAP_KEYS.forEach((key) => {
          const tex = record[key];
          if (tex && typeof (tex as THREE.Texture).dispose === 'function') {
            textures.add(tex as THREE.Texture);
          }
        });
      });
    }
  });

  textures.forEach((t) => t.dispose());
  materials.forEach((m) => m.dispose());
  geometries.forEach((g) => g.dispose());
}

export const ThreeViewport: React.FC<ThreeViewportProps> = ({
  sceneKey,
  buildScene,
  hotspots = [],
  activeHotspotId,
  onSelectHotspot,
  simState = {},
  lang,
  heightClass = 'h-[360px] md:h-[420px]',
  cameraPosition = [0, 3.6, 5.4],
  cameraTarget = [0, 0, 0],
  minDistance = 2.6,
  maxDistance = 10.5,
  disableFloat = false,
  showGrid = true,
  gridY = -1.25,
  hintText
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const simStateRef = useRef(simState);
  const onSelectRef = useRef(onSelectHotspot);
  const activeIdRef = useRef(activeHotspotId);
  const buildSceneRef = useRef(buildScene);
  const [webglSupported] = useState<boolean>(() => checkWebGLAvailable());
  const [hoveredHotspot, setHoveredHotspot] = useState<string | null>(null);

  simStateRef.current = simState;
  onSelectRef.current = onSelectHotspot;
  activeIdRef.current = activeHotspotId;
  buildSceneRef.current = buildScene;

  useEffect(() => {
    if (!webglSupported) return;
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 260);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060a13);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(cameraPosition[0], cameraPosition[1], cameraPosition[2]);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance'
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Procedural Studio Environment Map for crisp metallic & gold pin reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Studio Cyber-HUD Lighting (warm key + cool hemisphere + cyan/amber rim accents)
    const hemi = new THREE.HemisphereLight(0xb8d4ff, 0x101828, 0.85);
    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.45);
    keyLight.position.set(5, 8.5, 6);
    const rimCyan = new THREE.PointLight(0x00f0ff, 2.0, 18);
    rimCyan.position.set(-5.0, 2.8, -3.5);
    const rimAmber = new THREE.PointLight(0xffb800, 1.35, 16);
    rimAmber.position.set(5.0, 2.5, 3.8);
    scene.add(hemi, keyLight, rimCyan, rimAmber);

    // Subtle Blueprint Grid Floor
    if (showGrid) {
      const grid = new THREE.GridHelper(14, 28, 0x00f0ff, 0x16243d);
      grid.position.y = gridY;
      scene.add(grid);
    }

    // Build Procedural Model / Circuit
    const built = buildSceneRef.current();
    scene.add(built.group);

    // Clickable 3D Hotspot Nodes
    const hotspotMeshes: THREE.Mesh[] = [];
    const hotspotHalos: THREE.Mesh[] = [];
    const hotspotMap = new Map<THREE.Object3D, HotspotInfo>();

    hotspots.forEach((hs) => {
      const node = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 18, 18),
        new THREE.MeshStandardMaterial({
          color: 0x00f0ff,
          emissive: 0x00f0ff,
          emissiveIntensity: 1.8
        })
      );
      node.position.set(hs.position[0], hs.position[1], hs.position[2]);
      hotspotMeshes.push(node);
      hotspotMap.set(node, hs);
      scene.add(node);

      const halo = new THREE.Mesh(
        new THREE.RingGeometry(0.18, 0.24, 24),
        new THREE.MeshBasicMaterial({ color: 0x00f0ff, side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
      );
      halo.position.copy(node.position);
      hotspotHalos.push(halo);
      scene.add(halo);
    });

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(cameraTarget[0], cameraTarget[1], cameraTarget[2]);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = minDistance;
    controls.maxDistance = maxDistance;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.update();

    // Raycasting for hotspot click & hover
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const getHit = (e: PointerEvent): HotspotInfo | null => {
      if (hotspotMeshes.length === 0) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hotspotMeshes, false);
      if (hits.length > 0) {
        return hotspotMap.get(hits[0].object) ?? null;
      }
      return null;
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (hotspotMeshes.length === 0) {
        renderer.domElement.style.cursor = 'grab';
        return;
      }
      const hit = getHit(e);
      renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
      setHoveredHotspot(hit ? hit.id : null);
    };

    const handlePointerDown = (e: PointerEvent) => {
      const hit = getHit(e);
      if (hit && onSelectRef.current) {
        soundEngine.playClick();
        onSelectRef.current(hit);
      }
    };

    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);

    // ResizeObserver
    const resizeObs = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 280);
        const h = Math.max(entry.contentRect.height, 240);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObs.observe(container);

    // Animation Loop (paced gracefully on software WebGL, 60fps rAF on hardware GPU)
    const clock = new THREE.Clock();
    let rafId = 0;
    let timerId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (state === gl.UNSIGNALED) {
            timerId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            timerId = window.setTimeout(cb, 80);
          }
        };
        timerId = window.setTimeout(poll, 5);
      } else {
        timerId = window.setTimeout(cb, 80);
      }
    };

    const animate = () => {
      if (disposed) return;

      if (!document.hidden) {
        const t = clock.getElapsedTime();
        controls.update();

        // Gentle float on standalone hardware models (disabled on grounded workbench scenes)
        if (hotspots.length === 0 && !disableFloat) {
          built.group.position.y = Math.sin(t * 1.4) * 0.05;
        }

        if (built.update) {
          built.update(t, simStateRef.current);
        }

        // Pulse hotspots & orient halo rings toward camera
        hotspotMeshes.forEach((mesh, idx) => {
          const info = hotspotMap.get(mesh);
          const isActive = info?.id === activeIdRef.current;
          const mat = mesh.material as THREE.MeshStandardMaterial;
          mat.color.setHex(isActive ? 0xffb800 : 0x00f0ff);
          mat.emissive.setHex(isActive ? 0xffb800 : 0x00f0ff);
          mat.emissiveIntensity = isActive ? 2.8 : 1.4 + Math.sin(t * 4 + idx) * 0.5;
          mesh.scale.setScalar(isActive ? 1.35 : 1.0);

          const halo = hotspotHalos[idx];
          halo.lookAt(camera.position);
          const s = 1 + Math.sin(t * 3.5 + idx) * 0.25;
          halo.scale.set(s, s, 1);
          (halo.material as THREE.MeshBasicMaterial).color.setHex(isActive ? 0xffb800 : 0x00f0ff);
        });

        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(animate);
      } else {
        rafId = requestAnimationFrame(animate);
      }
    };
    animate();

    // STRICT GPU CLEANUP ON UNMOUNT / SCENE SWITCH — Zero WebGL context or texture leaks!
    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      resizeObs.disconnect();
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      controls.dispose();

      disposeSceneResources(scene);
      scene.environment = null;
      envRT.dispose();

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [sceneKey, webglSupported]);

  if (!webglSupported) {
    return (
      <div className={`${heightClass} cyber-panel rounded-xl flex flex-col items-center justify-center p-6 text-center`}>
        <p className="font-hud text-spark text-sm uppercase mb-2">WebGL 3D Fallback Active</p>
        <p className="text-slate-300 text-sm max-w-md">
          {lang === 'en'
            ? 'Your browser or device has WebGL disabled. Use the interactive controls or 2D schematic view beside this panel to inspect all hardware connections.'
            : 'ඔයාගේ Browser එකේ WebGL 3D ක්‍රියාත්මක නැත. සියලුම Hardware විස්තර බලන්න 2D Schematic හෝ පසෙකින් ඇති බොත්තම් භාවිතා කරන්න.'}
        </p>
      </div>
    );
  }

  const defaultHint =
    lang === 'en'
      ? 'Drag: 360° Orbit • Scroll: Zoom • Click Cyan Nodes'
      : 'Drag: 360° කරකවන්න • Scroll: Zoom • Cyan ලක්ෂ්‍ය Click කරන්න';

  return (
    <div className={`relative w-full ${heightClass} rounded-xl overflow-hidden border border-energon/30 bg-[#060A13]`}>
      <div ref={containerRef} className="w-full h-full" />
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between text-[11px] font-rajdhani tracking-wider uppercase text-energon/85 bg-[#070B14]/90 px-3 py-1.5 rounded-lg border border-energon/20">
        <span>{hintText ?? defaultHint}</span>
        {hoveredHotspot && (
          <span className="text-spark font-bold">
            {lang === 'en' ? 'NODE LOCKED' : 'තෝරාගැනීමට Click කරන්න'}
          </span>
        )}
      </div>
    </div>
  );
};
