import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Check,
  Play,
  Cpu,
  Code2,
  Blocks,
  Wrench,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Square,
  Shield,
  Sparkles,
  Box,
  GitBranch,
  Tag,
  Activity,
  X,
  Crosshair
} from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import { MISSIONS, MissionData, WireRow } from '../../data/missions';
import { UI_TEXT } from '../../data/translations';
import { BoardType, EnvType } from '../../types';
import { soundEngine } from '../../utils/soundEngine';
import { ThreeViewport } from '../three/ThreeViewport';
import { buildMissionCircuitScene } from '../three/circuitBuilder';

const WIRE_COLOR_HEX: Record<WireRow['wireColor'], string> = {
  red: '#EF4444',
  black: '#64748B',
  cyan: '#00F0FF',
  amber: '#FFB800',
  green: '#10B981',
  purple: '#A855F7'
};

const BLOCK_COLORS: Record<string, string> = {
  hat: '#FFB800',
  control: '#F97316',
  pin: '#00F0FF',
  sensor: '#10B981',
  actuator: '#A855F7'
};

const MissionMiniPreview: React.FC<{ missionId: string; lang: 'en' | 'si' }> = ({ missionId, lang }) => {
  const [tick, setTick] = useState(0);
  // Mission 03 & 04 states
  const [simDist, setSimDist] = useState(30);
  const [carNear, setCarNear] = useState(false);

  // Mission 06: Bluetooth D-Pad Rover state
  const [btCmd, setBtCmd] = useState<'F' | 'B' | 'L' | 'R' | 'S'>('S');
  const [roverPos, setRoverPos] = useState({ x: 110, y: 55, deg: 0 });

  // Mission 07: 180° Sonar Radar state
  const [radarAngle, setRadarAngle] = useState(30);
  const [radarDir, setRadarDir] = useState(1);
  const [targetBlip, setTargetBlip] = useState({ angle: 115, dist: 22 });

  // Mission 09: 3-DOF Robotic Arm state
  const [armBase, setArmBase] = useState(90);
  const [armShoulder, setArmShoulder] = useState(55);
  const [armGrip, setArmGrip] = useState(40);

  // Mission 10: IoT Auto-Track Turret state
  const [autoMode, setAutoMode] = useState(true);
  const [manualAngle, setManualAngle] = useState(90);
  const [targetAngle10, setTargetAngle10] = useState(118);
  const [targetDist10, setTargetDist10] = useState(19);

  // Base 900ms cadence for M01, M02, M05, M08
  useEffect(() => {
    const iv = setInterval(() => {
      if (!document.hidden) setTick((t) => t + 1);
    }, 850);
    return () => clearInterval(iv);
  }, []);

  // Fast 65ms cadence for M07 Radar Sweep & M10 Auto-Track
  useEffect(() => {
    if (missionId !== 'mission-07' && missionId !== 'mission-10') return;
    const iv = setInterval(() => {
      if (document.hidden) return;
      setRadarAngle((prev) => {
        const next = prev + radarDir * 5;
        if (next >= 165) {
          setRadarDir(-1);
          return 165;
        }
        if (next <= 15) {
          setRadarDir(1);
          return 15;
        }
        return next;
      });
    }, 70);
    return () => clearInterval(iv);
  }, [missionId, radarDir]);

  // --- MISSION 01: BLINK ---
  if (missionId === 'mission-01') {
    const on = tick % 2 === 0;
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-4">
        <div
          className="h-16 w-16 rounded-full border-2 transition-all duration-300"
          style={{
            backgroundColor: on ? '#00F0FF' : '#0F172A',
            borderColor: '#00F0FF',
            boxShadow: on ? '0 0 32px #00F0FF' : 'none'
          }}
        />
        <span className="font-orbitron text-xs text-energon">{on ? 'DIGITAL PIN: HIGH (ON)' : 'DIGITAL PIN: LOW (OFF)'}</span>
      </div>
    );
  }

  // --- MISSION 02: TRAFFIC LIGHT ---
  if (missionId === 'mission-02') {
    const phase = tick % 3;
    return (
      <div className="flex flex-col items-center gap-3 py-3">
        <div className="flex gap-3 rounded-2xl border border-slate-700 bg-[#070B14] px-5 py-3">
          <div className="h-10 w-10 rounded-full transition-all" style={{ backgroundColor: phase === 0 ? '#FF2A5F' : '#27131A', boxShadow: phase === 0 ? '0 0 22px #FF2A5F' : 'none' }} />
          <div className="h-10 w-10 rounded-full transition-all" style={{ backgroundColor: phase === 1 ? '#FFB800' : '#261E0D', boxShadow: phase === 1 ? '0 0 22px #FFB800' : 'none' }} />
          <div className="h-10 w-10 rounded-full transition-all" style={{ backgroundColor: phase === 2 ? '#10B981' : '#0E241C', boxShadow: phase === 2 ? '0 0 22px #10B981' : 'none' }} />
        </div>
        <span className="font-orbitron text-xs text-slate-300">
          {phase === 0 ? 'STATE 1: RED (STOP)' : phase === 1 ? 'STATE 2: YELLOW (READY)' : 'STATE 3: GREEN (GO)'}
        </span>
      </div>
    );
  }

  // --- MISSION 03: ULTRASONIC ALARM ---
  if (missionId === 'mission-03') {
    const alarm = simDist < 20;
    return (
      <div className="space-y-3 py-2">
        <div className="flex justify-between text-xs font-bold">
          <span>{lang === 'en' ? 'Intruder Distance' : 'බාධකයට දුර'}</span>
          <span className={alarm ? 'text-crimson font-orbitron' : 'text-energon font-orbitron'}>{simDist} cm</span>
        </div>
        <input
          type="range"
          min={5}
          max={60}
          value={simDist}
          onChange={(e) => {
            const v = Number(e.target.value);
            setSimDist(v);
            if (v < 20) soundEngine.playBuzzerTone(1650, 0.08);
          }}
          className="w-full accent-[#FF2A5F]"
        />
        <div
          className={`rounded-lg border p-2.5 text-center font-orbitron text-xs font-bold ${
            alarm ? 'border-crimson bg-crimson/20 text-crimson animate-pulse' : 'border-matrixGreen/40 bg-matrixGreen/10 text-matrixGreen'
          }`}
        >
          {alarm ? '🚨 INTRUDER < 20cm — BUZZER & LED ALARM ON!' : '✅ PERIMETER SECURE'}
        </div>
      </div>
    );
  }

  // --- MISSION 04: AUTO-DEFENSE GATE ---
  if (missionId === 'mission-04') {
    return (
      <div className="space-y-3 py-2 flex flex-col items-center">
        <svg viewBox="0 0 220 90" className="w-full max-w-[220px]">
          <rect x="20" y="55" width="32" height="30" rx="4" fill="#1E293B" stroke="#00F0FF" strokeWidth="2" />
          <g transform={`rotate(${carNear ? -85 : 0}, 36, 62)`} style={{ transition: 'transform 0.45s ease' }}>
            <rect x="36" y="57" width="130" height="9" rx="4" fill="#FFB800" />
          </g>
          <text x="145" y="82" fill="#94A3B8" fontSize="10">
            {carNear ? 'SERVO: 90° OPEN' : 'SERVO: 0° CLOSED'}
          </text>
        </svg>
        <button
          onClick={() => {
            soundEngine.playServoTransition();
            setCarNear(!carNear);
          }}
          className="rounded-lg border border-energon bg-energon/15 px-3.5 py-1.5 text-xs font-orbitron font-bold text-energon"
        >
          {carNear
            ? lang === 'en'
              ? 'VEHICLE PASSED → CLOSE GATE'
              : 'වාහනය ගියා → ගේට්ටුව වහන්න'
            : lang === 'en'
            ? 'SIMULATE VEHICLE AT IR SENSOR'
            : 'වාහනයක් පැමිණීම පරීක්ෂා කරන්න'}
        </button>
      </div>
    );
  }

  // --- MISSION 05: AUTONOMOUS CYBER-ROVER ---
  if (missionId === 'mission-05') {
    const step = tick % 6;
    const avoiding = step === 3 || step === 4;
    return (
      <div className="space-y-2 py-2">
        <div className="relative h-24 w-full rounded-xl border border-energon/30 bg-[#070B14] overflow-hidden flex items-center px-4">
          <div
            className="flex items-center justify-center rounded-lg border-2 border-energon bg-energon/20 px-3 py-2 font-orbitron text-[10px] font-bold text-energon transition-all duration-500"
            style={{
              transform: avoiding ? 'translateX(120px) rotate(38deg)' : `translateX(${step * 34}px)`
            }}
          >
            ROVER →
          </div>
          <div className="absolute right-4 top-3 bottom-3 w-4 rounded bg-crimson/80 border border-crimson" />
        </div>
        <div className="text-center font-orbitron text-xs text-spark">
          {avoiding ? 'WALL < 22cm → STOP → BACK → TURN RIGHT!' : 'ROAD CLEAR → CRUISING FORWARD'}
        </div>
      </div>
    );
  }

  // --- MISSION 06: INTERACTIVE BLUETOOTH D-PAD ROVER ---
  if (missionId === 'mission-06') {
    const driveBt = (c: 'F' | 'B' | 'L' | 'R' | 'S') => {
      soundEngine.playClick();
      setBtCmd(c);
      setRoverPos((p) => {
        if (c === 'F') return { ...p, y: Math.max(18, p.y - 14), deg: 0 };
        if (c === 'B') return { ...p, y: Math.min(92, p.y + 14), deg: 180 };
        if (c === 'L') return { ...p, x: Math.max(24, p.x - 18), deg: -90 };
        if (c === 'R') return { ...p, x: Math.min(196, p.x + 18), deg: 90 };
        return p;
      });
    };

    return (
      <div className="space-y-3">
        <div className="grid grid-cols-12 gap-3 items-center">
          {/* Mini Drive Arena */}
          <svg viewBox="0 0 220 110" className="col-span-7 w-full rounded-xl border border-energon/30 bg-[#050811]">
            <g transform={`translate(${roverPos.x}, ${roverPos.y}) rotate(${roverPos.deg})`} style={{ transition: 'transform 0.2s ease' }}>
              <rect x="-14" y="-16" width="28" height="32" rx="5" fill="#0F2A3A" stroke="#00F0FF" strokeWidth="2" />
              <polygon points="0,-13 -5,-4 5,-4" fill="#FFB800" />
            </g>
          </svg>
          {/* Virtual Phone D-Pad */}
          <div className="col-span-5 grid grid-cols-3 gap-1">
            <div />
            <button onClick={() => driveBt('F')} className="flex justify-center rounded bg-slateArmor border border-energon/40 p-2 hover:bg-energon/20 text-energon">
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
            <div />
            <button onClick={() => driveBt('L')} className="flex justify-center rounded bg-slateArmor border border-energon/40 p-2 hover:bg-energon/20 text-energon">
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
            <button onClick={() => driveBt('S')} className="flex justify-center rounded bg-crimson/20 border border-crimson/50 p-2 text-crimson">
              <Square className="h-3.5 w-3.5" />
            </button>
            <button onClick={() => driveBt('R')} className="flex justify-center rounded bg-slateArmor border border-energon/40 p-2 hover:bg-energon/20 text-energon">
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <div />
            <button onClick={() => driveBt('B')} className="flex justify-center rounded bg-slateArmor border border-energon/40 p-2 hover:bg-energon/20 text-energon">
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
            <div />
          </div>
        </div>
        <div className="text-center font-mono text-[11px] text-spark">
          BT Serial TX Byte: <span className="rounded bg-spark/20 px-1.5 py-0.5 font-bold">'{btCmd}'</span>
        </div>
      </div>
    );
  }

  // --- MISSION 07: LIVE 180° SONAR RADAR SWEEP ---
  if (missionId === 'mission-07') {
    const rad = (radarAngle * Math.PI) / 180;
    const beamX = 140 - Math.cos(rad) * 110;
    const beamY = 128 - Math.sin(rad) * 110;

    const tRad = (targetBlip.angle * Math.PI) / 180;
    const tRadius = Math.min(104, (targetBlip.dist / 40) * 105);
    const tx = 140 - Math.cos(tRad) * tRadius;
    const ty = 128 - Math.sin(tRad) * tRadius;
    const hit = Math.abs(radarAngle - targetBlip.angle) < 14;

    return (
      <div className="space-y-2">
        <svg viewBox="0 0 280 140" className="w-full rounded-xl border border-matrixGreen/40 bg-[#040B09]">
          {/* Radar Concentric Arcs */}
          {[36, 72, 108].map((r) => (
            <path key={r} d={`M ${140 - r},128 A ${r},${r} 0 0,1 ${140 + r},128`} fill="none" stroke="#10B981" strokeOpacity="0.28" strokeWidth="1.2" />
          ))}
          <line x1="25" y1="128" x2="255" y2="128" stroke="#10B981" strokeOpacity="0.4" />
          {/* Sweeping Sonar Beam */}
          <line x1="140" y1="128" x2={beamX} y2={beamY} stroke="#00F0FF" strokeWidth="2.5" />
          {/* Target Blip */}
          <circle cx={tx} cy={ty} r={hit ? 7 : 4.5} fill={hit ? '#FF2A5F' : '#FFB800'} />
          <circle cx="140" cy="128" r="5" fill="#10B981" />
        </svg>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
          <span className="text-energon">Sweep: {radarAngle}°</span>
          <span className={hit ? 'text-crimson font-bold' : 'text-spark'}>
            {hit ? `🚨 LOCK: ${targetBlip.angle}°, ${targetBlip.dist}cm` : `Target @ ${targetBlip.angle}°, ${targetBlip.dist}cm`}
          </span>
          <button
            onClick={() => {
              soundEngine.playClick();
              setTargetBlip({ angle: 35 + Math.floor(Math.random() * 110), dist: 10 + Math.floor(Math.random() * 24) });
            }}
            className="rounded border border-matrixGreen/40 bg-matrixGreen/15 px-2 py-0.5 text-matrixGreen hover:bg-matrixGreen/25"
          >
            {lang === 'en' ? 'Move Target' : 'ඉලක්කය මාරු කරන්න'}
          </button>
        </div>
      </div>
    );
  }

  // --- MISSION 08: AUTONOMOUS LINE-TRACKER ---
  if (missionId === 'mission-08') {
    const phases = [
      { x: 55, y: 78, rot: -15, L: 0, R: 0, msg: 'L=0 R=0 → STRAIGHT' },
      { x: 115, y: 52, rot: -32, L: 1, R: 0, msg: 'L=1 R=0 → STEER LEFT' },
      { x: 175, y: 42, rot: 12, L: 0, R: 1, msg: 'L=0 R=1 → STEER RIGHT' },
      { x: 235, y: 68, rot: 25, L: 0, R: 0, msg: 'L=0 R=0 → STRAIGHT' }
    ];
    const st = phases[tick % phases.length];
    return (
      <div className="space-y-2">
        <svg viewBox="0 0 280 110" className="w-full rounded-xl border border-slate-700 bg-slate-100">
          {/* Black Tape S-Curve Track */}
          <path d="M 20,88 Q 110,20 185,46 T 265,75" fill="none" stroke="#0F172A" strokeWidth="14" strokeLinecap="round" />
          {/* Line-Follower Bot */}
          <g transform={`translate(${st.x}, ${st.y}) rotate(${st.rot})`} style={{ transition: 'transform 0.55s ease' }}>
            <rect x="-15" y="-11" width="30" height="22" rx="4" fill="#0F172A" stroke="#00F0FF" strokeWidth="2" />
            <circle cx="10" cy="-6" r="3" fill={st.L ? '#FF2A5F' : '#10B981'} />
            <circle cx="10" cy="6" r="3" fill={st.R ? '#FF2A5F' : '#10B981'} />
          </g>
        </svg>
        <div className="flex justify-between text-[11px] font-mono">
          <span className={st.L ? 'text-crimson font-bold' : 'text-matrixGreen'}>IR-L: {st.L}</span>
          <span className="text-energon font-bold">{st.msg}</span>
          <span className={st.R ? 'text-crimson font-bold' : 'text-matrixGreen'}>IR-R: {st.R}</span>
        </div>
      </div>
    );
  }

  // --- MISSION 09: INTERACTIVE 3-DOF ROBOTIC ARM ---
  if (missionId === 'mission-09') {
    const shRad = ((180 - armShoulder) * Math.PI) / 180;
    const baseOffsetX = (armBase - 90) * 0.45;
    const j1x = 110 + baseOffsetX;
    const j1y = 104;
    const j2x = j1x + Math.cos(shRad) * 56;
    const j2y = j1y - Math.sin(shRad) * 56;
    const clawSpread = 5 + (110 - armGrip) * 0.18;
    const grabbed = armGrip > 85 && armShoulder < 65;

    return (
      <div className="space-y-2.5">
        <svg viewBox="0 0 260 125" className="w-full rounded-xl border border-energon/30 bg-[#050912]">
          {/* Base Turntable */}
          <rect x={j1x - 24} y="104" width="48" height="14" rx="4" fill="#1E293B" stroke="#00F0FF" strokeWidth="1.5" />
          {/* Shoulder Arm Boom */}
          <line x1={j1x} y1={j1y} x2={j2x} y2={j2y} stroke="#FFB800" strokeWidth="7" strokeLinecap="round" />
          {/* Forearm Link */}
          <line x1={j2x} y1={j2y} x2={j2x + 42} y2={j2y + 18} stroke="#00F0FF" strokeWidth="5.5" strokeLinecap="round" />
          {/* Articulated Joints */}
          <circle cx={j1x} cy={j1y} r="6" fill="#00F0FF" />
          <circle cx={j2x} cy={j2y} r="5" fill="#FFB800" />
          {/* Gripper Claws */}
          <line x1={j2x + 42} y1={j2y + 18} x2={j2x + 56} y2={j2y + 18 - clawSpread} stroke="#FF2A5F" strokeWidth="3" />
          <line x1={j2x + 42} y1={j2y + 18} x2={j2x + 56} y2={j2y + 18 + clawSpread} stroke="#FF2A5F" strokeWidth="3" />
          {/* Glowing Energon Cube */}
          <rect
            x={grabbed ? j2x + 46 : 204}
            y={grabbed ? j2y + 11 : 102}
            width="14"
            height="14"
            rx="2"
            fill="#10B981"
            stroke="#FFFFFF"
            strokeWidth="1"
          />
        </svg>
        <div className="grid grid-cols-3 gap-2 text-[10px] font-mono">
          <div>
            <div className="text-energon">Base: {armBase}°</div>
            <input type="range" min={20} max={160} value={armBase} onChange={(e) => setArmBase(Number(e.target.value))} className="w-full accent-[#00F0FF]" />
          </div>
          <div>
            <div className="text-spark">Lift: {armShoulder}°</div>
            <input type="range" min={25} max={145} value={armShoulder} onChange={(e) => setArmShoulder(Number(e.target.value))} className="w-full accent-[#FFB800]" />
          </div>
          <div>
            <div className="text-crimson">Grip: {armGrip}°</div>
            <input type="range" min={35} max={110} value={armGrip} onChange={(e) => setArmGrip(Number(e.target.value))} className="w-full accent-[#FF2A5F]" />
          </div>
        </div>
      </div>
    );
  }

  // --- MISSION 10 (MASTER BOSS): IOT AUTO-TRACKING TURRET & JSON TELEMETRY ---
  const locked = targetDist10 < 25 && (autoMode || Math.abs(manualAngle - targetAngle10) < 12);
  const turretAngle = autoMode ? (locked ? targetAngle10 : radarAngle) : manualAngle;
  const trRad = (turretAngle * Math.PI) / 180;
  const muzzleX = 130 - Math.cos(trRad) * 44;
  const muzzleY = 98 - Math.sin(trRad) * 44;
  const t10Rad = (targetAngle10 * Math.PI) / 180;
  const t10x = 130 - Math.cos(t10Rad) * 78;
  const t10y = 98 - Math.sin(t10Rad) * 78;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <button
          onClick={() => {
            soundEngine.playClick();
            setAutoMode(!autoMode);
          }}
          className={`rounded-lg border px-2.5 py-1 font-orbitron font-bold ${
            autoMode ? 'border-energon bg-energon/20 text-energon' : 'border-spark bg-spark/20 text-spark'
          }`}
        >
          {autoMode ? 'MODE: AUTO-TRACK' : 'MODE: MANUAL OVERRIDE'}
        </button>
        <span className={`font-orbitron font-bold ${locked ? 'text-crimson animate-pulse' : 'text-matrixGreen'}`}>
          {locked ? '🎯 TARGET LOCKED' : 'SCANNING...'}
        </span>
      </div>

      <svg viewBox="0 0 260 112" className="w-full rounded-xl border border-energon/30 bg-[#050811]">
        {/* Lock-on LED Beam */}
        {locked && <line x1={muzzleX} y1={muzzleY} x2={t10x} y2={t10y} stroke="#FF2A5F" strokeWidth="2.5" strokeDasharray="4 3" />}
        {/* Turret Barrel & Dome */}
        <line x1="130" y1="98" x2={muzzleX} y2={muzzleY} stroke="#00F0FF" strokeWidth="6" strokeLinecap="round" />
        <circle cx="130" cy="98" r="14" fill="#111827" stroke="#FFB800" strokeWidth="2" />
        {/* Target Drone */}
        <circle cx={t10x} cy={t10y} r="7" fill={locked ? '#FF2A5F' : '#10B981'} />
      </svg>

      {!autoMode ? (
        <input type="range" min={20} max={160} value={manualAngle} onChange={(e) => setManualAngle(Number(e.target.value))} className="w-full accent-[#FFB800]" />
      ) : (
        <div className="flex gap-2 items-center text-[10px] font-mono">
          <span className="text-slate-400">Target Dist:</span>
          <input type="range" min={10} max={40} value={targetDist10} onChange={(e) => setTargetDist10(Number(e.target.value))} className="flex-1 accent-[#FF2A5F]" />
          <span className="text-energon">{targetDist10}cm</span>
        </div>
      )}

      <div className="rounded bg-[#04070E] border border-slate-800 px-2.5 py-1.5 font-mono text-[10px] text-matrixGreen overflow-x-auto">
        {`GET /telemetry → {"mode":"${autoMode ? 'AUTO' : 'MANUAL'}","angle":${turretAngle},"dist_cm":${targetDist10},"lock":${locked}}`}
      </div>
    </div>
  );
};

export const MissionHangarTab: React.FC = () => {
  const { lang, mode, progress, awardMission } = useAcademy();
  const [tierFilter, setTierFilter] = useState<'all' | 'cadet' | 'engineer'>(mode === 'engineer' ? 'engineer' : 'cadet');
  const [selectedId, setSelectedId] = useState<string>(mode === 'engineer' ? 'mission-06' : 'mission-01');
  const [board, setBoard] = useState<BoardType>('uno');
  const [env, setEnv] = useState<EnvType>('arduino');
  const [copied, setCopied] = useState<boolean>(false);

  // Interactive 3D Circuit Viewer Controls
  const [circuitView, setCircuitView] = useState<'3d' | '2d'>('3d');
  const [showPinLabels, setShowPinLabels] = useState<boolean>(true);
  const [animateFlow, setAnimateFlow] = useState<boolean>(true);
  const [hoveredWireIndex, setHoveredWireIndex] = useState<number | null>(null);
  const [lockedWireIndex, setLockedWireIndex] = useState<number | null>(null);

  // Sync default filter when user switches global Cadet <-> Engineer mode
  useEffect(() => {
    if (mode === 'engineer') {
      setTierFilter('engineer');
      setSelectedId((prev) => (prev <= 'mission-05' ? 'mission-06' : prev));
    } else {
      setTierFilter('cadet');
      setSelectedId((prev) => (prev > 'mission-05' ? 'mission-01' : prev));
    }
  }, [mode]);

  const filteredMissions = MISSIONS.filter((m) => (tierFilter === 'all' ? true : m.tier === tierFilter));
  const mission: MissionData = MISSIONS.find((m) => m.id === selectedId) ?? filteredMissions[0] ?? MISSIONS[0];
  const isCompleted = progress.completedMissions.includes(mission.id);
  const wiring = mission.wiring[board];
  const codeText = mission.code[board];
  const blocks = mission.pictoBlocks[board];

  // Clear isolated wire trace whenever Mission or Board switches
  useEffect(() => {
    setHoveredWireIndex(null);
    setLockedWireIndex(null);
  }, [mission.id, board]);

  const highlightedWireIndex = hoveredWireIndex ?? lockedWireIndex;

  const buildCircuit = useCallback(
    () => buildMissionCircuitScene(mission.id, board),
    [mission.id, board]
  );

  const circuitSimState = useMemo(
    () => ({
      showPinLabels,
      animateFlow,
      highlightedWireIndex
    }),
    [showPinLabels, animateFlow, highlightedWireIndex]
  );

  const hasVoltageDivider =
    (board === 'esp32' && ['mission-03', 'mission-05', 'mission-07', 'mission-10'].includes(mission.id)) ||
    (board === 'uno' && mission.id === 'mission-06');

  const hasBuiltInWireless =
    board === 'esp32' && (mission.id === 'mission-06' || mission.id === 'mission-10');

  const cv = UI_TEXT.circuitViewer;

  const handleCopy = () => {
    navigator.clipboard?.writeText(codeText).catch(() => {});
    soundEngine.playClick();
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="space-y-6">
      {/* Tier Filter Bar (Cadet 01-05 vs Engineer Pro 06-10 vs All 10) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              soundEngine.playClick();
              setTierFilter('cadet');
              setSelectedId('mission-01');
            }}
            className={`chamfer-btn flex items-center gap-1.5 px-4 py-2 text-xs font-rajdhani font-bold uppercase tracking-wider transition ${
              tierFilter === 'cadet'
                ? 'bg-energon text-gunmetal shadow-energon'
                : 'border border-energon/30 bg-slateArmor/80 text-slate-300 hover:border-energon'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {lang === 'en' ? 'CADET TIER (01–05)' : 'CADET ව්‍යාපෘති (01–05)'}
          </button>
          <button
            onClick={() => {
              soundEngine.playClick();
              setTierFilter('engineer');
              setSelectedId('mission-06');
            }}
            className={`chamfer-btn flex items-center gap-1.5 px-4 py-2 text-xs font-rajdhani font-bold uppercase tracking-wider transition ${
              tierFilter === 'engineer'
                ? 'bg-spark text-gunmetal shadow-spark'
                : 'border border-spark/35 bg-slateArmor/80 text-amber-200 hover:border-spark'
            }`}
          >
            <Shield className="h-3.5 w-3.5" />
            {lang === 'en' ? 'ENGINEER PRO TIER (06–10)' : 'ENGINEER PRO ව්‍යාපෘති (06–10)'}
          </button>
          <button
            onClick={() => {
              soundEngine.playClick();
              setTierFilter('all');
            }}
            className={`chamfer-btn px-4 py-2 text-xs font-rajdhani font-bold uppercase tracking-wider transition ${
              tierFilter === 'all'
                ? 'bg-slate-200 text-gunmetal'
                : 'border border-slate-700 bg-slateArmor/80 text-slate-400 hover:text-white'
            }`}
          >
            {lang === 'en' ? 'ALL MISSIONS (10)' : 'සියල්ලම (10)'}
          </button>
        </div>

        <span className="text-xs font-mono text-slate-400">
          Completed: <strong className="text-matrixGreen">{progress.completedMissions.length} / {MISSIONS.length}</strong>
        </span>
      </div>

      {/* Mission Cards Selector Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        {filteredMissions.map((m) => {
          const active = m.id === mission.id;
          const done = progress.completedMissions.includes(m.id);
          const isPro = m.tier === 'engineer';
          return (
            <button
              key={m.id}
              onClick={() => {
                soundEngine.playServoTransition();
                setSelectedId(m.id);
              }}
              className={`rounded-xl border p-3 text-left transition ${
                active
                  ? isPro
                    ? 'border-spark bg-spark/15 shadow-spark'
                    : 'border-energon bg-energon/15 shadow-energon'
                  : 'border-slate-700/80 bg-slateArmor/70 hover:border-energon/50'
              }`}
            >
              <div className="flex items-center justify-between text-[10px] font-orbitron font-bold">
                <span className={m.level === 5 || m.level === 10 ? 'text-crimson' : isPro ? 'text-spark' : 'text-energon'}>
                  {m.codeName}
                </span>
                {done && <CheckCircle2 className="h-3.5 w-3.5 text-matrixGreen" />}
              </div>
              <div className="mt-1 text-xs font-bold text-white line-clamp-2">{m.title[lang]}</div>
            </button>
          );
        })}
      </div>

      {/* Mission Command Header + Board & Environment Toggles */}
      <div className={`rounded-2xl p-5 md:p-6 space-y-5 ${mission.tier === 'engineer' ? 'cyber-panel-amber' : 'cyber-panel'}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <span
              className={`rounded px-2.5 py-0.5 font-orbitron text-[11px] font-bold ${
                mission.tier === 'engineer' ? 'bg-spark/25 text-spark' : 'bg-energon/20 text-energon'
              }`}
            >
              LEVEL {mission.level} • {mission.codeName}
            </span>
            <h2 className="mt-2 font-hud text-xl font-extrabold text-white">{mission.title[lang]}</h2>
            <p className="mt-1 text-sm text-slate-300">{mission.briefing[lang]}</p>
          </div>

          {/* Dynamic Board & Environment Toggles */}
          <div className="flex flex-wrap gap-2">
            <div className="flex rounded-xl border border-energon/30 bg-[#070B14] p-1 text-xs font-orbitron font-bold">
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setBoard('uno');
                }}
                className={`flex items-center gap-1 rounded-lg px-3 py-1.5 transition ${
                  board === 'uno' ? 'bg-energon text-gunmetal' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Cpu className="h-3.5 w-3.5" /> Arduino Uno
              </button>
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setBoard('esp32');
                }}
                className={`flex items-center gap-1 rounded-lg px-3 py-1.5 transition ${
                  board === 'esp32' ? 'bg-spark text-gunmetal' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Cpu className="h-3.5 w-3.5" /> ESP32
              </button>
            </div>

            <div className="flex rounded-xl border border-energon/30 bg-[#070B14] p-1 text-xs font-rajdhani font-bold uppercase">
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setEnv('pictoblox');
                }}
                className={`flex items-center gap-1 rounded-lg px-3 py-1.5 transition ${
                  env === 'pictoblox' ? 'bg-purple-500 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Blocks className="h-3.5 w-3.5" /> PictoBlox
              </button>
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setEnv('arduino');
                }}
                className={`flex items-center gap-1 rounded-lg px-3 py-1.5 transition ${
                  env === 'arduino' ? 'bg-energon text-gunmetal' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Code2 className="h-3.5 w-3.5" /> Arduino IDE
              </button>
            </div>
          </div>
        </div>

        {/* Dynamic Electrical Safety Alert for Selected Board */}
        <div className="rounded-xl border border-crimson/45 bg-crimson/10 p-3.5 text-xs text-rose-100 flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 text-crimson shrink-0 mt-0.5" />
          <div>
            <strong className="font-orbitron text-crimson mr-1.5">
              {board === 'uno' ? 'ARDUINO UNO SAFETY:' : 'ESP32 3.3V SAFETY:'}
            </strong>
            {mission.safetyAlert[board][lang]}
          </div>
        </div>

        {/* Interactive 3D Circuit Workbench + Synced Pin-to-Pin Wiring Matrix */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 7 Cols: 3D Interactive Circuit Viewer / 2D Quick Schematic */}
          <div className="lg:col-span-7 rounded-xl border border-energon/35 bg-[#070B14]/95 p-4 space-y-3">
            {/* Header Row: Title + 3D/2D View Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-rajdhani text-xs font-bold uppercase tracking-widest text-energon">
                  {cv.title[lang]} ({board.toUpperCase()})
                </span>
                {hasVoltageDivider && (
                  <span className="rounded border border-matrixGreen/45 bg-matrixGreen/15 px-2 py-0.5 text-[10px] font-mono font-bold text-matrixGreen">
                    {cv.dividerActive[lang]}
                  </span>
                )}
                {hasBuiltInWireless && (
                  <span className="rounded border border-purple-400/45 bg-purple-500/15 px-2 py-0.5 text-[10px] font-mono font-bold text-purple-300">
                    {cv.internalWireless[lang]}
                  </span>
                )}
              </div>

              {/* View Mode Switcher: 3D Interactive Circuit vs 2D Quick Schematic */}
              <div className="flex rounded-lg border border-slate-700/80 bg-[#050811] p-0.5 text-[11px] font-rajdhani font-bold uppercase">
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setCircuitView('3d');
                  }}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 transition ${
                    circuitView === '3d'
                      ? 'bg-energon text-gunmetal'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Box className="h-3.5 w-3.5" />
                  {cv.view3D[lang]}
                </button>
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setCircuitView('2d');
                  }}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 transition ${
                    circuitView === '2d'
                      ? 'bg-spark text-gunmetal'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <GitBranch className="h-3.5 w-3.5" />
                  {cv.view2D[lang]}
                </button>
              </div>
            </div>

            {/* 3D Controls Toolbar + Active Wire Trace Banner */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#050811]/90 px-2.5 py-2">
              {circuitView === '3d' ? (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => {
                      soundEngine.playClick();
                      setShowPinLabels((prev) => !prev);
                    }}
                    className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-rajdhani font-bold uppercase tracking-wide transition ${
                      showPinLabels
                        ? 'border-energon/60 bg-energon/15 text-energon'
                        : 'border-slate-700 bg-slateArmor/70 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Tag className="h-3.5 w-3.5" />
                    {showPinLabels ? cv.pinLabelsOn[lang] : cv.pinLabelsOff[lang]}
                  </button>

                  <button
                    onClick={() => {
                      soundEngine.playClick();
                      setAnimateFlow((prev) => !prev);
                    }}
                    className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-rajdhani font-bold uppercase tracking-wide transition ${
                      animateFlow
                        ? 'border-spark/60 bg-spark/15 text-spark'
                        : 'border-slate-700 bg-slateArmor/70 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Activity className="h-3.5 w-3.5" />
                    {animateFlow ? cv.dataFlowOn[lang] : cv.dataFlowOff[lang]}
                  </button>
                </div>
              ) : (
                <span className="text-[11px] font-mono text-slate-400">
                  {lang === 'en' ? `Lightweight 2D Pinout Diagram (${board.toUpperCase()})` : `2D සැහැල්ලු පරිපථ සටහන (${board.toUpperCase()})`}
                </span>
              )}

              {/* Active Tracing Wire Indicator */}
              {highlightedWireIndex !== null && wiring[highlightedWireIndex] && (
                <div className="flex items-center gap-2 rounded-md border border-spark/60 bg-spark/15 px-2.5 py-1 text-[11px] font-mono font-bold text-spark">
                  <Crosshair className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {cv.tracingWire[lang]} #{highlightedWireIndex + 1}: {wiring[highlightedWireIndex].boardPin} →{' '}
                    {wiring[highlightedWireIndex].componentPin}
                  </span>
                  {lockedWireIndex !== null && (
                    <button
                      onClick={() => {
                        soundEngine.playClick();
                        setLockedWireIndex(null);
                        setHoveredWireIndex(null);
                      }}
                      className="ml-1 inline-flex items-center gap-0.5 rounded bg-gunmetal/80 px-1.5 py-0.5 text-[10px] text-slate-200 hover:text-white"
                    >
                      <X className="h-3 w-3" /> {cv.clearTrace[lang]}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Viewport Area: 3D ThreeViewport OR 2D Quick SVG Fallback */}
            {circuitView === '3d' ? (
              <ThreeViewport
                sceneKey={`circuit-${mission.id}-${board}`}
                buildScene={buildCircuit}
                simState={circuitSimState}
                lang={lang}
                heightClass="h-[360px] md:h-[420px]"
                cameraPosition={[0.1, 4.45, 6.25]}
                cameraTarget={[0.05, 0.15, 0.1]}
                minDistance={2.8}
                maxDistance={13.5}
                disableFloat={true}
                gridY={-0.14}
                hintText={cv.viewportHint[lang]}
              />
            ) : (
              (() => {
                const rowStep = 24;
                const svgH = Math.max(200, 96 + wiring.length * rowStep);
                const boxH = svgH - 28;
                return (
                  <div className="rounded-xl border border-slate-800 bg-[#050811] p-4 max-h-[420px] overflow-y-auto">
                    <svg viewBox={`0 0 420 ${svgH}`} className="w-full h-auto">
                      <rect
                        x="8"
                        y="14"
                        width="142"
                        height={boxH}
                        rx="10"
                        fill={board === 'uno' ? '#0C3B4E' : '#1E1B18'}
                        stroke={board === 'uno' ? '#00F0FF' : '#FFB800'}
                        strokeWidth="2"
                      />
                      <text x="79" y="38" textAnchor="middle" fill="#FFFFFF" fontSize="10.5" fontWeight="bold">
                        {board === 'uno' ? 'ARDUINO UNO' : 'ESP32 DEVKIT'}
                      </text>
                      <text x="79" y="53" textAnchor="middle" fill="#94A3B8" fontSize="8.5">
                        {board === 'uno' ? '5V LOGIC' : '3.3V LOGIC'}
                      </text>

                      <rect x="270" y="14" width="142" height={boxH} rx="10" fill="#111827" stroke="#A855F7" strokeWidth="2" />
                      <text x="341" y="38" textAnchor="middle" fill="#E9D5FF" fontSize="9.5" fontWeight="bold">
                        {mission.codeName}
                      </text>
                      <text x="341" y="53" textAnchor="middle" fill="#94A3B8" fontSize="8">
                        {wiring.length} ATOMIC WIRES
                      </text>

                      {wiring.map((w, idx) => {
                        const y = 78 + idx * rowStep;
                        const isIsolated = highlightedWireIndex !== null;
                        const isActive = highlightedWireIndex === idx;
                        const opacity = isIsolated ? (isActive ? 1 : 0.22) : 1;
                        return (
                          <g
                            key={w.id}
                            opacity={opacity}
                            className="cursor-pointer"
                            onMouseEnter={() => setHoveredWireIndex(idx)}
                            onMouseLeave={() => setHoveredWireIndex(null)}
                            onClick={() => {
                              soundEngine.playClick();
                              setLockedWireIndex((prev) => (prev === idx ? null : idx));
                            }}
                          >
                            <line
                              x1="150"
                              y1={y}
                              x2="270"
                              y2={y}
                              stroke={WIRE_COLOR_HEX[w.wireColor]}
                              strokeWidth={isActive ? '4.5' : '2.5'}
                            />
                            <circle cx="150" cy={y} r={isActive ? '4.5' : '3.5'} fill={WIRE_COLOR_HEX[w.wireColor]} />
                            <circle cx="270" cy={y} r={isActive ? '4.5' : '3.5'} fill={WIRE_COLOR_HEX[w.wireColor]} />
                            <text x="142" y={y + 3} textAnchor="end" fill="#E2E8F0" fontSize="7.5" fontFamily="monospace">
                              {w.boardPin.slice(0, 18)}
                            </text>
                            <text x="278" y={y + 3} textAnchor="start" fill="#CBD5E1" fontSize="7.5" fontFamily="monospace">
                              {w.componentPin.slice(0, 19)}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                );
              })()
            )}
          </div>

          {/* Right 5 Cols: Interactive Synced Pin-to-Pin Wiring Matrix */}
          <div className="lg:col-span-5 rounded-xl border border-slate-700/80 bg-[#070B14]/85 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="font-rajdhani text-xs font-bold uppercase tracking-widest text-spark">
                  {lang === 'en' ? `PIN-TO-PIN WIRING MATRIX (${board.toUpperCase()})` : `වයර් සම්බන්ධ කරන වගුව (${board.toUpperCase()})`}
                </h3>
                <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-300">
                  {wiring.length}
                </span>
              </div>
              {lockedWireIndex !== null && (
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setLockedWireIndex(null);
                    setHoveredWireIndex(null);
                  }}
                  className="rounded border border-spark/40 bg-spark/10 px-2 py-0.5 text-[10px] font-rajdhani font-bold uppercase text-spark hover:bg-spark/20"
                >
                  {cv.clearTrace[lang]}
                </button>
              )}
            </div>

            <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
              <Crosshair className="h-3.5 w-3.5 text-energon shrink-0" />
              {cv.traceHint[lang]}
            </p>

            <div className="max-h-[430px] overflow-x-auto overflow-y-auto pr-1">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 z-10 bg-[#070B14]">
                  <tr className="border-b border-slate-700 text-slate-400">
                    <th className="pb-2 pr-2">#</th>
                    <th className="pb-2 pr-2">Component Pin</th>
                    <th className="pb-2 pr-2">{board === 'uno' ? 'Uno Pin' : 'ESP32 Pin'}</th>
                    <th className="pb-2">Function</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 text-slate-200">
                  {wiring.map((row, i) => {
                    const isHighlighted = highlightedWireIndex === i;
                    const isLocked = lockedWireIndex === i;
                    const isDimmed = highlightedWireIndex !== null && !isHighlighted;
                    const sigBadge =
                      row.signalType === 'power'
                        ? { label: 'PWR', cls: 'bg-rose-500/20 text-rose-300 border-rose-500/40' }
                        : row.signalType === 'gnd'
                        ? { label: 'GND', cls: 'bg-slate-600/30 text-slate-300 border-slate-500/40' }
                        : row.signalType === 'input'
                        ? { label: 'IN', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' }
                        : { label: 'OUT', cls: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40' };
                    return (
                      <tr
                        key={row.id}
                        onMouseEnter={() => setHoveredWireIndex(i)}
                        onMouseLeave={() => setHoveredWireIndex(null)}
                        onClick={() => {
                          soundEngine.playClick();
                          setLockedWireIndex((prev) => (prev === i ? null : i));
                        }}
                        className={`cursor-pointer transition-all ${
                          isHighlighted
                            ? 'bg-energon/15 text-white ring-1 ring-inset ring-energon/60'
                            : isDimmed
                            ? 'opacity-50 hover:opacity-100'
                            : 'hover:bg-slate-800/60'
                        }`}
                      >
                        <td className="py-2 pl-1.5 pr-2 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="inline-block h-3 w-4 rounded-full border border-white/25 shrink-0"
                              style={{ backgroundColor: WIRE_COLOR_HEX[row.wireColor] }}
                            />
                            <span className={`font-mono text-[10px] font-bold ${isLocked ? 'text-spark' : 'text-slate-400'}`}>
                              {i + 1}
                            </span>
                          </div>
                        </td>
                        <td className="py-2 pr-2 font-mono text-[11px]">{row.componentPin}</td>
                        <td className="py-2 pr-2 font-mono text-[11px] font-bold text-energon whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span>{row.boardPin}</span>
                            <span className={`rounded border px-1 py-0.2 text-[9px] font-mono font-bold ${sigBadge.cls}`}>
                              {sigBadge.label}
                            </span>
                          </div>
                        </td>
                        <td className="py-2 pr-1.5 text-[11px] text-slate-300">{row.note[lang]}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Hardware Checklist + Interactive Working Mini-Preview Simulator */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 rounded-xl border border-slate-700/80 bg-[#070B14]/80 p-4">
            <h3 className="font-rajdhani text-xs font-bold uppercase tracking-widest text-energon mb-2 flex items-center gap-1.5">
              <Wrench className="h-3.5 w-3.5" /> {lang === 'en' ? 'REQUIRED HARDWARE CHECKLIST' : 'අවශ්‍ය උපකරණ ලැයිස්තුව'}
            </h3>
            <ul className="space-y-1.5 text-xs md:text-sm text-slate-200">
              {mission.components.map((c, idx) => (
                <li key={idx} className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-spark shrink-0" />
                  {c[lang]}
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6 rounded-xl border border-spark/35 bg-[#070B14]/90 p-4">
            <div className="flex items-center gap-1.5 text-[11px] font-rajdhani font-bold uppercase tracking-widest text-spark mb-2">
              <Play className="h-3.5 w-3.5" /> {lang === 'en' ? 'INTERACTIVE ROBOT SIMULATOR' : 'සජීවී රොබෝ පෙරදසුන (SIMULATOR)'}
            </div>
            <MissionMiniPreview missionId={mission.id} lang={lang} />
          </div>
        </div>

        {/* Code / PictoBlox Sequence + Logic Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-xl border border-slate-700/80 bg-[#060911] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-rajdhani text-xs font-bold uppercase tracking-widest text-energon">
                {env === 'arduino' ? `Arduino IDE C++ (${board.toUpperCase()})` : `PictoBlox Visual Blocks (${board.toUpperCase()})`}
              </span>
              {env === 'arduino' && (
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 rounded-lg border border-energon/40 bg-energon/15 px-2.5 py-1 text-xs font-bold text-energon hover:bg-energon/25"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'COPIED!' : 'COPY CODE'}
                </button>
              )}
            </div>

            {env === 'arduino' ? (
              <pre className="overflow-x-auto text-xs font-mono text-cyan-100 leading-relaxed">{codeText}</pre>
            ) : (
              <div className="space-y-1.5 py-1">
                {blocks.map((b, idx) => (
                  <div
                    key={idx}
                    style={{
                      marginLeft: `${(b.indent ?? 0) * 18}px`,
                      backgroundColor: BLOCK_COLORS[b.category] ?? '#00F0FF'
                    }}
                    className="rounded-lg px-3 py-2 text-xs font-bold text-slate-950 shadow-sm"
                  >
                    {b.text}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 rounded-xl border border-slate-700/80 bg-[#070B14]/85 p-4 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <h3 className="font-rajdhani text-xs font-bold uppercase tracking-widest text-spark">
                {lang === 'en' ? 'HOW THE CODE THINKS (LOGIC BREAKDOWN)' : 'CODE එක හිතන විදිය (පියවරෙන් පියවර)'}
              </h3>
              <ol className="space-y-2.5 text-xs md:text-sm text-slate-200 list-decimal list-inside">
                {mission.logicSteps.map((st, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {st[lang]}
                  </li>
                ))}
              </ol>
            </div>

            <button
              onClick={() => awardMission(mission.id)}
              className={`w-full rounded-xl py-3 font-orbitron text-xs font-bold uppercase tracking-wider transition flex items-center justify-center gap-2 ${
                isCompleted
                  ? 'border border-matrixGreen bg-matrixGreen/20 text-matrixGreen'
                  : 'bg-gradient-to-r from-energon to-spark text-gunmetal hover:brightness-110 shadow-energon'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              {isCompleted
                ? lang === 'en'
                  ? 'MISSION ACCOMPLISHED (+120 XP)'
                  : 'මෙහෙයුම සම්පූර්ණයි (+120 XP)'
                : lang === 'en'
                ? 'MARK MISSION COMPLETE (+120 XP)'
                : 'මෙහෙයුම සම්පූර්ණ ලෙස සලකුණු කරන්න (+120 XP)'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
