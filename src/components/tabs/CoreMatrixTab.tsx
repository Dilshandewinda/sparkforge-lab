import React, { useState } from 'react';
import { Eye, Cpu, Zap, Sun, Radar, CircleDot, ArrowRight, Binary, Activity, BatteryCharging, GitBranch } from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import { UI_TEXT } from '../../data/translations';
import { soundEngine } from '../../utils/soundEngine';

type CoreSubTab = 'robot' | 'anatomy' | 'concepts';
type SimInputId = 'light' | 'obstacle' | 'button';
type AnatomyPartId = 'brain' | 'sensors' | 'actuators' | 'power';

const SIM_SCENARIOS: Record<
  SimInputId,
  {
    labelEn: string;
    labelSi: string;
    sensorName: string;
    brainLogicEn: string;
    brainLogicSi: string;
    actionNameEn: string;
    actionNameSi: string;
    color: string;
  }
> = {
  light: {
    labelEn: 'Darkness Detected (LDR)',
    labelSi: 'අඳුර හඳුනාගැනීම (LDR Sensor)',
    sensorName: 'LDR Light Sensor → Analog Value drops below 300',
    brainLogicEn: 'IF light < 300 → Command Headlights ON',
    brainLogicSi: 'ආලෝකය < 300 නම් → Robot ගේ Headlights ON කරන්න',
    actionNameEn: 'Energon LED Headlights IGNITE!',
    actionNameSi: 'Energon LED ලයිට් දැල්වෙනවා!',
    color: '#FFB800'
  },
  obstacle: {
    labelEn: 'Wall Ahead < 20cm (Ultrasonic)',
    labelSi: 'ඉදිරියේ බිත්තියක් < 20cm (Ultrasonic)',
    sensorName: 'HC-SR04 Echo → Distance = 14 cm',
    brainLogicEn: 'IF distance < 20cm → STOP Motors & Turn Right',
    brainLogicSi: 'දුර < 20cm නම් → Motors නවත්තලා දකුණට හරවන්න',
    actionNameEn: 'L298N Brakes & Servo Steers Right!',
    actionNameSi: 'L298N රෝද නවත්තලා දකුණට හරවනවා!',
    color: '#FF2A5F'
  },
  button: {
    labelEn: 'Launch Button Pressed',
    labelSi: 'Button එක එබීම (Digital Input)',
    sensorName: 'Push Button → Digital Pin reads HIGH (1)',
    brainLogicEn: 'IF button == HIGH → Sound Siren & Open Gate 90°',
    brainLogicSi: 'Button == HIGH නම් → Buzzer නාද කරලා Servo 90° අරින්න',
    actionNameEn: 'Buzzer Beeps & SG90 Servo Rotates 90°!',
    actionNameSi: 'Buzzer එක නාද වී SG90 Servo 90° කැරකෙනවා!',
    color: '#00F0FF'
  }
};

const ANATOMY_PARTS: Record<
  AnatomyPartId,
  {
    humanEn: string;
    humanSi: string;
    robotEn: string;
    robotSi: string;
    cadetEn: string;
    cadetSi: string;
    engEn: string;
    engSi: string;
    color: string;
  }
> = {
  brain: {
    humanEn: 'Human Brain',
    humanSi: 'මිනිස් මොළය',
    robotEn: 'Microcontroller (Arduino Uno / ESP32)',
    robotSi: 'Microcontroller (Arduino Uno / ESP32)',
    cadetEn: 'Makes decisions and runs your Code step-by-step like a superhero commander!',
    cadetSi: 'ඔයා ලියපු Code එක පියවරෙන් පියවර කියවලා තීරණ ගන්නේ මේ Microcontroller මොළයෙන්!',
    engEn: 'Executes compiled machine code in a continuous loop, reading input registers and driving GPIO/PWM outputs.',
    engSi: 'Input pins කියවලා, C++ Code logic අනුව තීරණ අරගෙන GPIO සහ PWM Output pins පාලනය කරනවා.',
    color: '#00F0FF'
  },
  sensors: {
    humanEn: 'Eyes, Ears & Skin',
    humanSi: 'ඇස්, කන් සහ සම',
    robotEn: 'Sensors (Ultrasonic, IR, LDR, DHT11)',
    robotSi: 'Sensors (Ultrasonic, IR, LDR, DHT11)',
    cadetEn: 'Helps the robot see obstacles, feel brightness, and measure room temperature.',
    cadetSi: 'Robot ට බාධක පේන්න, එළිය දැනෙන්න සහ උෂ්ණත්වය මනින්න උදව් වෙන Input කොටස්.',
    engEn: 'Transducers that convert physical phenomena (sound echo, IR photons, temperature) into electrical voltage signals.',
    engSi: 'පරිසරයේ භෞතික දත්ත (දුර, ආලෝකය, උෂ්ණත්වය) විදුලි සංඥා (Analog/Digital Voltage) බවට හරවනවා.',
    color: '#FFB800'
  },
  actuators: {
    humanEn: 'Muscles & Voice',
    humanSi: 'මාංශපේශි සහ කටහඬ',
    robotEn: 'Actuators (Servo, DC Motors, Buzzer, LED)',
    robotSi: 'Actuators (Servo, DC Motors, Buzzer, LED)',
    cadetEn: 'Turns electricity into spinning wheels, moving arms, glowing lights, and alarm beeps!',
    cadetSi: 'විදුලිය භාවිතා කරලා රෝද කරකවන්න, අත් හොලවන්න, ලයිට් දල්වන්න සහ ශබ්ද පිට කරන්න භාවිතා වෙනවා!',
    engEn: 'Output devices converting electrical energy (often via H-Bridge drivers or PWM) into mechanical torque, light, or sound.',
    engSi: 'PWM හෝ Motor Drivers හරහා ලැබෙන විදුලිය යාන්ත්‍රික චලනය, ආලෝකය හෝ ශබ්දය බවට පත් කරන Output කොටස්.',
    color: '#FF2A5F'
  },
  power: {
    humanEn: 'Heart & Blood',
    humanSi: 'හදවත සහ රුධිරය',
    robotEn: 'Battery Pack & Voltage Regulator (5V / 3.3V)',
    robotSi: 'Battery Pack සහ Voltage Regulator (5V / 3.3V)',
    cadetEn: 'Pumps clean Energon electricity through wires so the brain and muscles stay alive!',
    cadetSi: 'Robot ගේ මොළයටයි මාංශපේශි වලටයි පණ දෙන්න අවශ්‍ය විදුලිය ලබා දෙන ශක්ති ප්‍රභවය!',
    engEn: 'Supplies regulated DC power. Always isolate high-current motor batteries from sensitive MCU rails while sharing Common GND.',
    engSi: 'ස්ථාවර DC Voltage ලබා දෙනවා. වැඩි ධාරාවක් ගන්නා Motors වලට වෙනම Battery දීලා Common GND සම්බන්ධ කරන්න ඕනේ.',
    color: '#10B981'
  }
};

export const CoreMatrixTab: React.FC = () => {
  const { lang, mode } = useAcademy();
  const [sub, setSub] = useState<CoreSubTab>('robot');
  const [simInput, setSimInput] = useState<SimInputId>('obstacle');
  const [pulseStep, setPulseStep] = useState<number>(3);
  const [anatomyPart, setAnatomyPart] = useState<AnatomyPartId>('brain');
  const [digitalBit, setDigitalBit] = useState<0 | 1>(1);
  const [analogVal, setAnalogVal] = useState<number>(640);

  const triggerSignal = (id: SimInputId) => {
    soundEngine.playClick();
    setSimInput(id);
    setPulseStep(1);
    setTimeout(() => setPulseStep(2), 320);
    setTimeout(() => {
      setPulseStep(3);
      soundEngine.playEnergonChime();
    }, 680);
  };

  const activeSim = SIM_SCENARIOS[simInput];
  const activeAnat = ANATOMY_PARTS[anatomyPart];

  return (
    <div className="space-y-6">
      {/* Sub-tab Selector */}
      <div className="flex flex-wrap gap-2">
        {(['robot', 'anatomy', 'concepts'] as CoreSubTab[]).map((id) => (
          <button
            key={id}
            onClick={() => {
              soundEngine.playClick();
              setSub(id);
            }}
            className={`chamfer-btn px-4 py-2 text-xs md:text-sm font-rajdhani font-bold uppercase tracking-wider transition ${
              sub === id
                ? 'bg-energon text-gunmetal shadow-energon'
                : 'border border-energon/30 bg-slateArmor/80 text-slate-300 hover:border-energon'
            }`}
          >
            {UI_TEXT.coreSub[id][lang]}
          </button>
        ))}
      </div>

      {/* SUB-TAB 1: SENSE -> THINK -> ACT LIVE SIMULATOR */}
      {sub === 'robot' && (
        <div className="cyber-panel rounded-2xl p-5 md:p-7 space-y-6">
          <div>
            <h2 className="font-hud text-xl font-bold text-energon">
              {lang === 'en' ? 'THE ROBOTIC LOOP: SENSE → THINK → ACT' : 'ROBOT කෙනෙක් වැඩ කරන ආකාරය: SENSE → THINK → ACT'}
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              {mode === 'cadet'
                ? lang === 'en'
                  ? 'Click any trigger button below and watch the Energon signal race through the Robot Brain!'
                  : 'පහළ තියෙන Input බොත්තමක් Click කරලා බලන්න Signal එක Robot ගේ මොළය හරහා ක්‍රියාත්මක වෙන විදිය!'
                : lang === 'en'
                ? 'Every autonomous system executes a closed-loop Sense → Process → Actuate cycle thousands of times per second.'
                : 'සෑම ස්වයංක්‍රීය Robot පද්ධතියක්ම තත්පරයට දහස් වාරයක් Sense → Think → Act චක්‍රය ක්‍රියාත්මක කරනවා.'}
            </p>
          </div>

          {/* Interactive Trigger Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {([
              { id: 'light' as SimInputId, icon: Sun },
              { id: 'obstacle' as SimInputId, icon: Radar },
              { id: 'button' as SimInputId, icon: CircleDot }
            ]).map(({ id, icon: Icon }) => {
              const s = SIM_SCENARIOS[id];
              const active = simInput === id;
              return (
                <button
                  key={id}
                  onClick={() => triggerSignal(id)}
                  className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition ${
                    active
                      ? 'border-energon bg-energon/15 text-white shadow-energon'
                      : 'border-slate-700 bg-slateArmor/70 text-slate-300 hover:border-energon/50'
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" style={{ color: s.color }} />
                  <span className="text-sm font-semibold">{lang === 'en' ? s.labelEn : s.labelSi}</span>
                </button>
              );
            })}
          </div>

          {/* Live Animated 3-Stage Pipeline */}
          <div className="grid grid-cols-1 md:grid-cols-5 items-center gap-3 pt-2">
            {/* Stage 1: SENSE */}
            <div
              className={`rounded-xl border p-4 transition-all duration-300 ${
                pulseStep >= 1 ? 'border-spark bg-spark/15 shadow-spark scale-[1.02]' : 'border-slate-800 bg-slateArmor/50'
              }`}
            >
              <div className="flex items-center gap-2 text-spark font-orbitron text-xs font-bold mb-2">
                <Eye className="h-4 w-4" /> 1. SENSE (INPUT)
              </div>
              <p className="text-xs text-slate-200 font-medium">{activeSim.sensorName}</p>
            </div>

            <div className="hidden md:flex justify-center">
              <ArrowRight className={`h-6 w-6 transition ${pulseStep >= 2 ? 'text-energon scale-125' : 'text-slate-600'}`} />
            </div>

            {/* Stage 2: THINK */}
            <div
              className={`rounded-xl border p-4 transition-all duration-300 ${
                pulseStep >= 2 ? 'border-energon bg-energon/15 shadow-energon scale-[1.02]' : 'border-slate-800 bg-slateArmor/50'
              }`}
            >
              <div className="flex items-center gap-2 text-energon font-orbitron text-xs font-bold mb-2">
                <Cpu className="h-4 w-4" /> 2. THINK (CODE)
              </div>
              <p className="text-xs text-slate-200 font-medium">
                {lang === 'en' ? activeSim.brainLogicEn : activeSim.brainLogicSi}
              </p>
            </div>

            <div className="hidden md:flex justify-center">
              <ArrowRight className={`h-6 w-6 transition ${pulseStep >= 3 ? 'text-crimson scale-125' : 'text-slate-600'}`} />
            </div>

            {/* Stage 3: ACT */}
            <div
              className={`rounded-xl border p-4 transition-all duration-300 ${
                pulseStep >= 3 ? 'border-crimson bg-crimson/15 shadow-crimson scale-[1.02]' : 'border-slate-800 bg-slateArmor/50'
              }`}
            >
              <div className="flex items-center gap-2 text-crimson font-orbitron text-xs font-bold mb-2">
                <Zap className="h-4 w-4" /> 3. ACT (OUTPUT)
              </div>
              <p className="text-xs text-slate-200 font-medium">
                {lang === 'en' ? activeSim.actionNameEn : activeSim.actionNameSi}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: CYBER ANATOMY SVG MECHA-BOT */}
      {sub === 'anatomy' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 cyber-panel rounded-2xl p-5 flex flex-col items-center">
            <p className="text-xs font-rajdhani uppercase tracking-widest text-energon mb-3">
              {lang === 'en' ? 'Click any glowing Mecha-Bot zone to compare Human vs Robot' : 'Human සහ Robot සංසන්දනය බලන්න ඕනෑම කොටසක් Click කරන්න'}
            </p>
            <svg viewBox="0 0 320 340" className="w-full max-w-[320px] h-auto">
              {/* Glow Filter */}
              <defs>
                <filter id="cyberGlow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              {/* Antenna */}
              <line x1="160" y1="15" x2="160" y2="42" stroke="#00F0FF" strokeWidth="3" />
              <circle cx="160" cy="14" r="6" fill="#00F0FF" filter="url(#cyberGlow)" />

              {/* Head = Brain (Microcontroller) */}
              <g
                className="cursor-pointer"
                onClick={() => {
                  soundEngine.playClick();
                  setAnatomyPart('brain');
                }}
              >
                <rect
                  x="105"
                  y="42"
                  width="110"
                  height="68"
                  rx="14"
                  fill={anatomyPart === 'brain' ? '#0C3649' : '#111827'}
                  stroke="#00F0FF"
                  strokeWidth={anatomyPart === 'brain' ? 3.5 : 2}
                />
                <text x="160" y="62" textAnchor="middle" fill="#00F0FF" fontSize="10" fontWeight="bold">
                  MCU BRAIN
                </text>
              </g>

              {/* Visor = Sensors */}
              <g
                className="cursor-pointer"
                onClick={() => {
                  soundEngine.playClick();
                  setAnatomyPart('sensors');
                }}
              >
                <rect
                  x="118"
                  y="70"
                  width="84"
                  height="24"
                  rx="8"
                  fill={anatomyPart === 'sensors' ? '#452A06' : '#0B1220'}
                  stroke="#FFB800"
                  strokeWidth={anatomyPart === 'sensors' ? 3.5 : 2}
                />
                <circle cx="140" cy="82" r="6" fill="#FFB800" />
                <circle cx="180" cy="82" r="6" fill="#FFB800" />
              </g>

              {/* Torso = Power Core (Battery) */}
              <g
                className="cursor-pointer"
                onClick={() => {
                  soundEngine.playClick();
                  setAnatomyPart('power');
                }}
              >
                <polygon
                  points="92,120 228,120 212,228 108,228"
                  fill={anatomyPart === 'power' ? '#073628' : '#111827'}
                  stroke="#10B981"
                  strokeWidth={anatomyPart === 'power' ? 3.5 : 2}
                />
                <circle cx="160" cy="172" r="24" fill="#070B14" stroke="#10B981" strokeWidth="2.5" />
                <text x="160" y="176" textAnchor="middle" fill="#10B981" fontSize="10" fontWeight="bold">
                  5V / 12V
                </text>
              </g>

              {/* Arms & Legs = Actuators (Servos & DC Motors) */}
              <g
                className="cursor-pointer"
                onClick={() => {
                  soundEngine.playClick();
                  setAnatomyPart('actuators');
                }}
              >
                <rect
                  x="50"
                  y="126"
                  width="32"
                  height="92"
                  rx="10"
                  fill={anatomyPart === 'actuators' ? '#460B1E' : '#111827'}
                  stroke="#FF2A5F"
                  strokeWidth={anatomyPart === 'actuators' ? 3.5 : 2}
                />
                <rect
                  x="238"
                  y="126"
                  width="32"
                  height="92"
                  rx="10"
                  fill={anatomyPart === 'actuators' ? '#460B1E' : '#111827'}
                  stroke="#FF2A5F"
                  strokeWidth={anatomyPart === 'actuators' ? 3.5 : 2}
                />
                <rect
                  x="114"
                  y="236"
                  width="36"
                  height="86"
                  rx="8"
                  fill={anatomyPart === 'actuators' ? '#460B1E' : '#111827'}
                  stroke="#FF2A5F"
                  strokeWidth={anatomyPart === 'actuators' ? 3.5 : 2}
                />
                <rect
                  x="170"
                  y="236"
                  width="36"
                  height="86"
                  rx="8"
                  fill={anatomyPart === 'actuators' ? '#460B1E' : '#111827'}
                  stroke="#FF2A5F"
                  strokeWidth={anatomyPart === 'actuators' ? 3.5 : 2}
                />
                <text x="160" y="285" textAnchor="middle" fill="#FF2A5F" fontSize="9" fontWeight="bold">
                  MOTORS
                </text>
              </g>
            </svg>
          </div>

          <div className="lg:col-span-6 cyber-panel rounded-2xl p-6 flex flex-col justify-between space-y-5">
            <div className="grid grid-cols-2 gap-2">
              {(['brain', 'sensors', 'actuators', 'power'] as AnatomyPartId[]).map((pid) => (
                <button
                  key={pid}
                  onClick={() => {
                    soundEngine.playClick();
                    setAnatomyPart(pid);
                  }}
                  className={`rounded-lg border px-3 py-2 text-xs font-rajdhani font-bold uppercase transition ${
                    anatomyPart === pid
                      ? 'border-energon bg-energon/15 text-white'
                      : 'border-slate-700 bg-slateArmor/60 text-slate-400 hover:text-white'
                  }`}
                >
                  {lang === 'en' ? ANATOMY_PARTS[pid].humanEn : ANATOMY_PARTS[pid].humanSi}
                </button>
              ))}
            </div>

            <div className="rounded-xl border border-slate-700/80 bg-[#070B14]/80 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-rajdhani uppercase tracking-widest text-slate-400">
                  {lang === 'en' ? 'HUMAN BODY' : 'මිනිස් ශරීරය'}:{' '}
                  <strong className="text-white">{lang === 'en' ? activeAnat.humanEn : activeAnat.humanSi}</strong>
                </span>
                <span className="rounded-full px-2.5 py-0.5 text-xs font-bold" style={{ backgroundColor: `${activeAnat.color}22`, color: activeAnat.color }}>
                  = ROBOT PART
                </span>
              </div>
              <h3 className="font-hud text-lg font-bold" style={{ color: activeAnat.color }}>
                {lang === 'en' ? activeAnat.robotEn : activeAnat.robotSi}
              </h3>
              <p className="text-sm text-slate-200 leading-relaxed">
                {mode === 'cadet'
                  ? lang === 'en'
                    ? activeAnat.cadetEn
                    : activeAnat.cadetSi
                  : lang === 'en'
                  ? activeAnat.engEn
                  : activeAnat.engSi}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: CORE CONCEPTS INTERACTIVE CARDS */}
      {sub === 'concepts' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Card 1: Digital (0/1) Interactive Switch */}
          <div className="cyber-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-energon font-hud font-bold">
                <Binary className="h-5 w-5" /> Digital Signal (0 / 1)
              </div>
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setDigitalBit(digitalBit === 1 ? 0 : 1);
                }}
                className={`rounded-lg px-3 py-1 font-orbitron text-xs font-bold transition ${
                  digitalBit === 1 ? 'bg-energon text-gunmetal' : 'bg-slate-800 text-slate-400'
                }`}
              >
                {digitalBit === 1 ? 'HIGH (1 • 5V)' : 'LOW (0 • 0V)'}
              </button>
            </div>
            <p className="text-sm text-slate-300">
              {lang === 'en'
                ? 'Digital pins only know TWO states: ON (1 / HIGH) or OFF (0 / LOW) — just like a bedroom light switch.'
                : 'Digital Pins වලට තියෙන්නේ අවස්ථා දෙකයි: ON (1 / HIGH) හෝ OFF (0 / LOW) — හරියට ගෙදර ලයිට් Switch එකක් වගේ.'}
            </p>
          </div>

          {/* Card 2: Analog Signal Interactive Slider */}
          <div className="cyber-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-spark font-hud font-bold">
                <Activity className="h-5 w-5" /> Analog Signal (Smooth)
              </div>
              <span className="font-orbitron text-xs text-spark">
                {analogVal} / 1023 ({((analogVal / 1023) * 5).toFixed(2)}V)
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1023}
              value={analogVal}
              onChange={(e) => setAnalogVal(Number(e.target.value))}
              className="w-full accent-[#FFB800]"
            />
            <p className="text-sm text-slate-300">
              {lang === 'en'
                ? 'Analog signals vary smoothly like a volume knob! Arduino Uno reads 0–1023 (10-bit), while ESP32 reads 0–4095 (12-bit).'
                : 'Analog සංඥා රේඩියෝ Volume Knob එකක් වගේ ක්‍රමයෙන් වෙනස් වෙනවා! Arduino Uno 0–1023 දක්වාත්, ESP32 0–4095 දක්වාත් මනිනවා.'}
            </p>
          </div>

          {/* Card 3: Power & Circuits */}
          <div className="cyber-panel rounded-2xl p-5 space-y-2">
            <div className="flex items-center gap-2 text-matrixGreen font-hud font-bold">
              <BatteryCharging className="h-5 w-5" /> {lang === 'en' ? 'Power, Voltage & GND' : 'Power, Voltage සහ GND'}
            </div>
            <p className="text-sm text-slate-300">
              {lang === 'en'
                ? 'Electricity only flows in a complete closed loop from Positive (+5V/3.3V) back to Negative (GND). Always use Resistors with LEDs and share Common GND across batteries!'
                : 'විදුලිය ගලා යන්නේ Positive (+) සිට Negative (GND) දක්වා සම්පූර්ණ වළල්ලක් (Circuit) තියෙනවා නම් විතරයි. LED වලට හැමවිටම Resistor දාන්න, Motor Battery වලට Common GND දාන්න!'}
            </p>
          </div>

          {/* Card 4: Algorithms */}
          <div className="cyber-panel rounded-2xl p-5 space-y-2">
            <div className="flex items-center gap-2 text-crimson font-hud font-bold">
              <GitBranch className="h-5 w-5" /> {lang === 'en' ? 'Algorithms (Robot Recipes)' : 'Algorithms (Robot උපදෙස් මාලාව)'}
            </div>
            <p className="text-sm text-slate-300">
              {lang === 'en'
                ? 'An Algorithm is a clear step-by-step recipe of decisions (IF / ELSE) and repeats (Loops) that turns metal parts into an intelligent machine.'
                : 'Algorithm එකක් කියන්නේ Robot කෙනෙක්ට පියවරෙන් පියවර කරන්න ඕනේ දේ (IF / ELSE තීරණ සහ Loops) පැහැදිලිව කියලා දෙන සැලැස්මයි.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
