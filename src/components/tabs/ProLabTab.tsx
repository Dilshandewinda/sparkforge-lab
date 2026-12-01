import React, { useEffect, useRef, useState } from 'react';
import {
  Clock,
  Network,
  Sliders,
  Zap,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  OctagonAlert,
  RotateCcw,
  Sparkles
} from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import { UI_TEXT } from '../../data/translations';
import { soundEngine } from '../../utils/soundEngine';

type ProSubTab = 'timing' | 'protocols' | 'pid' | 'power';
type BusProto = 'uart' | 'i2c' | 'spi';

export const ProLabTab: React.FC = () => {
  const { lang, mode, setMode } = useAcademy();
  const [sub, setSub] = useState<ProSubTab>('timing');

  // --- SUB-LAB 1: delay() vs millis() STATE ---
  const [delayFrozenMs, setDelayFrozenMs] = useState<number>(0);
  const [delayQueuedStop, setDelayQueuedStop] = useState<boolean>(false);
  const [delayStatus, setDelayStatus] = useState<'RUNNING' | 'STOPPED'>('RUNNING');
  const [delayLed, setDelayLed] = useState<boolean>(true);

  const [millisLed, setMillisLed] = useState<boolean>(true);
  const [millisStatus, setMillisStatus] = useState<'RUNNING' | 'STOPPED'>('RUNNING');
  const [millisResponseMs, setMillisResponseMs] = useState<number | null>(null);

  useEffect(() => {
    if (sub !== 'timing') return;
    // Blocking delay(3000) countdown simulation
    const iv = setInterval(() => {
      if (document.hidden) return;
      setDelayFrozenMs((prev) => {
        if (prev <= 100) {
          // Cycle finishes: now CPU finally checks queued button!
          setDelayLed((l) => !l);
          setDelayQueuedStop((queued) => {
            if (queued) {
              setDelayStatus('STOPPED');
              soundEngine.playWarning();
            }
            return false;
          });
          return 3000;
        }
        return prev - 100;
      });
    }, 100);
    return () => clearInterval(iv);
  }, [sub]);

  useEffect(() => {
    if (sub !== 'timing') return;
    // Non-blocking millis() blink every 600ms regardless of stop check
    const iv = setInterval(() => {
      if (document.hidden) return;
      setMillisLed((l) => !l);
    }, 600);
    return () => clearInterval(iv);
  }, [sub]);

  const triggerEmergencyStop = () => {
    soundEngine.playClick();
    // Blocking robot cannot react until delayFrozenMs hits 0!
    if (delayStatus === 'RUNNING') {
      setDelayQueuedStop(true);
    }
    // Non-blocking robot responds instantly!
    setMillisStatus('STOPPED');
    setMillisResponseMs(1);
    soundEngine.playEnergonChime();
  };

  const resetTimingLab = () => {
    soundEngine.playClick();
    setDelayStatus('RUNNING');
    setDelayQueuedStop(false);
    setDelayFrozenMs(3000);
    setMillisStatus('RUNNING');
    setMillisResponseMs(null);
  };

  // --- SUB-LAB 2: PROTOCOLS (UART / I2C / SPI) ---
  const [proto, setProto] = useState<BusProto>('i2c');

  // --- SUB-LAB 3: PID CONTROL SIMULATOR ---
  const [kp, setKp] = useState<number>(0.18);
  const [ki, setKi] = useState<number>(0.015);
  const [kd, setKd] = useState<number>(0.22);
  const [pidPos, setPidPos] = useState<number>(12);
  const [pidHistory, setPidHistory] = useState<number[]>(() => Array(55).fill(12));
  const pidPhysRef = useRef({ pos: 12, vel: 0, integral: 0, prevErr: 38 });
  const pidGainsRef = useRef({ kp, ki, kd });
  pidGainsRef.current = { kp, ki, kd };

  const applyPidDisturbance = (startPos = 10) => {
    soundEngine.playClick();
    pidPhysRef.current = { pos: startPos, vel: 0, integral: 0, prevErr: 50 - startPos };
    setPidPos(startPos);
    setPidHistory(Array(55).fill(startPos));
  };

  useEffect(() => {
    if (sub !== 'pid') return;
    const iv = setInterval(() => {
      if (document.hidden) return;
      const st = pidPhysRef.current;
      const g = pidGainsRef.current;
      const target = 50;
      const err = target - st.pos;
      st.integral = Math.max(-120, Math.min(120, st.integral + err * 0.1));
      const deriv = (err - st.prevErr) / 0.1;
      st.prevErr = err;

      const force = g.kp * err + g.ki * st.integral + g.kd * deriv * 0.12;
      // Mild aerodynamic drag + spring inertia
      st.vel = st.vel * 0.88 + force * 0.35;
      st.pos = Math.max(2, Math.min(98, st.pos + st.vel));

      setPidPos(st.pos);
      setPidHistory((prev) => [...prev.slice(1), st.pos]);
    }, 45);
    return () => clearInterval(iv);
  }, [sub]);

  // --- SUB-LAB 4: VOLTAGE DIVIDER & POWER BUDGET ---
  const [vin, setVin] = useState<number>(5.0);
  const [r1, setR1] = useState<number>(1000);
  const [r2, setR2] = useState<number>(2000);
  const [servoCount, setServoCount] = useState<number>(2);
  const [dcCount, setDcCount] = useState<number>(2);

  const vout = (vin * r2) / (r1 + r2);
  const espSafe = vout <= 3.38;
  const totalCurrentMa = 160 + servoCount * 450 + dcCount * 600 + 45;
  const usbOverload = totalCurrentMa > 500;

  return (
    <div className="space-y-6">
      {/* Cadet Mode Unlock Banner */}
      {mode === 'cadet' && (
        <div className="cyber-panel-amber rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Sparkles className="h-5 w-5 text-spark shrink-0" />
            <div className="text-xs md:text-sm text-amber-100">
              <strong className="font-orbitron text-spark block">
                {lang === 'en' ? 'PRO ENGINEERING LAB (RECOMMENDED FOR AGES 11–16)' : 'PRO ENGINEERING LAB (වයස 11–16 සඳහා විශේෂිතයි)'}
              </strong>
              {lang === 'en'
                ? 'You are currently in Cadet Mode. Switch to Engineer Mode to unlock the full Pro HUD & Engineer Missions 06–10!'
                : 'ඔයා දැන් ඉන්නේ Cadet Mode එකේ. සම්පූර්ණ Pro HUD එක සහ Missions 06–10 විවෘත කරගන්න Engineer Mode වෙත මාරු වෙන්න!'}
            </div>
          </div>
          <button
            onClick={() => setMode('engineer')}
            className="rounded-xl bg-spark px-4 py-2 font-orbitron text-xs font-bold text-gunmetal shadow-spark hover:brightness-110 transition"
          >
            {lang === 'en' ? 'UNLOCK ENGINEER MODE' : 'ENGINEER MODE සක්‍රීය කරන්න'}
          </button>
        </div>
      )}

      {/* Sub-Lab Selector */}
      <div className="flex flex-wrap gap-2">
        {([
          { id: 'timing' as ProSubTab, icon: Clock },
          { id: 'protocols' as ProSubTab, icon: Network },
          { id: 'pid' as ProSubTab, icon: Sliders },
          { id: 'power' as ProSubTab, icon: Zap }
        ]).map(({ id, icon: Icon }) => (
          <button
            key={id}
            onClick={() => {
              soundEngine.playClick();
              setSub(id);
            }}
            className={`chamfer-btn flex items-center gap-2 px-4 py-2 text-xs md:text-sm font-rajdhani font-bold uppercase tracking-wider transition ${
              sub === id
                ? 'bg-spark text-gunmetal shadow-spark'
                : 'border border-spark/30 bg-slateArmor/80 text-slate-300 hover:border-spark'
            }`}
          >
            <Icon className="h-4 w-4" />
            {UI_TEXT.prolabSub[id][lang]}
          </button>
        ))}
      </div>

      {/* ================================================================= */}
      {/* SUB-LAB 1: NON-BLOCKING TIMING (delay vs millis)                  */}
      {/* ================================================================= */}
      {sub === 'timing' && (
        <div className="cyber-panel rounded-2xl p-5 md:p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="font-hud text-lg md:text-xl font-bold text-spark">
                {lang === 'en' ? 'NON-BLOCKING ROBOTICS: delay() vs millis()' : 'ROBOT හිර නොවී වැඩ කරන හැටි: delay() vs millis()'}
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                {lang === 'en'
                  ? 'Press the red EMERGENCY STOP button below! Watch how delay(3000) freezes the left robot brain completely, while millis() lets the right robot blink AND react in 1 millisecond.'
                  : 'පහළ තියෙන රතු EMERGENCY STOP බොත්තම ඔබලා බලන්න! වම් පැත්තේ delay(3000) Robot එක තත්පර 3 ඉවර වෙනකල් හිරවෙලා ඉන්නවා; දකුණු පැත්තේ millis() Robot එක ක්ෂණිකව නවතිනවා!'}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={triggerEmergencyStop}
                className="flex items-center gap-2 rounded-xl bg-crimson px-4 py-2.5 font-orbitron text-xs font-bold text-white shadow-crimson hover:brightness-110 transition"
              >
                <OctagonAlert className="h-4 w-4" />
                {lang === 'en' ? 'EMERGENCY STOP!' : 'හදිසි නැවතුම (STOP!)'}
              </button>
              <button
                onClick={resetTimingLab}
                className="flex items-center gap-1.5 rounded-xl border border-slate-600 bg-slateArmor px-3 py-2.5 text-xs font-bold text-slate-200 hover:border-energon"
              >
                <RotateCcw className="h-4 w-4" /> Reset
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* BAD: delay() */}
            <div className="rounded-xl border border-crimson/40 bg-[#0A0D18] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-orbitron text-xs font-bold text-crimson">❌ BLOCKING: delay(3000)</span>
                <span className="font-mono text-xs text-slate-400">
                  {delayStatus === 'STOPPED' ? 'HALTED' : `CPU Frozen: ${(delayFrozenMs / 1000).toFixed(1)}s`}
                </span>
              </div>
              <div className="flex items-center gap-4 py-2">
                <div
                  className="h-10 w-10 rounded-full border-2 border-crimson transition"
                  style={{
                    backgroundColor: delayLed ? '#FF2A5F' : '#1E1420',
                    boxShadow: delayLed ? '0 0 18px #FF2A5F' : 'none'
                  }}
                />
                <div className="text-xs">
                  <div className="font-bold text-white">
                    Motor State: <span className={delayStatus === 'STOPPED' ? 'text-matrixGreen' : 'text-crimson'}>{delayStatus}</span>
                  </div>
                  {delayQueuedStop && delayStatus === 'RUNNING' && (
                    <div className="text-spark font-bold animate-pulse mt-1">
                      {lang === 'en'
                        ? `⚠️ STOP IGNORED! Waiting ${(delayFrozenMs / 1000).toFixed(1)}s for delay() to finish...`
                        : `⚠️ STOP නොසලකා හරිනවා! delay() ඉවර වෙන්න තව ${(delayFrozenMs / 1000).toFixed(1)}s ඉන්න ඕනේ...`}
                    </div>
                  )}
                </div>
              </div>
              <pre className="rounded-lg bg-[#060911] p-3 text-[11px] font-mono text-rose-200 overflow-x-auto">{`void loop() {
  digitalWrite(LED, HIGH);
  delay(3000); // 🚫 CPU BLIND FOR 3 SECONDS!
  if (digitalRead(STOP_BTN) == LOW) stopMotors();
}`}</pre>
            </div>

            {/* PRO: millis() */}
            <div className="rounded-xl border border-matrixGreen/45 bg-[#0A0D18] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-orbitron text-xs font-bold text-matrixGreen">✅ PRO NON-BLOCKING: millis()</span>
                <span className="font-mono text-xs text-energon">
                  {millisResponseMs !== null ? `Reacted in ${millisResponseMs}ms!` : 'CPU Free 100%'}
                </span>
              </div>
              <div className="flex items-center gap-4 py-2">
                <div
                  className="h-10 w-10 rounded-full border-2 border-energon transition"
                  style={{
                    backgroundColor: millisLed ? '#00F0FF' : '#0E1C28',
                    boxShadow: millisLed ? '0 0 18px #00F0FF' : 'none'
                  }}
                />
                <div className="text-xs">
                  <div className="font-bold text-white">
                    Motor State: <span className={millisStatus === 'STOPPED' ? 'text-matrixGreen' : 'text-energon'}>{millisStatus}</span>
                  </div>
                  {millisStatus === 'STOPPED' && (
                    <div className="text-matrixGreen font-bold mt-1">
                      {lang === 'en'
                        ? '⚡ INSTANT EMERGENCY STOP while LED still blinks!'
                        : '⚡ LED එක blink වෙන ගමන්ම ක්ෂණිකව නැවතුණා!'}
                    </div>
                  )}
                </div>
              </div>
              <pre className="rounded-lg bg-[#060911] p-3 text-[11px] font-mono text-emerald-200 overflow-x-auto">{`void loop() {
  if (digitalRead(STOP_BTN) == LOW) stopMotors(); // ⚡ Instant!
  if (millis() - prev >= 600) { prev = millis(); toggleLED(); }
}`}</pre>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-LAB 2: COMMUNICATION PROTOCOLS (UART vs I2C vs SPI)           */}
      {/* ================================================================= */}
      {sub === 'protocols' && (
        <div className="cyber-panel rounded-2xl p-5 md:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-hud text-lg md:text-xl font-bold text-energon">
                {lang === 'en' ? 'ROBOT COMMUNICATION BUSES: UART vs I2C vs SPI' : 'ROBOT සන්නිවේදන ක්‍රම: UART vs I2C vs SPI'}
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                {lang === 'en'
                  ? 'How does one Microcontroller talk to Bluetooth, an OLED Screen, a Gyroscope, and an SD Card without running out of pins?'
                  : 'එක Microcontroller එකකින් Pins ඉවර නොවී Bluetooth, OLED තිරයක්, Gyroscope එකක් සහ SD Card එකක් එක්ක කතා කරන්නේ කොහොමද?'}
              </p>
            </div>
            <div className="flex gap-2">
              {(['uart', 'i2c', 'spi'] as BusProto[]).map((p) => (
                <button
                  key={p}
                  onClick={() => {
                    soundEngine.playClick();
                    setProto(p);
                  }}
                  className={`rounded-xl border px-4 py-2 font-orbitron text-xs font-bold uppercase transition ${
                    proto === p ? 'border-spark bg-spark/20 text-spark shadow-spark' : 'border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Animated SVG Topology Diagram */}
            <div className="lg:col-span-7 rounded-xl border border-energon/30 bg-[#060A14] p-4">
              <svg viewBox="0 0 460 190" className="w-full h-auto">
                {/* MCU Master Block */}
                <rect x="14" y="32" width="118" height="126" rx="10" fill="#0F1F36" stroke="#00F0FF" strokeWidth="2" />
                <text x="73" y="68" textAnchor="middle" fill="#00F0FF" fontSize="11" fontWeight="bold">
                  MCU MASTER
                </text>
                <text x="73" y="86" textAnchor="middle" fill="#94A3B8" fontSize="9">
                  Uno / ESP32
                </text>

                {proto === 'uart' && (
                  <>
                    <line x1="132" y1="74" x2="295" y2="112" stroke="#FFB800" strokeWidth="2.5" strokeDasharray="6 4" />
                    <line x1="132" y1="112" x2="295" y2="74" stroke="#00F0FF" strokeWidth="2.5" strokeDasharray="6 4" />
                    <text x="210" y="64" textAnchor="middle" fill="#FFB800" fontSize="9" fontFamily="monospace">
                      TX → RX (Crossed!)
                    </text>
                    <text x="210" y="135" textAnchor="middle" fill="#00F0FF" fontSize="9" fontFamily="monospace">
                      RX ← TX (9600–115200 baud)
                    </text>
                    <rect x="295" y="46" width="145" height="96" rx="10" fill="#181F30" stroke="#FFB800" strokeWidth="2" />
                    <text x="367" y="88" textAnchor="middle" fill="#FFB800" fontSize="11" fontWeight="bold">
                      HC-05 / GPS
                    </text>
                    <text x="367" y="106" textAnchor="middle" fill="#CBD5E1" fontSize="9">
                      1-to-1 Serial Link
                    </text>
                  </>
                )}

                {proto === 'i2c' && (
                  <>
                    {/* Shared 2-Wire SDA / SCL Bus */}
                    <line x1="132" y1="62" x2="430" y2="62" stroke="#00F0FF" strokeWidth="3" />
                    <line x1="132" y1="126" x2="430" y2="126" stroke="#10B981" strokeWidth="3" />
                    <text x="180" y="54" fill="#00F0FF" fontSize="9" fontFamily="monospace">
                      SDA (Data)
                    </text>
                    <text x="180" y="142" fill="#10B981" fontSize="9" fontFamily="monospace">
                      SCL (Clock)
                    </text>

                    {/* Device 1: OLED 0x3C */}
                    <line x1="255" y1="62" x2="255" y2="82" stroke="#00F0FF" strokeWidth="2" />
                    <line x1="255" y1="126" x2="255" y2="112" stroke="#10B981" strokeWidth="2" />
                    <rect x="210" y="80" width="94" height="36" rx="6" fill="#182034" stroke="#FFB800" strokeWidth="1.8" />
                    <text x="257" y="96" textAnchor="middle" fill="#FFB800" fontSize="9" fontWeight="bold">
                      OLED Screen
                    </text>
                    <text x="257" y="109" textAnchor="middle" fill="#E2E8F0" fontSize="8" fontFamily="monospace">
                      Addr: 0x3C
                    </text>

                    {/* Device 2: MPU6050 0x68 */}
                    <line x1="382" y1="62" x2="382" y2="82" stroke="#00F0FF" strokeWidth="2" />
                    <line x1="382" y1="126" x2="382" y2="112" stroke="#10B981" strokeWidth="2" />
                    <rect x="332" y="80" width="104" height="36" rx="6" fill="#182034" stroke="#A855F7" strokeWidth="1.8" />
                    <text x="384" y="96" textAnchor="middle" fill="#D8B4FE" fontSize="9" fontWeight="bold">
                      MPU6050 Gyro
                    </text>
                    <text x="384" y="109" textAnchor="middle" fill="#E2E8F0" fontSize="8" fontFamily="monospace">
                      Addr: 0x68
                    </text>
                  </>
                )}

                {proto === 'spi' && (
                  <>
                    {[
                      { y: 52, label: 'MOSI (Master → Device)', c: '#00F0FF' },
                      { y: 78, label: 'MISO (Device → Master)', c: '#FFB800' },
                      { y: 104, label: 'SCK (High-Speed Clock)', c: '#10B981' },
                      { y: 130, label: 'CS / SS (Chip Select)', c: '#FF2A5F' }
                    ].map((w, i) => (
                      <g key={i}>
                        <line x1="132" y1={w.y} x2="300" y2={w.y} stroke={w.c} strokeWidth="2.5" />
                        <text x="216" y={w.y - 5} textAnchor="middle" fill={w.c} fontSize="8.5" fontFamily="monospace">
                          {w.label}
                        </text>
                      </g>
                    ))}
                    <rect x="300" y="38" width="144" height="110" rx="10" fill="#181F30" stroke="#FF2A5F" strokeWidth="2" />
                    <text x="372" y="84" textAnchor="middle" fill="#FF2A5F" fontSize="10" fontWeight="bold">
                      TFT / NRF24L01
                    </text>
                    <text x="372" y="102" textAnchor="middle" fill="#CBD5E1" fontSize="8.5">
                      Up to 20–40 MHz!
                    </text>
                  </>
                )}
              </svg>
            </div>

            {/* Protocol Details Card */}
            <div className="lg:col-span-5 rounded-xl border border-slate-700 bg-[#070B14]/90 p-4 space-y-3 text-sm">
              {proto === 'uart' && (
                <>
                  <h3 className="font-orbitron font-bold text-spark">UART (Serial — TX / RX)</h3>
                  <p className="text-slate-200">
                    {lang === 'en'
                      ? 'Simple 2-wire point-to-point link (TX connects to RX!). Both sides must agree on the exact same Baud Rate (e.g., 9600 or 115200).'
                      : 'වයර් 2කින් උපකරණ දෙකක් කතා කරන ක්‍රමය (TX → RX මාරු කරලා ගහන්න ඕනේ!). දෙපැත්තේම Baud Rate එක (උදා: 9600) සමාන විය යුතුයි.'}
                  </p>
                  <div className="rounded bg-slateArmor p-2.5 text-xs font-mono text-energon">
                    Uno: D0(RX)/D1(TX) or SoftwareSerial • ESP32: 3× Hardware UARTs (GPIO 16/17)
                  </div>
                </>
              )}
              {proto === 'i2c' && (
                <>
                  <h3 className="font-orbitron font-bold text-energon">I2C (2-Wire Multi-Device Bus)</h3>
                  <p className="text-slate-200">
                    {lang === 'en'
                      ? 'Connect up to 127 sensors & screens using ONLY 2 wires (SDA + SCL)! Each module has a unique Hex Address (like 0x3C for OLED, 0x68 for Gyro).'
                      : 'වයර් 2ක් (SDA සහ SCL) විතරක් පාවිච්චි කරලා Sensors සහ OLED තිර 127ක් දක්වා එකට සම්බන්ධ කරන්න පුළුවන්! හැම එකකටම වෙනම Address එකක් තියෙනවා.'}
                  </p>
                  <div className="rounded bg-slateArmor p-2.5 text-xs font-mono text-matrixGreen">
                    Uno: A4 (SDA), A5 (SCL) • ESP32: GPIO 21 (SDA), GPIO 22 (SCL)
                  </div>
                </>
              )}
              {proto === 'spi' && (
                <>
                  <h3 className="font-orbitron font-bold text-crimson">SPI (High-Speed 4-Wire Bus)</h3>
                  <p className="text-slate-200">
                    {lang === 'en'
                      ? 'The fastest short-range bus! Uses 4 wires (MOSI, MISO, SCK, CS) for high-FPS TFT color displays, SD Cards, and NRF24L01 radio transceivers.'
                      : 'වේගවත්ම ක්‍රමය! වර්ණ TFT තිර, SD Cards සහ NRF24L01 වගේ වේගයෙන් දත්ත යවන Modules සඳහා වයර් 4ක් (MOSI, MISO, SCK, CS) භාවිතා කරනවා.'}
                  </p>
                  <div className="rounded bg-slateArmor p-2.5 text-xs font-mono text-spark">
                    Uno: D11(MOSI), D12(MISO), D13(SCK), D10(CS) • ESP32: VSPI 23/19/18/5
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-LAB 3: LIVE PID CONTROL LOOP VISUALIZER                       */}
      {/* ================================================================= */}
      {sub === 'pid' && (
        <div className="cyber-panel rounded-2xl p-5 md:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-hud text-lg md:text-xl font-bold text-spark">
                {lang === 'en' ? 'PID CONTROL LAB — SMOOTH ROBOT PRECISION' : 'PID CONTROL LAB — ROBOT වෙව්ලන්නේ නැතුව ඉලක්කයට යවමු'}
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                {lang === 'en'
                  ? 'Self-balancing bots, drones, and pro line-followers use PID math (Proportional, Integral, Derivative). Test presets or drag sliders, then hit "Push Robot"!'
                  : 'Drones සහ වේගවත් Line-Follower Robots කෙළින් යන්නේ PID ගණිත ක්‍රමයෙන්. Presets click කරලා "Push Robot" ඔබලා ප්‍රස්ථාරය වෙනස් වෙන විදිය බලන්න!'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => {
                  setKp(0.55);
                  setKi(0.0);
                  setKd(0.0);
                  applyPidDisturbance(8);
                }}
                className="rounded-lg border border-crimson/50 bg-crimson/15 px-3 py-1.5 text-xs font-bold text-crimson"
              >
                {lang === 'en' ? 'Wild Wobble (P Only)' : 'වෙව්ලන (P පමණයි)'}
              </button>
              <button
                onClick={() => {
                  setKp(0.22);
                  setKi(0.015);
                  setKd(0.32);
                  applyPidDisturbance(8);
                }}
                className="rounded-lg border border-matrixGreen/50 bg-matrixGreen/15 px-3 py-1.5 text-xs font-bold text-matrixGreen"
              >
                {lang === 'en' ? 'Pro Tuned PID' : 'නිවැරදි Pro PID'}
              </button>
              <button
                onClick={() => applyPidDisturbance(10)}
                className="rounded-lg bg-energon px-3 py-1.5 font-orbitron text-xs font-bold text-gunmetal"
              >
                {lang === 'en' ? 'PUSH ROBOT!' : 'ROBOT තල්ලු කරන්න!'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Live Oscilloscope + Position Track */}
            <div className="lg:col-span-7 space-y-4">
              <div className="rounded-xl border border-energon/30 bg-[#060A14] p-4">
                <div className="flex justify-between text-xs font-mono mb-2">
                  <span className="text-slate-400">TARGET LINE: 50.0</span>
                  <span className="text-energon font-bold">CURRENT POS: {pidPos.toFixed(1)}</span>
                  <span className="text-spark">ERROR: {(50 - pidPos).toFixed(1)}</span>
                </div>
                <svg viewBox="0 0 440 150" className="w-full h-auto">
                  {/* Target 50 dashed line */}
                  <line x1="0" y1="75" x2="440" y2="75" stroke="#10B981" strokeWidth="1.5" strokeDasharray="6 4" />
                  {/* Live waveform */}
                  <polyline
                    fill="none"
                    stroke="#00F0FF"
                    strokeWidth="2.5"
                    points={pidHistory.map((v, i) => `${i * 8},${150 - v * 1.5}`).join(' ')}
                  />
                  {/* Current robot dot */}
                  <circle cx={(pidHistory.length - 1) * 8} cy={150 - pidPos * 1.5} r="5" fill="#FFB800" />
                </svg>
              </div>

              {/* Physical Rover Slider Bar */}
              <div className="relative h-12 rounded-xl border border-slate-700 bg-[#070B14] flex items-center px-3">
                <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-matrixGreen/80" />
                <div
                  className="absolute h-7 w-12 -ml-6 rounded-lg border-2 border-energon bg-energon/25 flex items-center justify-center font-orbitron text-[9px] font-bold text-white"
                  style={{ left: `${pidPos}%` }}
                >
                  BOT
                </div>
              </div>
            </div>

            {/* Kp / Ki / Kd Sliders */}
            <div className="lg:col-span-5 rounded-xl border border-slate-700 bg-[#070B14]/90 p-4 space-y-4">
              <div>
                <div className="flex justify-between text-xs font-bold mb-1">
                  <span className="text-energon">Kp (Proportional — Steering Strength)</span>
                  <span className="font-mono text-white">{kp.toFixed(2)}</span>
                </div>
                <input type="range" min={0.02} max={0.7} step={0.01} value={kp} onChange={(e) => setKp(Number(e.target.value))} className="w-full accent-[#00F0FF]" />
              </div>
              <div>
                <div className="flex justify-between text-xs font-bold mb-1">
                  <span className="text-spark">Ki (Integral — Fixes Tiny Drift)</span>
                  <span className="font-mono text-white">{ki.toFixed(3)}</span>
                </div>
                <input type="range" min={0} max={0.06} step={0.002} value={ki} onChange={(e) => setKi(Number(e.target.value))} className="w-full accent-[#FFB800]" />
              </div>
              <div>
                <div className="flex justify-between text-xs font-bold mb-1">
                  <span className="text-matrixGreen">Kd (Derivative — Shock Absorber / Brakes)</span>
                  <span className="font-mono text-white">{kd.toFixed(2)}</span>
                </div>
                <input type="range" min={0} max={0.6} step={0.01} value={kd} onChange={(e) => setKd(Number(e.target.value))} className="w-full accent-[#10B981]" />
              </div>
              <p className="text-xs text-slate-300 pt-1">
                {lang === 'en'
                  ? 'Tip: High Kp with zero Kd causes endless oscillation! Raising Kd acts like a car shock absorber to stop overshooting.'
                  : 'උපදෙස: Kp වැඩි කරලා Kd බින්දුවට දැම්මොත් Robot දිගටම දෙපැත්තට වැනෙනවා! Kd වැඩි කළාම තිරිංග ගහනවා වගේ ඉලක්කයේම නවතිනවා.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-LAB 4: VOLTAGE DIVIDER & POWER BUDGET LAB                     */}
      {/* ================================================================= */}
      {sub === 'power' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Voltage Divider Calculator */}
          <div className="lg:col-span-7 cyber-panel rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="font-hud text-base md:text-lg font-bold text-energon">
                {lang === 'en' ? 'ESP32 3.3V VOLTAGE DIVIDER CALCULATOR' : 'ESP32 3.3V VOLTAGE DIVIDER ගණකය'}
              </h2>
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setVin(5.0);
                  setR1(1000);
                  setR2(2000);
                }}
                className="rounded-lg border border-energon/40 bg-energon/15 px-2.5 py-1 text-xs font-bold text-energon"
              >
                Preset: 5V → 3.3V (1kΩ + 2kΩ)
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-xl bg-[#070B14] border border-slate-700 p-3 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-400">Sensor Vin</span>
                  <span className="font-mono font-bold text-spark">{vin.toFixed(1)}V</span>
                </div>
                <input type="range" min={3.3} max={12} step={0.1} value={vin} onChange={(e) => setVin(Number(e.target.value))} className="w-full accent-[#FFB800]" />
              </div>
              <div className="rounded-xl bg-[#070B14] border border-slate-700 p-3 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-400">Top R1</span>
                  <span className="font-mono font-bold text-energon">{r1}Ω</span>
                </div>
                <input type="range" min={220} max={10000} step={100} value={r1} onChange={(e) => setR1(Number(e.target.value))} className="w-full accent-[#00F0FF]" />
              </div>
              <div className="rounded-xl bg-[#070B14] border border-slate-700 p-3 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-400">Bottom R2</span>
                  <span className="font-mono font-bold text-matrixGreen">{r2}Ω</span>
                </div>
                <input type="range" min={220} max={10000} step={100} value={r2} onChange={(e) => setR2(Number(e.target.value))} className="w-full accent-[#10B981]" />
              </div>
            </div>

            {/* Formula & Live Safety Output */}
            <div
              className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
                espSafe ? 'border-matrixGreen/50 bg-matrixGreen/10' : 'border-crimson/60 bg-crimson/15'
              }`}
            >
              <div>
                <div className="text-xs font-mono text-slate-300">
                  Vout = Vin × R2 / (R1 + R2) = {vin.toFixed(1)} × {r2} / ({r1} + {r2})
                </div>
                <div className={`font-orbitron text-2xl font-extrabold mt-1 ${espSafe ? 'text-matrixGreen' : 'text-crimson'}`}>
                  Vout = {vout.toFixed(2)} V
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold">
                {espSafe ? (
                  <span className="flex items-center gap-1.5 text-matrixGreen">
                    <CheckCircle2 className="h-5 w-5" />
                    {lang === 'en' ? 'SAFE FOR ESP32 3.3V GPIO!' : 'ESP32 3.3V PIN එකට ආරක්ෂිතයි!'}
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 text-crimson">
                    <ShieldAlert className="h-5 w-5" />
                    {lang === 'en' ? 'DANGER (>3.3V)! WILL DAMAGE ESP32!' : 'අනතුරුදායකයි (>3.3V)! ESP32 පිච්චෙන්න පුළුවන්!'}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Current Budget Estimator */}
          <div className="lg:col-span-5 cyber-panel rounded-2xl p-5 space-y-4">
            <h2 className="font-hud text-base md:text-lg font-bold text-spark">
              {lang === 'en' ? 'ROBOT CURRENT (mA) BUDGET' : 'ROBOT විදුලි ධාරා (mA) ගණකය'}
            </h2>
            <p className="text-xs text-slate-300">
              {lang === 'en'
                ? 'Why does your Arduino reset when Servos or Motors start moving? PC USB ports only supply 500mA max!'
                : 'Servos හෝ Motors වැඩ කරද්දී Arduino restart වෙන්නේ ඇයි? PC USB port එකෙන් දෙන්න පුළුවන් උපරිම 500mA විතරයි!'}
            </p>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between rounded-lg bg-[#070B14] border border-slate-700 p-3">
                <span>SG90 Servos (~450mA peak each)</span>
                <div className="flex items-center gap-2">
                  <button onClick={() => setServoCount(Math.max(0, servoCount - 1))} className="h-6 w-6 rounded bg-slateArmor font-bold">-</button>
                  <span className="font-orbitron font-bold text-energon w-4 text-center">{servoCount}</span>
                  <button onClick={() => setServoCount(Math.min(6, servoCount + 1))} className="h-6 w-6 rounded bg-slateArmor font-bold">+</button>
                </div>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-[#070B14] border border-slate-700 p-3">
                <span>DC Gear Motors (~600mA peak each)</span>
                <div className="flex items-center gap-2">
                  <button onClick={() => setDcCount(Math.max(0, dcCount - 1))} className="h-6 w-6 rounded bg-slateArmor font-bold">-</button>
                  <span className="font-orbitron font-bold text-spark w-4 text-center">{dcCount}</span>
                  <button onClick={() => setDcCount(Math.min(4, dcCount + 1))} className="h-6 w-6 rounded bg-slateArmor font-bold">+</button>
                </div>
              </div>
            </div>

            <div className={`rounded-xl border p-3.5 text-xs ${usbOverload ? 'border-crimson/50 bg-crimson/15 text-rose-100' : 'border-matrixGreen/50 bg-matrixGreen/10 text-emerald-100'}`}>
              <div className="font-orbitron text-lg font-bold">
                Peak Draw: {totalCurrentMa} mA ({(totalCurrentMa / 1000).toFixed(2)} A)
              </div>
              <div className="mt-1 flex items-start gap-1.5">
                {usbOverload ? <AlertTriangle className="h-4 w-4 text-crimson shrink-0 mt-0.5" /> : <CheckCircle2 className="h-4 w-4 text-matrixGreen shrink-0 mt-0.5" />}
                <span>
                  {usbOverload
                    ? lang === 'en'
                      ? 'EXCEEDS 500mA USB LIMIT! Use an external 5V 2A / 7.4V 2S Battery Pack + Common GND.'
                      : 'USB 500mA සීමාව ඉක්මවනවා! වෙනම External Battery Pack එකක් + Common GND අනිවාර්යයි.'
                    : lang === 'en'
                    ? 'Safe for USB testing (< 500mA).'
                    : 'USB වයර් එකෙන් පරීක්ෂා කිරීමට ආරක්ෂිතයි (< 500mA).'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
