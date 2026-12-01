import React, { useState } from 'react';
import { Blocks, Terminal, ArrowLeftRight, CheckCircle2 } from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import { UI_TEXT } from '../../data/translations';
import { soundEngine } from '../../utils/soundEngine';

type ConsoleSub = 'pictoblox' | 'arduino' | 'translator';
type BehaviorId = 'blink' | 'obstacle' | 'servo';

const PICTO_ZONES = [
  {
    id: 'palette',
    label: '1. Block Palette',
    color: '#3B82F6',
    en: 'Color-coded LEGO-like command blocks sorted by Motion, Control, Sensors, and Arduino/ESP32 Pins — zero typing errors!',
    si: 'වර්ණ අනුව වෙන් කරපු LEGO වගේ Code Blocks මෙතන තියෙනවා (Control, Sensors, Pins) — Type කරද්දී වරදින්නේ නෑ!'
  },
  {
    id: 'script',
    label: '2. Scripting Area',
    color: '#F59E0B',
    en: 'Drag and snap blocks together here from top to bottom to build your robot algorithm visually.',
    si: 'Blocks ටික ඇදලා උඩ සිට පහළට එකට සම්බන්ධ කරලා Robot ගේ වැඩපිළිවෙළ (Algorithm) හදන්නේ මෙතන.'
  },
  {
    id: 'stage',
    label: '3. Stage & Sprite',
    color: '#10B981',
    en: 'Shows live virtual animations, sensor values, and Tobi/Robot sprites reacting in Stage Mode!',
    si: 'Stage Mode එකේදී Robot ගේ Sensor අගයන් සහ Animation කෙලින්ම තිරය මත පෙන්වනවා.'
  },
  {
    id: 'board',
    label: '4. Board Selector',
    color: '#00F0FF',
    en: 'Choose your exact Microcontroller (Arduino Uno, Nano, or ESP32) so PictoBlox loads the matching Pin blocks.',
    si: 'ඔයා පාවිච්චි කරන Microcontroller එක (Arduino Uno හෝ ESP32) තෝරන්නේ මෙතනින්.'
  },
  {
    id: 'mode',
    label: '5. Stage vs Upload Mode',
    color: '#FF2A5F',
    en: 'Stage Mode runs live over USB cable; Upload Mode flashes the code permanently inside your robot so it works wirelessly on batteries!',
    si: 'Stage Mode USB වයර් එකෙන් live වැඩ කරනවා; Upload Mode එකෙන් Code එක Robot ඇතුළටම දාලා Battery එකෙන් තනියම දුවන්න පුළුවන්!'
  }
];

const IDE_ZONES = [
  {
    id: 'verify',
    label: '1. Verify / Compile (✓)',
    color: '#00F0FF',
    en: 'Checks your C++ syntax for typos (like missing semicolons ;) and compiles it into Microcontroller machine code.',
    si: 'ඔයා ලියපු C++ Code එකේ අකුරු හෝ සලකුණු (;) වැරදි තියෙනවද කියලා පරීක්ෂා (Compile) කරනවා.'
  },
  {
    id: 'upload',
    label: '2. Upload Button (→)',
    color: '#FFB800',
    en: 'Compiles and flashes your program over USB directly into the Arduino/ESP32 Flash memory.',
    si: 'Code එක Compile කරලා USB වයර් එක හරහා Arduino/ESP32 එකේ Memory එක ඇතුළට Upload කරනවා.'
  },
  {
    id: 'boardport',
    label: '3. Board & COM Port',
    color: '#10B981',
    en: 'Select the right Board AND active COM/USB Port (e.g., COM4). Wrong port is the #1 reason uploads fail!',
    si: 'නිවැරදි Board එක සහ COM Port එක (උදා: COM4) තෝරන්න. Port එක වැරදුණොත් Upload වෙන්නේ නෑ!'
  },
  {
    id: 'editor',
    label: '4. Code Editor (setup & loop)',
    color: '#A855F7',
    en: 'Write full-power C++ code! void setup() runs ONCE at boot; void loop() runs continuously forever.',
    si: 'සම්පූර්ණ C++ Code ලියන තැන. void setup() එක පාරක්ද, void loop() දිගින් දිගටමද ක්‍රියාත්මක වෙනවා.'
  },
  {
    id: 'serial',
    label: '5. Serial Monitor (🔍)',
    color: '#FF2A5F',
    en: 'Live text dashboard printing real-time sensor readings (like Ultrasonic cm or LDR values) from your robot to your PC!',
    si: 'Robot ගේ Sensors වලින් එන අගයන් (දුර, ආලෝකය) Live තිරයේ බලාගෙන වැරදි හදන්න (Debug) උදව් වෙනවා!'
  }
];

interface PairLine {
  blockColor: string;
  blockText: string;
  cppLine: string;
  explainEn: string;
  explainSi: string;
}

const TRANSLATIONS_MAP: Record<BehaviorId, { titleEn: string; titleSi: string; pairs: PairLine[] }> = {
  blink: {
    titleEn: 'Blink LED (Pin 13)',
    titleSi: 'LED එක Blink කිරීම (Pin 13)',
    pairs: [
      {
        blockColor: '#FFB800',
        blockText: 'when Arduino Uno starts up',
        cppLine: 'void setup() { pinMode(13, OUTPUT); }',
        explainEn: 'Configures Digital Pin 13 as an OUTPUT once when the robot powers on.',
        explainSi: 'Robot ON වෙද්දී එක පාරක් Pin 13 OUTPUT එකක් විදියට සකසනවා.'
      },
      {
        blockColor: '#F59E0B',
        blockText: 'forever {',
        cppLine: 'void loop() {',
        explainEn: 'Starts an infinite loop so the robot repeats these commands nonstop.',
        explainSi: 'දිගින් දිගටම නොනවත්වා ක්‍රියාත්මක වන Loop එක ආරම්භ කරනවා.'
      },
      {
        blockColor: '#00F0FF',
        blockText: '  set digital pin (13) output as [HIGH]',
        cppLine: '  digitalWrite(13, HIGH);',
        explainEn: 'Sends 5V to Pin 13 — LED switches ON!',
        explainSi: 'Pin 13 ට 5V ලබා දී LED එක දල්වනවා.'
      },
      {
        blockColor: '#F97316',
        blockText: '  wait (1) seconds',
        cppLine: '  delay(1000);',
        explainEn: 'Pauses for 1000 milliseconds (= 1 second).',
        explainSi: 'තත්පර 1ක් (1000ms) රැඳී සිටිනවා.'
      },
      {
        blockColor: '#00F0FF',
        blockText: '  set digital pin (13) output as [LOW]',
        cppLine: '  digitalWrite(13, LOW); delay(1000); }',
        explainEn: 'Cuts voltage to 0V (LED OFF), waits 1 second, and loops back.',
        explainSi: 'විදුලිය 0V කරලා (LED OFF) තත්පර 1ක් ඉඳලා ආපහු මුලට යනවා.'
      }
    ]
  },
  obstacle: {
    titleEn: 'Stop if Obstacle < 20cm',
    titleSi: 'බාධකය < 20cm නම් නැවැත්වීම',
    pairs: [
      {
        blockColor: '#06B6D4',
        blockText: 'set [dist] to (ultrasonic Trig:9 Echo:10 cm)',
        cppLine: 'float dist = readUltrasonic(9, 10);',
        explainEn: 'Measures distance to the nearest object in centimeters and stores it in variable "dist".',
        explainSi: 'Ultrasonic Sensor එකෙන් ඉදිරියේ බාධකයට දුර මැනලා "dist" variable එකේ තියාගන්නවා.'
      },
      {
        blockColor: '#F59E0B',
        blockText: 'if <(dist) < (20)> then',
        cppLine: 'if (dist < 20.0) {',
        explainEn: 'Decision check: Is the wall closer than 20 centimeters?',
        explainSi: 'තීරණය පරීක්ෂා කිරීම: බිත්තිය 20 cm වලට වඩා ළඟද?'
      },
      {
        blockColor: '#FF2A5F',
        blockText: '  STOP Robot Motors (IN1–IN4 LOW)',
        cppLine: '  stopMotors();',
        explainEn: 'Emergency brake! Cuts power to both drive wheels immediately.',
        explainSi: 'හදිසි තිරිංග! රෝද දෙකම වහාම නවත්වනවා.'
      },
      {
        blockColor: '#F59E0B',
        blockText: 'else',
        cppLine: '} else {',
        explainEn: 'Otherwise (when path is clear >= 20cm)...',
        explainSi: 'එසේ නොවේ නම් (පාර පැහැදිලි නම්)...'
      },
      {
        blockColor: '#10B981',
        blockText: '  DRIVE Forward at speed (180)',
        cppLine: '  driveForward(180); }',
        explainEn: 'Keeps cruising smoothly forward using PWM speed 180/255.',
        explainSi: 'PWM වේගය 180 ට ඉදිරියටම ගමන් කරනවා.'
      }
    ]
  },
  servo: {
    titleEn: 'Sweep Servo 0° ↔ 180°',
    titleSi: 'Servo Motor එක 0° ↔ 180° කරකැවීම',
    pairs: [
      {
        blockColor: '#A855F7',
        blockText: 'attach Servo on PWM pin (9)',
        cppLine: 'myServo.attach(9);',
        explainEn: 'Links the Servo object to hardware PWM Pin 9.',
        explainSi: 'Servo Motor එක PWM Pin 9 ට සම්බන්ධ කර හඳුන්වා දෙනවා.'
      },
      {
        blockColor: '#00F0FF',
        blockText: 'set servo on pin (9) to (0) degrees',
        cppLine: 'myServo.write(0);',
        explainEn: 'Rotates the servo horn to its 0° start position.',
        explainSi: 'Servo අත 0° ආරම්භක කෝණයට හරවනවා.'
      },
      {
        blockColor: '#F97316',
        blockText: 'wait (1) seconds',
        cppLine: 'delay(1000);',
        explainEn: 'Gives the mechanical gears time to reach 0°.',
        explainSi: 'Gears වලට 0° ට යන්න තත්පර 1ක් කාලය දෙනවා.'
      },
      {
        blockColor: '#00F0FF',
        blockText: 'set servo on pin (9) to (180) degrees',
        cppLine: 'myServo.write(180);',
        explainEn: 'Sweeps the horn all the way to 180°!',
        explainSi: 'Servo අත සම්පූර්ණයෙන්ම 180° දක්වා කරකවනවා!'
      },
      {
        blockColor: '#F97316',
        blockText: 'wait (1) seconds',
        cppLine: 'delay(1000);',
        explainEn: 'Holds at 180° before sweeping back in the loop.',
        explainSi: 'තත්පර 1ක් රැඳී සිට නැවත 0° වෙත හැරෙනවා.'
      }
    ]
  }
};

export const CommandConsoleTab: React.FC = () => {
  const { lang } = useAcademy();
  const [sub, setSub] = useState<ConsoleSub>('pictoblox');
  const [activePicto, setActivePicto] = useState<string>('palette');
  const [activeIde, setActiveIde] = useState<string>('editor');
  const [behavior, setBehavior] = useState<BehaviorId>('blink');
  const [hoveredRow, setHoveredRow] = useState<number>(0);

  const selPicto = PICTO_ZONES.find((z) => z.id === activePicto) ?? PICTO_ZONES[0];
  const selIde = IDE_ZONES.find((z) => z.id === activeIde) ?? IDE_ZONES[0];
  const currentTrans = TRANSLATIONS_MAP[behavior];
  const activePair = currentTrans.pairs[hoveredRow] ?? currentTrans.pairs[0];

  return (
    <div className="space-y-6">
      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2">
        {(['pictoblox', 'arduino', 'translator'] as ConsoleSub[]).map((s) => (
          <button
            key={s}
            onClick={() => {
              soundEngine.playClick();
              setSub(s);
            }}
            className={`chamfer-btn px-4 py-2 text-xs md:text-sm font-rajdhani font-bold uppercase tracking-wider transition ${
              sub === s
                ? 'bg-energon text-gunmetal shadow-energon'
                : 'border border-energon/30 bg-slateArmor/80 text-slate-300 hover:border-energon'
            }`}
          >
            {UI_TEXT.consoleSub[s][lang]}
          </button>
        ))}
      </div>

      {/* SUB-TAB 1: PICTOBLOX ANNOTATED UI */}
      {sub === 'pictoblox' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 cyber-panel rounded-2xl p-4 space-y-3">
            {/* Mockup Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#1A103D] border border-purple-500/40 px-3 py-2 text-xs">
              <div className="flex items-center gap-2 font-orbitron font-bold text-purple-200">
                <Blocks className="h-4 w-4 text-spark" /> PictoBlox Studio
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setActivePicto('board');
                  }}
                  className={`rounded px-2.5 py-1 font-bold transition ${
                    activePicto === 'board' ? 'bg-energon text-gunmetal ring-2 ring-white' : 'bg-purple-800/80 text-white'
                  }`}
                >
                  4. Board: Arduino Uno ▾
                </button>
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setActivePicto('mode');
                  }}
                  className={`rounded px-2.5 py-1 font-bold transition ${
                    activePicto === 'mode' ? 'bg-crimson text-white ring-2 ring-white' : 'bg-rose-900/70 text-rose-200'
                  }`}
                >
                  5. Stage / Upload Mode
                </button>
              </div>
            </div>

            {/* Mockup 3-column workspace */}
            <div className="grid grid-cols-12 gap-2 min-h-[260px]">
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setActivePicto('palette');
                }}
                className={`col-span-4 rounded-xl border p-3 text-left flex flex-col gap-2 transition ${
                  activePicto === 'palette' ? 'border-blue-400 bg-blue-950/50 ring-2 ring-blue-400' : 'border-slate-700 bg-slateArmor/70'
                }`}
              >
                <span className="text-[11px] font-bold text-blue-300">1. Block Palette</span>
                <div className="rounded bg-amber-500/90 px-2 py-1 text-[10px] font-bold text-slate-950">when Uno starts</div>
                <div className="rounded bg-orange-500/90 px-2 py-1 text-[10px] font-bold text-slate-950">forever</div>
                <div className="rounded bg-cyan-500/90 px-2 py-1 text-[10px] font-bold text-slate-950">set pin 13 HIGH</div>
                <div className="rounded bg-emerald-500/90 px-2 py-1 text-[10px] font-bold text-slate-950">read Ultrasonic</div>
              </button>

              <button
                onClick={() => {
                  soundEngine.playClick();
                  setActivePicto('script');
                }}
                className={`col-span-5 rounded-xl border p-3 text-left flex flex-col justify-between transition ${
                  activePicto === 'script' ? 'border-amber-400 bg-amber-950/30 ring-2 ring-amber-400' : 'border-slate-700 bg-[#0B1220]'
                }`}
              >
                <span className="text-[11px] font-bold text-amber-300">2. Scripting Area</span>
                <div className="space-y-1.5 my-auto">
                  <div className="rounded-t-lg bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-slate-950">when Arduino Uno starts up</div>
                  <div className="ml-2 rounded bg-orange-500 px-2.5 py-1 text-[11px] font-bold text-slate-950">forever</div>
                  <div className="ml-5 rounded bg-cyan-400 px-2.5 py-1 text-[11px] font-bold text-slate-950">set pin (13) [HIGH]</div>
                  <div className="ml-5 rounded bg-orange-400 px-2.5 py-1 text-[11px] font-bold text-slate-950">wait (1) sec</div>
                </div>
              </button>

              <button
                onClick={() => {
                  soundEngine.playClick();
                  setActivePicto('stage');
                }}
                className={`col-span-3 rounded-xl border p-3 text-left flex flex-col justify-between transition ${
                  activePicto === 'stage' ? 'border-emerald-400 bg-emerald-950/30 ring-2 ring-emerald-400' : 'border-slate-700 bg-slateArmor/70'
                }`}
              >
                <span className="text-[11px] font-bold text-emerald-300">3. Stage</span>
                <div className="my-auto flex flex-col items-center">
                  <div className="h-12 w-12 rounded-full border-2 border-energon bg-energon/20 flex items-center justify-center font-orbitron text-xs text-energon">
                    BOT
                  </div>
                  <span className="mt-2 text-[10px] text-slate-400">Live Preview</span>
                </div>
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 cyber-panel rounded-2xl p-5 space-y-4">
            <h3 className="font-hud text-base font-bold" style={{ color: selPicto.color }}>
              {selPicto.label}
            </h3>
            <p className="text-sm text-slate-200">{lang === 'en' ? selPicto.en : selPicto.si}</p>
            <div className="rounded-xl border border-matrixGreen/30 bg-matrixGreen/10 p-3.5 space-y-1.5 text-xs text-slate-200">
              <div className="font-bold text-matrixGreen flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" /> {lang === 'en' ? 'Best for Beginners (Ages 5–11)' : 'ආරම්භකයන්ට හොඳම ඇයි? (අවු. 5–11)'}
              </div>
              <p>
                {lang === 'en'
                  ? 'Zero semicolon/syntax bugs, instant visual feedback, and one-click Python/C++ preview!'
                  : 'Code type කරද්දී වෙන සුළු වැරදි නැති නිසා Robotics logic ඉක්මනින්ම ඉගෙන ගන්න පුළුවන්!'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: ARDUINO IDE ANNOTATED UI */}
      {sub === 'arduino' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 cyber-panel rounded-2xl p-4 space-y-3">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#0D2B36] border border-energon/40 px-3 py-2 text-xs">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setActiveIde('verify');
                  }}
                  className={`rounded-full px-3 py-1 font-bold ${
                    activeIde === 'verify' ? 'bg-energon text-gunmetal ring-2 ring-white' : 'bg-cyan-900 text-cyan-200'
                  }`}
                >
                  ✓ 1. Verify
                </button>
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setActiveIde('upload');
                  }}
                  className={`rounded-full px-3 py-1 font-bold ${
                    activeIde === 'upload' ? 'bg-spark text-gunmetal ring-2 ring-white' : 'bg-amber-900/80 text-amber-200'
                  }`}
                >
                  → 2. Upload
                </button>
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setActiveIde('boardport');
                  }}
                  className={`rounded px-2.5 py-1 font-mono ${
                    activeIde === 'boardport' ? 'bg-matrixGreen text-gunmetal ring-2 ring-white' : 'bg-slate-800 text-slate-200'
                  }`}
                >
                  3. Arduino Uno • COM4 ▾
                </button>
              </div>
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setActiveIde('serial');
                }}
                className={`rounded px-2.5 py-1 font-bold ${
                  activeIde === 'serial' ? 'bg-crimson text-white ring-2 ring-white' : 'bg-rose-900/70 text-rose-200'
                }`}
              >
                🔍 5. Serial Monitor
              </button>
            </div>

            {/* Code Editor Mock */}
            <button
              onClick={() => {
                soundEngine.playClick();
                setActiveIde('editor');
              }}
              className={`w-full rounded-xl border p-4 text-left font-mono text-xs leading-relaxed transition ${
                activeIde === 'editor' ? 'border-purple-400 bg-[#0A0F1C] ring-2 ring-purple-400' : 'border-slate-700 bg-[#070B14]'
              }`}
            >
              <div className="text-purple-300 font-bold mb-2">4. C++ Code Editor (sketch_cyberbot.ino)</div>
              <pre className="text-slate-200 overflow-x-auto">{`void setup() {
  Serial.begin(9600);      // Open Serial telemetry
  pinMode(13, OUTPUT);     // Configure LED Pin
}

void loop() {
  digitalWrite(13, HIGH);  // Turn ON
  Serial.println("ENERGON PULSE ON");
  delay(1000);
}`}</pre>
            </button>
          </div>

          <div className="lg:col-span-4 cyber-panel rounded-2xl p-5 space-y-4">
            <h3 className="font-hud text-base font-bold flex items-center gap-2" style={{ color: selIde.color }}>
              <Terminal className="h-4 w-4" /> {selIde.label}
            </h3>
            <p className="text-sm text-slate-200">{lang === 'en' ? selIde.en : selIde.si}</p>
            <div className="rounded-xl border border-spark/35 bg-spark/10 p-3.5 text-xs text-slate-200">
              <strong className="text-spark block mb-1">
                {lang === 'en' ? 'Why Pro Engineers Use Arduino IDE (Ages 11–16+):' : 'Arduino IDE වල වාසි (අවු. 11–16+):'}
              </strong>
              {lang === 'en'
                ? 'Full access to thousands of hardware libraries (ESP32Servo, WiFi, OLED), faster execution, and real-world C++ skills!'
                : 'WiFi, OLED, ESP32Servo වගේ Libraries දහස් ගණනක් පාවිච්චි කරන්නත්, සැබෑ C++ Programming ඉගෙන ගන්නත් හොඳම ක්‍රමය!'}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: LOGIC TRANSLATOR (BLOCKS <-> C++) */}
      {sub === 'translator' && (
        <div className="cyber-panel rounded-2xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-energon font-hud font-bold">
              <ArrowLeftRight className="h-5 w-5" />
              {lang === 'en' ? 'Hover or click any row to compare Blocks vs C++ line-by-line!' : 'ඕනෑම පේළියක් Click හෝ Hover කරලා Blocks සහ C++ සංසන්දනය කරන්න!'}
            </div>
            <div className="flex flex-wrap gap-2">
              {(['blink', 'obstacle', 'servo'] as BehaviorId[]).map((b) => (
                <button
                  key={b}
                  onClick={() => {
                    soundEngine.playClick();
                    setBehavior(b);
                    setHoveredRow(0);
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                    behavior === b ? 'border-spark bg-spark/20 text-spark' : 'border-slate-700 text-slate-300'
                  }`}
                >
                  {lang === 'en' ? TRANSLATIONS_MAP[b].titleEn : TRANSLATIONS_MAP[b].titleSi}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            {currentTrans.pairs.map((row, idx) => {
              const active = hoveredRow === idx;
              return (
                <div
                  key={idx}
                  onMouseEnter={() => setHoveredRow(idx)}
                  onClick={() => {
                    soundEngine.playClick();
                    setHoveredRow(idx);
                  }}
                  className={`grid grid-cols-1 md:grid-cols-2 gap-3 rounded-xl border p-2.5 cursor-pointer transition ${
                    active ? 'border-energon bg-energon/10 shadow-energon' : 'border-slate-800 bg-[#070B14]/70 hover:border-slate-600'
                  }`}
                >
                  {/* PictoBlox Scratch-Style Block */}
                  <div
                    className="rounded-lg px-3 py-2 text-xs font-bold text-slate-950 shadow-sm"
                    style={{ backgroundColor: row.blockColor }}
                  >
                    {row.blockText}
                  </div>
                  {/* Synced Arduino C++ Line */}
                  <div className="rounded-lg bg-[#0C1222] border border-slate-700/80 px-3 py-2 font-mono text-xs text-energon overflow-x-auto">
                    {row.cppLine}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl border border-spark/40 bg-spark/10 p-4 text-sm text-slate-100">
            <span className="font-orbitron text-xs font-bold text-spark uppercase mr-2">
              {lang === 'en' ? `LINE ${hoveredRow + 1} LOGIC:` : `පේළිය ${hoveredRow + 1} පැහැදිලි කිරීම:`}
            </span>
            {lang === 'en' ? activePair.explainEn : activePair.explainSi}
          </div>
        </div>
      )}
    </div>
  );
};
