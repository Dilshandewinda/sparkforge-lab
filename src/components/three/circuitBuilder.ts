import * as THREE from 'three';
import { BoardType } from '../../types';
import { WireRow } from '../../data/missions';
import { buildMicrocontrollerScene, ProceduralSceneResult, SimState } from './microcontrollerBuilders';

// ============================================================================
// Constants & Shared Color Palette
// ============================================================================

const BOARD_SCALE = 0.62;
const BOARD_POS = new THREE.Vector3(-2.45, 0.06, 0.15);

export const WIRE_HEX: Record<WireRow['wireColor'], number> = {
  red: 0xef4444,
  black: 0x475569,
  cyan: 0x00f0ff,
  amber: 0xffb800,
  green: 0x10b981,
  purple: 0xa855f7
};

const WIRE_CSS: Record<WireRow['wireColor'], string> = {
  red: '#EF4444',
  black: '#94A3B8',
  cyan: '#00F0FF',
  amber: '#FFB800',
  green: '#10B981',
  purple: '#A855F7'
};

// Reusable scratch vector to guarantee zero GC allocations inside animation loop
const _pulsePos = new THREE.Vector3();

// ============================================================================
// Explicit Board Pin Coordinate Map (BOARD_PIN_ANCHORS)
// Computed directly from microcontrollerBuilders.ts header coordinates
// ============================================================================

function boardLocalToWorld(lx: number, ly: number, lz: number): [number, number, number] {
  return [
    BOARD_POS.x + lx * BOARD_SCALE,
    BOARD_POS.y + ly * BOARD_SCALE,
    BOARD_POS.z + lz * BOARD_SCALE
  ];
}

function buildUnoPinMap(): Record<string, [number, number, number]> {
  const map: Record<string, [number, number, number]> = {};

  // Digital header: makePinRow(16, 0.18) at (0.45, 0.07, -1.28)
  // Pin local X = 0.45 + (-1.35 + i * 0.18), top socket Y = 0.33
  const digitalOrder = [
    'AREF',
    'GND_TOP',
    'D13',
    'D12',
    'D11',
    'D10',
    'D9',
    'D8',
    'D7',
    'D6',
    'D5',
    'D4',
    'D3',
    'D2',
    'D1',
    'D0'
  ];
  digitalOrder.forEach((pin, i) => {
    map[pin] = boardLocalToWorld(0.45 + (-1.35 + i * 0.18), 0.34, -1.28);
  });

  // Power header: makePinRow(8, 0.18) at (-0.3, 0.07, 1.28)
  // Pin local X = -0.3 + (-0.63 + i * 0.18)
  const powerOrder = ['NC', 'IOREF', 'RESET', '3.3V', '5V', 'GND', 'GND2', 'VIN'];
  powerOrder.forEach((pin, i) => {
    map[pin] = boardLocalToWorld(-0.3 + (-0.63 + i * 0.18), 0.34, 1.28);
  });

  // Analog header: makePinRow(6, 0.18) at (1.25, 0.07, 1.28)
  const analogOrder = ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'];
  analogOrder.forEach((pin, i) => {
    map[pin] = boardLocalToWorld(1.25 + (-0.45 + i * 0.18), 0.34, 1.28);
  });

  return map;
}

function buildEsp32PinMap(): Record<string, [number, number, number]> {
  const map: Record<string, [number, number, number]> = {};

  // Top 15-pin header: makePinRow(15, 0.22) at (0.18, 0.06, -0.92)
  // Pin local X = 0.18 + (-1.54 + i * 0.22) = -1.36 + i * 0.22
  const topPins = [
    'EN',
    'VP',
    'VN',
    'GPIO 34',
    'GPIO 35',
    'GPIO 32',
    'GPIO 33',
    'GPIO 25',
    'GPIO 26',
    'GPIO 27',
    'GPIO 14',
    'GPIO 12',
    'GPIO 13',
    'GND_TOP',
    'VIN'
  ];
  topPins.forEach((pin, i) => {
    map[pin] = boardLocalToWorld(-1.36 + i * 0.22, 0.33, -0.92);
  });

  // Bottom 15-pin header: makePinRow(15, 0.22) at (0.18, 0.06, 0.92)
  const botPins = [
    'GPIO 23',
    'GPIO 22',
    'TX0',
    'RX0',
    'GPIO 21',
    'GPIO 19',
    'GPIO 18',
    'GPIO 5',
    'GPIO 17',
    'GPIO 16',
    'GPIO 4',
    'GPIO 2',
    'GPIO 15',
    'GND',
    '3.3V'
  ];
  botPins.forEach((pin, i) => {
    map[pin] = boardLocalToWorld(-1.36 + i * 0.22, 0.33, 0.92);
  });

  return map;
}

export const BOARD_PIN_ANCHORS: Record<BoardType, Record<string, [number, number, number]>> = {
  uno: buildUnoPinMap(),
  esp32: buildEsp32PinMap()
};

function getBoardAnchor(board: BoardType, pinName: string): THREE.Vector3 {
  const coords = BOARD_PIN_ANCHORS[board][pinName] ?? BOARD_PIN_ANCHORS[board]['GND'];
  return new THREE.Vector3(coords[0], coords[1], coords[2]);
}

// ============================================================================
// Procedural CanvasTexture Helpers (Zero External Assets / Fonts!)
// ============================================================================

function createPinBadgeSprite(
  text: string,
  accentHex: string,
  position: THREE.Vector3,
  scaleX = 0.72,
  scaleY = 0.22
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 76;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Rounded pill background
    const pad = 6;
    const w = canvas.width - pad * 2;
    const h = canvas.height - pad * 2;
    const r = 16;

    ctx.beginPath();
    ctx.moveTo(pad + r, pad);
    ctx.lineTo(pad + w - r, pad);
    ctx.quadraticCurveTo(pad + w, pad, pad + w, pad + r);
    ctx.lineTo(pad + w, pad + h - r);
    ctx.quadraticCurveTo(pad + w, pad + h, pad + w - r, pad + h);
    ctx.lineTo(pad + r, pad + h);
    ctx.quadraticCurveTo(pad, pad + h, pad, pad + h - r);
    ctx.lineTo(pad, pad + r);
    ctx.quadraticCurveTo(pad, pad, pad + r, pad);
    ctx.closePath();

    ctx.fillStyle = 'rgba(7, 11, 20, 0.92)';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = accentHex;
    ctx.stroke();

    // Accent dot on left
    ctx.beginPath();
    ctx.arc(pad + 22, canvas.height / 2, 7, 0, Math.PI * 2);
    ctx.fillStyle = accentHex;
    ctx.fill();

    // Crisp bold monospace text
    ctx.fillStyle = '#F8FAFC';
    const fontSize = text.length > 10 ? 22 : text.length > 7 ? 26 : 30;
    ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2 + 10, canvas.height / 2 + 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    opacity: 0.96,
    depthTest: false,
    depthWrite: false
  });

  const sprite = new THREE.Sprite(material);
  sprite.position.copy(position);
  sprite.scale.set(scaleX, scaleY, 1);
  sprite.renderOrder = 25;
  return sprite;
}

function createModuleTagSprite(text: string, borderColor: string, position: THREE.Vector3): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 68;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(11, 17, 32, 0.88)';
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 3;
    ctx.fillRect(4, 4, canvas.width - 8, canvas.height - 8);
    ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = '700 24px ui-monospace, SFMono-Regular, Menlo, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      opacity: 0.92,
      depthTest: false,
      depthWrite: false
    })
  );
  sprite.position.copy(position);
  sprite.scale.set(1.15, 0.24, 1);
  sprite.renderOrder = 18;
  return sprite;
}

function createWorkbenchMatTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Dark anti-static ESD mat base
    ctx.fillStyle = '#0B1220';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle 1cm grid lines
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.08)';
    ctx.lineWidth = 1;
    const step = 32;
    for (let x = 0; x <= canvas.width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y <= canvas.height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Major crosshairs
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.18)';
    ctx.lineWidth = 1.5;
    for (let x = 128; x < canvas.width; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }

    // Perimeter technical frame
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

    // Subtle ESD mat corner legend
    ctx.fillStyle = 'rgba(0, 240, 255, 0.32)';
    ctx.font = '700 16px ui-monospace, monospace';
    ctx.fillText('SPARKFORGE LAB // ESD ANTI-STATIC CIRCUIT WORKBENCH', 34, canvas.height - 28);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createBreadboardTopTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Clean matte-white ABS plastic top
    ctx.fillStyle = '#F1F5F9';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle border inset
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);

    // Top Red (+) and Blue (-) power rails
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(46, 36);
    ctx.lineTo(canvas.width - 46, 36);
    ctx.stroke();

    ctx.strokeStyle = '#2563EB';
    ctx.beginPath();
    ctx.moveTo(46, 92);
    ctx.lineTo(canvas.width - 46, 92);
    ctx.stroke();

    // Bottom Red (+) and Blue (-) power rails
    ctx.strokeStyle = '#EF4444';
    ctx.beginPath();
    ctx.moveTo(46, canvas.height - 92);
    ctx.lineTo(canvas.width - 46, canvas.height - 92);
    ctx.stroke();

    ctx.strokeStyle = '#2563EB';
    ctx.beginPath();
    ctx.moveTo(46, canvas.height - 36);
    ctx.lineTo(canvas.width - 46, canvas.height - 36);
    ctx.stroke();

    // Rail symbols
    ctx.font = '700 24px monospace';
    ctx.fillStyle = '#DC2626';
    ctx.fillText('+', 18, 44);
    ctx.fillText('+', 18, canvas.height - 84);
    ctx.fillStyle = '#2563EB';
    ctx.fillText('-', 20, 100);
    ctx.fillText('-', 20, canvas.height - 28);

    // Center DIP channel trench shading
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(36, 240, canvas.width - 72, 32);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 240, canvas.width - 72, 32);

    // Tie-point grid holes (30 columns)
    ctx.fillStyle = '#1E293B';
    const startX = 64;
    const colSpacing = (canvas.width - 128) / 29;

    // Power rail holes (5 groups of 5)
    for (let g = 0; g < 5; g++) {
      for (let k = 0; k < 5; k++) {
        const colIdx = g * 6 + k;
        const hx = startX + colIdx * colSpacing;
        [52, 76, canvas.height - 76, canvas.height - 52].forEach((hy) => {
          ctx.fillRect(hx - 4, hy - 4, 8, 8);
        });
      }
    }

    // Main terminal strips (rows a-e above trench, f-j below trench)
    const upperRows = [122, 146, 170, 194, 218];
    const lowerRows = [294, 318, 342, 366, 390];
    for (let c = 0; c < 30; c++) {
      const hx = startX + c * colSpacing;
      upperRows.forEach((hy) => ctx.fillRect(hx - 4, hy - 4, 8, 8));
      lowerRows.forEach((hy) => ctx.fillRect(hx - 4, hy - 4, 8, 8));
    }

    // Column numbering every 5 columns
    ctx.fillStyle = '#64748B';
    ctx.font = '700 14px monospace';
    ctx.textAlign = 'center';
    for (let c = 1; c <= 30; c += 5) {
      const hx = startX + (c - 1) * colSpacing;
      ctx.fillText(String(c), hx, 112);
      ctx.fillText(String(c), hx, 412);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// ============================================================================
// Geometry Primitives & Workbench Builders
// ============================================================================

function pBox(
  w: number,
  h: number,
  d: number,
  color: number,
  metalness = 0.25,
  roughness = 0.5,
  emissive = 0x000000,
  emissiveIntensity = 0
): THREE.Mesh {
  return new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, metalness, roughness, emissive, emissiveIntensity })
  );
}

function buildWorkbenchMat(board: BoardType): THREE.Group {
  const g = new THREE.Group();
  const matTex = createWorkbenchMatTexture();

  const topMat = new THREE.MeshStandardMaterial({
    map: matTex,
    roughness: 0.72,
    metalness: 0.12
  });
  const sideMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.65,
    metalness: 0.25
  });

  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(9.4, 0.12, 5.4),
    [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
  );
  slab.position.set(0.05, -0.06, 0.05);
  g.add(slab);

  // Subtle perimeter highlight frame matching selected microcontroller accent
  const edge = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(9.44, 0.13, 5.44)),
    new THREE.LineBasicMaterial({
      color: board === 'uno' ? 0x00f0ff : 0xffb800,
      transparent: true,
      opacity: 0.38
    })
  );
  edge.position.copy(slab.position);
  g.add(edge);

  return g;
}

interface BreadboardHandle {
  group: THREE.Group;
  /** Returns exact world 3D coordinate on breadboard top surface.
   * col: 0..29 (left to right), row: 'posTop'|'negTop'|'a'..'j'|'posBot'|'negBot'
   */
  pin: (col: number, row: 'posTop' | 'negTop' | 'b' | 'd' | 'g' | 'i' | 'posBot' | 'negBot') => THREE.Vector3;
}

function buildBreadboard(center: THREE.Vector3, width = 2.8, depth = 1.6): BreadboardHandle {
  const g = new THREE.Group();
  g.position.set(center.x, 0, center.z);

  const height = 0.18;
  const topTex = createBreadboardTopTexture();
  const sideMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55, metalness: 0.05 });
  const topMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.5, metalness: 0.05 });

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
  );
  body.position.y = height / 2;
  g.add(body);

  // Subtle dark base pad so it sits flush on ESD mat
  const basePad = pBox(width - 0.06, 0.02, depth - 0.06, 0x1e293b, 0.1, 0.9);
  basePad.position.y = 0.01;
  g.add(basePad);

  const rowFrac: Record<string, number> = {
    posTop: -0.40,
    negTop: -0.34,
    b: -0.21,
    d: -0.10,
    g: 0.11,
    i: 0.22,
    posBot: 0.34,
    negBot: 0.40
  };

  const pin = (col: number, row: 'posTop' | 'negTop' | 'b' | 'd' | 'g' | 'i' | 'posBot' | 'negBot') => {
    const clampedCol = Math.max(0, Math.min(29, col));
    const u = clampedCol / 29 - 0.5;
    return new THREE.Vector3(
      center.x + u * (width * 0.87),
      height + 0.005,
      center.z + (rowFrac[row] ?? 0) * depth
    );
  };

  return { group: g, pin };
}

// ============================================================================
// Procedural 3D Electronic Component Mini-Modules
// ============================================================================

function createLedOnBreadboard(
  anodePos: THREE.Vector3,
  cathodePos: THREE.Vector3,
  colorHex: number
): { group: THREE.Group; domeMat: THREE.MeshStandardMaterial } {
  const g = new THREE.Group();
  const midX = (anodePos.x + cathodePos.x) / 2;
  const midZ = (anodePos.z + cathodePos.z) / 2;
  const baseY = anodePos.y;

  // Metallic leads plugging into breadboard
  const legGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.22, 8);
  const legMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.9, roughness: 0.2 });
  const legA = new THREE.Mesh(legGeo, legMat);
  legA.position.set(anodePos.x, baseY + 0.11, anodePos.z);
  const legC = new THREE.Mesh(legGeo, legMat);
  legC.position.set(cathodePos.x, baseY + 0.11, cathodePos.z);
  g.add(legA, legC);

  // LED epoxy collar & glowing dome
  const domeMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 1.8,
    roughness: 0.18,
    metalness: 0.08,
    transparent: true,
    opacity: 0.92
  });
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.05, 18), domeMat);
  collar.position.set(midX, baseY + 0.22, midZ);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.14, 10, 18), domeMat);
  body.position.set(midX, baseY + 0.34, midZ);
  g.add(collar, body);

  return { group: g, domeMat };
}

function createResistorBetween(
  posA: THREE.Vector3,
  posB: THREE.Vector3,
  bands: [number, number, number, number] = [0xef4444, 0xef4444, 0x92400e, 0xd4af37]
): THREE.Group {
  const g = new THREE.Group();
  const liftY = posA.y + 0.12;

  const leadMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.92, roughness: 0.18 });
  const makeLeg = (p: THREE.Vector3) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 8), leadMat);
    leg.position.set(p.x, p.y + 0.06, p.z);
    return leg;
  };
  g.add(makeLeg(posA), makeLeg(posB));

  const start = new THREE.Vector3(posA.x, liftY, posA.z);
  const end = new THREE.Vector3(posB.x, liftY, posB.z);
  const dir = new THREE.Vector3().subVectors(end, start);
  const len = dir.length();
  const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);

  const bodyGroup = new THREE.Group();
  bodyGroup.position.copy(mid);
  bodyGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());

  // Axial wire spine
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, len, 8), leadMat);
  bodyGroup.add(spine);

  // Beige ceramic resistor cylinder
  const bodyLen = Math.min(0.28, len * 0.68);
  const ceramic = new THREE.Mesh(
    new THREE.CylinderGeometry(0.046, 0.046, bodyLen, 14),
    new THREE.MeshStandardMaterial({ color: 0xd6bfa0, roughness: 0.55, metalness: 0.08 })
  );
  bodyGroup.add(ceramic);

  // 4 color code bands
  const bandOffsets = [-0.32, -0.11, 0.1, 0.31];
  bands.forEach((col, i) => {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.049, 0.049, bodyLen * 0.11, 14),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.4 })
    );
    band.position.y = bandOffsets[i] * bodyLen;
    bodyGroup.add(band);
  });

  g.add(bodyGroup);
  return g;
}

interface DividerAnchors {
  group: THREE.Group;
  in5V: THREE.Vector3;
  out3V3: THREE.Vector3;
  gnd: THREE.Vector3;
  labelSprite: THREE.Sprite;
}

function createVoltageDividerOnBreadboard(bb: BreadboardHandle, startCol: number): DividerAnchors {
  const g = new THREE.Group();

  const pIn = bb.pin(startCol, 'b');
  const pMid = bb.pin(startCol + 4, 'b');
  const pOut = bb.pin(startCol + 4, 'd');
  const pGnd = bb.pin(startCol + 4, 'negTop');

  // 1kΩ (Brown-Black-Red-Gold) series resistor
  const r1k = createResistorBetween(pIn, pMid, [0x78350f, 0x0f172a, 0xef4444, 0xd4af37]);
  // 2kΩ (Red-Black-Red-Gold) shunt-to-GND resistor
  const r2k = createResistorBetween(pMid, pGnd, [0xef4444, 0x0f172a, 0xef4444, 0xd4af37]);

  // Glowing 3.3V safe junction marker
  const junction = new THREE.Mesh(
    new THREE.SphereGeometry(0.042, 14, 14),
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 1.8
    })
  );
  junction.position.set(pMid.x, pMid.y + 0.12, pMid.z);

  const labelPos = new THREE.Vector3((pIn.x + pMid.x) / 2, pMid.y + 0.42, pMid.z);
  const labelSprite = createPinBadgeSprite('1kΩ+2kΩ 3.3V', '#10B981', labelPos, 0.92, 0.24);

  g.add(r1k, r2k, junction, labelSprite);
  return { group: g, in5V: pIn, out3V3: pOut, gnd: pGnd, labelSprite };
}

interface UltrasonicHandle {
  group: THREE.Group;
  pins: { VCC: THREE.Vector3; TRIG: THREE.Vector3; ECHO: THREE.Vector3; GND: THREE.Vector3 };
  waveRing: THREE.Mesh;
}

function createUltrasonicModule(pos: THREE.Vector3, rotY = 0): UltrasonicHandle {
  const g = new THREE.Group();
  g.position.copy(pos);
  g.rotation.y = rotY;

  // Standing mounting foot
  const foot = pBox(1.15, 0.08, 0.34, 0x1e293b, 0.2, 0.7);
  foot.position.y = 0.04;
  g.add(foot);

  // Blue HC-SR04 PCB
  const pcb = pBox(1.24, 0.56, 0.06, 0x0e4da4, 0.2, 0.45);
  pcb.position.set(0, 0.38, 0);
  g.add(pcb);

  // Twin brushed metallic transducer barrels
  const canGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.32, 22);
  const canMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.88, roughness: 0.22 });
  const meshGeo = new THREE.CylinderGeometry(0.165, 0.165, 0.02, 18);
  const meshMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.4, roughness: 0.75 });

  [-0.36, 0.36].forEach((x) => {
    const can = new THREE.Mesh(canGeo, canMat);
    can.rotation.x = Math.PI / 2;
    can.position.set(x, 0.38, 0.18);
    const grille = new THREE.Mesh(meshGeo, meshMat);
    grille.rotation.x = Math.PI / 2;
    grille.position.set(x, 0.38, 0.345);
    g.add(can, grille);
  });

  // Crystal oscillator
  const xtal = pBox(0.2, 0.09, 0.07, 0xe2e8f0, 0.9, 0.2);
  xtal.position.set(0, 0.56, 0.06);
  g.add(xtal);

  // 4 Gold Pins
  const pinNames = ['VCC', 'TRIG', 'ECHO', 'GND'] as const;
  const localPins: Record<string, THREE.Vector3> = {};
  pinNames.forEach((name, idx) => {
    const px = -0.21 + idx * 0.14;
    const pinMesh = pBox(0.028, 0.16, 0.028, 0xfbbf24, 0.85, 0.2);
    pinMesh.position.set(px, 0.08, -0.05);
    g.add(pinMesh);
    localPins[name] = new THREE.Vector3(px, 0.14, -0.05);
  });

  // Animated cyan ultrasonic ping arc
  const waveRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.16, 0.015, 8, 22),
    new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.7 })
  );
  waveRing.position.set(-0.36, 0.38, 0.45);
  g.add(waveRing);

  g.updateMatrixWorld(true);
  const worldPin = (name: string) => localPins[name].clone().applyMatrix4(g.matrixWorld);

  return {
    group: g,
    pins: {
      VCC: worldPin('VCC'),
      TRIG: worldPin('TRIG'),
      ECHO: worldPin('ECHO'),
      GND: worldPin('GND')
    },
    waveRing
  };
}

function createBuzzerModule(pos: THREE.Vector3): {
  group: THREE.Group;
  body: THREE.Mesh;
  pins: { POS: THREE.Vector3; NEG: THREE.Vector3 };
} {
  const g = new THREE.Group();
  g.position.copy(pos);

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.28, 24),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45, metalness: 0.2 })
  );
  body.position.y = 0.16;

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.2, 0.012, 8, 20),
    new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0xa855f7, emissiveIntensity: 0.8 })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.305;

  const hole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.02, 16),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.2 })
  );
  hole.position.y = 0.305;

  g.add(body, rim, hole);

  return {
    group: g,
    body,
    pins: {
      POS: new THREE.Vector3(pos.x - 0.1, pos.y + 0.04, pos.z),
      NEG: new THREE.Vector3(pos.x + 0.1, pos.y + 0.04, pos.z)
    }
  };
}

interface IrSensorHandle {
  group: THREE.Group;
  statusLed: THREE.Mesh;
  pins: { VCC: THREE.Vector3; GND: THREE.Vector3; OUT: THREE.Vector3 };
}

function createIrSensorModule(pos: THREE.Vector3, rotY = 0): IrSensorHandle {
  const g = new THREE.Group();
  g.position.copy(pos);
  g.rotation.y = rotY;

  const pcb = pBox(0.95, 0.06, 0.46, 0x0e4da4, 0.2, 0.45);
  pcb.position.y = 0.05;
  g.add(pcb);

  // Blue potentiometer + silver screw
  const pot = pBox(0.22, 0.15, 0.22, 0x2563eb, 0.15, 0.45);
  pot.position.set(-0.05, 0.15, 0);
  const screw = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, 0.04, 14),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 })
  );
  screw.position.set(-0.05, 0.23, 0);
  g.add(pot, screw);

  // Comparator IC
  const ic = pBox(0.18, 0.06, 0.16, 0x111827, 0.3, 0.5);
  ic.position.set(-0.28, 0.11, 0);
  g.add(ic);

  // Twin IR LEDs
  const ledGeo = new THREE.CapsuleGeometry(0.055, 0.14, 6, 12);
  const tx = new THREE.Mesh(
    ledGeo,
    new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.8, roughness: 0.15 })
  );
  tx.rotation.z = Math.PI / 2;
  tx.position.set(0.55, 0.08, -0.1);
  const rx = new THREE.Mesh(ledGeo, new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25 }));
  rx.rotation.z = Math.PI / 2;
  rx.position.set(0.55, 0.08, 0.1);
  g.add(tx, rx);

  // Status LED
  const statusLed = pBox(0.07, 0.05, 0.06, 0x10b981, 0.1, 0.3, 0x10b981, 1.4);
  statusLed.position.set(0.24, 0.1, -0.12);
  g.add(statusLed);

  // 3 Header pins on left edge
  const localPins = {
    VCC: new THREE.Vector3(-0.48, 0.09, -0.12),
    GND: new THREE.Vector3(-0.48, 0.09, 0),
    OUT: new THREE.Vector3(-0.48, 0.09, 0.12)
  };
  Object.values(localPins).forEach((lp) => {
    const pm = pBox(0.12, 0.028, 0.028, 0xfbbf24, 0.85, 0.2);
    pm.position.copy(lp);
    g.add(pm);
  });

  g.updateMatrixWorld(true);
  return {
    group: g,
    statusLed,
    pins: {
      VCC: localPins.VCC.clone().applyMatrix4(g.matrixWorld),
      GND: localPins.GND.clone().applyMatrix4(g.matrixWorld),
      OUT: localPins.OUT.clone().applyMatrix4(g.matrixWorld)
    }
  };
}

interface ServoHandle {
  group: THREE.Group;
  hornPivot: THREE.Group;
  pins: { SIG: THREE.Vector3; VCC: THREE.Vector3; GND: THREE.Vector3 };
}

function createServoModule(pos: THREE.Vector3, options?: { gateArm?: boolean; turretMount?: boolean }): ServoHandle {
  const g = new THREE.Group();
  g.position.copy(pos);

  const casing = pBox(0.62, 0.78, 0.42, 0x0284c7, 0.18, 0.32);
  casing.position.y = 0.39;
  const ears = pBox(0.96, 0.08, 0.42, 0x0284c7, 0.18, 0.35);
  ears.position.y = 0.58;
  const dome = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.16, 20),
    new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.32 })
  );
  dome.position.set(0.1, 0.84, 0);
  g.add(casing, ears, dome);

  const hornPivot = new THREE.Group();
  hornPivot.position.set(0.1, 0.94, 0);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.1, 0.08, 16),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
  );
  hornPivot.add(hub);

  if (options?.gateArm) {
    // Yellow-amber robotic barrier gate boom
    const boom = pBox(1.15, 0.07, 0.11, 0xffb800, 0.2, 0.35, 0xffb800, 0.25);
    boom.position.set(0.52, 0.02, 0);
    const tip = pBox(0.12, 0.09, 0.13, 0xff2a5f, 0.2, 0.2, 0xff2a5f, 1.4);
    tip.position.set(1.06, 0.02, 0);
    hornPivot.add(boom, tip);
  } else if (!options?.turretMount) {
    const arm = pBox(0.62, 0.06, 0.12, 0xf8fafc, 0.1, 0.35);
    arm.position.x = 0.26;
    const tip = pBox(0.1, 0.07, 0.13, 0x00f0ff, 0.2, 0.2, 0x00f0ff, 1.4);
    tip.position.x = 0.54;
    hornPivot.add(arm, tip);
  }

  g.add(hornPivot);

  // 3-pin wire ribbon pigtail (Orange SIG, Red VCC, Brown GND)
  const localPins = {
    SIG: new THREE.Vector3(-0.46, 0.14, -0.1),
    VCC: new THREE.Vector3(-0.46, 0.14, 0),
    GND: new THREE.Vector3(-0.46, 0.14, 0.1)
  };
  const colors = [0xf97316, 0xef4444, 0x78350f];
  Object.values(localPins).forEach((lp, idx) => {
    const lead = pBox(0.32, 0.036, 0.036, colors[idx], 0.1, 0.6);
    lead.position.set(-0.34, 0.14, lp.z);
    g.add(lead);
  });

  g.updateMatrixWorld(true);
  return {
    group: g,
    hornPivot,
    pins: {
      SIG: localPins.SIG.clone().applyMatrix4(g.matrixWorld),
      VCC: localPins.VCC.clone().applyMatrix4(g.matrixWorld),
      GND: localPins.GND.clone().applyMatrix4(g.matrixWorld)
    }
  };
}

interface L298nHandle {
  group: THREE.Group;
  pins: {
    ENA: THREE.Vector3;
    IN1: THREE.Vector3;
    IN2: THREE.Vector3;
    IN3: THREE.Vector3;
    IN4: THREE.Vector3;
    ENB: THREE.Vector3;
    V12: THREE.Vector3;
    GND: THREE.Vector3;
    V5: THREE.Vector3;
    OUT1: THREE.Vector3;
    OUT2: THREE.Vector3;
    OUT3: THREE.Vector3;
    OUT4: THREE.Vector3;
  };
}

function createL298nModule(pos: THREE.Vector3): L298nHandle {
  const g = new THREE.Group();
  g.position.copy(pos);

  // Red L298N PCB
  const pcb = pBox(1.5, 0.08, 1.5, 0xb91c1c, 0.2, 0.45);
  pcb.position.y = 0.06;
  g.add(pcb);

  // Finned Black Aluminum Heatsink
  const hsBase = pBox(0.74, 0.72, 0.26, 0x111827, 0.82, 0.35);
  hsBase.position.set(0, 0.46, -0.34);
  g.add(hsBase);
  for (let i = -2; i <= 2; i++) {
    const fin = pBox(0.06, 0.72, 0.16, 0x1f2937, 0.85, 0.32);
    fin.position.set(i * 0.15, 0.46, -0.5);
    g.add(fin);
  }

  // Blue Screw Terminal Blocks
  const termLeft = pBox(0.24, 0.28, 0.48, 0x2563eb, 0.15, 0.45);
  termLeft.position.set(-0.6, 0.24, 0.05);
  const termRight = termLeft.clone();
  termRight.position.set(0.6, 0.24, 0.05);
  const termPower = pBox(0.58, 0.28, 0.24, 0x2563eb, 0.15, 0.45);
  termPower.position.set(-0.32, 0.24, 0.6);
  g.add(termLeft, termRight, termPower);

  // Power LED
  const pwrLed = pBox(0.08, 0.05, 0.06, 0xff2a5f, 0.1, 0.3, 0xff2a5f, 2.2);
  pwrLed.position.set(0.45, 0.12, -0.45);
  g.add(pwrLed);

  // Logic 6-pin Header (ENA, IN1, IN2, IN3, IN4, ENB) along front-right edge
  const headerHousing = pBox(0.72, 0.14, 0.12, 0x0f172a, 0.1, 0.7);
  headerHousing.position.set(0.32, 0.16, 0.62);
  g.add(headerHousing);

  const logicNames = ['ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB'] as const;
  const localPins: Record<string, THREE.Vector3> = {};
  logicNames.forEach((name, idx) => {
    const lx = 0.02 + idx * 0.12;
    const pin = pBox(0.032, 0.22, 0.032, 0xfbbf24, 0.85, 0.2);
    pin.position.set(lx, 0.22, 0.62);
    g.add(pin);
    localPins[name] = new THREE.Vector3(lx, 0.32, 0.62);
  });

  localPins['V12'] = new THREE.Vector3(-0.5, 0.34, 0.6);
  localPins['GND'] = new THREE.Vector3(-0.32, 0.34, 0.6);
  localPins['V5'] = new THREE.Vector3(-0.14, 0.34, 0.6);
  localPins['OUT1'] = new THREE.Vector3(0.6, 0.32, -0.08);
  localPins['OUT2'] = new THREE.Vector3(0.6, 0.32, 0.18);
  localPins['OUT3'] = new THREE.Vector3(-0.6, 0.32, -0.08);
  localPins['OUT4'] = new THREE.Vector3(-0.6, 0.32, 0.18);

  g.updateMatrixWorld(true);
  const w = (k: string) => localPins[k].clone().applyMatrix4(g.matrixWorld);

  return {
    group: g,
    pins: {
      ENA: w('ENA'),
      IN1: w('IN1'),
      IN2: w('IN2'),
      IN3: w('IN3'),
      IN4: w('IN4'),
      ENB: w('ENB'),
      V12: w('V12'),
      GND: w('GND'),
      V5: w('V5'),
      OUT1: w('OUT1'),
      OUT2: w('OUT2'),
      OUT3: w('OUT3'),
      OUT4: w('OUT4')
    }
  };
}

interface DcMotorHandle {
  group: THREE.Group;
  wheel: THREE.Group;
  terminalPos: THREE.Vector3;
}

function createDcMotorWheelModule(pos: THREE.Vector3): DcMotorHandle {
  const g = new THREE.Group();
  g.position.copy(pos);

  // Yellow TT Gearbox
  const gearbox = pBox(0.86, 0.36, 0.3, 0xfacc15, 0.15, 0.42);
  gearbox.position.set(0, 0.42, 0);
  const motorCan = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.15, 0.48, 18),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.86, roughness: 0.22 })
  );
  motorCan.rotation.z = Math.PI / 2;
  motorCan.position.set(-0.56, 0.42, 0);

  // Support stand
  const stand = pBox(0.42, 0.24, 0.26, 0x1e293b, 0.2, 0.7);
  stand.position.set(0, 0.12, 0);
  g.add(gearbox, motorCan, stand);

  // Spinning Robot Wheel with Tire & Glowing Cyan Spokes
  const wheel = new THREE.Group();
  wheel.position.set(0.28, 0.46, 0.32);

  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 0.22, 24),
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 })
  );
  tire.rotation.x = Math.PI / 2;
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.24, 18),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })
  );
  rim.rotation.x = Math.PI / 2;
  const sp1 = pBox(0.56, 0.06, 0.26, 0x00f0ff, 0.3, 0.3, 0x00f0ff, 0.85);
  const sp2 = pBox(0.06, 0.56, 0.26, 0x00f0ff, 0.3, 0.3, 0x00f0ff, 0.85);
  wheel.add(tire, rim, sp1, sp2);
  g.add(wheel);

  g.updateMatrixWorld(true);
  const terminalPos = new THREE.Vector3(-0.78, 0.42, 0).applyMatrix4(g.matrixWorld);

  return { group: g, wheel, terminalPos };
}

interface PowerPackHandle {
  group: THREE.Group;
  pins: { POS: THREE.Vector3; NEG: THREE.Vector3 };
}

function createPowerPackModule(pos: THREE.Vector3, variant: '7.4v' | '5v2a'): PowerPackHandle {
  const g = new THREE.Group();
  g.position.copy(pos);

  if (variant === '7.4v') {
    // 2S 18650 Dual Li-Ion Battery Holder
    const sled = pBox(1.32, 0.12, 0.84, 0x111827, 0.2, 0.65);
    sled.position.y = 0.06;
    const cellGeo = new THREE.CylinderGeometry(0.18, 0.18, 1.18, 20);
    const cellMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.35, roughness: 0.32 });
    const c1 = new THREE.Mesh(cellGeo, cellMat);
    c1.rotation.z = Math.PI / 2;
    c1.position.set(0, 0.26, -0.2);
    const c2 = c1.clone();
    c2.position.z = 0.2;
    const capGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.06, 14);
    const capMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2 });
    const cap1 = new THREE.Mesh(capGeo, capMat);
    cap1.rotation.z = Math.PI / 2;
    cap1.position.set(-0.6, 0.26, -0.2);
    const cap2 = cap1.clone();
    cap2.position.set(0.6, 0.26, 0.2);
    const sw = pBox(0.18, 0.14, 0.12, 0xef4444, 0.1, 0.4);
    sw.position.set(0.48, 0.44, -0.32);
    g.add(sled, c1, c2, cap1, cap2, sw);
  } else {
    // Dedicated External 5V 2A Regulated Power Supply Block
    const casing = pBox(1.28, 0.46, 0.86, 0x1e293b, 0.35, 0.45);
    casing.position.y = 0.23;
    const accent = pBox(1.3, 0.05, 0.88, 0xffb800, 0.3, 0.4, 0xffb800, 0.35);
    accent.position.y = 0.46;
    const led = pBox(0.1, 0.06, 0.08, 0x10b981, 0.1, 0.3, 0x10b981, 2.2);
    led.position.set(0.42, 0.48, 0.22);
    g.add(casing, accent, led);
  }

  // Output red (+) and black (-) terminals on left side
  const termPos = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.14, 14),
    new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.4, roughness: 0.3 })
  );
  termPos.position.set(-0.62, 0.26, -0.18);
  const termNeg = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.14, 14),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.4, roughness: 0.3 })
  );
  termNeg.position.set(-0.62, 0.26, 0.18);
  g.add(termPos, termNeg);

  g.updateMatrixWorld(true);
  return {
    group: g,
    pins: {
      POS: new THREE.Vector3(-0.62, 0.34, -0.18).applyMatrix4(g.matrixWorld),
      NEG: new THREE.Vector3(-0.62, 0.34, 0.18).applyMatrix4(g.matrixWorld)
    }
  };
}

interface Hc05Handle {
  group: THREE.Group;
  led: THREE.Mesh;
  pins: { VCC: THREE.Vector3; GND: THREE.Vector3; TXD: THREE.Vector3; RXD: THREE.Vector3 };
}

function createHc05Module(pos: THREE.Vector3): Hc05Handle {
  const g = new THREE.Group();
  g.position.copy(pos);

  // Blue carrier PCB + Green RF module daughterboard
  const carrier = pBox(1.05, 0.07, 0.56, 0x1d4ed8, 0.2, 0.45);
  carrier.position.y = 0.05;
  const rf = pBox(0.68, 0.06, 0.44, 0x15803d, 0.2, 0.5);
  rf.position.set(0.12, 0.11, 0);
  // Gold PCB antenna trace
  const ant = pBox(0.18, 0.02, 0.34, 0xf59e0b, 0.85, 0.25);
  ant.position.set(0.36, 0.15, 0);
  // Blinking pairing LED
  const led = pBox(0.07, 0.05, 0.07, 0xff2a5f, 0.1, 0.3, 0xff2a5f, 2.2);
  led.position.set(-0.24, 0.11, 0.14);
  g.add(carrier, rf, ant, led);

  const localPins = {
    VCC: new THREE.Vector3(-0.56, 0.08, -0.18),
    GND: new THREE.Vector3(-0.56, 0.08, -0.06),
    TXD: new THREE.Vector3(-0.56, 0.08, 0.06),
    RXD: new THREE.Vector3(-0.56, 0.08, 0.18)
  };
  Object.values(localPins).forEach((lp) => {
    const p = pBox(0.14, 0.028, 0.028, 0xfbbf24, 0.85, 0.2);
    p.position.copy(lp);
    g.add(p);
  });

  g.updateMatrixWorld(true);
  return {
    group: g,
    led,
    pins: {
      VCC: localPins.VCC.clone().applyMatrix4(g.matrixWorld),
      GND: localPins.GND.clone().applyMatrix4(g.matrixWorld),
      TXD: localPins.TXD.clone().applyMatrix4(g.matrixWorld),
      RXD: localPins.RXD.clone().applyMatrix4(g.matrixWorld)
    }
  };
}

interface PotHandle {
  group: THREE.Group;
  knob: THREE.Group;
  pins: { VCC: THREE.Vector3; WIPER: THREE.Vector3; GND: THREE.Vector3 };
}

function createPotentiometerModule(pos: THREE.Vector3): PotHandle {
  const g = new THREE.Group();
  g.position.copy(pos);

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.18, 20),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.4, metalness: 0.2 })
  );
  body.position.y = 0.09;
  g.add(body);

  const knob = new THREE.Group();
  knob.position.y = 0.24;
  const dial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.15, 0.22, 18),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.4 })
  );
  const pointer = pBox(0.035, 0.04, 0.14, 0x00f0ff, 0.2, 0.3, 0x00f0ff, 1.5);
  pointer.position.set(0, 0.11, 0.05);
  knob.add(dial, pointer);
  g.add(knob);

  return {
    group: g,
    knob,
    pins: {
      VCC: new THREE.Vector3(pos.x - 0.12, pos.y + 0.02, pos.z + 0.18),
      WIPER: new THREE.Vector3(pos.x, pos.y + 0.02, pos.z + 0.18),
      GND: new THREE.Vector3(pos.x + 0.12, pos.y + 0.02, pos.z + 0.18)
    }
  };
}

interface WirelessHaloHandle {
  group: THREE.Group;
  rings: THREE.Mesh[];
  labelSprite: THREE.Sprite;
  rowIndex: number;
}

function createWirelessHalo(
  center: THREE.Vector3,
  colorHex: number,
  cssColor: string,
  label: string,
  rowIndex: number
): WirelessHaloHandle {
  const g = new THREE.Group();
  g.position.copy(center);

  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.28 + i * 0.18, 0.022, 10, 32),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.78 - i * 0.18
      })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.22 + i * 0.18;
    rings.push(ring);
    g.add(ring);
  }

  const labelSprite = createPinBadgeSprite(label, cssColor, new THREE.Vector3(0, 0.92, 0), 1.05, 0.26);
  g.add(labelSprite);

  return { group: g, rings, labelSprite, rowIndex };
}

// ============================================================================
// Jumper Wire, Energy Flow Pulses & Highlighting Engine
// ============================================================================

interface WireSpec {
  rowIndex: number;
  start: THREE.Vector3;
  end: THREE.Vector3;
  color: WireRow['wireColor'];
  startLabel?: string;
  endLabel?: string;
  direction: 'forward' | 'reverse';
  arcHeight?: number;
  midOffsetZ?: number;
}

interface WireInstance {
  rowIndex: number;
  curve: THREE.CatmullRomCurve3;
  tubeMat: THREE.MeshStandardMaterial;
  glowMesh: THREE.Mesh;
  glowMat: THREE.MeshBasicMaterial;
  pulses: THREE.Mesh[];
  pulseMat: THREE.MeshBasicMaterial;
  direction: 'forward' | 'reverse';
  baseColorHex: number;
  labels: THREE.Sprite[];
}

function createWireInstance(
  spec: WireSpec,
  sharedPulseGeo: THREE.SphereGeometry,
  sharedBootGeo: THREE.BoxGeometry,
  sharedBootMat: THREE.MeshStandardMaterial
): { group: THREE.Group; instance: WireInstance } {
  const g = new THREE.Group();
  const hex = WIRE_HEX[spec.color];
  const css = WIRE_CSS[spec.color];

  const dist = spec.start.distanceTo(spec.end);
  const arch = spec.arcHeight ?? Math.min(1.25, Math.max(0.45, 0.34 + dist * 0.16));

  const p0 = spec.start.clone();
  const p1 = spec.start.clone().add(new THREE.Vector3(0, 0.24, 0));
  const mid = new THREE.Vector3()
    .addVectors(spec.start, spec.end)
    .multiplyScalar(0.5);
  mid.y = Math.max(spec.start.y, spec.end.y) + arch;
  mid.z += spec.midOffsetZ ?? 0;
  const p3 = spec.end.clone().add(new THREE.Vector3(0, 0.24, 0));
  const p4 = spec.end.clone();

  const curve = new THREE.CatmullRomCurve3([p0, p1, mid, p3, p4], false, 'catmullrom', 0.45);

  // Main insulated 3D wire tube
  const tubeGeo = new THREE.TubeGeometry(curve, 32, 0.026, 8, false);
  const tubeMat = new THREE.MeshStandardMaterial({
    color: hex,
    roughness: 0.38,
    metalness: 0.12,
    emissive: hex,
    emissiveIntensity: 0.22,
    transparent: true,
    opacity: 1.0
  });
  const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
  g.add(tubeMesh);

  // Outer thickened neon highlight sheath (hidden unless this wire row is highlighted!)
  const glowGeo = new THREE.TubeGeometry(curve, 32, 0.048, 8, false);
  const glowMat = new THREE.MeshBasicMaterial({
    color: hex,
    transparent: true,
    opacity: 0.55,
    depthWrite: false
  });
  const glowMesh = new THREE.Mesh(glowGeo, glowMat);
  glowMesh.visible = false;
  g.add(glowMesh);

  // Realistic DuPont connector boots at both ends
  const bootStart = new THREE.Mesh(sharedBootGeo, sharedBootMat);
  bootStart.position.set(p0.x, p0.y + 0.06, p0.z);
  const bootEnd = new THREE.Mesh(sharedBootGeo, sharedBootMat);
  bootEnd.position.set(p4.x, p4.y + 0.06, p4.z);
  g.add(bootStart, bootEnd);

  // 3 Animated Data / Power Flow Pulses along the curve
  const pulseColor = spec.color === 'black' ? 0x94a3b8 : hex;
  const pulseMat = new THREE.MeshBasicMaterial({
    color: pulseColor,
    transparent: true,
    opacity: 0.95
  });
  const pulses: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const bead = new THREE.Mesh(sharedPulseGeo, pulseMat);
    pulses.push(bead);
    g.add(bead);
  }

  // Crisp camera-facing 3D Sprite Pin Badges at both ends
  const labels: THREE.Sprite[] = [];
  if (spec.startLabel) {
    const sSprite = createPinBadgeSprite(
      spec.startLabel,
      css,
      new THREE.Vector3(p0.x, p0.y + 0.34, p0.z)
    );
    labels.push(sSprite);
    g.add(sSprite);
  }
  if (spec.endLabel) {
    const eSprite = createPinBadgeSprite(
      spec.endLabel,
      css,
      new THREE.Vector3(p4.x, p4.y + 0.34, p4.z)
    );
    labels.push(eSprite);
    g.add(eSprite);
  }

  return {
    group: g,
    instance: {
      rowIndex: spec.rowIndex,
      curve,
      tubeMat,
      glowMesh,
      glowMat,
      pulses,
      pulseMat,
      direction: spec.direction,
      baseColorHex: hex,
      labels
    }
  };
}

// ============================================================================
// Main Mission Circuit Builder Engine (M01 – M10 × Uno / ESP32)
// ============================================================================

export function buildMissionCircuitScene(missionId: string, board: BoardType): ProceduralSceneResult {
  const root = new THREE.Group();

  // 1. Cyber ESD Workbench Mat
  root.add(buildWorkbenchMat(board));

  // 2. Selected Microcontroller (scaled & seated cleanly on left bay)
  const boardBuilt = buildMicrocontrollerScene(board);
  boardBuilt.group.scale.setScalar(BOARD_SCALE);
  boardBuilt.group.position.copy(BOARD_POS);
  root.add(boardBuilt.group);

  // Subtle rubber feet beneath microcontroller
  const standOffMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  const standOffGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.05, 10);
  [
    [-1.1, -0.5],
    [1.1, -0.5],
    [-1.1, 0.5],
    [1.1, 0.5]
  ].forEach(([dx, dz]) => {
    const foot = new THREE.Mesh(standOffGeo, standOffMat);
    foot.position.set(BOARD_POS.x + dx, 0.025, BOARD_POS.z + dz);
    root.add(foot);
  });

  // Board identifier sprite
  root.add(
    createModuleTagSprite(
      board === 'uno' ? 'ARDUINO UNO R3 (5V)' : 'ESP32 DEVKIT V1 (3.3V)',
      board === 'uno' ? '#00F0FF' : '#FFB800',
      new THREE.Vector3(BOARD_POS.x, 0.08, BOARD_POS.z + 1.38)
    )
  );

  // Shared geometries for pulses & boots
  const sharedPulseGeo = new THREE.SphereGeometry(0.048, 10, 10);
  const sharedBootGeo = new THREE.BoxGeometry(0.075, 0.13, 0.075);
  const sharedBootMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65, metalness: 0.1 });

  const wireSpecs: WireSpec[] = [];
  const auxLabelSprites: THREE.Sprite[] = [];
  const animHooks: Array<(t: number, sim: SimState) => void> = [];
  const wirelessHalos: WirelessHaloHandle[] = [];

  const isMotorRoverMission = missionId === 'mission-05' || missionId === 'mission-06' || missionId === 'mission-08';

  // 3. Procedural Half-Size Breadboard
  const bbCenter = isMotorRoverMission
    ? new THREE.Vector3(0.45, 0, 1.48)
    : missionId === 'mission-01' || missionId === 'mission-02'
    ? new THREE.Vector3(1.35, 0, 0.2)
    : new THREE.Vector3(1.15, 0, 0.88);
  const bbWidth = isMotorRoverMission ? 2.5 : 2.85;
  const bbDepth = isMotorRoverMission ? 1.32 : 1.56;
  const bb = buildBreadboard(bbCenter, bbWidth, bbDepth);
  root.add(bb.group);

  // Helper to get board pin cleanly
  const bp = (name: string) => getBoardAnchor(board, name);

  // Helper to wire L298N + 2× Yellow DC Gear Motors + 7.4V Battery Pack (shared by M05, M06, M08)
  const mountRoverDriveTrain = () => {
    const l298n = createL298nModule(new THREE.Vector3(1.18, 0, -0.45));
    const motorL = createDcMotorWheelModule(new THREE.Vector3(3.15, 0, -1.35));
    const motorR = createDcMotorWheelModule(new THREE.Vector3(3.15, 0, 0.28));
    const batt = createPowerPackModule(new THREE.Vector3(3.15, 0, 1.65), '7.4v');
    root.add(l298n.group, motorL.group, motorR.group, batt.group);

    root.add(
      createModuleTagSprite('L298N DRIVER', '#EF4444', new THREE.Vector3(1.18, 1.08, -0.5)),
      createModuleTagSprite('7.4V LI-ION PACK', '#38BDF8', new THREE.Vector3(3.15, 0.72, 1.65))
    );

    // Subtle visual motor lead harnesses from L298N OUT1/2 & OUT3/4 to both yellow gear motors
    const addMotorHarness = (a: THREE.Vector3, b: THREE.Vector3, colorHex: number) => {
      const m = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
      m.y += 0.25;
      const c = new THREE.CatmullRomCurve3([a, m, b]);
      const mesh = new THREE.Mesh(
        new THREE.TubeGeometry(c, 16, 0.018, 6, false),
        new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.5 })
      );
      root.add(mesh);
    };
    addMotorHarness(l298n.pins.OUT1, motorL.terminalPos, 0xfacc15);
    addMotorHarness(l298n.pins.OUT2, motorR.terminalPos, 0xf97316);

    // Smooth spinning robot wheels
    animHooks.push((t) => {
      motorL.wheel.rotation.z = -t * 2.4;
      motorR.wheel.rotation.z = -t * 2.4;
    });

    return { l298n, motorL, motorR, batt };
  };

  // ==========================================================================
  // MISSION-SPECIFIC 3D HARDWARE & WIRING DEFINITIONS (M01 – M10)
  // ==========================================================================

  if (missionId === 'mission-01') {
    // M01: 1× Glowing Cyan 5mm LED + 220Ω Resistor
    const rLeft = bb.pin(10, 'd');
    const rRight = bb.pin(15, 'g');
    const ledAnode = bb.pin(15, 'i');
    const ledCathode = bb.pin(18, 'i');

    const res = createResistorBetween(rLeft, rRight);
    const led = createLedOnBreadboard(ledAnode, ledCathode, 0x00f0ff);
    root.add(res, led.group);

    const sigPin = board === 'uno' ? 'D13' : 'GPIO 2';
    wireSpecs.push(
      {
        rowIndex: 0,
        start: bp(sigPin),
        end: rLeft,
        color: 'cyan',
        startLabel: sigPin,
        endLabel: '220Ω → LED+',
        direction: 'forward',
        arcHeight: 0.72
      },
      {
        rowIndex: 1,
        start: bp('GND'),
        end: ledCathode,
        color: 'black',
        startLabel: 'GND',
        endLabel: 'LED (-)',
        direction: 'reverse',
        arcHeight: 0.54
      }
    );

    animHooks.push((t) => {
      const pulseOn = Math.sin(t * Math.PI) > 0;
      led.domeMat.emissiveIntensity = pulseOn ? 2.6 : 0.15;
    });
  } else if (missionId === 'mission-02') {
    // M02: 3× LEDs (Red, Yellow, Green) + 3× 220Ω Resistors
    const cols = [6, 14, 22];
    const colors: [number, WireRow['wireColor'], string][] = [
      [0xff2a5f, 'red', 'RED'],
      [0xffb800, 'amber', 'YEL'],
      [0x10b981, 'green', 'GRN']
    ];
    const pins = board === 'uno' ? ['D10', 'D9', 'D8'] : ['GPIO 25', 'GPIO 26', 'GPIO 27'];
    const leds: THREE.MeshStandardMaterial[] = [];

    cols.forEach((col, i) => {
      const rA = bb.pin(col, 'd');
      const rB = bb.pin(col, 'g');
      const lA = bb.pin(col, 'i');
      const lC = bb.pin(col + 2, 'i');
      const rail = bb.pin(col + 2, 'negBot');

      root.add(createResistorBetween(rA, rB));
      const led = createLedOnBreadboard(lA, lC, colors[i][0]);
      root.add(led.group);
      leds.push(led.domeMat);

      // Tiny black ground link from each LED cathode to breadboard shared (-) rail
      const linkCurve = new THREE.CatmullRomCurve3([
        lC,
        new THREE.Vector3(lC.x, lC.y + 0.14, (lC.z + rail.z) / 2),
        rail
      ]);
      root.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(linkCurve, 12, 0.018, 6, false),
          new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 })
        )
      );

      wireSpecs.push({
        rowIndex: i,
        start: bp(pins[i]),
        end: rA,
        color: colors[i][1],
        startLabel: pins[i],
        endLabel: `${colors[i][2]} (+)`,
        direction: 'forward',
        arcHeight: 0.58 + i * 0.18
      });
    });

    // Shared GND wire from breadboard (-) rail back to board GND
    wireSpecs.push({
      rowIndex: 3,
      start: bp('GND'),
      end: bb.pin(4, 'negBot'),
      color: 'black',
      startLabel: 'GND',
      endLabel: 'GND RAIL',
      direction: 'reverse',
      arcHeight: 0.45
    });

    // Live traffic light state machine cycle
    animHooks.push((t) => {
      const phase = Math.floor(t / 1.4) % 3;
      leds.forEach((mat, idx) => {
        mat.emissiveIntensity = phase === idx ? 2.8 : 0.12;
      });
    });
  } else if (missionId === 'mission-03') {
    // M03: HC-SR04 Ultrasonic + Active Buzzer + Red LED (+ 1kΩ/2kΩ Voltage Divider on ESP32!)
    const ultra = createUltrasonicModule(new THREE.Vector3(1.15, 0, -1.12), 0);
    const buzzer = createBuzzerModule(bb.pin(24, 'g'));
    const led = createLedOnBreadboard(bb.pin(18, 'g'), bb.pin(20, 'g'), 0xff2a5f);
    const ledRes = createResistorBetween(bb.pin(15, 'g'), bb.pin(18, 'g'));
    root.add(ultra.group, buzzer.group, led.group, ledRes);
    root.add(createModuleTagSprite('HC-SR04 ULTRASONIC', '#00F0FF', new THREE.Vector3(1.15, 0.92, -1.12)));

    const vccPin = board === 'uno' ? '5V' : 'VIN';
    const trigPin = board === 'uno' ? 'D9' : 'GPIO 5';
    const echoPin = board === 'uno' ? 'D10' : 'GPIO 18';
    const alarmPin = board === 'uno' ? 'D6' : 'GPIO 19';

    // Row 0: VCC
    wireSpecs.push({
      rowIndex: 0,
      start: bp(vccPin),
      end: ultra.pins.VCC,
      color: 'red',
      startLabel: board === 'uno' ? '5V' : 'VIN (5V)',
      endLabel: 'VCC',
      direction: 'forward',
      arcHeight: 0.92
    });
    // Row 1: GND
    wireSpecs.push({
      rowIndex: 1,
      start: bp('GND'),
      end: ultra.pins.GND,
      color: 'black',
      startLabel: 'GND',
      endLabel: 'GND',
      direction: 'reverse',
      arcHeight: 0.72
    });
    // Row 2: TRIG
    wireSpecs.push({
      rowIndex: 2,
      start: bp(trigPin),
      end: ultra.pins.TRIG,
      color: 'cyan',
      startLabel: trigPin,
      endLabel: 'TRIG',
      direction: 'forward',
      arcHeight: 0.62
    });

    // Row 3: ECHO (Direct on Uno, via 1kΩ+2kΩ Voltage Divider on ESP32!)
    if (board === 'esp32') {
      const div = createVoltageDividerOnBreadboard(bb, 3);
      root.add(div.group);
      auxLabelSprites.push(div.labelSprite);

      wireSpecs.push(
        {
          rowIndex: 3,
          start: div.in5V,
          end: ultra.pins.ECHO,
          color: 'amber',
          startLabel: '1kΩ IN',
          endLabel: 'ECHO (5V)',
          direction: 'reverse',
          arcHeight: 0.58
        },
        {
          rowIndex: 3,
          start: bp(echoPin),
          end: div.out3V3,
          color: 'amber',
          startLabel: echoPin,
          endLabel: '3.3V OUT',
          direction: 'reverse',
          arcHeight: 0.56
        }
      );
    } else {
      wireSpecs.push({
        rowIndex: 3,
        start: bp(echoPin),
        end: ultra.pins.ECHO,
        color: 'amber',
        startLabel: echoPin,
        endLabel: 'ECHO',
        direction: 'reverse',
        arcHeight: 0.78
      });
    }

    // Row 4: Alarm Buzzer + Red LED
    wireSpecs.push({
      rowIndex: 4,
      start: bp(alarmPin),
      end: bb.pin(15, 'g'),
      color: 'purple',
      startLabel: alarmPin,
      endLabel: 'ALARM +',
      direction: 'forward',
      arcHeight: 0.68
    });

    animHooks.push((t) => {
      const phase = (t * 1.4) % 1;
      ultra.waveRing.position.z = 0.38 + phase * 0.75;
      ultra.waveRing.scale.setScalar(0.7 + phase * 1.15);
      const alarm = Math.sin(t * 2.2) > 0.25;
      led.domeMat.emissiveIntensity = alarm ? 2.8 : 0.2;
      buzzer.body.scale.setScalar(alarm ? 1 + Math.sin(t * 36) * 0.035 : 1);
    });
  } else if (missionId === 'mission-04') {
    // M04: IR Obstacle Sensor + SG90 Micro Servo Gate + External 5V Battery Pack
    const ir = createIrSensorModule(new THREE.Vector3(0.45, 0, -1.1), 0);
    const servo = createServoModule(new THREE.Vector3(2.45, 0, -1.05), { gateArm: true });
    const batt = createPowerPackModule(new THREE.Vector3(3.25, 0, 1.05), '5v2a');
    root.add(ir.group, servo.group, batt.group);

    root.add(
      createModuleTagSprite('IR OBSTACLE SENSOR', '#00F0FF', new THREE.Vector3(0.45, 0.55, -1.1)),
      createModuleTagSprite('SG90 GATE SERVO', '#FFB800', new THREE.Vector3(2.45, 1.32, -1.05)),
      createModuleTagSprite('EXT 5V SUPPLY', '#EF4444', new THREE.Vector3(3.25, 0.8, 1.05))
    );

    const irPin = board === 'uno' ? 'D2' : 'GPIO 14';
    const srvPin = board === 'uno' ? 'D9' : 'GPIO 13';

    wireSpecs.push(
      {
        rowIndex: 0,
        start: bp(irPin),
        end: ir.pins.OUT,
        color: 'cyan',
        startLabel: irPin,
        endLabel: 'IR OUT',
        direction: 'reverse',
        arcHeight: 0.64
      },
      {
        rowIndex: 1,
        start: bp(srvPin),
        end: servo.pins.SIG,
        color: 'amber',
        startLabel: srvPin,
        endLabel: 'SG90 SIG',
        direction: 'forward',
        arcHeight: 0.94
      },
      {
        rowIndex: 2,
        start: batt.pins.POS,
        end: servo.pins.VCC,
        color: 'red',
        startLabel: 'EXT 5V+',
        endLabel: 'VCC (+)',
        direction: 'forward',
        arcHeight: 0.72
      },
      {
        rowIndex: 2,
        start: bp(board === 'uno' ? '5V' : '3.3V'),
        end: ir.pins.VCC,
        color: 'red',
        startLabel: board === 'uno' ? '5V' : '3.3V',
        endLabel: 'IR VCC',
        direction: 'forward',
        arcHeight: 0.75
      },
      {
        rowIndex: 3,
        start: bp('GND'),
        end: bb.pin(6, 'negTop'),
        color: 'black',
        startLabel: 'GND',
        endLabel: 'COMMON GND',
        direction: 'reverse',
        arcHeight: 0.45
      },
      {
        rowIndex: 3,
        start: bb.pin(22, 'negTop'),
        end: batt.pins.NEG,
        color: 'black',
        endLabel: '5V (-)',
        direction: 'reverse',
        arcHeight: 0.42
      }
    );

    animHooks.push((t) => {
      const open = Math.sin(t * 1.1) > 0;
      const target = open ? -Math.PI / 2 : 0;
      servo.hornPivot.rotation.y += (target - servo.hornPivot.rotation.y) * 0.08;
      const smat = ir.statusLed.material as THREE.MeshStandardMaterial;
      smat.emissive.setHex(open ? 0xff2a5f : 0x10b981);
      smat.emissiveIntensity = open ? 2.6 : 0.4;
    });
  } else if (missionId === 'mission-05') {
    // M05: Autonomous Cyber-Rover (L298N + 2× DC Gear Motors + HC-SR04 + 7.4V Battery + ESP32 Echo Divider)
    const { l298n, batt } = mountRoverDriveTrain();
    const ultra = createUltrasonicModule(new THREE.Vector3(-0.65, 0, -1.62), 0);
    root.add(ultra.group);
    root.add(createModuleTagSprite('HC-SR04 RADAR', '#00F0FF', new THREE.Vector3(-0.65, 0.92, -1.62)));

    const in1 = board === 'uno' ? 'D4' : 'GPIO 26';
    const in2 = board === 'uno' ? 'D5' : 'GPIO 27';
    const in3 = board === 'uno' ? 'D6' : 'GPIO 14';
    const in4 = board === 'uno' ? 'D7' : 'GPIO 12';
    const trig = board === 'uno' ? 'D9' : 'GPIO 5';
    const echo = board === 'uno' ? 'D10' : 'GPIO 18';

    // Row 0: Left motor IN1 / IN2
    wireSpecs.push(
      { rowIndex: 0, start: bp(in1), end: l298n.pins.IN1, color: 'cyan', startLabel: in1, endLabel: 'IN1', direction: 'forward', arcHeight: 0.85 },
      { rowIndex: 0, start: bp(in2), end: l298n.pins.IN2, color: 'cyan', startLabel: in2, endLabel: 'IN2', direction: 'forward', arcHeight: 0.96 }
    );
    // Row 1: Right motor IN3 / IN4
    wireSpecs.push(
      { rowIndex: 1, start: bp(in3), end: l298n.pins.IN3, color: 'green', startLabel: in3, endLabel: 'IN3', direction: 'forward', arcHeight: 0.72 },
      { rowIndex: 1, start: bp(in4), end: l298n.pins.IN4, color: 'green', startLabel: in4, endLabel: 'IN4', direction: 'forward', arcHeight: 0.82 }
    );
    // Row 2: HC-SR04 TRIG / ECHO (+ Divider on ESP32)
    wireSpecs.push({
      rowIndex: 2,
      start: bp(trig),
      end: ultra.pins.TRIG,
      color: 'amber',
      startLabel: trig,
      endLabel: 'TRIG',
      direction: 'forward',
      arcHeight: 0.58
    });
    if (board === 'esp32') {
      const div = createVoltageDividerOnBreadboard(bb, 4);
      root.add(div.group);
      auxLabelSprites.push(div.labelSprite);
      wireSpecs.push(
        { rowIndex: 2, start: div.in5V, end: ultra.pins.ECHO, color: 'amber', endLabel: 'ECHO 5V', direction: 'reverse', arcHeight: 0.95 },
        { rowIndex: 2, start: bp(echo), end: div.out3V3, color: 'amber', startLabel: echo, endLabel: '3.3V OUT', direction: 'reverse', arcHeight: 0.52 }
      );
    } else {
      wireSpecs.push({
        rowIndex: 2,
        start: bp(echo),
        end: ultra.pins.ECHO,
        color: 'amber',
        startLabel: echo,
        endLabel: 'ECHO',
        direction: 'reverse',
        arcHeight: 0.68
      });
    }
    // Row 3: Battery (+) → L298N 12V & L298N 5V → VIN
    wireSpecs.push(
      { rowIndex: 3, start: batt.pins.POS, end: l298n.pins.V12, color: 'red', startLabel: '7.4V+', endLabel: '12V IN', direction: 'forward', arcHeight: 0.72 },
      { rowIndex: 3, start: l298n.pins.V5, end: bp('VIN'), color: 'red', startLabel: '5V OUT', endLabel: 'VIN', direction: 'forward', arcHeight: 0.62 }
    );
    // Row 4: Common GND
    wireSpecs.push(
      { rowIndex: 4, start: bp('GND'), end: l298n.pins.GND, color: 'black', startLabel: 'GND', endLabel: 'L298N GND', direction: 'reverse', arcHeight: 0.52 },
      { rowIndex: 4, start: l298n.pins.GND, end: batt.pins.NEG, color: 'black', endLabel: 'BATT (-)', direction: 'reverse', arcHeight: 0.48 }
    );

    animHooks.push((t) => {
      const p = (t * 1.5) % 1;
      ultra.waveRing.position.z = 0.36 + p * 0.65;
      ultra.waveRing.scale.setScalar(0.65 + p * 1.0);
    });
  } else if (missionId === 'mission-06') {
    // M06: Bluetooth Rover (HC-05 ONLY on Uno with RX Divider; Hidden + Built-in BT rings on ESP32!)
    const { l298n, batt } = mountRoverDriveTrain();

    if (board === 'uno') {
      const hc05 = createHc05Module(new THREE.Vector3(-0.62, 0, -1.62));
      const div = createVoltageDividerOnBreadboard(bb, 4);
      root.add(hc05.group, div.group);
      auxLabelSprites.push(div.labelSprite);
      root.add(createModuleTagSprite('HC-05 BLUETOOTH', '#38BDF8', new THREE.Vector3(-0.62, 0.55, -1.62)));

      // Row 0: HC-05 TXD → Uno D10
      wireSpecs.push({
        rowIndex: 0,
        start: bp('D10'),
        end: hc05.pins.TXD,
        color: 'cyan',
        startLabel: 'D10 (RX)',
        endLabel: 'TXD',
        direction: 'reverse',
        arcHeight: 0.58
      });
      // Row 1: Uno D11 → 1kΩ/2kΩ Divider → HC-05 RXD
      wireSpecs.push(
        { rowIndex: 1, start: bp('D11'), end: div.in5V, color: 'amber', startLabel: 'D11 (TX)', endLabel: '1kΩ IN', direction: 'forward', arcHeight: 0.56 },
        { rowIndex: 1, start: div.out3V3, end: hc05.pins.RXD, color: 'amber', startLabel: '3.3V', endLabel: 'RXD', direction: 'forward', arcHeight: 0.92 }
      );
      // Row 2: L298N IN1/IN2
      wireSpecs.push(
        { rowIndex: 2, start: bp('D4'), end: l298n.pins.IN1, color: 'green', startLabel: 'D4', endLabel: 'IN1', direction: 'forward', arcHeight: 0.78 },
        { rowIndex: 2, start: bp('D5'), end: l298n.pins.IN2, color: 'green', startLabel: 'D5', endLabel: 'IN2', direction: 'forward', arcHeight: 0.88 }
      );
      // Row 3: L298N IN3/IN4
      wireSpecs.push(
        { rowIndex: 3, start: bp('D6'), end: l298n.pins.IN3, color: 'purple', startLabel: 'D6', endLabel: 'IN3', direction: 'forward', arcHeight: 0.68 },
        { rowIndex: 3, start: bp('D7'), end: l298n.pins.IN4, color: 'purple', startLabel: 'D7', endLabel: 'IN4', direction: 'forward', arcHeight: 0.78 }
      );
      // Row 4: Common GND
      wireSpecs.push(
        { rowIndex: 4, start: bp('GND'), end: l298n.pins.GND, color: 'black', startLabel: 'GND', endLabel: 'COMMON GND', direction: 'reverse', arcHeight: 0.48 },
        { rowIndex: 4, start: l298n.pins.GND, end: batt.pins.NEG, color: 'black', endLabel: 'BATT (-)', direction: 'reverse', arcHeight: 0.46 }
      );

      animHooks.push((t) => {
        const lm = hc05.led.material as THREE.MeshStandardMaterial;
        lm.emissiveIntensity = Math.sin(t * 7) > 0 ? 2.6 : 0.2;
      });
    } else {
      // ESP32: NO HC-05! Glowing built-in Bluetooth Classic wireless rings above ESP32 antenna
      const btHalo = createWirelessHalo(
        new THREE.Vector3(BOARD_POS.x - 1.05, 0.28, BOARD_POS.z),
        0x00f0ff,
        '#00F0FF',
        'BUILT-IN BT CLASSIC',
        0
      );
      root.add(btHalo.group);
      wirelessHalos.push(btHalo);
      auxLabelSprites.push(btHalo.labelSprite);

      // Row 1: L298N IN1/IN2 (GPIO 26 / 27)
      wireSpecs.push(
        { rowIndex: 1, start: bp('GPIO 26'), end: l298n.pins.IN1, color: 'green', startLabel: 'GPIO 26', endLabel: 'IN1', direction: 'forward', arcHeight: 0.78 },
        { rowIndex: 1, start: bp('GPIO 27'), end: l298n.pins.IN2, color: 'green', startLabel: 'GPIO 27', endLabel: 'IN2', direction: 'forward', arcHeight: 0.9 }
      );
      // Row 2: L298N IN3/IN4 (GPIO 14 / 12)
      wireSpecs.push(
        { rowIndex: 2, start: bp('GPIO 14'), end: l298n.pins.IN3, color: 'purple', startLabel: 'GPIO 14', endLabel: 'IN3', direction: 'forward', arcHeight: 0.68 },
        { rowIndex: 2, start: bp('GPIO 12'), end: l298n.pins.IN4, color: 'purple', startLabel: 'GPIO 12', endLabel: 'IN4', direction: 'forward', arcHeight: 0.8 }
      );
      // Row 3: L298N 5V → ESP32 VIN + Battery 7.4V → L298N 12V
      wireSpecs.push(
        { rowIndex: 3, start: l298n.pins.V5, end: bp('VIN'), color: 'red', startLabel: '5V OUT', endLabel: 'VIN', direction: 'forward', arcHeight: 0.62 },
        { rowIndex: 3, start: batt.pins.POS, end: l298n.pins.V12, color: 'red', startLabel: '7.4V+', endLabel: '12V IN', direction: 'forward', arcHeight: 0.64 }
      );
      // Row 4: Common GND
      wireSpecs.push(
        { rowIndex: 4, start: bp('GND'), end: l298n.pins.GND, color: 'black', startLabel: 'GND', endLabel: 'COMMON GND', direction: 'reverse', arcHeight: 0.48 },
        { rowIndex: 4, start: l298n.pins.GND, end: batt.pins.NEG, color: 'black', endLabel: 'BATT (-)', direction: 'reverse', arcHeight: 0.45 }
      );
    }
  } else if (missionId === 'mission-07') {
    // M07: 180° Sonar Radar Turret — SG90 Servo with HC-SR04 mounted right on top + Buzzer (+ ESP32 Echo Divider)
    const servo = createServoModule(new THREE.Vector3(1.25, 0, -1.15), { turretMount: true });
    const ultraLocal = createUltrasonicModule(new THREE.Vector3(0, 0.02, 0), 0);
    servo.hornPivot.add(ultraLocal.group);

    const buzzer = createBuzzerModule(bb.pin(24, 'g'));
    const led = createLedOnBreadboard(bb.pin(19, 'g'), bb.pin(21, 'g'), 0xff2a5f);
    root.add(servo.group, buzzer.group, led.group);
    root.add(createModuleTagSprite('180° SONAR RADAR TURRET', '#00F0FF', new THREE.Vector3(1.25, 1.85, -1.15)));

    // Anchor points at the turret base collar for flexible ribbon wires
    const trigBase = new THREE.Vector3(1.15, 0.92, -1.25);
    const echoBase = new THREE.Vector3(1.38, 0.92, -1.25);

    if (board === 'uno') {
      wireSpecs.push(
        { rowIndex: 0, start: bp('D9'), end: servo.pins.SIG, color: 'amber', startLabel: 'D9', endLabel: 'SG90 SIG', direction: 'forward', arcHeight: 0.72 },
        { rowIndex: 1, start: bp('D10'), end: trigBase, color: 'cyan', startLabel: 'D10', endLabel: 'TRIG', direction: 'forward', arcHeight: 0.95 },
        { rowIndex: 1, start: bp('D11'), end: echoBase, color: 'cyan', startLabel: 'D11', endLabel: 'ECHO', direction: 'reverse', arcHeight: 1.08 },
        { rowIndex: 2, start: bp('D6'), end: buzzer.pins.POS, color: 'purple', startLabel: 'D6', endLabel: 'BUZZER +', direction: 'forward', arcHeight: 0.65 },
        { rowIndex: 3, start: bp('5V'), end: servo.pins.VCC, color: 'red', startLabel: '5V', endLabel: 'VCC', direction: 'forward', arcHeight: 0.62 },
        { rowIndex: 3, start: bp('GND'), end: servo.pins.GND, color: 'black', startLabel: 'GND', endLabel: 'COMMON GND', direction: 'reverse', arcHeight: 0.48 }
      );
    } else {
      const div = createVoltageDividerOnBreadboard(bb, 4);
      root.add(div.group);
      auxLabelSprites.push(div.labelSprite);

      wireSpecs.push(
        { rowIndex: 0, start: bp('GPIO 13'), end: servo.pins.SIG, color: 'amber', startLabel: 'GPIO 13', endLabel: 'SG90 SIG', direction: 'forward', arcHeight: 0.7 },
        { rowIndex: 1, start: bp('GPIO 5'), end: trigBase, color: 'cyan', startLabel: 'GPIO 5', endLabel: 'TRIG', direction: 'forward', arcHeight: 0.98 },
        { rowIndex: 2, start: div.in5V, end: echoBase, color: 'green', endLabel: 'ECHO 5V', direction: 'reverse', arcHeight: 0.88 },
        { rowIndex: 2, start: bp('GPIO 18'), end: div.out3V3, color: 'green', startLabel: 'GPIO 18', endLabel: '3.3V OUT', direction: 'reverse', arcHeight: 0.56 },
        { rowIndex: 3, start: bp('GPIO 19'), end: buzzer.pins.POS, color: 'purple', startLabel: 'GPIO 19', endLabel: 'BUZZER +', direction: 'forward', arcHeight: 0.64 },
        { rowIndex: 4, start: bp('GND'), end: servo.pins.GND, color: 'black', startLabel: 'GND', endLabel: 'COMMON GND', direction: 'reverse', arcHeight: 0.5 }
      );
    }

    animHooks.push((t) => {
      servo.hornPivot.rotation.y = Math.sin(t * 1.15) * 1.1;
      const p = (t * 1.7) % 1;
      ultraLocal.waveRing.position.z = 0.36 + p * 0.72;
      ultraLocal.waveRing.scale.setScalar(0.65 + p * 1.05);
      const ping = Math.abs(Math.sin(t * 1.15)) < 0.22;
      led.domeMat.emissiveIntensity = ping ? 2.8 : 0.2;
    });
  } else if (missionId === 'mission-08') {
    // M08: Autonomous Line-Tracker — L298N + 2× DC Motors + 2× IR Line Sensors + 7.4V Battery Pack
    const { l298n, batt } = mountRoverDriveTrain();
    const irL = createIrSensorModule(new THREE.Vector3(-0.92, 0, -1.62), Math.PI / 2);
    const irR = createIrSensorModule(new THREE.Vector3(0.18, 0, -1.62), Math.PI / 2);
    root.add(irL.group, irR.group);
    root.add(
      createModuleTagSprite('IR LEFT', '#00F0FF', new THREE.Vector3(-0.92, 0.52, -1.62)),
      createModuleTagSprite('IR RIGHT', '#FFB800', new THREE.Vector3(0.18, 0.52, -1.62))
    );

    if (board === 'uno') {
      wireSpecs.push(
        { rowIndex: 0, start: bp('D2'), end: irL.pins.OUT, color: 'cyan', startLabel: 'D2', endLabel: 'IR-L OUT', direction: 'reverse', arcHeight: 0.55 },
        { rowIndex: 1, start: bp('D3'), end: irR.pins.OUT, color: 'amber', startLabel: 'D3', endLabel: 'IR-R OUT', direction: 'reverse', arcHeight: 0.66 },
        { rowIndex: 2, start: bp('D9'), end: l298n.pins.ENA, color: 'purple', startLabel: 'D9', endLabel: 'ENA PWM', direction: 'forward', arcHeight: 0.85 },
        { rowIndex: 2, start: bp('D10'), end: l298n.pins.ENB, color: 'purple', startLabel: 'D10', endLabel: 'ENB PWM', direction: 'forward', arcHeight: 0.96 },
        { rowIndex: 3, start: bp('D4'), end: l298n.pins.IN1, color: 'green', startLabel: 'D4', endLabel: 'IN1', direction: 'forward', arcHeight: 0.68 },
        { rowIndex: 3, start: bp('D5'), end: l298n.pins.IN2, color: 'green', startLabel: 'D5', endLabel: 'IN2', direction: 'forward', arcHeight: 0.74 },
        { rowIndex: 3, start: bp('D6'), end: l298n.pins.IN3, color: 'green', startLabel: 'D6', endLabel: 'IN3', direction: 'forward', arcHeight: 0.8 },
        { rowIndex: 3, start: bp('D7'), end: l298n.pins.IN4, color: 'green', startLabel: 'D7', endLabel: 'IN4', direction: 'forward', arcHeight: 0.86 },
        { rowIndex: 4, start: bp('GND'), end: l298n.pins.GND, color: 'black', startLabel: 'GND', endLabel: 'COMMON GND', direction: 'reverse', arcHeight: 0.46 },
        { rowIndex: 4, start: l298n.pins.GND, end: batt.pins.NEG, color: 'black', endLabel: 'BATT (-)', direction: 'reverse', arcHeight: 0.44 }
      );
    } else {
      wireSpecs.push(
        { rowIndex: 0, start: bp('GPIO 32'), end: irL.pins.OUT, color: 'cyan', startLabel: 'GPIO 32', endLabel: 'IR-L OUT', direction: 'reverse', arcHeight: 0.56 },
        { rowIndex: 1, start: bp('GPIO 33'), end: irR.pins.OUT, color: 'amber', startLabel: 'GPIO 33', endLabel: 'IR-R OUT', direction: 'reverse', arcHeight: 0.68 },
        { rowIndex: 2, start: bp('GPIO 26'), end: l298n.pins.IN1, color: 'green', startLabel: 'GPIO 26', endLabel: 'IN1', direction: 'forward', arcHeight: 0.78 },
        { rowIndex: 2, start: bp('GPIO 27'), end: l298n.pins.IN2, color: 'green', startLabel: 'GPIO 27', endLabel: 'IN2', direction: 'forward', arcHeight: 0.88 },
        { rowIndex: 3, start: bp('GPIO 14'), end: l298n.pins.IN3, color: 'purple', startLabel: 'GPIO 14', endLabel: 'IN3', direction: 'forward', arcHeight: 0.7 },
        { rowIndex: 3, start: bp('GPIO 12'), end: l298n.pins.IN4, color: 'purple', startLabel: 'GPIO 12', endLabel: 'IN4', direction: 'forward', arcHeight: 0.8 },
        { rowIndex: 4, start: bp('GND'), end: l298n.pins.GND, color: 'black', startLabel: 'GND', endLabel: 'COMMON GND', direction: 'reverse', arcHeight: 0.46 },
        { rowIndex: 4, start: l298n.pins.GND, end: batt.pins.NEG, color: 'black', endLabel: 'BATT (-)', direction: 'reverse', arcHeight: 0.44 }
      );
    }

    animHooks.push((t) => {
      const leftHit = Math.sin(t * 2.2) > 0.3;
      const rightHit = Math.sin(t * 2.2 + 2.0) > 0.3;
      (irL.statusLed.material as THREE.MeshStandardMaterial).emissive.setHex(leftHit ? 0xff2a5f : 0x10b981);
      (irR.statusLed.material as THREE.MeshStandardMaterial).emissive.setHex(rightHit ? 0xff2a5f : 0x10b981);
    });
  } else if (missionId === 'mission-09') {
    // M09: 3-DOF Robotic Arm — 3× SG90 Servos (Base, Shoulder, Gripper) + 3× Rotary Potentiometers + Dedicated External 5V 2A Power Supply
    const srvBase = createServoModule(new THREE.Vector3(0.05, 0, -1.25));
    const srvShoulder = createServoModule(new THREE.Vector3(1.38, 0, -1.25));
    const srvGripper = createServoModule(new THREE.Vector3(2.72, 0, -1.25));
    const pot1 = createPotentiometerModule(bb.pin(6, 'd'));
    const pot2 = createPotentiometerModule(bb.pin(15, 'd'));
    const pot3 = createPotentiometerModule(bb.pin(24, 'd'));
    const extPsu = createPowerPackModule(new THREE.Vector3(3.55, 0, 1.05), '5v2a');

    root.add(
      srvBase.group,
      srvShoulder.group,
      srvGripper.group,
      pot1.group,
      pot2.group,
      pot3.group,
      extPsu.group
    );
    root.add(
      createModuleTagSprite('BASE SERVO', '#FFB800', new THREE.Vector3(0.05, 1.28, -1.25)),
      createModuleTagSprite('SHOULDER', '#FFB800', new THREE.Vector3(1.38, 1.28, -1.25)),
      createModuleTagSprite('GRIPPER', '#FFB800', new THREE.Vector3(2.72, 1.28, -1.25)),
      createModuleTagSprite('EXT 5V 2A PSU', '#EF4444', new THREE.Vector3(3.55, 0.82, 1.05))
    );

    const srvPins = board === 'uno' ? ['D9', 'D10', 'D11'] : ['GPIO 13', 'GPIO 12', 'GPIO 14'];
    const potPins = board === 'uno' ? ['A0', 'A1', 'A2'] : ['GPIO 32', 'GPIO 33', 'GPIO 34'];

    // Row 0: 3× Servo PWM Signals
    wireSpecs.push(
      { rowIndex: 0, start: bp(srvPins[0]), end: srvBase.pins.SIG, color: 'amber', startLabel: srvPins[0], endLabel: 'BASE SIG', direction: 'forward', arcHeight: 0.72 },
      { rowIndex: 0, start: bp(srvPins[1]), end: srvShoulder.pins.SIG, color: 'amber', startLabel: srvPins[1], endLabel: 'SHLD SIG', direction: 'forward', arcHeight: 0.9 },
      { rowIndex: 0, start: bp(srvPins[2]), end: srvGripper.pins.SIG, color: 'amber', startLabel: srvPins[2], endLabel: 'GRIP SIG', direction: 'forward', arcHeight: 1.06 }
    );
    // Row 1: 3× Potentiometer Wipers → Analog / ADC1
    wireSpecs.push(
      { rowIndex: 1, start: bp(potPins[0]), end: pot1.pins.WIPER, color: 'cyan', startLabel: potPins[0], endLabel: 'POT 1', direction: 'reverse', arcHeight: 0.56 },
      { rowIndex: 1, start: bp(potPins[1]), end: pot2.pins.WIPER, color: 'cyan', startLabel: potPins[1], endLabel: 'POT 2', direction: 'reverse', arcHeight: 0.7 },
      { rowIndex: 1, start: bp(potPins[2]), end: pot3.pins.WIPER, color: 'cyan', startLabel: potPins[2], endLabel: 'POT 3', direction: 'reverse', arcHeight: 0.84 }
    );
    // Row 2: Dedicated External 5V 2A (+) → 3× Servos
    wireSpecs.push(
      { rowIndex: 2, start: extPsu.pins.POS, end: srvGripper.pins.VCC, color: 'red', startLabel: 'EXT 5V+', endLabel: '5V RAIL', direction: 'forward', arcHeight: 0.64 },
      { rowIndex: 2, start: srvGripper.pins.VCC, end: srvShoulder.pins.VCC, color: 'red', direction: 'forward', arcHeight: 0.42 },
      { rowIndex: 2, start: srvShoulder.pins.VCC, end: srvBase.pins.VCC, color: 'red', direction: 'forward', arcHeight: 0.42 }
    );
    // Row 3: Mandatory Common GND
    wireSpecs.push(
      { rowIndex: 3, start: bp('GND'), end: bb.pin(3, 'negBot'), color: 'black', startLabel: 'GND', endLabel: 'GND RAIL', direction: 'reverse', arcHeight: 0.45 },
      { rowIndex: 3, start: bb.pin(26, 'negBot'), end: extPsu.pins.NEG, color: 'black', endLabel: 'PSU (-)', direction: 'reverse', arcHeight: 0.42 }
    );

    animHooks.push((t) => {
      srvBase.hornPivot.rotation.y = Math.sin(t * 1.1) * 0.95;
      srvShoulder.hornPivot.rotation.y = Math.sin(t * 1.4 + 1.0) * 0.75;
      srvGripper.hornPivot.rotation.y = Math.sin(t * 2.1 + 2.0) * 0.55;
      pot1.knob.rotation.y = Math.sin(t * 1.1) * 0.95;
      pot2.knob.rotation.y = Math.sin(t * 1.4 + 1.0) * 0.75;
      pot3.knob.rotation.y = Math.sin(t * 2.1 + 2.0) * 0.55;
    });
  } else {
    // M10 (MASTER BOSS): IoT Auto-Tracking Defense Turret — SG90 Turret + HC-SR04 + Crimson Lock LED + Buzzer (+ Wi-Fi Halo & Echo Divider on ESP32)
    const servo = createServoModule(new THREE.Vector3(1.25, 0, -1.15), { turretMount: true });
    const ultraLocal = createUltrasonicModule(new THREE.Vector3(0, 0.02, 0), 0);
    // Crimson Lock-On LED beacon mounted above turret sensor
    const lockBeaconMat = new THREE.MeshStandardMaterial({
      color: 0xff2a5f,
      emissive: 0xff2a5f,
      emissiveIntensity: 2.4,
      roughness: 0.2
    });
    const lockBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), lockBeaconMat);
    lockBeacon.position.set(0, 0.76, 0.08);
    servo.hornPivot.add(ultraLocal.group, lockBeacon);

    const buzzer = createBuzzerModule(bb.pin(24, 'g'));
    const led = createLedOnBreadboard(bb.pin(18, 'g'), bb.pin(20, 'g'), 0xff2a5f);
    const ledRes = createResistorBetween(bb.pin(14, 'g'), bb.pin(18, 'g'));
    root.add(servo.group, buzzer.group, led.group, ledRes);
    root.add(createModuleTagSprite('AUTO-TRACK DEFENSE TURRET', '#FF2A5F', new THREE.Vector3(1.25, 1.92, -1.15)));

    const trigBase = new THREE.Vector3(1.15, 0.92, -1.25);
    const echoBase = new THREE.Vector3(1.38, 0.92, -1.25);

    if (board === 'uno') {
      wireSpecs.push(
        { rowIndex: 0, start: bp('D9'), end: servo.pins.SIG, color: 'amber', startLabel: 'D9', endLabel: 'TURRET SIG', direction: 'forward', arcHeight: 0.74 },
        { rowIndex: 1, start: bp('D10'), end: trigBase, color: 'cyan', startLabel: 'D10', endLabel: 'TRIG', direction: 'forward', arcHeight: 0.96 },
        { rowIndex: 1, start: bp('D11'), end: echoBase, color: 'cyan', startLabel: 'D11', endLabel: 'ECHO', direction: 'reverse', arcHeight: 1.08 },
        { rowIndex: 2, start: bp('D6'), end: bb.pin(14, 'g'), color: 'red', startLabel: 'D6', endLabel: 'LOCK LED', direction: 'forward', arcHeight: 0.65 },
        { rowIndex: 3, start: bp('5V'), end: servo.pins.VCC, color: 'black', startLabel: '5V', endLabel: 'VCC', direction: 'forward', arcHeight: 0.6 },
        { rowIndex: 3, start: bp('GND'), end: servo.pins.GND, color: 'black', startLabel: 'GND', endLabel: 'COMMON GND', direction: 'reverse', arcHeight: 0.48 }
      );
    } else {
      const div = createVoltageDividerOnBreadboard(bb, 4);
      root.add(div.group);
      auxLabelSprites.push(div.labelSprite);

      // Glowing 2.4GHz Wi-Fi Pulse Halo over ESP32 Antenna (Row 3)
      const wifiHalo = createWirelessHalo(
        new THREE.Vector3(BOARD_POS.x - 1.05, 0.28, BOARD_POS.z),
        0xa855f7,
        '#A855F7',
        '2.4GHz WI-FI JSON',
        3
      );
      root.add(wifiHalo.group);
      wirelessHalos.push(wifiHalo);
      auxLabelSprites.push(wifiHalo.labelSprite);

      wireSpecs.push(
        { rowIndex: 0, start: bp('GPIO 13'), end: servo.pins.SIG, color: 'amber', startLabel: 'GPIO 13', endLabel: 'TURRET SIG', direction: 'forward', arcHeight: 0.72 },
        { rowIndex: 1, start: bp('GPIO 5'), end: trigBase, color: 'cyan', startLabel: 'GPIO 5', endLabel: 'TRIG', direction: 'forward', arcHeight: 0.96 },
        { rowIndex: 1, start: div.in5V, end: echoBase, color: 'cyan', endLabel: 'ECHO 5V', direction: 'reverse', arcHeight: 0.88 },
        { rowIndex: 1, start: bp('GPIO 18'), end: div.out3V3, color: 'cyan', startLabel: 'GPIO 18', endLabel: '3.3V OUT', direction: 'reverse', arcHeight: 0.56 },
        { rowIndex: 2, start: bp('GPIO 19'), end: bb.pin(14, 'g'), color: 'red', startLabel: 'GPIO 19', endLabel: 'LOCK LED', direction: 'forward', arcHeight: 0.65 },
        { rowIndex: 4, start: bp('GND'), end: servo.pins.GND, color: 'black', startLabel: 'GND', endLabel: 'COMMON GND', direction: 'reverse', arcHeight: 0.48 }
      );
    }

    animHooks.push((t) => {
      const cycle = t % 6;
      const locked = cycle > 3.5;
      const targetAngle = locked ? 0.35 : Math.sin(t * 1.2) * 1.05;
      servo.hornPivot.rotation.y += (targetAngle - servo.hornPivot.rotation.y) * 0.08;
      lockBeaconMat.emissiveIntensity = locked ? 2.8 + Math.sin(t * 14) * 0.8 : 0.35;
      led.domeMat.emissiveIntensity = locked ? 2.8 : 0.25;
      const p = (t * 1.8) % 1;
      ultraLocal.waveRing.position.z = 0.36 + p * 0.72;
      ultraLocal.waveRing.scale.setScalar(0.65 + p * 1.05);
    });
  }

  // 4. Materialize all Curved 3D Jumper Wires, Pulses & Pin Label Sprites
  const wireInstances: WireInstance[] = [];
  wireSpecs.forEach((spec) => {
    const { group, instance } = createWireInstance(spec, sharedPulseGeo, sharedBootGeo, sharedBootMat);
    root.add(group);
    wireInstances.push(instance);
  });

  // 5. Real-Time Frame Update Loop (60fps Zero-GC)
  return {
    group: root,
    update: (t: number, simState: SimState) => {
      if (boardBuilt.update) {
        boardBuilt.update(t, simState);
      }

      const showLabels = simState.showPinLabels !== false;
      const animateFlow = simState.animateFlow !== false;
      const rawHighlight = simState.highlightedWireIndex;
      const highlightedIdx =
        typeof rawHighlight === 'number' && Number.isFinite(rawHighlight) ? rawHighlight : null;

      // Update Auxiliary Badges (Voltage Divider / Wireless tags)
      auxLabelSprites.forEach((sp) => {
        sp.visible = showLabels;
      });

      // Update Wireless Pulse Halos (ESP32 BT / Wi-Fi)
      wirelessHalos.forEach((halo) => {
        const isHighlighted = highlightedIdx !== null && highlightedIdx === halo.rowIndex;
        const isDimmed = highlightedIdx !== null && highlightedIdx !== halo.rowIndex;
        halo.rings.forEach((ring, idx) => {
          const wave = (t * 0.9 + idx * 0.33) % 1;
          const sc = (isHighlighted ? 1.15 : 0.85) + wave * 0.65;
          ring.scale.setScalar(sc);
          ring.position.y = 0.2 + wave * 0.58;
          const mat = ring.material as THREE.MeshBasicMaterial;
          mat.opacity = isDimmed ? 0.14 : (1 - wave) * (isHighlighted ? 0.98 : 0.78);
        });
      });

      // Update Jumper Wires, Highlighting Isolation, Flow Pulses & Pin Badges
      for (let i = 0; i < wireInstances.length; i++) {
        const w = wireInstances[i];
        const isHighlighted = highlightedIdx !== null && w.rowIndex === highlightedIdx;
        const isDimmed = highlightedIdx !== null && w.rowIndex !== highlightedIdx;

        // Wire opacity, emissive glow & outer highlight sheath
        w.tubeMat.opacity = isDimmed ? 0.22 : 1.0;
        w.tubeMat.depthWrite = !isDimmed;
        w.tubeMat.emissiveIntensity = isHighlighted
          ? 1.15 + Math.sin(t * 7.0) * 0.4
          : isDimmed
          ? 0.04
          : 0.24;

        w.glowMesh.visible = isHighlighted;
        if (isHighlighted) {
          w.glowMat.opacity = 0.36 + Math.sin(t * 7.0) * 0.16;
        }

        // Pin Labels visibility & highlight boost
        for (let l = 0; l < w.labels.length; l++) {
          const sp = w.labels[l];
          sp.visible = showLabels;
          if (showLabels) {
            const smat = sp.material as THREE.SpriteMaterial;
            smat.opacity = isDimmed ? 0.24 : 0.98;
            const scaleBoost = isHighlighted ? 1.16 : 1.0;
            sp.scale.set(0.72 * scaleBoost, 0.22 * scaleBoost, 1);
          }
        }

        // Animated Energy & Signal Flow Pulses along CatmullRomCurve3
        const showPulses = animateFlow && !isDimmed;
        const speed = isHighlighted ? 0.62 : 0.38;
        for (let p = 0; p < w.pulses.length; p++) {
          const bead = w.pulses[p];
          bead.visible = showPulses;
          if (showPulses) {
            const rawU = (t * speed + p / w.pulses.length) % 1;
            const u = w.direction === 'forward' ? rawU : 1 - rawU;
            w.curve.getPointAt(u, _pulsePos);
            bead.position.copy(_pulsePos);
            const pulseScale = isHighlighted ? 1.42 : 0.95;
            bead.scale.setScalar(pulseScale);
          }
        }
      }

      // Run mission hardware animations (LEDs, servos, wheels, ultrasonic ping)
      for (let h = 0; h < animHooks.length; h++) {
        animHooks[h](t, simState);
      }
    }
  };
}
