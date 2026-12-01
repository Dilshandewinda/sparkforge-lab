import React, { useState } from 'react';
import { Volume2, AlertTriangle, RotateCcw, RotateCw, Square } from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import { UI_TEXT } from '../../data/translations';
import { ThreeViewport } from '../three/ThreeViewport';
import { buildComponentScene, ComponentModelId } from '../three/componentBuilders';
import { soundEngine } from '../../utils/soundEngine';

const SENSORS: { id: ComponentModelId; name: string }[] = [
  { id: 'ultrasonic', name: 'HC-SR04 Ultrasonic' },
  { id: 'ir', name: 'IR Obstacle Sensor' },
  { id: 'ldr', name: 'LDR Light Sensor' },
  { id: 'dht11', name: 'DHT11 Temp & Humidity' }
];

const ACTUATORS: { id: ComponentModelId; name: string }[] = [
  { id: 'servo', name: 'SG90 Micro Servo' },
  { id: 'dcmotor', name: 'DC Gear Motor + L298N' },
  { id: 'buzzerrgb', name: 'Active Buzzer & RGB LED' }
];

export const SensoryActuatorTab: React.FC = () => {
  const { lang, mode } = useAcademy();
  const [sub, setSub] = useState<'sensors' | 'actuators'>('sensors');
  const [selected, setSelected] = useState<ComponentModelId>('ultrasonic');

  // Interactive Simulator States
  const [distanceCm, setDistanceCm] = useState<number>(28);
  const [obstacleDetected, setObstacleDetected] = useState<boolean>(false);
  const [lightPct, setLightPct] = useState<number>(72);
  const [adcBoard, setAdcBoard] = useState<'uno' | 'esp32'>('uno');
  const [tempC, setTempC] = useState<number>(29);
  const [humidity, setHumidity] = useState<number>(68);

  const [servoAngle, setServoAngle] = useState<number>(90);
  const [motorDir, setMotorDir] = useState<'forward' | 'reverse' | 'stop'>('forward');
  const [motorPwm, setMotorPwm] = useState<number>(190);
  const [rgbHex, setRgbHex] = useState<string>('#00F0FF');
  const [buzzerHz, setBuzzerHz] = useState<number>(1200);
  const [buzzerPulse, setBuzzerPulse] = useState<boolean>(false);

  const switchSub = (next: 'sensors' | 'actuators') => {
    soundEngine.playServoTransition();
    setSub(next);
    setSelected(next === 'sensors' ? 'ultrasonic' : 'servo');
  };

  const list = sub === 'sensors' ? SENSORS : ACTUATORS;

  // Derived accurate physics/electronics telemetry
  const echoDurationUs = Math.round((distanceCm * 2) / 0.0343);
  const adcMax = adcBoard === 'uno' ? 1023 : 4095;
  const ldrRaw = Math.round((lightPct / 100) * adcMax);
  const servoPulseMs = (1.0 + (servoAngle / 180) * 1.0).toFixed(2);

  const fireBuzzer = () => {
    soundEngine.playBuzzerTone(buzzerHz, 0.28);
    setBuzzerPulse(true);
    setTimeout(() => setBuzzerPulse(false), 300);
  };

  return (
    <div className="space-y-6">
      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2">
        {(['sensors', 'actuators'] as const).map((s) => (
          <button
            key={s}
            onClick={() => switchSub(s)}
            className={`chamfer-btn px-4 py-2 text-xs md:text-sm font-rajdhani font-bold uppercase tracking-wider transition ${
              sub === s
                ? 'bg-energon text-gunmetal shadow-energon'
                : 'border border-energon/30 bg-slateArmor/80 text-slate-300 hover:border-energon'
            }`}
          >
            {UI_TEXT.sensorySub[s][lang]}
          </button>
        ))}
      </div>

      {/* Component Selector */}
      <div className="flex flex-wrap gap-2">
        {list.map((c) => (
          <button
            key={c.id}
            onClick={() => {
              soundEngine.playClick();
              setSelected(c.id);
            }}
            className={`rounded-xl border px-3.5 py-2 text-xs md:text-sm font-rajdhani font-bold uppercase tracking-wider transition ${
              selected === c.id
                ? 'border-spark bg-spark/15 text-spark shadow-spark'
                : 'border-slate-700 bg-slateArmor/70 text-slate-300 hover:border-energon/50'
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Live 3D Component Viewport */}
        <div className="lg:col-span-7">
          <ThreeViewport
            sceneKey={`comp-${selected}`}
            buildScene={() => buildComponentScene(selected)}
            simState={{
              distanceCm,
              obstacleDetected,
              lightPct,
              tempC,
              servoAngle,
              motorDir,
              motorPwm,
              rgbHex,
              buzzerPulse
            }}
            lang={lang}
          />
        </div>

        {/* Live Interactive Logic Simulator Panel */}
        <div className="lg:col-span-5 cyber-panel rounded-2xl p-5 space-y-4">
          {/* 1. ULTRASONIC HC-SR04 */}
          {selected === 'ultrasonic' && (
            <>
              <h3 className="font-orbitron text-base font-bold text-energon">HC-SR04 Ultrasonic Simulator</h3>
              <p className="text-sm text-slate-300">
                {mode === 'cadet'
                  ? lang === 'en'
                    ? 'Works like a bat! It shoots an invisible sound ping (Trigger) and listens for the bounce back (Echo).'
                    : 'වවුලෙක් වගේ වැඩ කරන්නේ! නොපෙනෙන ශබ්ද තරංගයක් යවලා (Trigger) ඒක බිත්තියේ වැදිලා ආපසු එන (Echo) කාලයෙන් දුර මනිනවා.'
                  : lang === 'en'
                  ? '40kHz acoustic pulse measures round-trip time-of-flight. Formula: Distance = (Duration × 0.0343 cm/µs) ÷ 2.'
                  : '40kHz ශබ්ද තරංගය ගිහින් එන කාලය මගින් දුර ගණනය කරයි. සූත්‍රය: Distance = (Duration × 0.0343) ÷ 2.'}
              </p>

              <div className="space-y-2 rounded-xl border border-slate-700 bg-[#070B14]/80 p-4">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-slate-300">{lang === 'en' ? 'Move Virtual Wall' : 'බිත්තිය එහා මෙහා කරන්න'}</span>
                  <span className={`font-orbitron ${distanceCm < 20 ? 'text-crimson' : 'text-energon'}`}>{distanceCm} cm</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={100}
                  value={distanceCm}
                  onChange={(e) => setDistanceCm(Number(e.target.value))}
                  className="w-full accent-[#00F0FF]"
                />
                <div className="grid grid-cols-2 gap-2 pt-2 text-xs font-mono">
                  <div className="rounded bg-slateArmor p-2">
                    <div className="text-slate-400">Echo Time</div>
                    <div className="text-spark font-bold">{echoDurationUs} µs</div>
                  </div>
                  <div className="rounded bg-slateArmor p-2">
                    <div className="text-slate-400">Status (&lt;20cm)</div>
                    <div className={distanceCm < 20 ? 'text-crimson font-bold' : 'text-matrixGreen font-bold'}>
                      {distanceCm < 20 ? 'OBSTACLE ALERT!' : 'PATH CLEAR'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-crimson/40 bg-crimson/10 p-3 text-xs text-rose-100 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-crimson shrink-0 mt-0.5" />
                <span>
                  {lang === 'en'
                    ? 'ESP32 Note: HC-SR04 Echo outputs 5V! Use a 1kΩ + 2kΩ Voltage Divider before connecting to an ESP32 3.3V GPIO pin.'
                    : 'ESP32 අවවාදය: HC-SR04 Echo pin එක 5V නිසා ESP32 3.3V pin එකට සම්බන්ධ කරද්දී 1kΩ + 2kΩ Voltage Divider එකක් දාන්න.'}
                </span>
              </div>
            </>
          )}

          {/* 2. IR OBSTACLE SENSOR */}
          {selected === 'ir' && (
            <>
              <h3 className="font-orbitron text-base font-bold text-energon">IR Obstacle Sensor Simulator</h3>
              <p className="text-sm text-slate-300">
                {lang === 'en'
                  ? 'Emits invisible Infrared light. When an object bounces IR back to the dark photodiode, the digital output snaps LOW (0) and the obstacle LED lights up!'
                  : 'නොපෙනෙන Infrared කිරණයක් නිකුත් කරනවා. ඉදිරියෙන් වස්තුවක් තිබුණොත් කිරණය පරාවර්තනය වී Digital Output එක LOW (0) වෙනවා!'}
              </p>
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setObstacleDetected(!obstacleDetected);
                }}
                className={`w-full rounded-xl border py-3 font-orbitron text-sm font-bold transition ${
                  obstacleDetected
                    ? 'border-crimson bg-crimson/20 text-crimson shadow-crimson'
                    : 'border-matrixGreen bg-matrixGreen/15 text-matrixGreen'
                }`}
              >
                {obstacleDetected
                  ? lang === 'en'
                    ? 'OBJECT PRESENT → REMOVE OBJECT'
                    : 'බාධකය තිබේ → බාධකය ඉවත් කරන්න'
                  : lang === 'en'
                  ? 'PATH CLEAR → PLACE OBJECT IN FRONT'
                  : 'පාර පැහැදිලියි → ඉදිරියෙන් වස්තුවක් තබන්න'}
              </button>
              <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                <div className="rounded-xl bg-[#070B14] border border-slate-700 p-3">
                  <div className="text-slate-400">Digital Pin OUT</div>
                  <div className={`text-base font-bold ${obstacleDetected ? 'text-crimson' : 'text-matrixGreen'}`}>
                    {obstacleDetected ? 'LOW (0)' : 'HIGH (1)'}
                  </div>
                </div>
                <div className="rounded-xl bg-[#070B14] border border-slate-700 p-3">
                  <div className="text-slate-400">IR Reflection</div>
                  <div className="text-base font-bold text-spark">{obstacleDetected ? 'DETECTED' : 'NONE'}</div>
                </div>
              </div>
            </>
          )}

          {/* 3. LDR LIGHT SENSOR */}
          {selected === 'ldr' && (
            <>
              <h3 className="font-orbitron text-base font-bold text-spark">LDR (Light Dependent Resistor)</h3>
              <p className="text-sm text-slate-300">
                {lang === 'en'
                  ? 'Brighter light lowers the LDR resistance, raising the Analog Pin voltage. Toggle Arduino Uno vs ESP32 below to see accurate ADC bit-depth!'
                  : 'ආලෝකය වැඩි වෙද්දී LDR ප්‍රතිරෝධය අඩු වී Analog අගය වෙනස් වෙනවා. Arduino Uno (10-bit) සහ ESP32 (12-bit) අතර වෙනස පහතින් බලන්න!'}
              </p>

              <div className="flex gap-2">
                {(['uno', 'esp32'] as const).map((b) => (
                  <button
                    key={b}
                    onClick={() => setAdcBoard(b)}
                    className={`flex-1 rounded-lg border py-1.5 text-xs font-orbitron font-bold ${
                      adcBoard === b ? 'border-energon bg-energon/20 text-energon' : 'border-slate-700 text-slate-400'
                    }`}
                  >
                    {b === 'uno' ? 'Uno (0–1023)' : 'ESP32 (0–4095)'}
                  </button>
                ))}
              </div>

              <div className="rounded-xl border border-slate-700 bg-[#070B14]/80 p-4 space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span>{lang === 'en' ? 'Night 🌙 → Noon ☀️' : 'රාත්‍රිය 🌙 → දහවල ☀️'}</span>
                  <span className="text-spark font-orbitron">{lightPct}% Light</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={lightPct}
                  onChange={(e) => setLightPct(Number(e.target.value))}
                  className="w-full accent-[#FFB800]"
                />
                <div className="flex justify-between pt-2 text-xs font-mono">
                  <span className="text-energon">analogRead(): {ldrRaw}</span>
                  <span className={lightPct < 30 ? 'text-spark font-bold' : 'text-slate-400'}>
                    {lightPct < 30 ? 'AUTO STREETLIGHT: ON' : 'AUTO STREETLIGHT: OFF'}
                  </span>
                </div>
              </div>
            </>
          )}

          {/* 4. DHT11 TEMP & HUMIDITY */}
          {selected === 'dht11' && (
            <>
              <h3 className="font-orbitron text-base font-bold text-energon">DHT11 Climate Sensor</h3>
              <p className="text-sm text-slate-300">
                {lang === 'en'
                  ? 'Reads both ambient Temperature (°C) and Relative Humidity (%) over a single Digital Data pin!'
                  : 'එකම Digital Data Pin එකක් හරහා පරිසරයේ උෂ්ණත්වය (°C) සහ ආර්ද්‍රතාවය (%) යන දෙකම මැනගන්න පුළුවන්!'}
              </p>
              <div className="space-y-3 rounded-xl border border-slate-700 bg-[#070B14]/80 p-4">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span>Temperature</span>
                    <span className={`font-orbitron font-bold ${tempC >= 35 ? 'text-crimson' : 'text-energon'}`}>{tempC} °C</span>
                  </div>
                  <input type="range" min={10} max={50} value={tempC} onChange={(e) => setTempC(Number(e.target.value))} className="w-full accent-[#FF2A5F]" />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span>Humidity</span>
                    <span className="font-orbitron font-bold text-spark">{humidity}%</span>
                  </div>
                  <input type="range" min={20} max={95} value={humidity} onChange={(e) => setHumidity(Number(e.target.value))} className="w-full accent-[#00F0FF]" />
                </div>
                <div className="rounded bg-slateArmor p-2.5 text-xs font-mono text-slate-200">
                  Smart Fan Logic: {tempC >= 35 ? 'HIGH HEAT → COOLING FAN ON!' : 'CLIMATE NORMAL → STANDBY'}
                </div>
              </div>
            </>
          )}

          {/* 5. SG90 MICRO SERVO */}
          {selected === 'servo' && (
            <>
              <h3 className="font-orbitron text-base font-bold text-energon">SG90 Micro Servo Motor (0°–180°)</h3>
              <p className="text-sm text-slate-300">
                {lang === 'en'
                  ? 'Drag the slider to rotate the 3D Servo Horn in real time! A 50Hz PWM pulse width (1.0ms to 2.0ms) tells the internal gears the exact target angle.'
                  : 'Slider එක ඇදලා 3D Servo Motor එක ඇත්තටම කැරකෙන විදිය බලන්න! PWM Pulse කාලය (1.0ms–2.0ms) අනුව නිවැරදි කෝණයට හැරෙනවා.'}
              </p>
              <div className="rounded-xl border border-slate-700 bg-[#070B14]/80 p-4 space-y-3">
                <div className="flex justify-between text-xs font-bold">
                  <span>Target Angle</span>
                  <span className="font-orbitron text-lg text-energon">{servoAngle}°</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={180}
                  value={servoAngle}
                  onChange={(e) => setServoAngle(Number(e.target.value))}
                  className="w-full accent-[#00F0FF]"
                />
                <div className="flex gap-2">
                  {[0, 45, 90, 135, 180].map((deg) => (
                    <button
                      key={deg}
                      onClick={() => {
                        soundEngine.playClick();
                        setServoAngle(deg);
                      }}
                      className="flex-1 rounded bg-slateArmor border border-slate-700 py-1 text-xs font-mono hover:border-energon"
                    >
                      {deg}°
                    </button>
                  ))}
                </div>
                <div className="text-xs font-mono text-spark pt-1">
                  PWM Pulse Width: {servoPulseMs} ms (at 50Hz) • myServo.write({servoAngle});
                </div>
              </div>
            </>
          )}

          {/* 6. DC GEAR MOTOR + L298N */}
          {selected === 'dcmotor' && (
            <>
              <h3 className="font-orbitron text-base font-bold text-spark">DC Gear Motor + L298N Driver</h3>
              <p className="text-sm text-slate-300">
                {lang === 'en'
                  ? 'Microcontroller pins are too weak to spin heavy wheels directly. The L298N H-Bridge takes external battery power and reverses current polarity for Forward/Reverse + PWM speed!'
                  : 'Microcontroller pin වලින් කෙලින්ම ලොකු Motors කරකවන්න බලය මදි. L298N Driver එක Battery බලය අරගෙන ඉදිරියට, පස්සට සහ PWM වේගයෙන් රෝද කරකවනවා!'}
              </p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setMotorDir('forward');
                  }}
                  className={`flex items-center justify-center gap-1 rounded-xl border py-2.5 text-xs font-bold ${
                    motorDir === 'forward' ? 'border-matrixGreen bg-matrixGreen/20 text-matrixGreen' : 'border-slate-700 text-slate-300'
                  }`}
                >
                  <RotateCw className="h-4 w-4" /> FWD
                </button>
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setMotorDir('stop');
                  }}
                  className={`flex items-center justify-center gap-1 rounded-xl border py-2.5 text-xs font-bold ${
                    motorDir === 'stop' ? 'border-crimson bg-crimson/20 text-crimson' : 'border-slate-700 text-slate-300'
                  }`}
                >
                  <Square className="h-4 w-4" /> STOP
                </button>
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setMotorDir('reverse');
                  }}
                  className={`flex items-center justify-center gap-1 rounded-xl border py-2.5 text-xs font-bold ${
                    motorDir === 'reverse' ? 'border-spark bg-spark/20 text-spark' : 'border-slate-700 text-slate-300'
                  }`}
                >
                  <RotateCcw className="h-4 w-4" /> REV
                </button>
              </div>
              <div className="rounded-xl border border-slate-700 bg-[#070B14]/80 p-4 space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span>PWM Speed (ENA Pin)</span>
                  <span className="font-orbitron text-energon">{motorPwm} / 255 ({Math.round((motorPwm / 255) * 100)}%)</span>
                </div>
                <input type="range" min={0} max={255} value={motorPwm} onChange={(e) => setMotorPwm(Number(e.target.value))} className="w-full accent-[#00F0FF]" />
                <div className="text-xs font-mono text-slate-400">
                  IN1={motorDir === 'forward' ? 'HIGH' : 'LOW'} • IN2={motorDir === 'reverse' ? 'HIGH' : 'LOW'} • analogWrite(ENA, {motorPwm});
                </div>
              </div>
            </>
          )}

          {/* 7. ACTIVE BUZZER & RGB LED */}
          {selected === 'buzzerrgb' && (
            <>
              <h3 className="font-orbitron text-base font-bold text-energon">Active Buzzer & RGB LED Tester</h3>
              <p className="text-sm text-slate-300">
                {lang === 'en'
                  ? 'Mix Red, Green, and Blue channels to glow any color in 3D, and fire real Web Audio API buzzer tones!'
                  : 'ඕනෑම වර්ණයක් තෝරලා 3D RGB LED එක දල්වන්න, ඒ වගේම Frequency එක වෙනස් කරලා Buzzer ශබ්දය අහලා බලන්න!'}
              </p>

              <div className="space-y-2">
                <span className="text-xs font-rajdhani font-bold uppercase text-slate-400">RGB LED Energon Color</span>
                <div className="flex flex-wrap gap-2">
                  {['#00F0FF', '#FFB800', '#FF2A5F', '#10B981', '#A855F7', '#FFFFFF'].map((c) => (
                    <button
                      key={c}
                      onClick={() => {
                        soundEngine.playClick();
                        setRgbHex(c);
                      }}
                      className={`h-9 w-9 rounded-lg border-2 transition ${rgbHex === c ? 'border-white scale-110' : 'border-slate-700'}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-700 bg-[#070B14]/80 p-4 space-y-3">
                <div className="flex justify-between text-xs font-bold">
                  <span>Buzzer Tone Frequency</span>
                  <span className="font-orbitron text-spark">{buzzerHz} Hz</span>
                </div>
                <input type="range" min={300} max={2800} step={50} value={buzzerHz} onChange={(e) => setBuzzerHz(Number(e.target.value))} className="w-full accent-[#FFB800]" />
                <button
                  onClick={fireBuzzer}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-spark py-2.5 font-orbitron text-xs font-bold text-gunmetal hover:brightness-110 transition"
                >
                  <Volume2 className="h-4 w-4" />
                  {lang === 'en' ? `TEST BUZZER (${buzzerHz} Hz)` : `BUZZER ශබ්දය පරීක්ෂා කරන්න (${buzzerHz} Hz)`}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
