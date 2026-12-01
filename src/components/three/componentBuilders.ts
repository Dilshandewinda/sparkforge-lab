import * as THREE from 'three';
import { ProceduralSceneResult } from './microcontrollerBuilders';

export type ComponentModelId =
  | 'ultrasonic'
  | 'ir'
  | 'ldr'
  | 'dht11'
  | 'servo'
  | 'dcmotor'
  | 'buzzerrgb';

function box(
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

export function buildComponentScene(id: ComponentModelId): ProceduralSceneResult {
  const root = new THREE.Group();

  // 1. HC-SR04 Ultrasonic Sensor + Animated Sound Waves & Movable Virtual Wall
  if (id === 'ultrasonic') {
    const sensorGroup = new THREE.Group();
    sensorGroup.position.z = -1.1;

    const pcb = box(3.2, 1.45, 0.14, 0x0e4da4, 0.2, 0.45);
    sensorGroup.add(pcb);

    const cylGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.85, 28);
    const cylMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.88, roughness: 0.22 });
    const leftEye = new THREE.Mesh(cylGeo, cylMat);
    leftEye.rotation.x = Math.PI / 2;
    leftEye.position.set(-0.92, 0, 0.48);

    const rightEye = leftEye.clone();
    rightEye.position.x = 0.92;
    sensorGroup.add(leftEye, rightEye);

    // Dark inner acoustic mesh discs
    const meshGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.04, 24);
    const meshMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.7 });
    const meshL = new THREE.Mesh(meshGeo, meshMat);
    meshL.rotation.x = Math.PI / 2;
    meshL.position.set(-0.92, 0, 0.91);
    const meshR = meshL.clone();
    meshR.position.x = 0.92;
    sensorGroup.add(meshL, meshR);

    // Crystal & 4 Bottom Pins
    const crystal = box(0.5, 0.22, 0.16, 0xe2e8f0, 0.9, 0.2);
    crystal.position.set(0, 0.42, 0.14);
    sensorGroup.add(crystal);

    for (let i = 0; i < 4; i++) {
      const p = box(0.06, 0.48, 0.06, 0xfbbf24, 0.85, 0.2);
      p.position.set(-0.36 + i * 0.24, -0.95, 0);
      sensorGroup.add(p);
    }

    // Virtual Movable Obstacle Wall
    const wall = box(2.4, 1.5, 0.14, 0x1e293b, 0.3, 0.5, 0x00f0ff, 0.25);
    wall.position.set(0, 0, 1.5);
    root.add(sensorGroup, wall);

    // Animated Trigger (Cyan) & Echo (Amber) Sound Wave Rings
    const trigRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.035, 10, 28),
      new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.85 })
    );
    const echoRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.035, 10, 28),
      new THREE.MeshBasicMaterial({ color: 0xffb800, transparent: true, opacity: 0.85 })
    );
    root.add(trigRing, echoRing);

    return {
      group: root,
      update: (t, sim) => {
        const distCm = Number(sim.distanceCm ?? 25);
        // Map 5..100 cm to Z position 0.35..2.5
        const wallZ = 0.35 + ((Math.min(100, Math.max(5, distCm)) - 5) / 95) * 2.15;
        wall.position.z = wallZ;
        const wallMat = wall.material as THREE.MeshStandardMaterial;
        wallMat.emissive.setHex(distCm < 20 ? 0xff2a5f : 0x00f0ff);
        wallMat.emissiveIntensity = distCm < 20 ? 0.65 : 0.25;

        const phase = (t * 1.4) % 2;
        if (phase < 1) {
          // Outgoing Trigger Wave (Left eye -> Wall)
          trigRing.visible = true;
          echoRing.visible = false;
          trigRing.position.set(-0.85 * (1 - phase), 0, -0.15 + phase * (wallZ + 0.1));
          const s = 0.6 + phase * 1.1;
          trigRing.scale.set(s, s, 1);
        } else {
          // Returning Echo Wave (Wall -> Right eye)
          const p2 = phase - 1;
          trigRing.visible = false;
          echoRing.visible = true;
          echoRing.position.set(0.85 * p2, 0, wallZ - p2 * (wallZ + 0.1));
          const s = 1.5 - p2 * 0.8;
          echoRing.scale.set(s, s, 1);
        }
      }
    };
  }

  // 2. IR Obstacle Avoidance Sensor
  if (id === 'ir') {
    const pcb = box(2.4, 0.14, 1.15, 0x0e4da4, 0.2, 0.45);
    root.add(pcb);

    // Blue Potentiometer
    const pot = box(0.55, 0.36, 0.55, 0x2563eb, 0.15, 0.5);
    pot.position.set(-0.15, 0.25, 0);
    const screw = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.08, 16),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 })
    );
    screw.position.set(-0.15, 0.45, 0);
    root.add(pot, screw);

    // LM393 Comparator IC
    const ic = box(0.45, 0.14, 0.36, 0x111827, 0.3, 0.5);
    ic.position.set(-0.85, 0.14, 0);
    root.add(ic);

    // Clear IR Emitter & Dark IR Receiver LEDs
    const ledGeo = new THREE.CapsuleGeometry(0.14, 0.34, 8, 16);
    const txLed = new THREE.Mesh(
      ledGeo,
      new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.78, roughness: 0.15 })
    );
    txLed.rotation.z = Math.PI / 2;
    txLed.position.set(1.42, 0.12, -0.26);

    const rxLed = new THREE.Mesh(
      ledGeo,
      new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.3, roughness: 0.2 })
    );
    rxLed.rotation.z = Math.PI / 2;
    rxLed.position.set(1.42, 0.12, 0.26);
    root.add(txLed, rxLed);

    // Status LED (Obstacle Indicator)
    const statusLed = box(0.16, 0.1, 0.12, 0x10b981, 0.1, 0.3, 0x10b981, 0.2);
    statusLed.position.set(0.55, 0.12, -0.35);
    root.add(statusLed);

    // Virtual Hand/Object Block + Reflected IR Beam
    const obj = box(0.24, 1.1, 1.3, 0xffb800, 0.3, 0.5, 0xffb800, 0.15);
    obj.position.set(2.55, 0.25, 0);
    const beamTx = box(1.0, 0.04, 0.04, 0xff2a5f, 0, 0.2, 0xff2a5f, 2.5);
    beamTx.position.set(2.0, 0.12, -0.22);
    const beamRx = box(1.0, 0.04, 0.04, 0x00f0ff, 0, 0.2, 0x00f0ff, 2.5);
    beamRx.position.set(2.0, 0.12, 0.22);
    root.add(obj, beamTx, beamRx);

    return {
      group: root,
      update: (t, sim) => {
        const detected = Boolean(sim.obstacleDetected);
        obj.visible = detected;
        beamRx.visible = detected;
        beamTx.scale.x = detected ? 1.0 : 1.7;
        beamTx.position.x = detected ? 2.0 : 2.35;
        const smat = statusLed.material as THREE.MeshStandardMaterial;
        smat.emissive.setHex(detected ? 0xff2a5f : 0x10b981);
        smat.emissiveIntensity = detected ? 2.8 + Math.sin(t * 8) * 0.6 : 0.25;
      }
    };
  }

  // 3. LDR Photoresistor + Dynamic Sun Light Orb
  if (id === 'ldr') {
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 0.26, 32),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 })
    );
    disc.position.y = 0.2;
    root.add(disc);

    // Iconic crimson serpentine photo-conductive track
    for (let i = -3; i <= 3; i++) {
      const strip = box(1.35 - Math.abs(i) * 0.15, 0.05, 0.09, 0xdc2626, 0.2, 0.4);
      strip.position.set(0, 0.35, i * 0.2);
      root.add(strip);
    }

    // Two metallic leads
    const legGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.4, 12);
    const legMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.9, roughness: 0.2 });
    const legL = new THREE.Mesh(legGeo, legMat);
    legL.position.set(-0.35, -0.55, 0);
    const legR = legL.clone();
    legR.position.x = 0.35;
    root.add(legL, legR);

    // Dynamic Virtual Sun Orb
    const sun = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 24, 24),
      new THREE.MeshStandardMaterial({ color: 0xffb800, emissive: 0xffb800, emissiveIntensity: 2.0 })
    );
    sun.position.set(0, 1.9, 0);
    root.add(sun);

    return {
      group: root,
      update: (t, sim) => {
        const lightPct = Number(sim.lightPct ?? 65);
        const norm = lightPct / 100;
        const smat = sun.material as THREE.MeshStandardMaterial;
        smat.emissiveIntensity = 0.2 + norm * 3.0;
        sun.scale.setScalar(0.55 + norm * 0.65);
        sun.position.y = 1.45 + Math.sin(t * 2) * 0.08;
      }
    };
  }

  // 4. DHT11 Temperature & Humidity Sensor
  if (id === 'dht11') {
    const pcb = box(1.7, 2.3, 0.14, 0x1e293b, 0.2, 0.5);
    pcb.position.z = -0.25;
    root.add(pcb);

    // Iconic perforated sky-blue sensor housing
    const body = box(1.35, 1.55, 0.62, 0x0ea5e9, 0.15, 0.4, 0x00f0ff, 0.12);
    body.position.set(0, 0.2, 0.14);
    root.add(body);

    // Front ventilation grid cutouts
    for (let r = -1; r <= 1; r++) {
      for (let c = -1; c <= 1; c++) {
        const hole = box(0.24, 0.24, 0.05, 0x082f49, 0.1, 0.9);
        hole.position.set(c * 0.34, 0.2 + r * 0.36, 0.46);
        root.add(hole);
      }
    }

    // 3 Bottom pins (VCC, DATA, GND)
    for (let i = -1; i <= 1; i++) {
      const pin = box(0.07, 0.55, 0.07, 0xfbbf24, 0.85, 0.2);
      pin.position.set(i * 0.32, -1.35, -0.25);
      root.add(pin);
    }

    return {
      group: root,
      update: (_t, sim) => {
        const tempC = Number(sim.tempC ?? 28);
        const mat = body.material as THREE.MeshStandardMaterial;
        if (tempC >= 35) {
          mat.emissive.setHex(0xff2a5f);
          mat.emissiveIntensity = 0.55;
        } else if (tempC <= 18) {
          mat.emissive.setHex(0x00f0ff);
          mat.emissiveIntensity = 0.45;
        } else {
          mat.emissive.setHex(0x10b981);
          mat.emissiveIntensity = 0.25;
        }
      }
    };
  }

  // 5. SG90 Micro Servo Motor (Real-Time Rotating Horn 0°–180°)
  if (id === 'servo') {
    const casing = box(1.4, 1.85, 0.95, 0x0284c7, 0.2, 0.32);
    root.add(casing);

    // Side Mounting Ears
    const ears = box(2.15, 0.18, 0.95, 0x0284c7, 0.2, 0.35);
    ears.position.y = 0.48;
    root.add(ears);

    // Top Gear Gearbox Dome
    const dome = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.38, 24),
      new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.35 })
    );
    dome.position.set(0.24, 1.08, 0);
    root.add(dome);

    // Rotating Horn Pivot Group
    const hornPivot = new THREE.Group();
    hornPivot.position.set(0.24, 1.34, 0);

    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.18, 20),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
    );
    const arm = box(1.45, 0.12, 0.26, 0xf8fafc, 0.1, 0.35);
    arm.position.x = 0.62;
    const tipMarker = box(0.2, 0.15, 0.28, 0x00f0ff, 0.2, 0.2, 0x00f0ff, 1.8);
    tipMarker.position.x = 1.26;
    hornPivot.add(hub, arm, tipMarker);
    root.add(hornPivot);

    // 3-wire ribbon tail (Brown, Red, Orange)
    const wColors = [0x78350f, 0xef4444, 0xf97316];
    wColors.forEach((c, idx) => {
      const wire = box(0.7, 0.08, 0.08, c, 0.1, 0.6);
      wire.position.set(-1.02, -0.65, -0.14 + idx * 0.14);
      root.add(wire);
    });

    let currentRad = Math.PI / 2;
    return {
      group: root,
      update: (_t, sim) => {
        const deg = Number(sim.servoAngle ?? 90);
        const targetRad = ((deg - 90) * Math.PI) / 180;
        // Smooth physical interpolation
        currentRad += (targetRad - currentRad) * 0.18;
        hornPivot.rotation.y = currentRad;
      }
    };
  }

  // 6. DC Gear Motor + L298N Dual H-Bridge Driver (Real Spinning Wheel!)
  if (id === 'dcmotor') {
    // Red L298N Driver Board on left
    const driver = new THREE.Group();
    driver.position.set(-1.3, 0, 0);
    const pcb = box(1.8, 0.14, 1.8, 0xb91c1c, 0.2, 0.45);
    const heatsink = box(0.85, 0.95, 0.35, 0x111827, 0.85, 0.35);
    heatsink.position.set(0, 0.54, -0.5);
    const terminalL = box(0.32, 0.35, 0.65, 0x2563eb, 0.15, 0.5);
    terminalL.position.set(-0.72, 0.24, 0.1);
    const terminalR = terminalL.clone();
    terminalR.position.x = 0.72;
    driver.add(pcb, heatsink, terminalL, terminalR);
    root.add(driver);

    // Yellow TT DC Gearbox Motor on right
    const gearbox = box(1.55, 0.65, 0.55, 0xfacc15, 0.15, 0.45);
    gearbox.position.set(0.95, 0.25, 0);
    const motorCan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.85, 20),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 })
    );
    motorCan.rotation.z = Math.PI / 2;
    motorCan.position.set(0.05, 0.25, 0);
    root.add(gearbox, motorCan);

    // Spinning Robot Wheel with Tire & Spokes
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(1.45, 0.25, 0.72);
    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 0.42, 28),
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 })
    );
    tire.rotation.x = Math.PI / 2;
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.68, 0.44, 20),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })
    );
    rim.rotation.x = Math.PI / 2;
    const spoke1 = box(1.25, 0.14, 0.48, 0x00f0ff, 0.3, 0.3, 0x00f0ff, 0.8);
    const spoke2 = box(0.14, 1.25, 0.48, 0x00f0ff, 0.3, 0.3, 0x00f0ff, 0.8);
    wheelGroup.add(tire, rim, spoke1, spoke2);
    root.add(wheelGroup);

    return {
      group: root,
      update: (_t, sim) => {
        const dir = String(sim.motorDir ?? 'forward');
        const pwm = Number(sim.motorPwm ?? 180);
        const speed = (pwm / 255) * 0.22;
        if (dir === 'forward') wheelGroup.rotation.z -= speed;
        else if (dir === 'reverse') wheelGroup.rotation.z += speed;
      }
    };
  }

  // 7. Active Buzzer + RGB LED Module
  const base = box(3.2, 0.16, 1.6, 0x111827, 0.25, 0.5);
  root.add(base);

  // Active Buzzer Cylinder
  const buzzer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.62, 0.72, 28),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.2 })
  );
  buzzer.position.set(-0.85, 0.44, 0);
  const soundHole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.04, 16),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.2 })
  );
  soundHole.position.set(-0.85, 0.81, 0);
  root.add(buzzer, soundHole);

  // RGB LED Dome
  const rgbBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.5, 0.22, 24),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4 })
  );
  rgbBase.position.set(0.85, 0.19, 0);
  const rgbDomeMat = new THREE.MeshStandardMaterial({
    color: 0x00f0ff,
    emissive: 0x00f0ff,
    emissiveIntensity: 2.2,
    roughness: 0.18,
    transparent: true,
    opacity: 0.92
  });
  const rgbDome = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 24), rgbDomeMat);
  rgbDome.position.set(0.85, 0.56, 0);
  const rgbGlow = new THREE.PointLight(0x00f0ff, 2.2, 5);
  rgbGlow.position.set(0.85, 0.8, 0.4);
  root.add(rgbBase, rgbDome, rgbGlow);

  return {
    group: root,
    update: (t, sim) => {
      const hex = String(sim.rgbHex ?? '#00F0FF');
      rgbDomeMat.color.set(hex);
      rgbDomeMat.emissive.set(hex);
      rgbGlow.color.set(hex);
      const buzzing = Boolean(sim.buzzerPulse);
      buzzer.scale.setScalar(buzzing ? 1 + Math.sin(t * 40) * 0.04 : 1);
    }
  };
}
