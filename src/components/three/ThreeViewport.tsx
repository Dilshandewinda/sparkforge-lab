import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { HotspotInfo, Language } from '../../types';
import { ProceduralSceneResult } from './microcontrollerBuilders';
import { soundEngine } from '../../utils/soundEngine';

interface ThreeViewportProps {
  sceneKey: string;
  buildScene: () => ProceduralSceneResult;
  hotspots?: HotspotInfo[];
  activeHotspotId?: string | null;
  onSelectHotspot?: (hotspot: HotspotInfo) => void;
  simState?: Record<string, number | boolean | string>;
  lang: Language;
  heightClass?: string;
}

function checkWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch {
    return false;
  }
}

export const ThreeViewport: React.FC<ThreeViewportProps> = ({
  sceneKey,
  buildScene,
  hotspots = [],
  activeHotspotId,
  onSelectHotspot,
  simState = {},
  lang,
  heightClass = 'h-[360px] md:h-[420px]'
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const simStateRef = useRef(simState);
  const onSelectRef = useRef(onSelectHotspot);
  const activeIdRef = useRef(activeHotspotId);
  const [webglSupported] = useState<boolean>(() => checkWebGLAvailable());
  const [hoveredHotspot, setHoveredHotspot] = useState<string | null>(null);

  simStateRef.current = simState;
  onSelectRef.current = onSelectHotspot;
  activeIdRef.current = activeHotspotId;

  useEffect(() => {
    if (!webglSupported) return;
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 260);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060a13);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 3.6, 5.4);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Studio Cyber-HUD Lighting
    const ambient = new THREE.AmbientLight(0xb8d4ff, 0.9);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.5);
    keyLight.position.set(5, 8, 6);
    const rimCyan = new THREE.PointLight(0x00f0ff, 2.2, 16);
    rimCyan.position.set(-4.5, 2.5, -3.5);
    const rimAmber = new THREE.PointLight(0xffb800, 1.4, 14);
    rimAmber.position.set(4.5, 2.2, 3.5);
    scene.add(ambient, keyLight, rimCyan, rimAmber);

    // Subtle Blueprint Grid Floor
    const grid = new THREE.GridHelper(12, 24, 0x00f0ff, 0x16243d);
    grid.position.y = -1.25;
    scene.add(grid);

    // Build Procedural Model
    const built = buildScene();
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
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 2.6;
    controls.maxDistance = 10.5;
    controls.maxPolarAngle = Math.PI * 0.85;

    // Raycasting for hotspot click & hover
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const getHit = (e: PointerEvent): HotspotInfo | null => {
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

    // Animation Loop (auto-pauses when browser tab is hidden)
    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (document.hidden) return;
      const t = clock.getElapsedTime();
      controls.update();

      // Gentle float on model if no hotspots obstruct precision
      if (hotspots.length === 0) {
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
    };
    animate();

    // STRICT GPU CLEANUP ON UNMOUNT — Zero WebGL context leaks!
    return () => {
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      controls.dispose();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) {
          (obj as THREE.Mesh).geometry.dispose();
        }
        const mat = (obj as THREE.Mesh).material;
        if (Array.isArray(mat)) {
          mat.forEach((m) => m.dispose());
        } else if (mat) {
          mat.dispose();
        }
      });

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
            ? 'Your browser or device has WebGL disabled. Use the interactive Pin Selector buttons beside this panel to inspect all hardware specifications.'
            : 'ඔයාගේ Browser එකේ WebGL 3D ක්‍රියාත්මක නැත. සියලුම Hardware විස්තර බලන්න පසෙකින් ඇති Pin Selector බොත්තම් භාවිතා කරන්න.'}
        </p>
      </div>
    );
  }

  return (
    <div className={`relative w-full ${heightClass} rounded-xl overflow-hidden border border-energon/30 bg-[#060A13]`}>
      <div ref={containerRef} className="w-full h-full" />
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between text-[11px] font-rajdhani tracking-wider uppercase text-energon/80 bg-[#070B14]/80 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-energon/20">
        <span>
          {lang === 'en'
            ? 'Drag: 360° Orbit • Scroll: Zoom • Click Cyan Nodes'
            : 'Drag: 360° කරකවන්න • Scroll: Zoom • Cyan ලක්ෂ්‍ය Click කරන්න'}
        </span>
        {hoveredHotspot && (
          <span className="text-spark font-bold animate-pulse">
            {lang === 'en' ? 'NODE LOCKED' : 'තෝරාගැනීමට Click කරන්න'}
          </span>
        )}
      </div>
    </div>
  );
};
