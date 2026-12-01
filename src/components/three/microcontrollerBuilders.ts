import * as THREE from 'three';
import { BoardModelId } from '../../data/hardware';

export type SimState = Record<string, number | boolean | string | null | undefined>;

export interface ProceduralSceneResult {
  group: THREE.Group;
  update?: (elapsedSec: number, simState: SimState) => void;
}

function makeBox(
  w: number,
  h: number,
  d: number,
  color: number,
  metalness = 0.25,
  roughness = 0.55,
  emissive = 0x000000,
  emissiveIntensity = 0
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshStandardMaterial({
    color,
    metalness,
    roughness,
    emissive,
    emissiveIntensity
  });
  return new THREE.Mesh(geo, mat);
}

function makePinRow(count: number, spacing: number, pinColor = 0xd4af37, housing = true): THREE.Group {
  const g = new THREE.Group();
  const totalLen = count * spacing;
  if (housing) {
    const plastic = makeBox(totalLen + 0.08, 0.22, 0.2, 0x16181f, 0.1, 0.7);
    plastic.position.y = 0.11;
    g.add(plastic);
  }
  const pinGeo = new THREE.BoxGeometry(0.055, 0.26, 0.055);
  const pinMat = new THREE.MeshStandardMaterial({ color: pinColor, metalness: 0.85, roughness: 0.2 });
  for (let i = 0; i < count; i++) {
    const pin = new THREE.Mesh(pinGeo, pinMat);
    pin.position.set(-totalLen / 2 + spacing / 2 + i * spacing, housing ? 0.16 : -0.1, 0);
    g.add(pin);
  }
  return g;
}

export function buildMicrocontrollerScene(board: BoardModelId): ProceduralSceneResult {
  const root = new THREE.Group();

  if (board === 'uno') {
    // Authentic teal-blue Arduino Uno R3 PCB
    const pcb = makeBox(4.8, 0.14, 3.0, 0x0c5b6e, 0.2, 0.45);
    root.add(pcb);

    // Subtle glowing trace borders
    const borderGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(4.82, 0.15, 3.02));
    const borderMat = new THREE.LineBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.45 });
    root.add(new THREE.LineSegments(borderGeo, borderMat));

    // Metallic USB-B Connector
    const usb = makeBox(0.9, 0.62, 0.76, 0xcbd5e1, 0.85, 0.22);
    usb.position.set(-2.15, 0.36, -0.68);
    root.add(usb);
    const usbSlot = makeBox(0.08, 0.36, 0.44, 0x090d16, 0.2, 0.8);
    usbSlot.position.set(-2.6, 0.36, -0.68);
    root.add(usbSlot);

    // DC Power Barrel Jack
    const barrel = makeBox(0.85, 0.56, 0.58, 0x181c24, 0.2, 0.7);
    barrel.position.set(-2.1, 0.33, 0.85);
    root.add(barrel);

    // ATmega328P DIP-28 Microcontroller Chip + metallic legs
    const mcu = makeBox(1.9, 0.24, 0.52, 0x161922, 0.3, 0.5);
    mcu.position.set(0.6, 0.19, 0.35);
    root.add(mcu);
    for (let i = 0; i < 14; i++) {
      const lx = -0.25 + i * 0.13;
      const legTop = makeBox(0.04, 0.14, 0.08, 0xd1d5db, 0.9, 0.2);
      legTop.position.set(lx, 0.12, 0.06);
      const legBot = legTop.clone();
      legBot.position.z = 0.64;
      root.add(legTop, legBot);
    }

    // 16MHz Crystal Oscillator
    const crystal = makeBox(0.45, 0.14, 0.2, 0xd8dee9, 0.9, 0.18);
    crystal.position.set(-0.65, 0.14, 0.25);
    root.add(crystal);

    // Top Digital Pin Headers (D0-D13)
    const digitalRow = makePinRow(16, 0.18, 0x94a3b8, true);
    digitalRow.position.set(0.45, 0.07, -1.28);
    root.add(digitalRow);

    // Bottom Power + Analog Pin Headers
    const powerRow = makePinRow(8, 0.18, 0x94a3b8, true);
    powerRow.position.set(-0.3, 0.07, 1.28);
    root.add(powerRow);

    const analogRow = makePinRow(6, 0.18, 0x94a3b8, true);
    analogRow.position.set(1.25, 0.07, 1.28);
    root.add(analogRow);

    // Reset Button (Red cap in silver frame)
    const rstFrame = makeBox(0.32, 0.14, 0.32, 0xcbd5e1, 0.75, 0.3);
    rstFrame.position.set(-1.85, 0.14, -1.18);
    const rstCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 0.12, 16),
      new THREE.MeshStandardMaterial({ color: 0xff2a5f, roughness: 0.35 })
    );
    rstCap.position.set(-1.85, 0.25, -1.18);
    root.add(rstFrame, rstCap);

    // Electrolytic Capacitors
    const capGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.38, 20);
    const capMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 });
    const cap1 = new THREE.Mesh(capGeo, capMat);
    cap1.position.set(-1.25, 0.26, 0.78);
    const cap2 = cap1.clone();
    cap2.position.set(-0.82, 0.26, 0.78);
    root.add(cap1, cap2);

    // Pulsing Status LEDs (Green ON + Amber L)
    const ledGreen = makeBox(0.14, 0.08, 0.09, 0x10b981, 0.1, 0.3, 0x10b981, 2.2);
    ledGreen.position.set(1.85, 0.11, -0.5);
    const ledAmber = makeBox(0.14, 0.08, 0.09, 0xffb800, 0.1, 0.3, 0xffb800, 1.5);
    ledAmber.position.set(-0.55, 0.11, -0.78);
    root.add(ledGreen, ledAmber);

    return {
      group: root,
      update: (t) => {
        const mat = ledAmber.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = 0.6 + Math.abs(Math.sin(t * 3.0)) * 2.2;
      }
    };
  }

  if (board === 'esp32') {
    // Sleek matte black ESP32 DevKit V1 PCB
    const pcb = makeBox(4.3, 0.13, 2.15, 0x151922, 0.25, 0.55);
    root.add(pcb);

    const edge = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(4.32, 0.14, 2.17)),
      new THREE.LineBasicMaterial({ color: 0xffb800, transparent: true, opacity: 0.45 })
    );
    root.add(edge);

    // 2.4GHz Gold Meandered PCB Antenna
    const antMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.85,
      roughness: 0.25,
      emissive: 0xffb800,
      emissiveIntensity: 0.35
    });
    for (let i = 0; i < 4; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.95), antMat);
      bar.position.set(-1.95 + i * 0.18, 0.08, 0);
      root.add(bar);
    }

    // ESP-WROOM-32 Brushed Silver RF Shield
    const shield = makeBox(1.45, 0.28, 1.38, 0xcbd5e1, 0.9, 0.22);
    shield.position.set(-0.55, 0.2, 0);
    root.add(shield);

    // CP2102 USB-UART Square IC
    const uart = makeBox(0.42, 0.1, 0.42, 0x0f172a, 0.3, 0.4);
    uart.position.set(1.05, 0.12, 0.0);
    root.add(uart);

    // AMS1117 3.3V Voltage Regulator
    const vreg = makeBox(0.38, 0.12, 0.24, 0x1e293b, 0.4, 0.4);
    vreg.position.set(0.6, 0.13, 0.55);
    root.add(vreg);

    // Micro-USB Port
    const usb = makeBox(0.45, 0.22, 0.62, 0xe2e8f0, 0.9, 0.2);
    usb.position.set(2.02, 0.18, 0);
    root.add(usb);

    // EN & BOOT Tactile Buttons
    const enBtn = makeBox(0.26, 0.14, 0.22, 0x94a3b8, 0.6, 0.3);
    enBtn.position.set(1.58, 0.14, -0.45);
    const bootBtn = enBtn.clone();
    bootBtn.position.set(1.58, 0.14, 0.45);
    root.add(enBtn, bootBtn);

    // Dual 15-pin Header Rows (Top & Bottom)
    const rowTop = makePinRow(15, 0.22, 0xfbbf24, true);
    rowTop.position.set(0.18, 0.06, -0.92);
    const rowBot = makePinRow(15, 0.22, 0xfbbf24, true);
    rowBot.position.set(0.18, 0.06, 0.92);
    root.add(rowTop, rowBot);

    // Power Red LED + Pulsing Wi-Fi Cyan/Blue LED
    const ledRed = makeBox(0.12, 0.07, 0.08, 0xff2a5f, 0.1, 0.3, 0xff2a5f, 2.2);
    ledRed.position.set(1.38, 0.1, -0.18);
    const ledBlue = makeBox(0.12, 0.07, 0.08, 0x00f0ff, 0.1, 0.3, 0x00f0ff, 2.4);
    ledBlue.position.set(1.38, 0.1, 0.18);
    root.add(ledRed, ledBlue);

    return {
      group: root,
      update: (t) => {
        const mat = ledBlue.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = 0.8 + Math.abs(Math.sin(t * 4.5)) * 2.5;
      }
    };
  }

  // Arduino Nano (Compact blue breadboard PCB)
  const pcb = makeBox(3.9, 0.12, 1.55, 0x0c4a82, 0.22, 0.45);
  root.add(pcb);

  const edge = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(3.92, 0.13, 1.57)),
    new THREE.LineBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.5 })
  );
  root.add(edge);

  // Mini/USB-C Connector
  const usb = makeBox(0.7, 0.3, 0.65, 0xdbeafe, 0.88, 0.2);
  usb.position.set(-1.75, 0.21, 0);
  root.add(usb);

  // Rotated Diamond ATmega328P TQFP-32 SMD Chip
  const smd = makeBox(0.62, 0.12, 0.62, 0x141720, 0.3, 0.45);
  smd.position.set(0.0, 0.12, 0);
  smd.rotation.y = Math.PI / 4;
  root.add(smd);

  // Reset Tactile Button
  const rst = makeBox(0.28, 0.14, 0.28, 0xf8fafc, 0.2, 0.4);
  rst.position.set(0.85, 0.13, 0);
  root.add(rst);

  // ICSP 6-pin Header on right edge
  const icsp = makePinRow(3, 0.2, 0xfbbf24, true);
  icsp.rotation.y = Math.PI / 2;
  icsp.position.set(1.65, 0.06, 0);
  root.add(icsp);

  // Downward Breadboard Male Pins
  const pinsTop = makePinRow(15, 0.22, 0xfbbf24, false);
  pinsTop.position.set(0.05, -0.06, -0.66);
  const pinsBot = makePinRow(15, 0.22, 0xfbbf24, false);
  pinsBot.position.set(0.05, -0.06, 0.66);
  root.add(pinsTop, pinsBot);

  // Status LED
  const led = makeBox(0.11, 0.06, 0.07, 0x10b981, 0.1, 0.3, 0x10b981, 2.2);
  led.position.set(-0.95, 0.09, 0.32);
  root.add(led);

  return {
    group: root,
    update: (t) => {
      const mat = led.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 0.7 + Math.abs(Math.sin(t * 2.5)) * 2.0;
    }
  };
}
