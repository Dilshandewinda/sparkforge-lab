import * as THREE from 'three';
import { BoardType } from '../../types';
import { MISSIONS, WireRow } from '../../data/missions';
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
  // Plastic housing top = 0.07 + 0.22 = 0.29 -> ly = 0.295 seats DuPont boots flush on socket!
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
    map[pin] = boardLocalToWorld(0.45 + (-1.35 + i * 0.18), 0.295, -1.28);
  });

  // Power header: makePinRow(8, 0.18) at (-0.3, 0.07, 1.28)
  const powerOrder = ['NC', 'IOREF', 'RESET', '3.3V', '5V', 'GND', 'GND2', 'VIN'];
  powerOrder.forEach((pin, i) => {
    map[pin] = boardLocalToWorld(-0.3 + (-0.63 + i * 0.18), 0.295, 1.28);
  });
  map['3V3'] = map['3.3V'];

  // Analog header: makePinRow(6, 0.18) at (1.25, 0.07, 1.28)
  const analogOrder = ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'];
  analogOrder.forEach((pin, i) => {
    map[pin] = boardLocalToWorld(1.25 + (-0.45 + i * 0.18), 0.295, 1.28);
  });

  return map;
}

function buildEsp32PinMap(): Record<string, [number, number, number]> {
  const map: Record<string, [number, number, number]> = {};

  // Top 15-pin header: makePinRow(15, 0.22) at (0.18, 0.06, -0.92)
  // Plastic housing top = 0.06 + 0.22 = 0.28 -> ly = 0.285 seats DuPont boots flush!
  const topPins = [
    'EN',
    'VP',
    'VN',
    'GPIO34',
    'GPIO35',
    'GPIO32',
    'GPIO33',
    'GPIO25',
    'GPIO26',
    'GPIO27',
    'GPIO14',
    'GPIO12',
    'GPIO13',
    'GND_TOP',
    'VIN'
  ];
  topPins.forEach((pin, i) => {
    const coord = boardLocalToWorld(-1.36 + i * 0.22, 0.285, -0.92);
    map[pin] = coord;
    if (pin.startsWith('GPIO')) {
      map[`GPIO ${pin.slice(4)}`] = coord;
    }
  });

  // Bottom 15-pin header: makePinRow(15, 0.22) at (0.18, 0.06, 0.92)
  const botPins = [
    'GPIO23',
    'GPIO22',
    'TX0',
    'RX0',
    'GPIO21',
    'GPIO19',
    'GPIO18',
    'GPIO5',
    'GPIO17',
    'GPIO16',
    'GPIO4',
    'GPIO2',
    'GPIO15',
    'GND',
    '3V3'
  ];
  botPins.forEach((pin, i) => {
    const coord = boardLocalToWorld(-1.36 + i * 0.22, 0.285, 0.92);
    map[pin] = coord;
    if (pin.startsWith('GPIO')) {
      map[`GPIO ${pin.slice(4)}`] = coord;
    }
  });
  map['3.3V'] = map['3V3'];

  return map;
}

export const UNO_ANCHORS: Record<string, [number, number, number]> = buildUnoPinMap();
export const ESP32_ANCHORS: Record<string, [number, number, number]> = buildEsp32PinMap();

export const BOARD_PIN_ANCHORS: Record<BoardType, Record<string, [number, number, number]>> = {
  uno: UNO_ANCHORS,
  esp32: ESP32_ANCHORS
};

function getBoardAnchor(board: BoardType, pinName: string): THREE.Vector3 {
  const coords = BOARD_PIN_ANCHORS[board][pinName];
  if (!coords) {
    console.warn(`[CircuitBuilder] Unknown board pin "${pinName}" on ${board}`);
    const fallback = BOARD_PIN_ANCHORS[board]['GND'];
    return new THREE.Vector3(fallback[0], fallback[1], fallback[2]);
  }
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

  // Visible breadboard breakout carrier & gold (+) / (-) pins seated flush on breadboard
  const pinMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.2 });
  const pinGeo = new THREE.BoxGeometry(0.032, 0.11, 0.032);
  const traceGeo = new THREE.BoxGeometry(0.03, 0.02, 0.16);
  [-0.11, 0.11].forEach((px) => {
    const trace = new THREE.Mesh(traceGeo, pinMat);
    trace.position.set(px, 0.025, 0.19);
    const pin = new THREE.Mesh(pinGeo, pinMat);
    pin.position.set(px, 0.055, 0.26);
    g.add(trace, pin);
  });

  g.add(body, rim, hole);

  return {
    group: g,
    body,
    pins: {
      POS: new THREE.Vector3(pos.x - 0.11, pos.y + 0.01, pos.z + 0.26),
      NEG: new THREE.Vector3(pos.x + 0.11, pos.y + 0.01, pos.z + 0.26)
    }
  };
}

interface TurretBreakoutHandle {
  group: THREE.Group;
  pins: { VCC: THREE.Vector3; TRIG: THREE.Vector3; ECHO: THREE.Vector3; GND: THREE.Vector3 };
}

/** Rigid 4-pin slip-collar breakout header on back of turret servo so HC-SR04 wires plug into real gold pins */
function createTurretPinBreakout(servoPos: THREE.Vector3): TurretBreakoutHandle {
  const g = new THREE.Group();
  const bx = servoPos.x;
  const by = 0.72;
  const bz = servoPos.z - 0.24;
  g.position.set(bx, by, bz);

  // Dark breakout PCB + mounting strut to servo body
  const pcb = pBox(0.62, 0.08, 0.18, 0x0f172a, 0.25, 0.5);
  const strut = pBox(0.14, 0.18, 0.16, 0x1e293b, 0.2, 0.6);
  strut.position.set(0, -0.1, 0.08);
  g.add(pcb, strut);

  const pinNames = ['VCC', 'TRIG', 'ECHO', 'GND'] as const;
  const localPins: Record<string, THREE.Vector3> = {};
  pinNames.forEach((name, idx) => {
    const px = -0.21 + idx * 0.14;
    const pin = pBox(0.032, 0.16, 0.032, 0xfbbf24, 0.85, 0.2);
    pin.position.set(px, 0.1, 0);
    g.add(pin);
    localPins[name] = new THREE.Vector3(px, 0.06, 0);
  });

  g.updateMatrixWorld(true);
  const w = (k: string) => localPins[k].clone().applyMatrix4(g.matrixWorld);
  return {
    group: g,
    pins: {
      VCC: w('VCC'),
      TRIG: w('TRIG'),
      ECHO: w('ECHO'),
      GND: w('GND')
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
  posBus: THREE.Vector3[];
  negBus: THREE.Vector3[];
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

  const posBusLocal: THREE.Vector3[] = [];
  const negBusLocal: THREE.Vector3[] = [];

  if (variant === '5v2a') {
    // Multi-tap 5V (+) and GND (-) terminal distribution bars along front & left edges
    const barPos = pBox(0.62, 0.1, 0.12, 0xef4444, 0.3, 0.4);
    barPos.position.set(-0.28, 0.5, -0.28);
    const barNeg = pBox(0.62, 0.1, 0.12, 0x334155, 0.3, 0.4);
    barNeg.position.set(-0.28, 0.5, 0.28);
    g.add(barPos, barNeg);

    for (let i = 0; i < 4; i++) {
      const lx = -0.52 + i * 0.16;
      const pPin = pBox(0.032, 0.12, 0.032, 0xfbbf24, 0.85, 0.2);
      pPin.position.set(lx, 0.57, -0.28);
      const nPin = pBox(0.032, 0.12, 0.032, 0xfbbf24, 0.85, 0.2);
      nPin.position.set(lx, 0.57, 0.28);
      g.add(pPin, nPin);
      posBusLocal.push(new THREE.Vector3(lx, 0.54, -0.28));
      negBusLocal.push(new THREE.Vector3(lx, 0.54, 0.28));
    }
  } else {
    // Dual screw terminal posts on 7.4V Li-Ion battery pack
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
    posBusLocal.push(new THREE.Vector3(-0.62, 0.32, -0.18));
    negBusLocal.push(new THREE.Vector3(-0.62, 0.32, 0.18));
  }

  g.updateMatrixWorld(true);
  const posBus = posBusLocal.map((p) => p.clone().applyMatrix4(g.matrixWorld));
  const negBus = negBusLocal.map((p) => p.clone().applyMatrix4(g.matrixWorld));

  return {
    group: g,
    pins: {
      POS: posBus[0],
      NEG: negBus[0]
    },
    posBus,
    negBus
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

  // 3 Visible silver-gold breadboard legs (VCC, WIPER, GND)
  const legMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.88, roughness: 0.2 });
  [-0.12, 0, 0.12].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.1, 0.028), legMat);
    leg.position.set(lx, 0.05, 0.2);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.02, 0.12), legMat);
    bar.position.set(lx, 0.04, 0.14);
    g.add(leg, bar);
  });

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
      VCC: new THREE.Vector3(pos.x - 0.12, pos.y + 0.005, pos.z + 0.2),
      WIPER: new THREE.Vector3(pos.x, pos.y + 0.005, pos.z + 0.2),
      GND: new THREE.Vector3(pos.x + 0.12, pos.y + 0.005, pos.z + 0.2)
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
  signalType: WireRow['signalType'];
  startLabel?: string;
  endLabel?: string;
  hideStartLabelInOverview?: boolean;
  hideEndLabelInOverview?: boolean;
  direction: 'forward' | 'reverse';
  arcHeight?: number;
  midOffsetZ?: number;
}

interface WireLabelEntry {
  sprite: THREE.Sprite;
  hideInOverview: boolean;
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
  labels: WireLabelEntry[];
}

function getSignalPulseColor(signalType: WireRow['signalType'], wireColor: WireRow['wireColor']): number {
  if (signalType === 'power') return 0xff5252; // Bright red/amber power pulse
  if (signalType === 'gnd') return 0x7dd3fc; // Subtle cyan-slate return pulse
  if (signalType === 'input') return 0x00f0ff; // Crisp cyan sensor input pulse
  // 'output': amber or purple actuator command pulse
  return wireColor === 'purple' ? 0xc084fc : 0xffb800;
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
  const arch = spec.arcHeight ?? Math.min(1.35, Math.max(0.45, 0.34 + dist * 0.15));

  const p0 = spec.start.clone();
  const p1 = spec.start.clone().add(new THREE.Vector3(0, 0.22, 0));
  const mid = new THREE.Vector3()
    .addVectors(spec.start, spec.end)
    .multiplyScalar(0.5);
  mid.y = Math.max(spec.start.y, spec.end.y) + arch;
  mid.z += spec.midOffsetZ ?? 0;
  const p3 = spec.end.clone().add(new THREE.Vector3(0, 0.22, 0));
  const p4 = spec.end.clone();

  const curve = new THREE.CatmullRomCurve3([p0, p1, mid, p3, p4], false, 'catmullrom', 0.45);

  // Main insulated 3D wire tube
  const tubeGeo = new THREE.TubeGeometry(curve, 32, 0.025, 8, false);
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

  // Realistic DuPont connector boots seated flush on pin sockets at both ends
  const bootStart = new THREE.Mesh(sharedBootGeo, sharedBootMat);
  bootStart.position.set(p0.x, p0.y + 0.06, p0.z);
  const bootEnd = new THREE.Mesh(sharedBootGeo, sharedBootMat);
  bootEnd.position.set(p4.x, p4.y + 0.06, p4.z);
  g.add(bootStart, bootEnd);

  // 3 Animated Data / Power Flow Pulses colored by signalType
  const pulseColor = getSignalPulseColor(spec.signalType, spec.color);
  const pulseMat = new THREE.MeshBasicMaterial({
    color: pulseColor,
    transparent: true,
    opacity: spec.signalType === 'gnd' ? 0.72 : 0.96
  });
  const pulses: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const bead = new THREE.Mesh(sharedPulseGeo, pulseMat);
    pulses.push(bead);
    g.add(bead);
  }

  // Crisp camera-facing 3D Sprite Pin Badges at both ends
  const labels: WireLabelEntry[] = [];
  if (spec.startLabel) {
    const sSprite = createPinBadgeSprite(
      spec.startLabel,
      css,
      new THREE.Vector3(p0.x, p0.y + 0.34, p0.z)
    );
    labels.push({ sprite: sSprite, hideInOverview: Boolean(spec.hideStartLabelInOverview) });
    g.add(sSprite);
  }
  if (spec.endLabel) {
    const eSprite = createPinBadgeSprite(
      spec.endLabel,
      css,
      new THREE.Vector3(p4.x, p4.y + 0.34, p4.z)
    );
    labels.push({ sprite: eSprite, hideInOverview: Boolean(spec.hideEndLabelInOverview) });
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

/** Formats concise badge labels for 3D floating pin sprites */
function formatPinBadge(label: string): string {
  const cleaned = label
    .replace(/\s*\([^)]*\)/g, '')
    .replace('Breadboard ', 'BB ')
    .replace('Ext 5V 2A ', 'EXT ')
    .replace('Ext 5V Pack ', 'EXT ')
    .replace('7.4V Battery ', '7.4V ')
    .replace('Voltage Divider ', 'DIV ')
    .replace('1kΩ+2kΩ Divider ', 'DIV ')
    .replace('HC-SR04 ', '')
    .replace('Red Alarm LED ', 'LED ')
    .replace('Crimson Lock LED ', 'LOCK ')
    .replace('Active Buzzer ', 'BUZ ')
    .replace('IR Obstacle ', 'IR ')
    .replace('SG90 Servo ', 'SRV ')
    .replace('Turret SG90 ', 'TUR ')
    .replace('Base Servo ', 'S1 ')
    .replace('Shoulder Servo ', 'S2 ')
    .replace('Gripper Servo ', 'S3 ')
    .replace('Potentiometer ', 'POT')
    .replace('L298N ', '')
    .replace('HC-05 ', '')
    .replace('Red LED ', 'RED ')
    .replace('Yellow LED ', 'YEL ')
    .replace('Green LED ', 'GRN ')
    .replace('LED + 220Ω ', 'LED ')
    .trim();
  return cleaned.length > 13 ? cleaned.slice(0, 12).trim() : cleaned;
}

/** Tiny helper to render static short breadboard rail jumper links */
function addRailJumper(root: THREE.Group, a: THREE.Vector3, b: THREE.Vector3, colorHex: number) {
  const curve = new THREE.CatmullRomCurve3([
    a,
    new THREE.Vector3((a.x + b.x) / 2, Math.max(a.y, b.y) + 0.13, (a.z + b.z) / 2),
    b
  ]);
  root.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(curve, 12, 0.017, 6, false),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.5 })
    )
  );
}

// ============================================================================
// Main Mission Circuit Builder Engine (M01 – M10 × Uno / ESP32)
// 100% Data-Driven from MISSIONS[missionId].wiring[board] Atomic WireRows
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

  // Shared geometries for pulses & DuPont boots
  const sharedPulseGeo = new THREE.SphereGeometry(0.044, 10, 10);
  const sharedBootGeo = new THREE.BoxGeometry(0.07, 0.12, 0.07);
  const sharedBootMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65, metalness: 0.1 });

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

  // Strict Structured Anchor Registries:
  // 1) BOARD_ANCHORS (UNO_ANCHORS / ESP32_ANCHORS)
  // 2) POWER_RAIL_ANCHORS (breadboard rails, external PSU / Battery, voltage divider)
  // 3) MODULE_ANCHORS (every 3D component pin mounted for this mission)
  const boardAnchors: Record<string, THREE.Vector3> = {};
  Object.keys(BOARD_PIN_ANCHORS[board]).forEach((k) => {
    boardAnchors[k] = getBoardAnchor(board, k);
  });

  const powerRailAnchors: Record<string, THREE.Vector3> = {
    BB_5V: bb.pin(3, 'posBot'),
    BB_GND: bb.pin(3, 'negBot')
  };
  const moduleAnchors: Record<string, THREE.Vector3> = {};

  // Multi-post bus arrays for External 5V 2A PSU so multiple servos plug side-by-side cleanly
  let ext5vBus: THREE.Vector3[] = [];
  let extGndBus: THREE.Vector3[] = [];

  // Helper to mount L298N + 2× Yellow DC Gear Motors + 7.4V Battery Pack (shared by M05, M06, M08)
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

    // Register exact L298N & Battery anchors
    moduleAnchors['L298N_ENA'] = l298n.pins.ENA;
    moduleAnchors['L298N_IN1'] = l298n.pins.IN1;
    moduleAnchors['L298N_IN2'] = l298n.pins.IN2;
    moduleAnchors['L298N_IN3'] = l298n.pins.IN3;
    moduleAnchors['L298N_IN4'] = l298n.pins.IN4;
    moduleAnchors['L298N_ENB'] = l298n.pins.ENB;
    moduleAnchors['L298N_12V'] = l298n.pins.V12;
    moduleAnchors['L298N_5V'] = l298n.pins.V5;
    moduleAnchors['L298N_GND'] = l298n.pins.GND;
    powerRailAnchors['BAT_POS'] = batt.pins.POS;
    powerRailAnchors['BAT_GND'] = batt.pins.NEG;

    // Subtle visual motor lead harnesses from L298N OUT1/2 to both yellow gear motors
    const addMotorHarness = (a: THREE.Vector3, b: THREE.Vector3, colorHex: number) => {
      const m = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
      m.y += 0.25;
      const c = new THREE.CatmullRomCurve3([a, m, b]);
      root.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(c, 16, 0.018, 6, false),
          new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.5 })
        )
      );
    };
    addMotorHarness(l298n.pins.OUT1, motorL.terminalPos, 0xfacc15);
    addMotorHarness(l298n.pins.OUT2, motorR.terminalPos, 0xf97316);

    animHooks.push((t) => {
      motorL.wheel.rotation.z = -t * 2.4;
      motorR.wheel.rotation.z = -t * 2.4;
    });

    return { l298n, motorL, motorR, batt };
  };

  // Helper to mount breadboard 1kΩ + 2kΩ Voltage Divider & register its 3 atomic anchors
  const mountVoltageDivider = (startCol: number) => {
    const div = createVoltageDividerOnBreadboard(bb, startCol);
    root.add(div.group);
    auxLabelSprites.push(div.labelSprite);
    powerRailAnchors['DIVIDER_IN'] = div.in5V;
    powerRailAnchors['DIVIDER_OUT'] = div.out3V3;
    powerRailAnchors['DIVIDER_GND'] = div.gnd;
    return div;
  };

  // ==========================================================================
  // MISSION-SPECIFIC 3D HARDWARE MOUNTING & ANCHOR REGISTRATION (M01 – M10)
  // ==========================================================================

  if (missionId === 'mission-01') {
    // M01: 1× Glowing Cyan 5mm LED + 220Ω Resistor
    const rLeft = bb.pin(10, 'd');
    const rRight = bb.pin(15, 'g');
    const ledAnode = bb.pin(15, 'i');
    const ledCathode = bb.pin(18, 'i');

    root.add(createResistorBetween(rLeft, rRight));
    const led = createLedOnBreadboard(ledAnode, ledCathode, 0x00f0ff);
    root.add(led.group);

    moduleAnchors['LED1_RES_IN'] = rLeft;
    moduleAnchors['LED1_GND'] = ledCathode;
    moduleAnchors['LED_ANODE'] = rLeft;
    moduleAnchors['LED_CATHODE'] = ledCathode;

    animHooks.push((t) => {
      const pulseOn = Math.sin(t * Math.PI) > 0;
      led.domeMat.emissiveIntensity = pulseOn ? 2.6 : 0.15;
    });
  } else if (missionId === 'mission-02') {
    // M02: 3× LEDs (Red, Yellow, Green) + 3× 220Ω Resistors
    const cols = [6, 14, 22];
    const meta: [number, string][] = [
      [0xff2a5f, 'LED_RED_IN'],
      [0xffb800, 'LED_YEL_IN'],
      [0x10b981, 'LED_GRN_IN']
    ];
    const leds: THREE.MeshStandardMaterial[] = [];

    cols.forEach((col, i) => {
      const rA = bb.pin(col, 'd');
      const rB = bb.pin(col, 'g');
      const lA = bb.pin(col, 'i');
      const lC = bb.pin(col + 2, 'i');
      const rail = bb.pin(col + 2, 'negBot');

      root.add(createResistorBetween(rA, rB));
      const led = createLedOnBreadboard(lA, lC, meta[i][0]);
      root.add(led.group);
      leds.push(led.domeMat);

      addRailJumper(root, lC, rail, 0x334155);
      moduleAnchors[meta[i][1]] = rA;
    });

    animHooks.push((t) => {
      const phase = Math.floor(t / 1.4) % 3;
      leds.forEach((mat, idx) => {
        mat.emissiveIntensity = phase === idx ? 2.8 : 0.12;
      });
    });
  } else if (missionId === 'mission-03') {
    // M03: HC-SR04 Ultrasonic + Active Buzzer + Red LED (+ 1kΩ/2kΩ Voltage Divider on ESP32!)
    const ultra = createUltrasonicModule(new THREE.Vector3(1.15, 0, -1.12), 0);
    const buzzer = createBuzzerModule(bb.pin(24, 'd'));
    const ledAnode = bb.pin(18, 'g');
    const ledCathode = bb.pin(20, 'g');
    const ledResIn = bb.pin(14, 'g');
    const led = createLedOnBreadboard(ledAnode, ledCathode, 0xff2a5f);
    const ledRes = createResistorBetween(ledResIn, ledAnode);
    root.add(ultra.group, buzzer.group, led.group, ledRes);
    root.add(createModuleTagSprite('HC-SR04 ULTRASONIC', '#00F0FF', new THREE.Vector3(1.15, 0.92, -1.12)));

    // Tie LED cathode & Buzzer (-) into breadboard shared GND rail
    addRailJumper(root, ledCathode, bb.pin(20, 'negBot'), 0x334155);
    addRailJumper(root, buzzer.pins.NEG, bb.pin(25, 'negBot'), 0x334155);

    moduleAnchors['HCSR04_VCC'] = ultra.pins.VCC;
    moduleAnchors['HCSR04_GND'] = ultra.pins.GND;
    moduleAnchors['HCSR04_TRIG'] = ultra.pins.TRIG;
    moduleAnchors['HCSR04_ECHO'] = ultra.pins.ECHO;
    moduleAnchors['ALERT_LED_IN'] = ledResIn;
    moduleAnchors['BUZZER_POS'] = buzzer.pins.POS;
    moduleAnchors['BUZZER_NEG'] = buzzer.pins.NEG;
    moduleAnchors['BUZZER_GND'] = buzzer.pins.NEG;

    if (board === 'esp32') {
      mountVoltageDivider(3);
    }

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
      createModuleTagSprite('EXT 5V SUPPLY', '#EF4444', new THREE.Vector3(3.25, 0.86, 1.05))
    );

    moduleAnchors['IR_VCC'] = ir.pins.VCC;
    moduleAnchors['IR_GND'] = ir.pins.GND;
    moduleAnchors['IR_OUT'] = ir.pins.OUT;
    moduleAnchors['SERVO1_SIG'] = servo.pins.SIG;
    moduleAnchors['SERVO1_VCC'] = servo.pins.VCC;
    moduleAnchors['SERVO1_GND'] = servo.pins.GND;
    powerRailAnchors['EXT_5V'] = batt.pins.POS;
    powerRailAnchors['EXT_GND'] = batt.pins.NEG;
    powerRailAnchors['EXT_5V_GND'] = batt.pins.NEG;
    ext5vBus = batt.posBus;
    extGndBus = batt.negBus;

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
    mountRoverDriveTrain();
    const ultra = createUltrasonicModule(new THREE.Vector3(-0.65, 0, -1.62), 0);
    root.add(ultra.group);
    root.add(createModuleTagSprite('HC-SR04 RADAR', '#00F0FF', new THREE.Vector3(-0.65, 0.92, -1.62)));

    moduleAnchors['HCSR04_VCC'] = ultra.pins.VCC;
    moduleAnchors['HCSR04_GND'] = ultra.pins.GND;
    moduleAnchors['HCSR04_TRIG'] = ultra.pins.TRIG;
    moduleAnchors['HCSR04_ECHO'] = ultra.pins.ECHO;

    if (board === 'esp32') {
      mountVoltageDivider(4);
    }

    animHooks.push((t) => {
      const p = (t * 1.5) % 1;
      ultra.waveRing.position.z = 0.36 + p * 0.65;
      ultra.waveRing.scale.setScalar(0.65 + p * 1.0);
    });
  } else if (missionId === 'mission-06') {
    // M06: Bluetooth Rover (HC-05 ONLY on Uno with RX Divider; Hidden + Built-in BT rings on ESP32!)
    mountRoverDriveTrain();

    if (board === 'uno') {
      const hc05 = createHc05Module(new THREE.Vector3(-0.62, 0, -1.62));
      root.add(hc05.group);
      mountVoltageDivider(4);
      root.add(createModuleTagSprite('HC-05 BLUETOOTH', '#38BDF8', new THREE.Vector3(-0.62, 0.55, -1.62)));

      moduleAnchors['HC05_VCC'] = hc05.pins.VCC;
      moduleAnchors['HC05_GND'] = hc05.pins.GND;
      moduleAnchors['HC05_TXD'] = hc05.pins.TXD;
      moduleAnchors['HC05_RXD'] = hc05.pins.RXD;

      animHooks.push((t) => {
        const lm = hc05.led.material as THREE.MeshStandardMaterial;
        lm.emissiveIntensity = Math.sin(t * 7) > 0 ? 2.6 : 0.2;
      });
    } else {
      // ESP32: NO external HC-05 module! Ambient glowing Built-in Bluetooth Classic pulse rings
      const btHalo = createWirelessHalo(
        new THREE.Vector3(BOARD_POS.x - 1.05, 0.28, BOARD_POS.z),
        0x00f0ff,
        '#00F0FF',
        'BUILT-IN BT CLASSIC',
        -1
      );
      root.add(btHalo.group);
      wirelessHalos.push(btHalo);
      auxLabelSprites.push(btHalo.labelSprite);
    }
  } else if (missionId === 'mission-07') {
    // M07: 180° Sonar Radar Turret — SG90 Servo with HC-SR04 mounted on top + 4-pin breakout header + Active Buzzer
    const turretPos = new THREE.Vector3(1.25, 0, -1.15);
    const servo = createServoModule(turretPos, { turretMount: true });
    const ultraLocal = createUltrasonicModule(new THREE.Vector3(0, 0.02, 0), 0);
    servo.hornPivot.add(ultraLocal.group);

    const turretBreakout = createTurretPinBreakout(turretPos);
    const buzzer = createBuzzerModule(bb.pin(24, 'd'));
    root.add(servo.group, turretBreakout.group, buzzer.group);
    root.add(createModuleTagSprite('180° SONAR RADAR TURRET', '#00F0FF', new THREE.Vector3(1.25, 1.85, -1.15)));

    moduleAnchors['SERVO1_SIG'] = servo.pins.SIG;
    moduleAnchors['SERVO1_VCC'] = servo.pins.VCC;
    moduleAnchors['SERVO1_GND'] = servo.pins.GND;
    moduleAnchors['HCSR04_VCC'] = turretBreakout.pins.VCC;
    moduleAnchors['HCSR04_TRIG'] = turretBreakout.pins.TRIG;
    moduleAnchors['HCSR04_ECHO'] = turretBreakout.pins.ECHO;
    moduleAnchors['HCSR04_GND'] = turretBreakout.pins.GND;
    moduleAnchors['BUZZER_POS'] = buzzer.pins.POS;
    moduleAnchors['BUZZER_GND'] = buzzer.pins.NEG;
    moduleAnchors['BUZZER_NEG'] = buzzer.pins.NEG;

    if (board === 'esp32') {
      mountVoltageDivider(4);
    }

    animHooks.push((t) => {
      servo.hornPivot.rotation.y = Math.sin(t * 1.15) * 1.1;
      const p = (t * 1.7) % 1;
      ultraLocal.waveRing.position.z = 0.36 + p * 0.72;
      ultraLocal.waveRing.scale.setScalar(0.65 + p * 1.05);
      const ping = Math.abs(Math.sin(t * 1.15)) < 0.22;
      buzzer.body.scale.setScalar(ping ? 1 + Math.sin(t * 34) * 0.035 : 1);
    });
  } else if (missionId === 'mission-08') {
    // M08: Autonomous Line-Tracker — L298N + 2× DC Motors + 2× IR Line Sensors + 7.4V Battery Pack
    mountRoverDriveTrain();
    const irL = createIrSensorModule(new THREE.Vector3(-0.92, 0, -1.62), Math.PI / 2);
    const irR = createIrSensorModule(new THREE.Vector3(0.18, 0, -1.62), Math.PI / 2);
    root.add(irL.group, irR.group);
    root.add(
      createModuleTagSprite('IR LEFT', '#00F0FF', new THREE.Vector3(-0.92, 0.52, -1.62)),
      createModuleTagSprite('IR RIGHT', '#FFB800', new THREE.Vector3(0.18, 0.52, -1.62))
    );

    moduleAnchors['IR_L_VCC'] = irL.pins.VCC;
    moduleAnchors['IR_L_GND'] = irL.pins.GND;
    moduleAnchors['IR_L_OUT'] = irL.pins.OUT;
    moduleAnchors['IR_R_VCC'] = irR.pins.VCC;
    moduleAnchors['IR_R_GND'] = irR.pins.GND;
    moduleAnchors['IR_R_OUT'] = irR.pins.OUT;

    animHooks.push((t) => {
      const leftHit = Math.sin(t * 2.2) > 0.3;
      const rightHit = Math.sin(t * 2.2 + 2.0) > 0.3;
      (irL.statusLed.material as THREE.MeshStandardMaterial).emissive.setHex(leftHit ? 0xff2a5f : 0x10b981);
      (irR.statusLed.material as THREE.MeshStandardMaterial).emissive.setHex(rightHit ? 0xff2a5f : 0x10b981);
    });
  } else if (missionId === 'mission-09') {
    // M09: 3-DOF Robotic Arm — 3× SG90 Servos (Base, Shoulder, Gripper) + 3× Rotary Potentiometers + Dedicated External 5V 2A PSU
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
      createModuleTagSprite('EXT 5V 2A PSU', '#EF4444', new THREE.Vector3(3.55, 0.92, 1.05))
    );

    // Visual breadboard rail links from all 3 potentiometers to the BB_5V (+) & BB_GND (-) rails
    [
      { pot: pot1, col: 6 },
      { pot: pot2, col: 15 },
      { pot: pot3, col: 24 }
    ].forEach(({ pot, col }) => {
      addRailJumper(root, pot.pins.VCC, bb.pin(col - 1, 'posBot'), 0xef4444);
      addRailJumper(root, pot.pins.GND, bb.pin(col + 1, 'negBot'), 0x334155);
    });

    moduleAnchors['SERVO1_SIG'] = srvBase.pins.SIG;
    moduleAnchors['SERVO1_VCC'] = srvBase.pins.VCC;
    moduleAnchors['SERVO1_GND'] = srvBase.pins.GND;
    moduleAnchors['SERVO2_SIG'] = srvShoulder.pins.SIG;
    moduleAnchors['SERVO2_VCC'] = srvShoulder.pins.VCC;
    moduleAnchors['SERVO2_GND'] = srvShoulder.pins.GND;
    moduleAnchors['SERVO3_SIG'] = srvGripper.pins.SIG;
    moduleAnchors['SERVO3_VCC'] = srvGripper.pins.VCC;
    moduleAnchors['SERVO3_GND'] = srvGripper.pins.GND;
    moduleAnchors['POT1_VCC'] = pot1.pins.VCC;
    moduleAnchors['POT1_GND'] = pot1.pins.GND;
    moduleAnchors['POT1_WIPER'] = pot1.pins.WIPER;
    moduleAnchors['POT2_VCC'] = pot2.pins.VCC;
    moduleAnchors['POT2_GND'] = pot2.pins.GND;
    moduleAnchors['POT2_WIPER'] = pot2.pins.WIPER;
    moduleAnchors['POT3_VCC'] = pot3.pins.VCC;
    moduleAnchors['POT3_GND'] = pot3.pins.GND;
    moduleAnchors['POT3_WIPER'] = pot3.pins.WIPER;
    powerRailAnchors['EXT_5V'] = extPsu.pins.POS;
    powerRailAnchors['EXT_GND'] = extPsu.pins.NEG;
    powerRailAnchors['EXT_5V_GND'] = extPsu.pins.NEG;
    ext5vBus = extPsu.posBus;
    extGndBus = extPsu.negBus;

    animHooks.push((t) => {
      srvBase.hornPivot.rotation.y = Math.sin(t * 1.1) * 0.95;
      srvShoulder.hornPivot.rotation.y = Math.sin(t * 1.4 + 1.0) * 0.75;
      srvGripper.hornPivot.rotation.y = Math.sin(t * 2.1 + 2.0) * 0.55;
      pot1.knob.rotation.y = Math.sin(t * 1.1) * 0.95;
      pot2.knob.rotation.y = Math.sin(t * 1.4 + 1.0) * 0.75;
      pot3.knob.rotation.y = Math.sin(t * 2.1 + 2.0) * 0.55;
    });
  } else {
    // M10 (MASTER BOSS): IoT Auto-Tracking Defense Turret — SG90 Turret + HC-SR04 + 4-pin Breakout + Crimson Lock LED + Buzzer
    const turretPos = new THREE.Vector3(1.25, 0, -1.15);
    const servo = createServoModule(turretPos, { turretMount: true });
    const ultraLocal = createUltrasonicModule(new THREE.Vector3(0, 0.02, 0), 0);
    const lockBeaconMat = new THREE.MeshStandardMaterial({
      color: 0xff2a5f,
      emissive: 0xff2a5f,
      emissiveIntensity: 2.4,
      roughness: 0.2
    });
    const lockBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), lockBeaconMat);
    lockBeacon.position.set(0, 0.76, 0.08);
    servo.hornPivot.add(ultraLocal.group, lockBeacon);

    const turretBreakout = createTurretPinBreakout(turretPos);
    const buzzer = createBuzzerModule(bb.pin(24, 'd'));
    const ledAnode = bb.pin(18, 'g');
    const ledCathode = bb.pin(20, 'g');
    const ledResIn = bb.pin(14, 'g');
    const led = createLedOnBreadboard(ledAnode, ledCathode, 0xff2a5f);
    const ledRes = createResistorBetween(ledResIn, ledAnode);
    root.add(servo.group, turretBreakout.group, buzzer.group, led.group, ledRes);
    root.add(createModuleTagSprite('AUTO-TRACK DEFENSE TURRET', '#FF2A5F', new THREE.Vector3(1.25, 1.92, -1.15)));

    // Tie LED cathode & Buzzer (-) into breadboard shared GND rail
    addRailJumper(root, ledCathode, bb.pin(20, 'negBot'), 0x334155);
    addRailJumper(root, buzzer.pins.NEG, bb.pin(25, 'negBot'), 0x334155);

    moduleAnchors['SERVO1_SIG'] = servo.pins.SIG;
    moduleAnchors['SERVO1_VCC'] = servo.pins.VCC;
    moduleAnchors['SERVO1_GND'] = servo.pins.GND;
    moduleAnchors['HCSR04_VCC'] = turretBreakout.pins.VCC;
    moduleAnchors['HCSR04_TRIG'] = turretBreakout.pins.TRIG;
    moduleAnchors['HCSR04_ECHO'] = turretBreakout.pins.ECHO;
    moduleAnchors['HCSR04_GND'] = turretBreakout.pins.GND;
    moduleAnchors['ALERT_LED_IN'] = ledResIn;
    moduleAnchors['BUZZER_POS'] = buzzer.pins.POS;
    moduleAnchors['BUZZER_NEG'] = buzzer.pins.NEG;
    moduleAnchors['BUZZER_GND'] = buzzer.pins.NEG;

    if (board === 'esp32') {
      mountVoltageDivider(4);
      // Ambient 2.4GHz Wi-Fi Pulse Halo over ESP32 Antenna (non-wire wireless telemetry)
      const wifiHalo = createWirelessHalo(
        new THREE.Vector3(BOARD_POS.x - 1.05, 0.28, BOARD_POS.z),
        0xa855f7,
        '#A855F7',
        '2.4GHz WI-FI JSON',
        -1
      );
      root.add(wifiHalo.group);
      wirelessHalos.push(wifiHalo);
      auxLabelSprites.push(wifiHalo.labelSprite);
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

  // ==========================================================================
  // 4. Generate 1-to-1 Atomic 3D Jumper Wires directly from mission.wiring[board]
  //    with Strict Registry Validation & 0.16-unit Bus Strip Spacing
  // ==========================================================================
  const mission = MISSIONS.find((m) => m.id === missionId) ?? MISSIONS[0];
  const wiringRows = mission.wiring[board];

  const allAnchors: Record<string, THREE.Vector3> = {
    ...boardAnchors,
    ...powerRailAnchors,
    ...moduleAnchors
  };

  const anchorUsageCount: Record<string, number> = {};
  const labeledSlots = new Set<string>();
  let breadboardGndTapIdx = 0;
  let breadboardPwrTapIdx = 0;
  let addedGndBusTie = false;
  let addedPwrBusTie = false;

  const hasExplicitBbGnd = wiringRows.some((r) => r.toAnchor === 'BB_GND' || r.fromAnchor === 'BB_GND');
  const hasExplicitBbPwr = wiringRows.some((r) => r.toAnchor === 'BB_5V' || r.fromAnchor === 'BB_5V');

  const resolveEndpoint = (anchorKey: string): { pos: THREE.Vector3; isRepeat: boolean } => {
    const useIndex = anchorUsageCount[anchorKey] ?? 0;
    anchorUsageCount[anchorKey] = useIndex + 1;

    // 1. Breadboard shared GND / 5V bus strip — space cleanly by 0.16 units along X!
    if (anchorKey === 'BB_GND' || anchorKey === 'BB_5V') {
      const base = powerRailAnchors[anchorKey].clone();
      const idx = anchorKey === 'BB_GND' ? breadboardGndTapIdx++ : breadboardPwrTapIdx++;
      base.x = Math.min(bbCenter.x + bbWidth * 0.42, base.x + idx * 0.16);
      const slotKey = `${anchorKey}_${idx}`;
      const isRepeat = idx > 0 || labeledSlots.has(anchorKey);
      labeledSlots.add(anchorKey);
      labeledSlots.add(slotKey);
      return { pos: base, isRepeat };
    }

    // 2. External 5V 2A PSU multi-post distribution bars (EXT_5V / EXT_GND)
    if (anchorKey === 'EXT_5V' && ext5vBus.length > 0) {
      const pos = ext5vBus[Math.min(useIndex, ext5vBus.length - 1)].clone();
      if (useIndex >= ext5vBus.length) pos.x += (useIndex - ext5vBus.length + 1) * 0.14;
      const isRepeat = labeledSlots.has('EXT_5V');
      labeledSlots.add('EXT_5V');
      return { pos, isRepeat };
    }
    if ((anchorKey === 'EXT_GND' || anchorKey === 'EXT_5V_GND') && extGndBus.length > 0) {
      const pos = extGndBus[Math.min(useIndex, extGndBus.length - 1)].clone();
      if (useIndex >= extGndBus.length) pos.x += (useIndex - extGndBus.length + 1) * 0.14;
      const isRepeat = labeledSlots.has('EXT_GND');
      labeledSlots.add('EXT_GND');
      return { pos, isRepeat };
    }

    // 3. Board GND — first fill physical board GND headers, then tap breadboard (-) rail spaced by 0.16 along X!
    if (anchorKey === 'GND') {
      const boardGndPins = board === 'uno' ? ['GND', 'GND2', 'GND_TOP'] : ['GND', 'GND_TOP'];
      if (useIndex < boardGndPins.length) {
        const pinKey = boardGndPins[useIndex];
        const pos = boardAnchors[pinKey].clone();
        const isRepeat = labeledSlots.has('GND');
        labeledSlots.add('GND');
        return { pos, isRepeat };
      }
      // Route overflow GND taps cleanly side-by-side along the breadboard (-) bus strip
      if (!addedGndBusTie && !hasExplicitBbGnd) {
        addedGndBusTie = true;
        addRailJumper(root, boardAnchors['GND'], bb.pin(1, 'negBot'), 0x334155);
      }
      const tapIdx = breadboardGndTapIdx++;
      const pos = bb.pin(3, 'negBot').clone();
      pos.x = Math.min(bbCenter.x + bbWidth * 0.42, pos.x + tapIdx * 0.16);
      return { pos, isRepeat: true };
    }

    // 4. Shared Board Power Rails (5V / 3V3 / VIN) — 1st wire on board header, extra taps spaced 0.16 along breadboard (+) rail!
    if ((anchorKey === '5V' || anchorKey === '3V3' || anchorKey === 'VIN') && useIndex > 0) {
      if (!addedPwrBusTie && !hasExplicitBbPwr) {
        addedPwrBusTie = true;
        addRailJumper(root, boardAnchors[anchorKey], bb.pin(1, 'posBot'), 0xef4444);
      }
      const tapIdx = breadboardPwrTapIdx++;
      const pos = bb.pin(3, 'posBot').clone();
      pos.x = Math.min(bbCenter.x + bbWidth * 0.42, pos.x + tapIdx * 0.16);
      return { pos, isRepeat: true };
    }

    // 5. Direct strict lookup across BOARD_ANCHORS + POWER_RAIL_ANCHORS + MODULE_ANCHORS
    const found = allAnchors[anchorKey];
    if (!found) {
      console.warn(`[CircuitBuilder] Unregistered anchor "${anchorKey}" in ${missionId} (${board})`);
      return { pos: bb.pin(15, 'd'), isRepeat: false };
    }

    const pos = found.clone();
    // Clean side-by-side offset if a non-rail pin (e.g., D6 driving both Alarm LED + Buzzer, or L298N_GND) has 2 taps
    if (useIndex > 0) {
      pos.x += (useIndex % 2 === 1 ? 1 : -1) * Math.ceil(useIndex / 2) * 0.085;
    }
    const isRepeat = labeledSlots.has(anchorKey);
    labeledSlots.add(anchorKey);
    return { pos, isRepeat };
  };

  const wireSpecs: WireSpec[] = wiringRows.map((row, idx) => {
    const startRes = resolveEndpoint(row.fromAnchor);
    const endRes = resolveEndpoint(row.toAnchor);

    // Direction-accurate flow based on signalType
    let direction: 'forward' | 'reverse';
    if (row.signalType === 'power' || row.signalType === 'output') {
      direction = 'forward';
    } else if (row.signalType === 'gnd') {
      direction = 'reverse';
    } else {
      // 'input': Sensor ECHO -> Divider flows forward; Board Pin <- Sensor/Divider flows reverse
      direction = row.fromAnchor === 'HCSR04_ECHO' ? 'forward' : 'reverse';
    }

    // Staggered studio robotics arc height: 0.45 + (idx % 4) * 0.14 + gentle tier lift & Z fan
    const signalLift = row.signalType === 'output' ? 0.12 : row.signalType === 'input' ? 0.08 : 0;
    const arcHeight = 0.45 + (idx % 4) * 0.14 + signalLift;
    const midOffsetZ = ((idx % 3) - 1) * 0.11;

    return {
      rowIndex: idx,
      start: startRes.pos,
      end: endRes.pos,
      color: row.wireColor,
      signalType: row.signalType,
      startLabel: formatPinBadge(row.boardPin),
      endLabel: formatPinBadge(row.componentPin),
      hideStartLabelInOverview: startRes.isRepeat,
      hideEndLabelInOverview: endRes.isRepeat,
      direction,
      arcHeight,
      midOffsetZ
    };
  });

  // Materialize all Curved 3D Jumper Wires, Pulses & Pin Label Sprites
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

      // Update Ambient Wireless Pulse Halos (ESP32 BT / Wi-Fi)
      wirelessHalos.forEach((halo) => {
        const isAmbient = halo.rowIndex < 0;
        const isHighlighted = !isAmbient && highlightedIdx !== null && highlightedIdx === halo.rowIndex;
        const isDimmed = highlightedIdx !== null && !isHighlighted;
        halo.rings.forEach((ring, idx) => {
          const wave = (t * 0.9 + idx * 0.33) % 1;
          const sc = (isHighlighted ? 1.15 : 0.85) + wave * 0.65;
          ring.scale.setScalar(sc);
          ring.position.y = 0.2 + wave * 0.58;
          const mat = ring.material as THREE.MeshBasicMaterial;
          mat.opacity = isDimmed ? 0.22 : (1 - wave) * (isHighlighted ? 0.98 : 0.78);
        });
      });

      // Update Jumper Wires, Highlighting Isolation, Flow Pulses & Pin Badges
      for (let i = 0; i < wireInstances.length; i++) {
        const w = wireInstances[i];
        const isHighlighted = highlightedIdx !== null && w.rowIndex === highlightedIdx;
        const isDimmed = highlightedIdx !== null && w.rowIndex !== highlightedIdx;

        // Wire opacity, emissive glow & outer highlight sheath
        w.tubeMat.opacity = isDimmed ? 0.16 : 1.0;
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

        // Pin Labels visibility: isolating a wire ALWAYS pops up both start & end badges brightly!
        for (let l = 0; l < w.labels.length; l++) {
          const entry = w.labels[l];
          const sp = entry.sprite;
          const visibleNow = isHighlighted || (showLabels && !isDimmed && !entry.hideInOverview);
          sp.visible = visibleNow;
          if (visibleNow) {
            const smat = sp.material as THREE.SpriteMaterial;
            smat.opacity = isHighlighted ? 1.0 : 0.94;
            const scaleBoost = isHighlighted ? 1.18 : 0.92;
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
            const pulseScale = isHighlighted ? 1.44 : 0.92;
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
