import { BiText, BoardType, MissionTier } from '../types';

export interface WireRow {
  id: string;
  componentPin: string;
  boardPin: string;
  fromAnchor: string;
  toAnchor: string;
  signalType: 'power' | 'gnd' | 'input' | 'output';
  wireColor: 'red' | 'black' | 'cyan' | 'amber' | 'green' | 'purple';
  note: BiText;
}

export interface PictoBlock {
  category: 'hat' | 'control' | 'pin' | 'sensor' | 'actuator';
  text: string;
  indent?: number;
}

export interface MissionData {
  id: string;
  level: number;
  tier: MissionTier;
  codeName: string;
  title: BiText;
  briefing: BiText;
  components: BiText[];
  safetyAlert: Record<BoardType, BiText>;
  wiring: Record<BoardType, WireRow[]>;
  code: Record<BoardType, string>;
  pictoBlocks: Record<BoardType, PictoBlock[]>;
  logicSteps: BiText[];
}

export const MISSIONS: MissionData[] = [
  {
    id: 'mission-01',
    level: 1,
    tier: 'cadet',
    codeName: 'MISSION 01',
    title: { en: 'Energon Pulse — Blinking an LED', si: 'Energon Pulse — LED එකක් Blink කිරීම' },
    briefing: {
      en: 'Activate your very first Digital Output! Program the Microcontroller to pulse an Energon LED ON and OFF every second like a robot heartbeat.',
      si: 'ඔයාගේ පළවෙනි Digital Output එක වැඩ කරවමු! Robot කෙනෙක්ගේ හෘද ස්පන්දනය වගේ සෑම තත්පරයකටම වරක් LED එක ON සහ OFF වෙන්න Code ලියමු.'
    },
    components: [
      { en: '1× Microcontroller (Arduino Uno or ESP32)', si: '1× Microcontroller (Arduino Uno හෝ ESP32)' },
      { en: '1× 5mm LED (Cyan/Blue/Red)', si: '1× 5mm LED බල්බයක්' },
      { en: '1× 220Ω Current-Limiting Resistor', si: '1× 220Ω Resistor එකක් (LED ආරක්ෂාවට)' },
      { en: 'Breadboard + 2× Male-to-Male Jumper Wires', si: 'Breadboard + Jumper Wires 2ක්' }
    ],
    safetyAlert: {
      uno: {
        en: 'ALWAYS connect a 220Ω Resistor in series with the LED! Without it, 5V will burn the LED in seconds.',
        si: 'හැමවිටම LED එකට 220Ω Resistor එකක් සම්බන්ධ කරන්න! Resistor එක නැතුව 5V දුන්නොත් LED එක තත්පර කිහිපයකින් පිච්චෙනවා.'
      },
      esp32: {
        en: 'Even at 3.3V, ALWAYS use a 220Ω Resistor to protect both the LED and the ESP32 GPIO pin (max 12mA recommended).',
        si: '3.3V වුණත් LED එක සහ ESP32 GPIO Pin එක ආරක්ෂා කරන්න අනිවාර්යයෙන්ම 220Ω Resistor එකක් සම්බන්ධ කරන්න.'
      }
    },
    wiring: {
      uno: [
        {
          id: 'm01-uno-led-sig',
          componentPin: 'LED (+) via 220Ω',
          boardPin: 'D13',
          fromAnchor: 'D13',
          toAnchor: 'LED1_RES_IN',
          signalType: 'output',
          wireColor: 'cyan',
          note: { en: 'Digital Output signal', si: 'Digital Output signal එක' }
        },
        {
          id: 'm01-uno-led-gnd',
          componentPin: 'LED Short Leg (-)',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'LED1_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Ground return path', si: 'Negative (GND) සම්බන්ධතාව' }
        }
      ],
      esp32: [
        {
          id: 'm01-esp32-led-sig',
          componentPin: 'LED (+) via 220Ω',
          boardPin: 'GPIO 2',
          fromAnchor: 'GPIO2',
          toAnchor: 'LED1_RES_IN',
          signalType: 'output',
          wireColor: 'cyan',
          note: { en: 'Also drives onboard blue LED', si: 'Board එකේ blue LED එකටත් සම්බන්ධයි' }
        },
        {
          id: 'm01-esp32-led-gnd',
          componentPin: 'LED Short Leg (-)',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'LED1_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Ground return path', si: 'Negative (GND) සම්බන්ධතාව' }
        }
      ]
    },
    code: {
      uno: `// MISSION 01: Energon Pulse (Arduino Uno)
const int LED_PIN = 13;

void setup() {
  pinMode(LED_PIN, OUTPUT); // Set D13 as Output
}

void loop() {
  digitalWrite(LED_PIN, HIGH); // Energon ON (5V)
  delay(1000);                 // Wait 1 second
  digitalWrite(LED_PIN, LOW);  // Energon OFF (0V)
  delay(1000);                 // Wait 1 second
}`,
      esp32: `// MISSION 01: Energon Pulse (ESP32 DevKit V1)
const int LED_PIN = 2; // Onboard & external LED on GPIO 2

void setup() {
  pinMode(LED_PIN, OUTPUT); // Set GPIO 2 as Output
}

void loop() {
  digitalWrite(LED_PIN, HIGH); // Energon ON (3.3V)
  delay(1000);                 // Wait 1 second
  digitalWrite(LED_PIN, LOW);  // Energon OFF (0V)
  delay(1000);                 // Wait 1 second
}`
    },
    pictoBlocks: {
      uno: [
        { category: 'hat', text: 'when Arduino Uno starts up' },
        { category: 'control', text: 'forever', indent: 0 },
        { category: 'pin', text: 'set digital pin (13) output as [HIGH]', indent: 1 },
        { category: 'control', text: 'wait (1) seconds', indent: 1 },
        { category: 'pin', text: 'set digital pin (13) output as [LOW]', indent: 1 },
        { category: 'control', text: 'wait (1) seconds', indent: 1 }
      ],
      esp32: [
        { category: 'hat', text: 'when ESP32 starts up' },
        { category: 'control', text: 'forever', indent: 0 },
        { category: 'pin', text: 'set digital pin (2) output as [HIGH]', indent: 1 },
        { category: 'control', text: 'wait (1) seconds', indent: 1 },
        { category: 'pin', text: 'set digital pin (2) output as [LOW]', indent: 1 },
        { category: 'control', text: 'wait (1) seconds', indent: 1 }
      ]
    },
    logicSteps: [
      { en: 'setup() tells the Microcontroller that our LED pin will SEND electricity out (OUTPUT).', si: 'setup() කොටසින් Microcontroller එකට කියනවා LED Pin එක OUTPUT එකක් විදියට වැඩ කරන්න කියලා.' },
      { en: 'loop() turns the pin HIGH (electricity ON), waits 1000 milliseconds (1 second), then turns it LOW (OFF).', si: 'loop() ඇතුළේ Pin එක HIGH (ON) කරලා තත්පර 1ක් (1000ms) ඉඳලා ආයෙත් LOW (OFF) කරනවා.' },
      { en: 'Because it is inside loop(), this heartbeat repeats forever until power is removed.', si: 'මේක loop() ඇතුළේ තියෙන නිසා විදුලිය තියෙනකල් නොනවත්වා LED එක Blink වෙනවා.' }
    ]
  },

  {
    id: 'mission-02',
    level: 2,
    tier: 'cadet',
    codeName: 'MISSION 02',
    title: { en: 'Cyber Traffic Control — 3-LED Smart Signal', si: 'Cyber Traffic Control — 3-LED Traffic Light පද්ධතිය' },
    briefing: {
      en: 'Control multiple Digital Outputs in exact timing sequences! Build an automated Red → Yellow → Green highway traffic tower.',
      si: 'Digital Output Pin 3ක් නිවැරදි කාල සටහනකට අනුව පාලනය කරමු! ස්වයංක්‍රීයව වැඩ කරන Red → Yellow → Green Traffic Light පද්ධතියක් හදමු.'
    },
    components: [
      { en: '1× Microcontroller (Arduino Uno or ESP32)', si: '1× Microcontroller (Arduino Uno හෝ ESP32)' },
      { en: '3× LEDs (Red, Yellow, Green)', si: '3× LEDs (රතු, කහ, කොළ)' },
      { en: '3× 220Ω Resistors', si: '3× 220Ω Resistors (එක LED එකකට එක බැගින්)' },
      { en: 'Breadboard + 4× Jumper Wires', si: 'Breadboard + Jumper Wires 4ක්' }
    ],
    safetyAlert: {
      uno: {
        en: 'Use one separate 220Ω Resistor per LED and tie all three short legs (-) to the shared Breadboard GND rail.',
        si: 'හැම LED එකකටම වෙනම 220Ω Resistor එක බැගින් දාන්න. LED තුනේම කෙටි කකුල් (-) Breadboard එකේ GND පේළියට එකතු කරන්න.'
      },
      esp32: {
        en: 'Avoid GPIO 6–11 on ESP32 (connected to internal Flash memory). GPIO 25, 26, 27 are safe general-purpose outputs.',
        si: 'ESP32 එකේ GPIO 6–11 පාවිච්චි කරන්න එපා (ඒවා Flash Memory එකට සම්බන්ධයි). GPIO 25, 26, 27 ආරක්ෂිතයි.'
      }
    },
    wiring: {
      uno: [
        {
          id: 'm02-uno-red',
          componentPin: 'Red LED (+) via 220Ω',
          boardPin: 'D10',
          fromAnchor: 'D10',
          toAnchor: 'LED_RED_IN',
          signalType: 'output',
          wireColor: 'red',
          note: { en: 'STOP signal', si: 'STOP සංඥාව' }
        },
        {
          id: 'm02-uno-yel',
          componentPin: 'Yellow LED (+) via 220Ω',
          boardPin: 'D9',
          fromAnchor: 'D9',
          toAnchor: 'LED_YEL_IN',
          signalType: 'output',
          wireColor: 'amber',
          note: { en: 'READY signal', si: 'READY සංඥාව' }
        },
        {
          id: 'm02-uno-grn',
          componentPin: 'Green LED (+) via 220Ω',
          boardPin: 'D8',
          fromAnchor: 'D8',
          toAnchor: 'LED_GRN_IN',
          signalType: 'output',
          wireColor: 'green',
          note: { en: 'GO signal', si: 'GO සංඥාව' }
        },
        {
          id: 'm02-uno-gnd',
          componentPin: 'Breadboard (-) Rail',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'BB_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Shared LED cathode ground rail', si: 'LED 3ම පොදු GND පේළිය' }
        }
      ],
      esp32: [
        {
          id: 'm02-esp32-red',
          componentPin: 'Red LED (+) via 220Ω',
          boardPin: 'GPIO 25',
          fromAnchor: 'GPIO25',
          toAnchor: 'LED_RED_IN',
          signalType: 'output',
          wireColor: 'red',
          note: { en: 'STOP signal', si: 'STOP සංඥාව' }
        },
        {
          id: 'm02-esp32-yel',
          componentPin: 'Yellow LED (+) via 220Ω',
          boardPin: 'GPIO 26',
          fromAnchor: 'GPIO26',
          toAnchor: 'LED_YEL_IN',
          signalType: 'output',
          wireColor: 'amber',
          note: { en: 'READY signal', si: 'READY සංඥාව' }
        },
        {
          id: 'm02-esp32-grn',
          componentPin: 'Green LED (+) via 220Ω',
          boardPin: 'GPIO 27',
          fromAnchor: 'GPIO27',
          toAnchor: 'LED_GRN_IN',
          signalType: 'output',
          wireColor: 'green',
          note: { en: 'GO signal', si: 'GO සංඥාව' }
        },
        {
          id: 'm02-esp32-gnd',
          componentPin: 'Breadboard (-) Rail',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'BB_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Shared LED cathode ground rail', si: 'LED 3ම පොදු GND පේළිය' }
        }
      ]
    },
    code: {
      uno: `// MISSION 02: Cyber Traffic Control (Arduino Uno)
const int RED_PIN = 10;
const int YEL_PIN = 9;
const int GRN_PIN = 8;

void setup() {
  pinMode(RED_PIN, OUTPUT);
  pinMode(YEL_PIN, OUTPUT);
  pinMode(GRN_PIN, OUTPUT);
}

void loop() {
  // 1. RED (STOP)
  digitalWrite(RED_PIN, HIGH); digitalWrite(YEL_PIN, LOW); digitalWrite(GRN_PIN, LOW);
  delay(3000);

  // 2. YELLOW (GET READY)
  digitalWrite(RED_PIN, LOW); digitalWrite(YEL_PIN, HIGH); digitalWrite(GRN_PIN, LOW);
  delay(1200);

  // 3. GREEN (GO)
  digitalWrite(RED_PIN, LOW); digitalWrite(YEL_PIN, LOW); digitalWrite(GRN_PIN, HIGH);
  delay(3000);
}`,
      esp32: `// MISSION 02: Cyber Traffic Control (ESP32)
const int RED_PIN = 25;
const int YEL_PIN = 26;
const int GRN_PIN = 27;

void setup() {
  pinMode(RED_PIN, OUTPUT);
  pinMode(YEL_PIN, OUTPUT);
  pinMode(GRN_PIN, OUTPUT);
}

void loop() {
  digitalWrite(RED_PIN, HIGH); digitalWrite(YEL_PIN, LOW); digitalWrite(GRN_PIN, LOW);
  delay(3000);

  digitalWrite(RED_PIN, LOW); digitalWrite(YEL_PIN, HIGH); digitalWrite(GRN_PIN, LOW);
  delay(1200);

  digitalWrite(RED_PIN, LOW); digitalWrite(YEL_PIN, LOW); digitalWrite(GRN_PIN, HIGH);
  delay(3000);
}`
    },
    pictoBlocks: {
      uno: [
        { category: 'hat', text: 'when Arduino Uno starts up' },
        { category: 'control', text: 'forever', indent: 0 },
        { category: 'pin', text: 'set pin (10) [HIGH], pin (9) [LOW], pin (8) [LOW] → wait (3)s', indent: 1 },
        { category: 'pin', text: 'set pin (10) [LOW], pin (9) [HIGH], pin (8) [LOW] → wait (1.2)s', indent: 1 },
        { category: 'pin', text: 'set pin (10) [LOW], pin (9) [LOW], pin (8) [HIGH] → wait (3)s', indent: 1 }
      ],
      esp32: [
        { category: 'hat', text: 'when ESP32 starts up' },
        { category: 'control', text: 'forever', indent: 0 },
        { category: 'pin', text: 'set GPIO (25) [HIGH], (26) [LOW], (27) [LOW] → wait (3)s', indent: 1 },
        { category: 'pin', text: 'set GPIO (25) [LOW], (26) [HIGH], (27) [LOW] → wait (1.2)s', indent: 1 },
        { category: 'pin', text: 'set GPIO (25) [LOW], (26) [LOW], (27) [HIGH] → wait (3)s', indent: 1 }
      ]
    },
    logicSteps: [
      { en: 'Three separate OUTPUT pins represent three mutually exclusive traffic states.', si: 'වෙනම OUTPUT Pins 3ක් මගින් Traffic Light එකේ අවස්ථා 3 පාලනය කරනවා.' },
      { en: 'At each stage, we explicitly switch the other two LEDs LOW so only ONE light glows at a time.', si: 'එක වෙලාවකට එක බල්බයක් විතරක් පත්තු වෙන්න අනිත් LED දෙක LOW කරනවා.' },
      { en: 'This teaches State Machines — the exact logic real intersection controllers use!', si: 'මේකට Robotics වල කියන්නේ State Machine logic කියලා — ඇත්ත පාරේ Traffic Lights වැඩ කරන්නෙත් මෙහෙමයි!' }
    ]
  },

  {
    id: 'mission-03',
    level: 3,
    tier: 'cadet',
    codeName: 'MISSION 03',
    title: { en: 'Radar Security Shield — Ultrasonic Distance Alarm', si: 'Radar Security Shield — Ultrasonic දුර හඳුනාගැනීමේ Alarm එක' },
    briefing: {
      en: 'Combine Sense + Think + Act! Measure intruder distance using an HC-SR04 Ultrasonic Sensor and trigger a Crimson LED + Active Buzzer if anyone comes closer than 20 cm.',
      si: 'Sense + Think + Act තුනම එකට එකතු කරමු! HC-SR04 Ultrasonic Sensor එකෙන් දුර මැනලා කවුරුහරි 20 cm වලට වඩා ළං වුණොත් රතු LED එක සහ Buzzer Alarm එක වැඩ කරවමු.'
    },
    components: [
      { en: '1× HC-SR04 Ultrasonic Sensor', si: '1× HC-SR04 Ultrasonic Sensor' },
      { en: '1× Active Buzzer + 1× Red LED + 220Ω Resistor', si: '1× Active Buzzer + 1× Red LED + 220Ω Resistor' },
      { en: '(ESP32 ONLY) 1× 1kΩ + 1× 2kΩ Resistors for Echo Voltage Divider', si: '(ESP32 සඳහා පමණයි) Echo Voltage Divider එකට 1kΩ + 2kΩ Resistors' }
    ],
    safetyAlert: {
      uno: {
        en: 'Arduino Uno uses 5V logic, so HC-SR04 Echo connects directly to Digital Pin D10 safely.',
        si: 'Arduino Uno එකේ 5V logic තියෙන නිසා HC-SR04 Echo pin එක කෙලින්ම D10 එකට ආරක්ෂිතව සම්බන්ධ කරන්න පුළුවන්.'
      },
      esp32: {
        en: 'CRITICAL 3.3V PROTECTION: Standard HC-SR04 outputs 5V on Echo! Route Echo through a Voltage Divider (1kΩ to GPIO 18, and 2kΩ from GPIO 18 to GND) to step 5V down to 3.3V safely.',
        si: 'ඉතා වැදගත් 3.3V ආරක්ෂාව: සාමාන්‍ය HC-SR04 Echo pin එකෙන් 5V පිටවෙනවා! ESP32 පිච්චෙන්නේ නැති වෙන්න Echo → 1kΩ → GPIO 18 සහ GPIO 18 → 2kΩ → GND ලෙස Voltage Divider එකක් අනිවාර්යයෙන් දාන්න.'
      }
    },
    wiring: {
      uno: [
        {
          id: 'm03-uno-hcsr04-vcc',
          componentPin: 'HC-SR04 VCC',
          boardPin: '5V',
          fromAnchor: '5V',
          toAnchor: 'HCSR04_VCC',
          signalType: 'power',
          wireColor: 'red',
          note: { en: '5V sensor power', si: 'Sensor 5V විදුලිය' }
        },
        {
          id: 'm03-uno-hcsr04-gnd',
          componentPin: 'HC-SR04 GND',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'HCSR04_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Sensor ground return', si: 'Sensor Ground සම්බන්ධතාව' }
        },
        {
          id: 'm03-uno-hcsr04-trig',
          componentPin: 'HC-SR04 TRIG',
          boardPin: 'D9',
          fromAnchor: 'D9',
          toAnchor: 'HCSR04_TRIG',
          signalType: 'output',
          wireColor: 'cyan',
          note: { en: 'Sends 10µs ultrasonic ping', si: 'ශබ්ද තරංග යවන pin එක' }
        },
        {
          id: 'm03-uno-hcsr04-echo',
          componentPin: 'HC-SR04 ECHO',
          boardPin: 'D10',
          fromAnchor: 'D10',
          toAnchor: 'HCSR04_ECHO',
          signalType: 'input',
          wireColor: 'amber',
          note: { en: 'Reads returning 5V echo pulse', si: 'ආපසු එන 5V echo එක කියවයි' }
        },
        {
          id: 'm03-uno-alert-led',
          componentPin: 'Red LED (+) via 220Ω',
          boardPin: 'D6',
          fromAnchor: 'D6',
          toAnchor: 'ALERT_LED_IN',
          signalType: 'output',
          wireColor: 'purple',
          note: { en: 'Intruder visual alarm output', si: 'රතු අනතුරු ඇඟවීමේ LED එක' }
        },
        {
          id: 'm03-uno-buzzer-pos',
          componentPin: 'Active Buzzer (+)',
          boardPin: 'D6',
          fromAnchor: 'D6',
          toAnchor: 'BUZZER_POS',
          signalType: 'output',
          wireColor: 'purple',
          note: { en: 'Intruder audio siren output', si: 'අනතුරු ඇඟවීමේ Buzzer එක' }
        },
        {
          id: 'm03-uno-alarm-gnd',
          componentPin: 'Buzzer & LED (-) Rail',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'BB_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Shared ground for LED & Buzzer', si: 'LED සහ Buzzer පොදු GND' }
        }
      ],
      esp32: [
        {
          id: 'm03-esp32-hcsr04-vcc',
          componentPin: 'HC-SR04 VCC',
          boardPin: 'VIN (5V)',
          fromAnchor: 'VIN',
          toAnchor: 'HCSR04_VCC',
          signalType: 'power',
          wireColor: 'red',
          note: { en: 'Sensor requires 5V from VIN', si: 'HC-SR04 සඳහා 5V VIN වලින් ගන්න' }
        },
        {
          id: 'm03-esp32-hcsr04-gnd',
          componentPin: 'HC-SR04 GND',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'HCSR04_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Sensor ground return', si: 'Sensor Ground සම්බන්ධතාව' }
        },
        {
          id: 'm03-esp32-hcsr04-trig',
          componentPin: 'HC-SR04 TRIG',
          boardPin: 'GPIO 5',
          fromAnchor: 'GPIO5',
          toAnchor: 'HCSR04_TRIG',
          signalType: 'output',
          wireColor: 'cyan',
          note: { en: '3.3V triggers HC-SR04 safely', si: '3.3V වලින් TRIG වැඩ කරයි' }
        },
        {
          id: 'm03-esp32-echo-div-in',
          componentPin: '1kΩ Divider IN',
          boardPin: 'HC-SR04 ECHO',
          fromAnchor: 'HCSR04_ECHO',
          toAnchor: 'DIVIDER_IN',
          signalType: 'input',
          wireColor: 'amber',
          note: { en: '5V Echo enters 1kΩ resistor', si: '5V Echo එක 1kΩ Resistor එකට' }
        },
        {
          id: 'm03-esp32-echo-div-out',
          componentPin: 'Divider 3.3V Junction',
          boardPin: 'GPIO 18',
          fromAnchor: 'GPIO18',
          toAnchor: 'DIVIDER_OUT',
          signalType: 'input',
          wireColor: 'amber',
          note: { en: 'Safe 3.3V stepped echo to GPIO 18', si: 'ආරක්ෂිත 3.3V Echo → GPIO 18' }
        },
        {
          id: 'm03-esp32-div-gnd',
          componentPin: '2kΩ Divider GND',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'DIVIDER_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Completes 1kΩ+2kΩ voltage divider', si: 'Voltage Divider GND සම්බන්ධතාව' }
        },
        {
          id: 'm03-esp32-alert-led',
          componentPin: 'Red LED (+) via 220Ω',
          boardPin: 'GPIO 19',
          fromAnchor: 'GPIO19',
          toAnchor: 'ALERT_LED_IN',
          signalType: 'output',
          wireColor: 'purple',
          note: { en: 'Intruder visual alarm output', si: 'රතු අනතුරු ඇඟවීමේ LED එක' }
        },
        {
          id: 'm03-esp32-buzzer-pos',
          componentPin: 'Active Buzzer (+)',
          boardPin: 'GPIO 19',
          fromAnchor: 'GPIO19',
          toAnchor: 'BUZZER_POS',
          signalType: 'output',
          wireColor: 'purple',
          note: { en: 'Intruder audio siren output', si: 'අනතුරු ඇඟවීමේ Buzzer එක' }
        },
        {
          id: 'm03-esp32-alarm-gnd',
          componentPin: 'Buzzer & LED (-) Rail',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'BB_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Shared ground for LED & Buzzer', si: 'LED සහ Buzzer පොදු GND' }
        }
      ]
    },
    code: {
      uno: `// MISSION 03: Radar Security Shield (Arduino Uno)
const int TRIG = 9, ECHO = 10, ALARM = 6;

void setup() {
  Serial.begin(9600);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(ALARM, OUTPUT);
}

void loop() {
  digitalWrite(TRIG, LOW);  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG, LOW);

  long duration = pulseIn(ECHO, HIGH, 30000); // 30ms timeout prevents freeze
  float cm = (duration * 0.0343) / 2.0;

  if (cm > 0 && cm < 20.0) {
    digitalWrite(ALARM, HIGH); // Intruder Alert!
  } else {
    digitalWrite(ALARM, LOW);
  }
  delay(100);
}`,
      esp32: `// MISSION 03: Radar Security Shield (ESP32 + 1k/2k Voltage Divider on ECHO!)
const int TRIG = 5, ECHO = 18, ALARM = 19;

void setup() {
  Serial.begin(115200);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(ALARM, OUTPUT);
}

void loop() {
  digitalWrite(TRIG, LOW);  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG, LOW);

  long duration = pulseIn(ECHO, HIGH, 30000);
  float cm = (duration * 0.0343) / 2.0;

  if (cm > 0 && cm < 20.0) {
    digitalWrite(ALARM, HIGH); // Intruder Alert!
  } else {
    digitalWrite(ALARM, LOW);
  }
  delay(100);
}`
    },
    pictoBlocks: {
      uno: [
        { category: 'hat', text: 'when Arduino Uno starts up' },
        { category: 'control', text: 'forever', indent: 0 },
        { category: 'sensor', text: 'set [distance] to (ultrasonic Trig: 9 Echo: 10 in cm)', indent: 1 },
        { category: 'control', text: 'if <(distance) < (20)> then', indent: 1 },
        { category: 'pin', text: 'set digital pin (6) output as [HIGH] (Alarm ON)', indent: 2 },
        { category: 'control', text: 'else', indent: 1 },
        { category: 'pin', text: 'set digital pin (6) output as [LOW] (Safe)', indent: 2 }
      ],
      esp32: [
        { category: 'hat', text: 'when ESP32 starts up' },
        { category: 'control', text: 'forever', indent: 0 },
        { category: 'sensor', text: 'set [distance] to (ultrasonic Trig: 5 Echo: 18 in cm)', indent: 1 },
        { category: 'control', text: 'if <(distance) < (20)> then', indent: 1 },
        { category: 'pin', text: 'set digital pin (19) output as [HIGH] (Alarm ON)', indent: 2 },
        { category: 'control', text: 'else', indent: 1 },
        { category: 'pin', text: 'set digital pin (19) output as [LOW] (Safe)', indent: 2 }
      ]
    },
    logicSteps: [
      { en: 'TRIG fires a 10-microsecond burst of 40kHz ultrasonic sound waves.', si: 'TRIG pin එකෙන් තත්පරයෙන් මිලියනයෙන් 10ක (10µs) ශබ්ද තරංගයක් නිකුත් කරනවා.' },
      { en: 'pulseIn() measures the round-trip echo time with a 30ms timeout so your code never hangs if nothing is in front.', si: 'pulseIn() මගින් ශබ්දය ආපසු එන කාලය මනිනවා. 30ms timeout එක නිසා ඉස්සරහ මුකුත් නැති වුණත් Code එක හිරවෙන්නේ නෑ.' },
      { en: 'An IF-ELSE decision checks if distance < 20 cm and fires the Buzzer + Red LED immediately.', si: 'IF-ELSE තීරණයකින් දුර 20 cm ට අඩුද බලලා අඩු නම් Buzzer සහ Red LED එක ක්‍රියාත්මක කරනවා.' }
    ]
  },

  {
    id: 'mission-04',
    level: 4,
    tier: 'cadet',
    codeName: 'MISSION 04',
    title: { en: 'Auto-Defense Gate — Smart Servo Barrier', si: 'Auto-Defense Gate — ස්වයංක්‍රීය Servo ගේට්ටුව' },
    briefing: {
      en: 'Build a robotic toll-gate! When the IR Sensor detects an approaching vehicle, the SG90 Servo Motor rotates smoothly to 90° to open the barrier, waits 3 seconds, and closes back to 0°.',
      si: 'ස්වයංක්‍රීය Robotic ගේට්ටුවක් හදමු! වාහනයක් එන බව IR Sensor එකට දැනුණු ගමන් SG90 Servo Motor එක 90° ට කරකැවිලා ගේට්ටුව අරිනවා, තත්පර 3කින් ආපහු 0° ට වහනවා.'
    },
    components: [
      { en: '1× IR Obstacle Sensor Module', si: '1× IR Obstacle Sensor Module' },
      { en: '1× SG90 Micro Servo Motor', si: '1× SG90 Micro Servo Motor' },
      { en: 'External 5V Power / 4×AA Battery Pack (Recommended for Servo stability)', si: 'Servo සඳහා වෙනම 5V Battery Pack (වඩාත් ආරක්ෂිතයි)' }
    ],
    safetyAlert: {
      uno: {
        en: 'Single unloaded SG90 can test on 5V briefly, but if the board resets when the servo moves, power the Servo from an external 5V battery and connect Common GND!',
        si: 'එක පොඩි SG90 එකක් පරීක්ෂා කරන්න 5V ගත්තත්, Servo එක කැරකෙද්දී Arduino restart වෙනවා නම් වෙනම 5V Battery එකක් දීලා Common GND සම්බන්ධ කරන්න!'
      },
      esp32: {
        en: 'Use the ESP32Servo library (standard Arduino Servo.h does not support ESP32 timers). Power SG90 from 5V VIN/external supply with Common GND.',
        si: 'ESP32 වලට ESP32Servo library එක install කරන්න (සාමාන්‍ය Servo.h වැඩ නෑ). Servo එකට 5V සහ Common GND දෙන්න.'
      }
    },
    wiring: {
      uno: [
        {
          id: 'm04-uno-ir-vcc',
          componentPin: 'IR Sensor VCC',
          boardPin: '5V',
          fromAnchor: '5V',
          toAnchor: 'IR_VCC',
          signalType: 'power',
          wireColor: 'red',
          note: { en: '5V power for IR sensor', si: 'IR Sensor එකට 5V විදුලිය' }
        },
        {
          id: 'm04-uno-ir-gnd',
          componentPin: 'IR Sensor GND',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'IR_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'IR sensor ground', si: 'IR Sensor GND සම්බන්ධතාව' }
        },
        {
          id: 'm04-uno-ir-out',
          componentPin: 'IR Sensor OUT',
          boardPin: 'D2',
          fromAnchor: 'D2',
          toAnchor: 'IR_OUT',
          signalType: 'input',
          wireColor: 'cyan',
          note: { en: 'LOW when vehicle detected', si: 'වාහනයක් ඇති විට LOW වේ' }
        },
        {
          id: 'm04-uno-servo-sig',
          componentPin: 'SG90 Signal (Orange)',
          boardPin: 'D9',
          fromAnchor: 'D9',
          toAnchor: 'SERVO1_SIG',
          signalType: 'output',
          wireColor: 'amber',
          note: { en: '50Hz PWM barrier angle signal', si: 'PWM ගේට්ටු කෝණ සංඥාව' }
        },
        {
          id: 'm04-uno-servo-vcc',
          componentPin: 'SG90 Red (+)',
          boardPin: 'EXT 5V (+)',
          fromAnchor: 'EXT_5V',
          toAnchor: 'SERVO1_VCC',
          signalType: 'power',
          wireColor: 'red',
          note: { en: 'External 5V rail for servo torque', si: 'Servo එකට වෙනම External 5V' }
        },
        {
          id: 'm04-uno-servo-gnd',
          componentPin: 'SG90 Brown (-)',
          boardPin: 'EXT 5V (-)',
          fromAnchor: 'EXT_GND',
          toAnchor: 'SERVO1_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Servo ground to external supply', si: 'Servo GND සම්බන්ධතාව' }
        },
        {
          id: 'm04-uno-common-gnd',
          componentPin: 'External 5V (-)',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'EXT_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'MANDATORY Common GND link', si: 'අනිවාර්ය Common GND සබැඳිය' }
        }
      ],
      esp32: [
        {
          id: 'm04-esp32-ir-vcc',
          componentPin: 'IR Sensor VCC',
          boardPin: '3.3V',
          fromAnchor: '3V3',
          toAnchor: 'IR_VCC',
          signalType: 'power',
          wireColor: 'red',
          note: { en: 'Power IR at 3.3V for safe logic', si: 'ආරක්ෂාවට IR එකට 3.3V දෙන්න' }
        },
        {
          id: 'm04-esp32-ir-gnd',
          componentPin: 'IR Sensor GND',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'IR_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'IR sensor ground', si: 'IR Sensor GND සම්බන්ධතාව' }
        },
        {
          id: 'm04-esp32-ir-out',
          componentPin: 'IR Sensor OUT',
          boardPin: 'GPIO 14',
          fromAnchor: 'GPIO14',
          toAnchor: 'IR_OUT',
          signalType: 'input',
          wireColor: 'cyan',
          note: { en: '3.3V safe digital input', si: '3.3V ආරක්ෂිත Digital Input' }
        },
        {
          id: 'm04-esp32-servo-sig',
          componentPin: 'SG90 Signal (Orange)',
          boardPin: 'GPIO 13',
          fromAnchor: 'GPIO13',
          toAnchor: 'SERVO1_SIG',
          signalType: 'output',
          wireColor: 'amber',
          note: { en: 'ESP32Servo PWM control', si: 'ESP32Servo PWM පාලනය' }
        },
        {
          id: 'm04-esp32-servo-vcc',
          componentPin: 'SG90 Red (+)',
          boardPin: 'EXT 5V (+)',
          fromAnchor: 'EXT_5V',
          toAnchor: 'SERVO1_VCC',
          signalType: 'power',
          wireColor: 'red',
          note: { en: 'External 5V supply for SG90', si: 'SG90 සඳහා External 5V විදුලිය' }
        },
        {
          id: 'm04-esp32-servo-gnd',
          componentPin: 'SG90 Brown (-)',
          boardPin: 'EXT 5V (-)',
          fromAnchor: 'EXT_GND',
          toAnchor: 'SERVO1_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Servo ground return', si: 'Servo GND සම්බන්ධතාව' }
        },
        {
          id: 'm04-esp32-common-gnd',
          componentPin: 'External 5V (-)',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'EXT_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'MANDATORY Common GND link', si: 'අනිවාර්ය Common GND සබැඳිය' }
        }
      ]
    },
    code: {
      uno: `// MISSION 04: Auto-Defense Gate (Arduino Uno)
#include <Servo.h>
Servo gateServo;

const int IR_PIN = 2;
const int SERVO_PIN = 9;

void setup() {
  pinMode(IR_PIN, INPUT);
  gateServo.attach(SERVO_PIN);
  gateServo.write(0); // Start closed
}

void loop() {
  if (digitalRead(IR_PIN) == LOW) { // Vehicle detected!
    gateServo.write(90);            // Open barrier
    delay(3000);                    // Keep open 3 sec
    gateServo.write(0);             // Close barrier
    delay(500);
  }
}`,
      esp32: `// MISSION 04: Auto-Defense Gate (ESP32 — Requires ESP32Servo Library)
#include <ESP32Servo.h>
Servo gateServo;

const int IR_PIN = 14;
const int SERVO_PIN = 13;

void setup() {
  pinMode(IR_PIN, INPUT);
  gateServo.attach(SERVO_PIN);
  gateServo.write(0); // Start closed
}

void loop() {
  if (digitalRead(IR_PIN) == LOW) { // Vehicle detected!
    gateServo.write(90);            // Open barrier
    delay(3000);                    // Keep open 3 sec
    gateServo.write(0);             // Close barrier
    delay(500);
  }
}`
    },
    pictoBlocks: {
      uno: [
        { category: 'hat', text: 'when Arduino Uno starts up' },
        { category: 'actuator', text: 'set servo on pin (9) to (0) degrees', indent: 0 },
        { category: 'control', text: 'forever', indent: 0 },
        { category: 'control', text: 'if <digital pin (2) is [LOW]> then', indent: 1 },
        { category: 'actuator', text: 'set servo on pin (9) to (90) degrees', indent: 2 },
        { category: 'control', text: 'wait (3) seconds', indent: 2 },
        { category: 'actuator', text: 'set servo on pin (9) to (0) degrees', indent: 2 }
      ],
      esp32: [
        { category: 'hat', text: 'when ESP32 starts up' },
        { category: 'actuator', text: 'set servo on GPIO (13) to (0) degrees', indent: 0 },
        { category: 'control', text: 'forever', indent: 0 },
        { category: 'control', text: 'if <digital pin (14) is [LOW]> then', indent: 1 },
        { category: 'actuator', text: 'set servo on GPIO (13) to (90) degrees', indent: 2 },
        { category: 'control', text: 'wait (3) seconds', indent: 2 },
        { category: 'actuator', text: 'set servo on GPIO (13) to (0) degrees', indent: 2 }
      ]
    },
    logicSteps: [
      { en: 'Most IR Obstacle modules are Active-LOW: they output LOW (0) when an object reflects infrared light.', si: 'බොහෝ IR Sensor Modules Active-LOW වේ — ඒ කියන්නේ වස්තුවක් ඉස්සරහට ආවම Output එක LOW (0) වෙනවා.' },
      { en: 'The Servo library sends precise 50Hz PWM pulses (1ms = 0°, 1.5ms = 90°, 2ms = 180°) so the gear motor locks accurately.', si: 'Servo library එකෙන් 50Hz PWM pulses යවලා හරියටම 90° කෝණයට ගේට්ටුව උස්සලා රඳවා තබාගන්නවා.' },
      { en: 'After 3 seconds, gateServo.write(0) smoothly returns the barrier to locked position.', si: 'තත්පර 3කට පස්සේ gateServo.write(0) මගින් ගේට්ටුව නැවත වහනවා.' }
    ]
  },

  {
    id: 'mission-05',
    level: 5,
    tier: 'cadet',
    codeName: 'BOSS MISSION 05',
    title: { en: 'Autonomous Cyber-Rover — Obstacle-Avoiding Robot Car', si: 'Autonomous Cyber-Rover — බාධක මඟහරින ස්වයංක්‍රීය Robot කාර් එක' },
    briefing: {
      en: 'The ultimate Academy challenge! Assemble a 2WD Chassis, L298N Dual Motor Driver, and front Ultrasonic Sensor so your Cyber-Rover drives forward autonomously, detects walls < 22 cm, backs up, turns right, and keeps exploring!',
      si: 'Academy එකේ ලොකුම Boss Mission එක! 2WD Chassis එකක්, L298N Motor Driver එකක් සහ Ultrasonic Sensor එකක් එකතු කරලා බාධක හඳුනාගෙන තනියම පාර හොයාගෙන යන Autonomous Robot Car එකක් හදමු!'
    },
    components: [
      { en: '1× 2WD Robot Car Chassis + 2× Yellow DC Gear Motors + Caster Wheel', si: '1× 2WD Robot Chassis + DC Gear Motors 2 + Caster Wheel' },
      { en: '1× L298N Dual H-Bridge Motor Driver', si: '1× L298N Motor Driver Module' },
      { en: '1× HC-SR04 Ultrasonic Sensor (+ 1kΩ/2kΩ Divider if using ESP32)', si: '1× HC-SR04 Ultrasonic Sensor (ESP32 නම් 1kΩ/2kΩ Divider)' },
      { en: '1× 7.4V (2S Li-Ion) or 9V–12V Battery Pack with Switch', si: '1× 7.4V (2S 18650) හෝ 9V–12V Battery Pack' }
    ],
    safetyAlert: {
      uno: {
        en: 'MANDATORY COMMON GND: Connect L298N GND to BOTH the Battery Negative (-) AND Arduino Uno GND! Remove the 5V jumper ONLY if battery exceeds 12V.',
        si: 'අනිවාර්ය COMMON GND: L298N GND එක Battery (-) එකට වගේම Arduino Uno GND එකටත් සම්බන්ධ කරන්නම ඕනේ! Motors කවදාවත් USB බලයෙන් දුවන්න එපා.'
      },
      esp32: {
        en: 'DUAL SAFETY CHECK: (1) Connect Common GND between Battery, L298N, and ESP32. (2) Use a 1kΩ+2kΩ Voltage Divider on HC-SR04 Echo → GPIO 18!',
        si: 'ද්විත්ව ආරක්ෂාව: (1) Battery, L298N සහ ESP32 අතර Common GND දාන්න. (2) HC-SR04 Echo → GPIO 18 අතර 1kΩ+2kΩ Voltage Divider එක අනිවාර්යයි!'
      }
    },
    wiring: {
      uno: [
        {
          id: 'm05-uno-in1',
          componentPin: 'L298N IN1',
          boardPin: 'D4',
          fromAnchor: 'D4',
          toAnchor: 'L298N_IN1',
          signalType: 'output',
          wireColor: 'cyan',
          note: { en: 'Left motor forward bit', si: 'වම් මෝටරය ඉදිරිපස පාලනය' }
        },
        {
          id: 'm05-uno-in2',
          componentPin: 'L298N IN2',
          boardPin: 'D5',
          fromAnchor: 'D5',
          toAnchor: 'L298N_IN2',
          signalType: 'output',
          wireColor: 'cyan',
          note: { en: 'Left motor reverse bit', si: 'වම් මෝටරය පසුපස පාලනය' }
        },
        {
          id: 'm05-uno-in3',
          componentPin: 'L298N IN3',
          boardPin: 'D6',
          fromAnchor: 'D6',
          toAnchor: 'L298N_IN3',
          signalType: 'output',
          wireColor: 'green',
          note: { en: 'Right motor forward bit', si: 'දකුණු මෝටරය ඉදිරිපස පාලනය' }
        },
        {
          id: 'm05-uno-in4',
          componentPin: 'L298N IN4',
          boardPin: 'D7',
          fromAnchor: 'D7',
          toAnchor: 'L298N_IN4',
          signalType: 'output',
          wireColor: 'green',
          note: { en: 'Right motor reverse bit', si: 'දකුණු මෝටරය පසුපස පාලනය' }
        },
        {
          id: 'm05-uno-hcsr04-vcc',
          componentPin: 'HC-SR04 VCC',
          boardPin: '5V',
          fromAnchor: '5V',
          toAnchor: 'HCSR04_VCC',
          signalType: 'power',
          wireColor: 'red',
          note: { en: '5V ultrasonic sensor power', si: 'Ultrasonic Sensor 5V විදුලිය' }
        },
        {
          id: 'm05-uno-hcsr04-gnd',
          componentPin: 'HC-SR04 GND',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'HCSR04_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Ultrasonic ground return', si: 'Ultrasonic GND සම්බන්ධතාව' }
        },
        {
          id: 'm05-uno-hcsr04-trig',
          componentPin: 'HC-SR04 TRIG',
          boardPin: 'D9',
          fromAnchor: 'D9',
          toAnchor: 'HCSR04_TRIG',
          signalType: 'output',
          wireColor: 'amber',
          note: { en: 'Ultrasonic trigger ping', si: 'Ultrasonic Trigger සංඥාව' }
        },
        {
          id: 'm05-uno-hcsr04-echo',
          componentPin: 'HC-SR04 ECHO',
          boardPin: 'D10',
          fromAnchor: 'D10',
          toAnchor: 'HCSR04_ECHO',
          signalType: 'input',
          wireColor: 'amber',
          note: { en: 'Returning obstacle echo', si: 'ආපසු එන Echo සංඥාව' }
        },
        {
          id: 'm05-uno-bat-pos',
          componentPin: 'L298N 12V Input',
          boardPin: '7.4V BAT (+)',
          fromAnchor: 'BAT_POS',
          toAnchor: 'L298N_12V',
          signalType: 'power',
          wireColor: 'red',
          note: { en: 'Main battery power for DC motors', si: 'DC Motors සඳහා 7.4V Battery බලය' }
        },
        {
          id: 'm05-uno-l298n-5v',
          componentPin: 'L298N 5V Out',
          boardPin: 'VIN',
          fromAnchor: 'L298N_5V',
          toAnchor: 'VIN',
          signalType: 'power',
          wireColor: 'red',
          note: { en: 'Regulated 5V feed to board', si: 'Board එකට 5V බල සැපයුම' }
        },
        {
          id: 'm05-uno-bat-gnd',
          componentPin: 'L298N GND',
          boardPin: '7.4V BAT (-)',
          fromAnchor: 'BAT_GND',
          toAnchor: 'L298N_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Battery negative to L298N', si: 'Battery (-) සිට L298N GND' }
        },
        {
          id: 'm05-uno-common-gnd',
          componentPin: 'L298N GND',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'L298N_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'MANDATORY Common GND', si: 'අනිවාර්ය Common GND' }
        }
      ],
      esp32: [
        {
          id: 'm05-esp32-in1',
          componentPin: 'L298N IN1',
          boardPin: 'GPIO 26',
          fromAnchor: 'GPIO26',
          toAnchor: 'L298N_IN1',
          signalType: 'output',
          wireColor: 'cyan',
          note: { en: 'Left motor forward bit', si: 'වම් මෝටරය ඉදිරිපස පාලනය' }
        },
        {
          id: 'm05-esp32-in2',
          componentPin: 'L298N IN2',
          boardPin: 'GPIO 27',
          fromAnchor: 'GPIO27',
          toAnchor: 'L298N_IN2',
          signalType: 'output',
          wireColor: 'cyan',
          note: { en: 'Left motor reverse bit', si: 'වම් මෝටරය පසුපස පාලනය' }
        },
        {
          id: 'm05-esp32-in3',
          componentPin: 'L298N IN3',
          boardPin: 'GPIO 14',
          fromAnchor: 'GPIO14',
          toAnchor: 'L298N_IN3',
          signalType: 'output',
          wireColor: 'green',
          note: { en: 'Right motor forward bit', si: 'දකුණු මෝටරය ඉදිරිපස පාලනය' }
        },
        {
          id: 'm05-esp32-in4',
          componentPin: 'L298N IN4',
          boardPin: 'GPIO 12',
          fromAnchor: 'GPIO12',
          toAnchor: 'L298N_IN4',
          signalType: 'output',
          wireColor: 'green',
          note: { en: 'Right motor reverse bit', si: 'දකුණු මෝටරය පසුපස පාලනය' }
        },
        {
          id: 'm05-esp32-hcsr04-vcc',
          componentPin: 'HC-SR04 VCC',
          boardPin: 'VIN (5V)',
          fromAnchor: 'VIN',
          toAnchor: 'HCSR04_VCC',
          signalType: 'power',
          wireColor: 'red',
          note: { en: '5V supply for HC-SR04', si: 'HC-SR04 සඳහා 5V විදුලිය' }
        },
        {
          id: 'm05-esp32-hcsr04-gnd',
          componentPin: 'HC-SR04 GND',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'HCSR04_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Ultrasonic ground return', si: 'Ultrasonic GND සම්බන්ධතාව' }
        },
        {
          id: 'm05-esp32-hcsr04-trig',
          componentPin: 'HC-SR04 TRIG',
          boardPin: 'GPIO 5',
          fromAnchor: 'GPIO5',
          toAnchor: 'HCSR04_TRIG',
          signalType: 'output',
          wireColor: 'amber',
          note: { en: 'Ultrasonic trigger ping', si: 'Ultrasonic Trigger සංඥාව' }
        },
        {
          id: 'm05-esp32-echo-div-in',
          componentPin: '1kΩ Divider IN',
          boardPin: 'HC-SR04 ECHO',
          fromAnchor: 'HCSR04_ECHO',
          toAnchor: 'DIVIDER_IN',
          signalType: 'input',
          wireColor: 'amber',
          note: { en: '5V Echo enters 1kΩ resistor', si: '5V Echo → 1kΩ Divider' }
        },
        {
          id: 'm05-esp32-echo-div-out',
          componentPin: 'Divider 3.3V Junction',
          boardPin: 'GPIO 18',
          fromAnchor: 'GPIO18',
          toAnchor: 'DIVIDER_OUT',
          signalType: 'input',
          wireColor: 'amber',
          note: { en: '3.3V safe Echo to GPIO 18', si: 'ආරක්ෂිත 3.3V Echo → GPIO 18' }
        },
        {
          id: 'm05-esp32-div-gnd',
          componentPin: '2kΩ Divider GND',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'DIVIDER_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: '2kΩ resistor shunt to GND', si: '2kΩ Resistor → GND' }
        },
        {
          id: 'm05-esp32-bat-pos',
          componentPin: 'L298N 12V Input',
          boardPin: '7.4V BAT (+)',
          fromAnchor: 'BAT_POS',
          toAnchor: 'L298N_12V',
          signalType: 'power',
          wireColor: 'red',
          note: { en: 'Main 7.4V motor battery', si: 'Motors සඳහා 7.4V Battery බලය' }
        },
        {
          id: 'm05-esp32-l298n-5v',
          componentPin: 'L298N 5V Out',
          boardPin: 'VIN (5V)',
          fromAnchor: 'L298N_5V',
          toAnchor: 'VIN',
          signalType: 'power',
          wireColor: 'red',
          note: { en: '5V regulated feed to ESP32 VIN', si: 'ESP32 VIN එකට 5V සැපයුම' }
        },
        {
          id: 'm05-esp32-bat-gnd',
          componentPin: 'L298N GND',
          boardPin: '7.4V BAT (-)',
          fromAnchor: 'BAT_GND',
          toAnchor: 'L298N_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Battery negative to L298N', si: 'Battery (-) සිට L298N GND' }
        },
        {
          id: 'm05-esp32-common-gnd',
          componentPin: 'L298N GND',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'L298N_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'MANDATORY Common GND', si: 'අනිවාර්ය Common GND' }
        }
      ]
    },
    code: {
      uno: `// BOSS MISSION 05: Autonomous Cyber-Rover (Arduino Uno)
const int IN1 = 4, IN2 = 5, IN3 = 6, IN4 = 7;
const int TRIG = 9, ECHO = 10;

float getDistanceCm() {
  digitalWrite(TRIG, LOW);  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long d = pulseIn(ECHO, HIGH, 25000);
  return (d == 0) ? 999.0 : (d * 0.0343) / 2.0;
}

void moveForward() { digitalWrite(IN1,HIGH); digitalWrite(IN2,LOW); digitalWrite(IN3,HIGH); digitalWrite(IN4,LOW); }
void moveBack()    { digitalWrite(IN1,LOW);  digitalWrite(IN2,HIGH); digitalWrite(IN3,LOW); digitalWrite(IN4,HIGH); }
void turnRight()   { digitalWrite(IN1,HIGH); digitalWrite(IN2,LOW); digitalWrite(IN3,LOW);  digitalWrite(IN4,HIGH); }
void stopRover()   { digitalWrite(IN1,LOW);  digitalWrite(IN2,LOW); digitalWrite(IN3,LOW);  digitalWrite(IN4,LOW); }

void setup() {
  pinMode(IN1,OUTPUT); pinMode(IN2,OUTPUT); pinMode(IN3,OUTPUT); pinMode(IN4,OUTPUT);
  pinMode(TRIG,OUTPUT); pinMode(ECHO,INPUT);
}

void loop() {
  if (getDistanceCm() < 22.0) {
    stopRover(); delay(200);
    moveBack();  delay(350);
    turnRight(); delay(450);
  } else {
    moveForward();
  }
}`,
      esp32: `// BOSS MISSION 05: Autonomous Cyber-Rover (ESP32)
const int IN1 = 26, IN2 = 27, IN3 = 14, IN4 = 12;
const int TRIG = 5, ECHO = 18; // Use 1k/2k Voltage Divider on ECHO!

float getDistanceCm() {
  digitalWrite(TRIG, LOW);  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long d = pulseIn(ECHO, HIGH, 25000);
  return (d == 0) ? 999.0 : (d * 0.0343) / 2.0;
}

void moveForward() { digitalWrite(IN1,HIGH); digitalWrite(IN2,LOW); digitalWrite(IN3,HIGH); digitalWrite(IN4,LOW); }
void moveBack()    { digitalWrite(IN1,LOW);  digitalWrite(IN2,HIGH); digitalWrite(IN3,LOW); digitalWrite(IN4,HIGH); }
void turnRight()   { digitalWrite(IN1,HIGH); digitalWrite(IN2,LOW); digitalWrite(IN3,LOW);  digitalWrite(IN4,HIGH); }
void stopRover()   { digitalWrite(IN1,LOW);  digitalWrite(IN2,LOW); digitalWrite(IN3,LOW);  digitalWrite(IN4,LOW); }

void setup() {
  pinMode(IN1,OUTPUT); pinMode(IN2,OUTPUT); pinMode(IN3,OUTPUT); pinMode(IN4,OUTPUT);
  pinMode(TRIG,OUTPUT); pinMode(ECHO,INPUT);
}

void loop() {
  if (getDistanceCm() < 22.0) {
    stopRover(); delay(200);
    moveBack();  delay(350);
    turnRight(); delay(450);
  } else {
    moveForward();
  }
}`
    },
    pictoBlocks: {
      uno: [
        { category: 'hat', text: 'when Arduino Uno starts up' },
        { category: 'control', text: 'forever', indent: 0 },
        { category: 'sensor', text: 'set [dist] to (ultrasonic Trig: 9 Echo: 10 cm)', indent: 1 },
        { category: 'control', text: 'if <(dist) < (22)> then', indent: 1 },
        { category: 'actuator', text: 'STOP both motors (D4–D7 LOW) → wait (0.2)s', indent: 2 },
        { category: 'actuator', text: 'REVERSE both motors → wait (0.35)s', indent: 2 },
        { category: 'actuator', text: 'TURN RIGHT (Left FWD, Right REV) → wait (0.45)s', indent: 2 },
        { category: 'control', text: 'else', indent: 1 },
        { category: 'actuator', text: 'DRIVE FORWARD (Left FWD, Right FWD)', indent: 2 }
      ],
      esp32: [
        { category: 'hat', text: 'when ESP32 starts up' },
        { category: 'control', text: 'forever', indent: 0 },
        { category: 'sensor', text: 'set [dist] to (ultrasonic Trig: 5 Echo: 18 cm)', indent: 1 },
        { category: 'control', text: 'if <(dist) < (22)> then', indent: 1 },
        { category: 'actuator', text: 'STOP both motors (GPIO 26,27,14,12 LOW) → wait (0.2)s', indent: 2 },
        { category: 'actuator', text: 'REVERSE both motors → wait (0.35)s', indent: 2 },
        { category: 'actuator', text: 'TURN RIGHT (Left FWD, Right REV) → wait (0.45)s', indent: 2 },
        { category: 'control', text: 'else', indent: 1 },
        { category: 'actuator', text: 'DRIVE FORWARD (Left FWD, Right FWD)', indent: 2 }
      ]
    },
    logicSteps: [
      { en: 'A reusable helper function getDistanceCm() keeps the main loop clean and readable.', si: 'getDistanceCm() කියන Function එක වෙනම ලියලා තියෙන නිසා ප්‍රධාන loop() එක පිරිසිදුව සහ පැහැදිලිව තියෙනවා.' },
      { en: 'Differential Steering: spinning the Left wheel forward while spinning the Right wheel backward pivots the rover sharply in place.', si: 'Differential Steering: වම් රෝදය ඉස්සරහටත් දකුණු රෝදය පස්සටත් කැරකෙව්වම Robot කාර් එක ඉන්න තැනම දකුණට හැරෙනවා.' },
      { en: 'If no echo returns (d == 0), we return 999 cm so the rover treats wide open space as clear road instead of falsely stopping.', si: 'Echo එකක් ආපහු නාවොත් (d == 0) ඒක 999 cm විදියට සලකන නිසා හිස් පාරකදී Robot බොරුවට නවතින්නේ නෑ.' }
    ]
  },

  {
    id: 'mission-06',
    level: 6,
    tier: 'engineer',
    codeName: 'PRO MISSION 06',
    title: {
      en: 'Bluetooth Cyber-Commander — Wireless RC Rover',
      si: 'Bluetooth Cyber-Commander — Phone එකෙන් පාලනය කරන Robot කාර් එක'
    },
    briefing: {
      en: 'Cut the wires! Stream single-character commands ("F", "B", "L", "R", "S") over Bluetooth Serial from a smartphone to drive your 2WD/4WD Cyber-Rover with live speed control.',
      si: 'වයර් ගලවමු! Smartphone එකකින් Bluetooth Serial හරහා ("F", "B", "L", "R", "S") විධාන යවලා ඔයාගේ Robot කාර් එක රැහැන් රහිතව (Wireless) පාලනය කරමු.'
    },
    components: [
      { en: '1× 2WD/4WD Robot Chassis + L298N Dual Motor Driver + 7.4V Battery Pack', si: '1× 2WD/4WD Robot Chassis + L298N Motor Driver + 7.4V Battery Pack' },
      { en: '(Arduino Uno ONLY) 1× HC-05 Bluetooth Module + 1kΩ & 2kΩ Resistors for RX Divider', si: '(Arduino Uno සඳහා පමණයි) 1× HC-05 Bluetooth Module + 1kΩ & 2kΩ Resistors' },
      { en: '(ESP32) Built-in Bluetooth Classic — ZERO external HC-05 module needed!', si: '(ESP32) ඇතුළේම Bluetooth තියෙන නිසා වෙනම HC-05 Module එකක් ඕනෙම නෑ!' }
    ],
    safetyAlert: {
      uno: {
        en: 'HC-05 RX PIN IS 3.3V! Always step Arduino Uno TX (5V) down using a 1kΩ + 2kΩ Voltage Divider to HC-05 RX, and share Common GND with L298N.',
        si: 'HC-05 RX PIN එක 3.3V! Arduino Uno TX (5V) එක කෙලින්ම HC-05 RX වලට ගහන්න එපා — 1kΩ + 2kΩ Voltage Divider එකක් දාන්න. L298N එක්ක Common GND අනිවාර්යයි.'
      },
      esp32: {
        en: 'ESP32 uses built-in BluetoothSerial (Classic BT)! Ensure Common GND between 7.4V Battery, L298N, and ESP32. Never power motors from USB.',
        si: 'ESP32 වලට අමතර HC-05 ඕනේ නෑ — BluetoothSerial library එකෙන් කෙලින්ම Phone එකට සම්බන්ධ වෙනවා! Battery, L298N සහ ESP32 අතර Common GND දාන්න.'
      }
    },
    wiring: {
      uno: [
        {
          id: 'm06-uno-hc05-vcc',
          componentPin: 'HC-05 VCC',
          boardPin: '5V',
          fromAnchor: '5V',
          toAnchor: 'HC05_VCC',
          signalType: 'power',
          wireColor: 'red',
          note: { en: '5V power for HC-05 module', si: 'HC-05 සඳහා 5V විදුලිය' }
        },
        {
          id: 'm06-uno-hc05-gnd',
          componentPin: 'HC-05 GND',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'HC05_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'HC-05 ground return', si: 'HC-05 Ground සම්බන්ධතාව' }
        },
        {
          id: 'm06-uno-hc05-txd',
          componentPin: 'HC-05 TXD',
          boardPin: 'D10',
          fromAnchor: 'D10',
          toAnchor: 'HC05_TXD',
          signalType: 'input',
          wireColor: 'cyan',
          note: { en: 'Receives BT commands (Soft-RX)', si: 'Bluetooth විධාන ලබාගනී (Soft-RX)' }
        },
        {
          id: 'm06-uno-tx-div-in',
          componentPin: '1kΩ Divider IN',
          boardPin: 'D11',
          fromAnchor: 'D11',
          toAnchor: 'DIVIDER_IN',
          signalType: 'output',
          wireColor: 'amber',
          note: { en: '5V Soft-TX into 1kΩ resistor', si: '5V Soft-TX → 1kΩ Divider' }
        },
        {
          id: 'm06-uno-tx-div-out',
          componentPin: 'HC-05 RXD (3.3V)',
          boardPin: 'Divider 3.3V Out',
          fromAnchor: 'DIVIDER_OUT',
          toAnchor: 'HC05_RXD',
          signalType: 'output',
          wireColor: 'amber',
          note: { en: 'Safe 3.3V TX into HC-05 RXD', si: 'ආරක්ෂිත 3.3V → HC-05 RXD' }
        },
        {
          id: 'm06-uno-div-gnd',
          componentPin: '2kΩ Divider GND',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'DIVIDER_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Completes RX voltage divider', si: 'RX Divider GND සම්බන්ධතාව' }
        },
        {
          id: 'm06-uno-in1',
          componentPin: 'L298N IN1',
          boardPin: 'D4',
          fromAnchor: 'D4',
          toAnchor: 'L298N_IN1',
          signalType: 'output',
          wireColor: 'green',
          note: { en: 'Left motor forward bit', si: 'වම් රෝද ඉදිරිපස' }
        },
        {
          id: 'm06-uno-in2',
          componentPin: 'L298N IN2',
          boardPin: 'D5',
          fromAnchor: 'D5',
          toAnchor: 'L298N_IN2',
          signalType: 'output',
          wireColor: 'green',
          note: { en: 'Left motor reverse bit', si: 'වම් රෝද පසුපස' }
        },
        {
          id: 'm06-uno-in3',
          componentPin: 'L298N IN3',
          boardPin: 'D6',
          fromAnchor: 'D6',
          toAnchor: 'L298N_IN3',
          signalType: 'output',
          wireColor: 'purple',
          note: { en: 'Right motor forward bit', si: 'දකුණු රෝද ඉදිරිපස' }
        },
        {
          id: 'm06-uno-in4',
          componentPin: 'L298N IN4',
          boardPin: 'D7',
          fromAnchor: 'D7',
          toAnchor: 'L298N_IN4',
          signalType: 'output',
          wireColor: 'purple',
          note: { en: 'Right motor reverse bit', si: 'දකුණු රෝද පසුපස' }
        },
        {
          id: 'm06-uno-bat-pos',
          componentPin: 'L298N 12V Input',
          boardPin: '7.4V BAT (+)',
          fromAnchor: 'BAT_POS',
          toAnchor: 'L298N_12V',
          signalType: 'power',
          wireColor: 'red',
          note: { en: 'Main 7.4V battery for motors', si: 'Motors සඳහා 7.4V Battery බලය' }
        },
        {
          id: 'm06-uno-l298n-5v',
          componentPin: 'L298N 5V Out',
          boardPin: 'VIN',
          fromAnchor: 'L298N_5V',
          toAnchor: 'VIN',
          signalType: 'power',
          wireColor: 'red',
          note: { en: 'Regulated 5V feed to Uno', si: 'Uno සඳහා 5V බල සැපයුම' }
        },
        {
          id: 'm06-uno-bat-gnd',
          componentPin: 'L298N GND',
          boardPin: '7.4V BAT (-)',
          fromAnchor: 'BAT_GND',
          toAnchor: 'L298N_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Battery negative to L298N', si: 'Battery (-) සිට L298N GND' }
        },
        {
          id: 'm06-uno-common-gnd',
          componentPin: 'L298N GND',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'L298N_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'MANDATORY Common GND', si: 'අනිවාර්ය Common GND' }
        }
      ],
      esp32: [
        {
          id: 'm06-esp32-in1',
          componentPin: 'L298N IN1',
          boardPin: 'GPIO 26',
          fromAnchor: 'GPIO26',
          toAnchor: 'L298N_IN1',
          signalType: 'output',
          wireColor: 'green',
          note: { en: 'Left motor forward bit', si: 'වම් රෝද ඉදිරිපස' }
        },
        {
          id: 'm06-esp32-in2',
          componentPin: 'L298N IN2',
          boardPin: 'GPIO 27',
          fromAnchor: 'GPIO27',
          toAnchor: 'L298N_IN2',
          signalType: 'output',
          wireColor: 'green',
          note: { en: 'Left motor reverse bit', si: 'වම් රෝද පසුපස' }
        },
        {
          id: 'm06-esp32-in3',
          componentPin: 'L298N IN3',
          boardPin: 'GPIO 14',
          fromAnchor: 'GPIO14',
          toAnchor: 'L298N_IN3',
          signalType: 'output',
          wireColor: 'purple',
          note: { en: 'Right motor forward bit', si: 'දකුණු රෝද ඉදිරිපස' }
        },
        {
          id: 'm06-esp32-in4',
          componentPin: 'L298N IN4',
          boardPin: 'GPIO 12',
          fromAnchor: 'GPIO12',
          toAnchor: 'L298N_IN4',
          signalType: 'output',
          wireColor: 'purple',
          note: { en: 'Right motor reverse bit', si: 'දකුණු රෝද පසුපස' }
        },
        {
          id: 'm06-esp32-bat-pos',
          componentPin: 'L298N 12V Input',
          boardPin: '7.4V BAT (+)',
          fromAnchor: 'BAT_POS',
          toAnchor: 'L298N_12V',
          signalType: 'power',
          wireColor: 'red',
          note: { en: 'Main 7.4V battery for motors', si: 'Motors සඳහා 7.4V Battery බලය' }
        },
        {
          id: 'm06-esp32-l298n-5v',
          componentPin: 'L298N 5V Out',
          boardPin: 'VIN (5V)',
          fromAnchor: 'L298N_5V',
          toAnchor: 'VIN',
          signalType: 'power',
          wireColor: 'red',
          note: { en: 'Regulated 5V feed to ESP32 VIN', si: 'ESP32 VIN එකට 5V විදුලිය' }
        },
        {
          id: 'm06-esp32-bat-gnd',
          componentPin: 'L298N GND',
          boardPin: '7.4V BAT (-)',
          fromAnchor: 'BAT_GND',
          toAnchor: 'L298N_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Battery negative to L298N', si: 'Battery (-) සිට L298N GND' }
        },
        {
          id: 'm06-esp32-common-gnd',
          componentPin: 'L298N GND',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'L298N_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'MANDATORY Common GND (BT is built-in!)', si: 'අනිවාර්ය Common GND (BT ඇතුළේම ඇත!)' }
        }
      ]
    },
    code: {
      uno: `// PRO MISSION 06: Bluetooth Cyber-Commander (Arduino Uno + HC-05)
#include <SoftwareSerial.h>
SoftwareSerial BT(10, 11); // RX=10, TX=11 (Use 1k/2k divider to HC-05 RX!)

const int IN1 = 4, IN2 = 5, IN3 = 6, IN4 = 7;

void drive(int a, int b, int c, int d) {
  digitalWrite(IN1, a); digitalWrite(IN2, b);
  digitalWrite(IN3, c); digitalWrite(IN4, d);
}

void setup() {
  BT.begin(9600);
  pinMode(IN1, OUTPUT); pinMode(IN2, OUTPUT);
  pinMode(IN3, OUTPUT); pinMode(IN4, OUTPUT);
}

void loop() {
  if (BT.available()) {
    char cmd = BT.read();
    if      (cmd == 'F') drive(1, 0, 1, 0); // Forward
    else if (cmd == 'B') drive(0, 1, 0, 1); // Reverse
    else if (cmd == 'L') drive(0, 1, 1, 0); // Pivot Left
    else if (cmd == 'R') drive(1, 0, 0, 1); // Pivot Right
    else if (cmd == 'S') drive(0, 0, 0, 0); // Stop
  }
}`,
      esp32: `// PRO MISSION 06: Bluetooth Cyber-Commander (ESP32 Built-in Bluetooth!)
#include "BluetoothSerial.h"
BluetoothSerial SerialBT;

const int IN1 = 26, IN2 = 27, IN3 = 14, IN4 = 12;

void drive(int a, int b, int c, int d) {
  digitalWrite(IN1, a); digitalWrite(IN2, b);
  digitalWrite(IN3, c); digitalWrite(IN4, d);
}

void setup() {
  SerialBT.begin("SPARKFORGE_ROVER"); // Pair with your phone!
  pinMode(IN1, OUTPUT); pinMode(IN2, OUTPUT);
  pinMode(IN3, OUTPUT); pinMode(IN4, OUTPUT);
}

void loop() {
  if (SerialBT.available()) {
    char cmd = SerialBT.read();
    if      (cmd == 'F') drive(1, 0, 1, 0); // Forward
    else if (cmd == 'B') drive(0, 1, 0, 1); // Reverse
    else if (cmd == 'L') drive(0, 1, 1, 0); // Pivot Left
    else if (cmd == 'R') drive(1, 0, 0, 1); // Pivot Right
    else if (cmd == 'S') drive(0, 0, 0, 0); // Stop
  }
}`
    },
    pictoBlocks: {
      uno: [
        { category: 'hat', text: 'when Arduino Uno starts up' },
        { category: 'sensor', text: 'init Bluetooth HC-05 (RX: 10, TX: 11) at 9600 baud', indent: 0 },
        { category: 'control', text: 'forever', indent: 0 },
        { category: 'control', text: 'if <Bluetooth data available?> then', indent: 1 },
        { category: 'sensor', text: 'set [cmd] to (read Bluetooth character)', indent: 2 },
        { category: 'actuator', text: 'if (cmd) = "F" → Forward | "B" → Reverse | "L"/"R" → Turn | "S" → Stop', indent: 2 }
      ],
      esp32: [
        { category: 'hat', text: 'when ESP32 starts up' },
        { category: 'sensor', text: 'start ESP32 Bluetooth named "SPARKFORGE_ROVER"', indent: 0 },
        { category: 'control', text: 'forever', indent: 0 },
        { category: 'control', text: 'if <Bluetooth data available?> then', indent: 1 },
        { category: 'sensor', text: 'set [cmd] to (read Bluetooth character)', indent: 2 },
        { category: 'actuator', text: 'if (cmd) = "F" → Forward | "B" → Reverse | "L"/"R" → Turn | "S" → Stop', indent: 2 }
      ]
    },
    logicSteps: [
      { en: 'SoftwareSerial (on Uno) keeps Hardware Pins D0/D1 free so you can upload code without unplugging the HC-05 every time.', si: 'Uno වල SoftwareSerial පාවිච්චි කරන නිසා Code upload කරද්දී හැමපාරම HC-05 වයර් ගලවන්න ඕනේ නෑ.' },
      { en: 'Single ASCII characters ("F", "B", "L", "R", "S") take only 1 byte each, giving ultra-fast zero-lag wireless steering!', si: 'තනි අකුරු විධාන ("F", "B", "L", "R", "S") වලට වැය වෙන්නේ 1 Byte එකක් නිසා delay නැතුව ඉක්මනින් හැරෙනවා.' },
      { en: 'A reusable drive(a,b,c,d) function eliminates repetitive digitalWrite lines and makes debugging motor polarity effortless.', si: 'drive(a,b,c,d) කියන Function එක නිසා Code එක කෙටි වෙනවා වගේම රෝද කැරකෙන පැත්ත මාරු කරන්නත් හරිම ලේසියි.' }
    ]
  },

  {
    id: 'mission-07',
    level: 7,
    tier: 'engineer',
    codeName: 'PRO MISSION 07',
    title: {
      en: '180° Sonar Radar Turret — Servo + Ultrasonic Scanner',
      si: '180° Sonar Radar Turret — කැරකෙන 360/180° බාධක Radar පද්ධතිය'
    },
    briefing: {
      en: 'Mount an HC-SR04 Ultrasonic Sensor on top of an SG90 Servo Motor to sweep 15°→165° continuously and stream real-time "angle,distance." radar packets over Serial to plot obstacles!',
      si: 'SG90 Servo Motor එකක් උඩ HC-SR04 Ultrasonic Sensor එක සවි කරලා 15° සිට 165° දක්වා කරකවමින්, අවට තියෙන හැම බාධකයකම කෝණය සහ දුර Radar තිරයක පෙන්වමු!'
    },
    components: [
      { en: '1× SG90 Micro Servo Motor + 1× HC-SR04 Ultrasonic Sensor + Mounting Bracket', si: '1× SG90 Micro Servo + 1× HC-SR04 Ultrasonic Sensor + Bracket එකක්' },
      { en: '1× Active Buzzer (Target Lock Ping) + 1× Crimson LED + 220Ω Resistor', si: '1× Active Buzzer + 1× Red LED + 220Ω Resistor' },
      { en: '(ESP32 ONLY) 1kΩ + 2kΩ Resistors for HC-SR04 Echo Voltage Divider', si: '(ESP32 සඳහා පමණයි) HC-SR04 Echo Voltage Divider (1kΩ + 2kΩ)' }
    ],
    safetyAlert: {
      uno: {
        en: 'Sweep between 15° and 165° instead of 0°–180° to avoid straining cheap SG90 internal plastic gear stops!',
        si: 'SG90 Servo එකේ ප්ලාස්ටික් දැති රෝද කැඩෙන්නේ නැති වෙන්න 0°–180° වෙනුවට 15°–165° අතර පමණක් කරකවන්න!'
      },
      esp32: {
        en: 'Use <ESP32Servo.h> AND wire HC-SR04 Echo through a 1kΩ + 2kΩ Voltage Divider into GPIO 18 to protect the 3.3V pin!',
        si: '<ESP32Servo.h> පාවිච්චි කරන්න, ඒ වගේම HC-SR04 Echo → GPIO 18 අතර 1kΩ + 2kΩ Voltage Divider එක අනිවාර්යයෙන් දාන්න!'
      }
    },
    wiring: {
      uno: [
        {
          id: 'm07-uno-servo-sig',
          componentPin: 'SG90 Signal (Orange)',
          boardPin: 'D9',
          fromAnchor: 'D9',
          toAnchor: 'SERVO1_SIG',
          signalType: 'output',
          wireColor: 'amber',
          note: { en: 'Sweeps radar head 15°–165°', si: 'Radar එක 15°–165° කරකවයි' }
        },
        {
          id: 'm07-uno-servo-vcc',
          componentPin: 'SG90 Red (+)',
          boardPin: '5V',
          fromAnchor: '5V',
          toAnchor: 'SERVO1_VCC',
          signalType: 'power',
          wireColor: 'red',
          note: { en: '5V servo power (use Ext 5V if resets)', si: 'SG90 සඳහා 5V විදුලිය' }
        },
        {
          id: 'm07-uno-servo-gnd',
          componentPin: 'SG90 Brown (-)',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'SERVO1_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Servo ground return', si: 'Servo GND සම්බන්ධතාව' }
        },
        {
          id: 'm07-uno-hcsr04-vcc',
          componentPin: 'HC-SR04 VCC',
          boardPin: '5V',
          fromAnchor: '5V',
          toAnchor: 'HCSR04_VCC',
          signalType: 'power',
          wireColor: 'red',
          note: { en: '5V ultrasonic power', si: 'HC-SR04 5V විදුලිය' }
        },
        {
          id: 'm07-uno-hcsr04-gnd',
          componentPin: 'HC-SR04 GND',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'HCSR04_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Ultrasonic ground return', si: 'HC-SR04 GND සම්බන්ධතාව' }
        },
        {
          id: 'm07-uno-hcsr04-trig',
          componentPin: 'HC-SR04 TRIG',
          boardPin: 'D10',
          fromAnchor: 'D10',
          toAnchor: 'HCSR04_TRIG',
          signalType: 'output',
          wireColor: 'cyan',
          note: { en: 'Ultrasonic sonar ping', si: 'Sonar Trigger සංඥාව' }
        },
        {
          id: 'm07-uno-hcsr04-echo',
          componentPin: 'HC-SR04 ECHO',
          boardPin: 'D11',
          fromAnchor: 'D11',
          toAnchor: 'HCSR04_ECHO',
          signalType: 'input',
          wireColor: 'cyan',
          note: { en: 'Measures target echo time', si: 'ඉලක්කයේ දුර කියවයි' }
        },
        {
          id: 'm07-uno-buzzer-pos',
          componentPin: 'Alert Buzzer (+)',
          boardPin: 'D6',
          fromAnchor: 'D6',
          toAnchor: 'BUZZER_POS',
          signalType: 'output',
          wireColor: 'purple',
          note: { en: 'Pings when target < 30cm', si: 'බාධකය < 30cm නම් නාද වේ' }
        },
        {
          id: 'm07-uno-buzzer-gnd',
          componentPin: 'Alert Buzzer (-)',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'BUZZER_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Buzzer ground return', si: 'Buzzer GND සම්බන්ධතාව' }
        }
      ],
      esp32: [
        {
          id: 'm07-esp32-servo-sig',
          componentPin: 'SG90 Signal (Orange)',
          boardPin: 'GPIO 13',
          fromAnchor: 'GPIO13',
          toAnchor: 'SERVO1_SIG',
          signalType: 'output',
          wireColor: 'amber',
          note: { en: 'ESP32Servo PWM sweep', si: 'ESP32Servo PWM පාලනය' }
        },
        {
          id: 'm07-esp32-servo-vcc',
          componentPin: 'SG90 Red (+)',
          boardPin: 'VIN (5V)',
          fromAnchor: 'VIN',
          toAnchor: 'SERVO1_VCC',
          signalType: 'power',
          wireColor: 'red',
          note: { en: '5V servo power from VIN', si: 'SG90 සඳහා 5V VIN බලය' }
        },
        {
          id: 'm07-esp32-servo-gnd',
          componentPin: 'SG90 Brown (-)',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'SERVO1_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Servo ground return', si: 'Servo GND සම්බන්ධතාව' }
        },
        {
          id: 'm07-esp32-hcsr04-vcc',
          componentPin: 'HC-SR04 VCC',
          boardPin: 'VIN (5V)',
          fromAnchor: 'VIN',
          toAnchor: 'HCSR04_VCC',
          signalType: 'power',
          wireColor: 'red',
          note: { en: '5V ultrasonic supply', si: 'HC-SR04 5V විදුලිය' }
        },
        {
          id: 'm07-esp32-hcsr04-gnd',
          componentPin: 'HC-SR04 GND',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'HCSR04_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Ultrasonic ground return', si: 'HC-SR04 GND සම්බන්ධතාව' }
        },
        {
          id: 'm07-esp32-hcsr04-trig',
          componentPin: 'HC-SR04 TRIG',
          boardPin: 'GPIO 5',
          fromAnchor: 'GPIO5',
          toAnchor: 'HCSR04_TRIG',
          signalType: 'output',
          wireColor: 'cyan',
          note: { en: 'Ultrasonic Trigger output', si: 'Ultrasonic Trigger සංඥාව' }
        },
        {
          id: 'm07-esp32-echo-div-in',
          componentPin: '1kΩ Divider IN',
          boardPin: 'HC-SR04 ECHO',
          fromAnchor: 'HCSR04_ECHO',
          toAnchor: 'DIVIDER_IN',
          signalType: 'input',
          wireColor: 'green',
          note: { en: '5V Echo enters 1kΩ resistor', si: '5V Echo → 1kΩ Divider' }
        },
        {
          id: 'm07-esp32-echo-div-out',
          componentPin: 'Divider 3.3V Junction',
          boardPin: 'GPIO 18',
          fromAnchor: 'GPIO18',
          toAnchor: 'DIVIDER_OUT',
          signalType: 'input',
          wireColor: 'green',
          note: { en: 'Safe 3.3V Echo to GPIO 18', si: 'ආරක්ෂිත 3.3V Echo → GPIO 18' }
        },
        {
          id: 'm07-esp32-div-gnd',
          componentPin: '2kΩ Divider GND',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'DIVIDER_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: '2kΩ shunt to GND', si: '2kΩ Resistor → GND' }
        },
        {
          id: 'm07-esp32-buzzer-pos',
          componentPin: 'Alert Buzzer (+)',
          boardPin: 'GPIO 19',
          fromAnchor: 'GPIO19',
          toAnchor: 'BUZZER_POS',
          signalType: 'output',
          wireColor: 'purple',
          note: { en: 'Target lock ping output', si: 'Target lock ශබ්දය' }
        },
        {
          id: 'm07-esp32-buzzer-gnd',
          componentPin: 'Alert Buzzer (-)',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'BUZZER_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Buzzer ground return', si: 'Buzzer GND සම්බන්ධතාව' }
        }
      ]
    },
    code: {
      uno: `// PRO MISSION 07: 180° Sonar Radar Turret (Arduino Uno)
#include <Servo.h>
Servo radarServo;

const int SERVO_PIN = 9, TRIG = 10, ECHO = 11, BUZZ = 6;

int scanDistance() {
  digitalWrite(TRIG, LOW);  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long d = pulseIn(ECHO, HIGH, 20000);
  return (d == 0) ? 99 : (int)((d * 0.0343) / 2.0);
}

void sweepStep(int angle) {
  radarServo.write(angle);
  delay(25);
  int cm = scanDistance();
  digitalWrite(BUZZ, (cm < 30) ? HIGH : LOW);
  // Format "angle,distance." compatible with Processing Radar GUI!
  Serial.print(angle); Serial.print(","); Serial.print(cm); Serial.print(".");
}

void setup() {
  Serial.begin(9600);
  radarServo.attach(SERVO_PIN);
  pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT); pinMode(BUZZ, OUTPUT);
}

void loop() {
  for (int a = 15; a <= 165; a += 3) sweepStep(a);
  for (int a = 165; a >= 15; a -= 3) sweepStep(a);
}`,
      esp32: `// PRO MISSION 07: 180° Sonar Radar Turret (ESP32 + 1k/2k Divider on ECHO!)
#include <ESP32Servo.h>
Servo radarServo;

const int SERVO_PIN = 13, TRIG = 5, ECHO = 18, BUZZ = 19;

int scanDistance() {
  digitalWrite(TRIG, LOW);  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long d = pulseIn(ECHO, HIGH, 20000);
  return (d == 0) ? 99 : (int)((d * 0.0343) / 2.0);
}

void sweepStep(int angle) {
  radarServo.write(angle);
  delay(25);
  int cm = scanDistance();
  digitalWrite(BUZZ, (cm < 30) ? HIGH : LOW);
  Serial.print(angle); Serial.print(","); Serial.print(cm); Serial.print(".");
}

void setup() {
  Serial.begin(115200);
  radarServo.attach(SERVO_PIN);
  pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT); pinMode(BUZZ, OUTPUT);
}

void loop() {
  for (int a = 15; a <= 165; a += 3) sweepStep(a);
  for (int a = 165; a >= 15; a -= 3) sweepStep(a);
}`
    },
    pictoBlocks: {
      uno: [
        { category: 'hat', text: 'when Arduino Uno starts up' },
        { category: 'control', text: 'forever', indent: 0 },
        { category: 'control', text: 'repeat for [angle] from (15) to (165) step (3)', indent: 1 },
        { category: 'actuator', text: 'set servo pin (9) to (angle) degrees → wait (0.025)s', indent: 2 },
        { category: 'sensor', text: 'set [cm] to (ultrasonic Trig:10 Echo:11) → Serial send "angle,cm."', indent: 2 },
        { category: 'pin', text: 'if <(cm) < (30)> set Buzzer (6) [HIGH] else [LOW]', indent: 2 }
      ],
      esp32: [
        { category: 'hat', text: 'when ESP32 starts up' },
        { category: 'control', text: 'forever', indent: 0 },
        { category: 'control', text: 'repeat for [angle] from (15) to (165) step (3)', indent: 1 },
        { category: 'actuator', text: 'set servo GPIO (13) to (angle) degrees → wait (0.025)s', indent: 2 },
        { category: 'sensor', text: 'set [cm] to (ultrasonic Trig:5 Echo:18) → Serial send "angle,cm."', indent: 2 },
        { category: 'pin', text: 'if <(cm) < (30)> set Buzzer (19) [HIGH] else [LOW]', indent: 2 }
      ]
    },
    logicSteps: [
      { en: 'Two for-loops step the Servo smoothly from 15°→165° and back 165°→15°, creating a continuous radar fan.', si: 'for-loops දෙකක් පාවිච්චි කරලා Servo එක 15°→165° සහ ආපහු 165°→15° දක්වා එක දිගට කරකවනවා.' },
      { en: 'Each angle prints "angle,distance." over Serial — the exact packet format used by Processing IDE radar screens!', si: 'හැම කෝණයකදීම "angle,distance." ලෙස Serial වලින් දත්ත යවනවා — Processing IDE Radar screen එකට කෙලින්ම connect කරන්න පුළුවන්!' },
      { en: 'Using a 20ms pulseIn timeout caps detection at ~340cm so the radar never stalls waiting on open air.', si: '20ms timeout එක නිසා ඉස්සරහ බාධක නැති වෙලාවට Radar එක හිරවෙන්නේ නැතුව වේගයෙන් කැරකෙනවා.' }
    ]
  },

  {
    id: 'mission-08',
    level: 8,
    tier: 'engineer',
    codeName: 'PRO MISSION 08',
    title: {
      en: 'Autonomous Line-Tracker — Dual IR Differential Bot',
      si: 'Autonomous Line-Tracker — කළු ඉර දිගේ තනියම යන Smart Robot එක'
    },
    briefing: {
      en: 'Build a factory AGV (Automated Guided Vehicle)! Two downward-facing IR Sensors detect a black electrical-tape path against a white floor and steer Left/Right motors automatically.',
      si: 'කර්මාන්තශාලා වල බඩු ගෙනියන Robots වගේ කළු පාට පටියක් දිගේ තනියම හැරි හැරී යන Line-Follower Robot කෙනෙක් හදමු!'
    },
    components: [
      { en: '1× 2WD Robot Chassis + L298N Motor Driver + 7.4V Battery Pack', si: '1× 2WD Robot Chassis + L298N Motor Driver + 7.4V Battery' },
      { en: '2× IR Obstacle / Line Tracking Sensor Modules (Left & Right)', si: '2× IR Sensor Modules (වම් සහ දකුණු පැති වලට)' },
      { en: 'Black Electrical Tape on White Surface (Test Track)', si: 'සුදු පොළොවක ඇලවූ කළු පාට Insulation Tape පාරක්' }
    ],
    safetyAlert: {
      uno: {
        en: 'Black tape ABSORBS IR light (Sensor outputs HIGH = 1 on black, LOW = 0 on white). Tune both blue potentiometers 1cm above the track before racing!',
        si: 'කළු පාටින් IR ආලෝකය උරාගන්න නිසා කළු ඉර උඩදී HIGH (1) සහ සුදු පොළොවේදී LOW (0) ලැබෙනවා. දුවන්න කලින් නිල් පාට potentiometer ඉස්කුරුප්පු tune කරන්න!'
      },
      esp32: {
        en: 'Power BOTH IR sensors from ESP32 3.3V (not 5V) so their digital outputs stay safely within 3.3V logic limits! Share Common GND with L298N.',
        si: 'IR Sensors දෙකටම ESP32 එකේ 3.3V දෙන්න (5V දෙන්න එපා) — එතකොට Output signal 3.3V වලින් ආරක්ෂිතව තියෙනවා! Common GND අනිවාර්යයි.'
      }
    },
    wiring: {
      uno: [
        {
          id: 'm08-uno-irl-vcc',
          componentPin: 'Left IR VCC',
          boardPin: '5V',
          fromAnchor: '5V',
          toAnchor: 'IR_L_VCC',
          signalType: 'power',
          wireColor: 'red',
          note: { en: '5V power for Left IR', si: 'වම් IR Sensor 5V විදුලිය' }
        },
        {
          id: 'm08-uno-irl-gnd',
          componentPin: 'Left IR GND',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'IR_L_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Left IR ground', si: 'වම් IR GND' }
        },
        {
          id: 'm08-uno-irl-out',
          componentPin: 'Left IR OUT',
          boardPin: 'D2',
          fromAnchor: 'D2',
          toAnchor: 'IR_L_OUT',
          signalType: 'input',
          wireColor: 'cyan',
          note: { en: '1 = Black Line, 0 = White', si: '1 = කළු ඉර, 0 = සුදු' }
        },
        {
          id: 'm08-uno-irr-vcc',
          componentPin: 'Right IR VCC',
          boardPin: '5V',
          fromAnchor: '5V',
          toAnchor: 'IR_R_VCC',
          signalType: 'power',
          wireColor: 'red',
          note: { en: '5V power for Right IR', si: 'දකුණු IR Sensor 5V විදුලිය' }
        },
        {
          id: 'm08-uno-irr-gnd',
          componentPin: 'Right IR GND',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'IR_R_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Right IR ground', si: 'දකුණු IR GND' }
        },
        {
          id: 'm08-uno-irr-out',
          componentPin: 'Right IR OUT',
          boardPin: 'D3',
          fromAnchor: 'D3',
          toAnchor: 'IR_R_OUT',
          signalType: 'input',
          wireColor: 'amber',
          note: { en: '1 = Black Line, 0 = White', si: '1 = කළු ඉර, 0 = සුදු' }
        },
        {
          id: 'm08-uno-ena',
          componentPin: 'L298N ENA (PWM)',
          boardPin: 'D9',
          fromAnchor: 'D9',
          toAnchor: 'L298N_ENA',
          signalType: 'output',
          wireColor: 'purple',
          note: { en: 'Left motor PWM speed control', si: 'වම් මෝටර් PWM වේග පාලනය' }
        },
        {
          id: 'm08-uno-enb',
          componentPin: 'L298N ENB (PWM)',
          boardPin: 'D10',
          fromAnchor: 'D10',
          toAnchor: 'L298N_ENB',
          signalType: 'output',
          wireColor: 'purple',
          note: { en: 'Right motor PWM speed control', si: 'දකුණු මෝටර් PWM වේග පාලනය' }
        },
        {
          id: 'm08-uno-in1',
          componentPin: 'L298N IN1',
          boardPin: 'D4',
          fromAnchor: 'D4',
          toAnchor: 'L298N_IN1',
          signalType: 'output',
          wireColor: 'green',
          note: { en: 'Left motor forward bit', si: 'වම් මෝටරය ඉදිරිපස' }
        },
        {
          id: 'm08-uno-in2',
          componentPin: 'L298N IN2',
          boardPin: 'D5',
          fromAnchor: 'D5',
          toAnchor: 'L298N_IN2',
          signalType: 'output',
          wireColor: 'green',
          note: { en: 'Left motor reverse bit', si: 'වම් මෝටරය පසුපස' }
        },
        {
          id: 'm08-uno-in3',
          componentPin: 'L298N IN3',
          boardPin: 'D6',
          fromAnchor: 'D6',
          toAnchor: 'L298N_IN3',
          signalType: 'output',
          wireColor: 'green',
          note: { en: 'Right motor forward bit', si: 'දකුණු මෝටරය ඉදිරිපස' }
        },
        {
          id: 'm08-uno-in4',
          componentPin: 'L298N IN4',
          boardPin: 'D7',
          fromAnchor: 'D7',
          toAnchor: 'L298N_IN4',
          signalType: 'output',
          wireColor: 'green',
          note: { en: 'Right motor reverse bit', si: 'දකුණු මෝටරය පසුපස' }
        },
        {
          id: 'm08-uno-bat-pos',
          componentPin: 'L298N 12V Input',
          boardPin: '7.4V BAT (+)',
          fromAnchor: 'BAT_POS',
          toAnchor: 'L298N_12V',
          signalType: 'power',
          wireColor: 'red',
          note: { en: '7.4V battery motor supply', si: 'Motors සඳහා 7.4V Battery බලය' }
        },
        {
          id: 'm08-uno-l298n-5v',
          componentPin: 'L298N 5V Out',
          boardPin: 'VIN',
          fromAnchor: 'L298N_5V',
          toAnchor: 'VIN',
          signalType: 'power',
          wireColor: 'red',
          note: { en: 'Regulated 5V feed to Uno', si: 'Uno වෙත 5V බල සැපයුම' }
        },
        {
          id: 'm08-uno-bat-gnd',
          componentPin: 'L298N GND',
          boardPin: '7.4V BAT (-)',
          fromAnchor: 'BAT_GND',
          toAnchor: 'L298N_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Battery negative to L298N', si: 'Battery (-) සිට L298N GND' }
        },
        {
          id: 'm08-uno-common-gnd',
          componentPin: 'L298N GND',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'L298N_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'MANDATORY Common GND', si: 'අනිවාර්ය Common GND' }
        }
      ],
      esp32: [
        {
          id: 'm08-esp32-irl-vcc',
          componentPin: 'Left IR VCC',
          boardPin: '3.3V',
          fromAnchor: '3V3',
          toAnchor: 'IR_L_VCC',
          signalType: 'power',
          wireColor: 'red',
          note: { en: '3.3V safe power for Left IR', si: 'වම් IR සඳහා ආරක්ෂිත 3.3V' }
        },
        {
          id: 'm08-esp32-irl-gnd',
          componentPin: 'Left IR GND',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'IR_L_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Left IR ground', si: 'වම් IR GND' }
        },
        {
          id: 'm08-esp32-irl-out',
          componentPin: 'Left IR OUT',
          boardPin: 'GPIO 32',
          fromAnchor: 'GPIO32',
          toAnchor: 'IR_L_OUT',
          signalType: 'input',
          wireColor: 'cyan',
          note: { en: '3.3V safe digital input', si: '3.3V ආරක්ෂිත Input' }
        },
        {
          id: 'm08-esp32-irr-vcc',
          componentPin: 'Right IR VCC',
          boardPin: '3.3V',
          fromAnchor: '3V3',
          toAnchor: 'IR_R_VCC',
          signalType: 'power',
          wireColor: 'red',
          note: { en: '3.3V safe power for Right IR', si: 'දකුණු IR සඳහා ආරක්ෂිත 3.3V' }
        },
        {
          id: 'm08-esp32-irr-gnd',
          componentPin: 'Right IR GND',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'IR_R_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Right IR ground', si: 'දකුණු IR GND' }
        },
        {
          id: 'm08-esp32-irr-out',
          componentPin: 'Right IR OUT',
          boardPin: 'GPIO 33',
          fromAnchor: 'GPIO33',
          toAnchor: 'IR_R_OUT',
          signalType: 'input',
          wireColor: 'amber',
          note: { en: '3.3V safe digital input', si: '3.3V ආරක්ෂිත Input' }
        },
        {
          id: 'm08-esp32-in1',
          componentPin: 'L298N IN1',
          boardPin: 'GPIO 26',
          fromAnchor: 'GPIO26',
          toAnchor: 'L298N_IN1',
          signalType: 'output',
          wireColor: 'green',
          note: { en: 'Left motor forward bit', si: 'වම් මෝටරය ඉදිරිපස' }
        },
        {
          id: 'm08-esp32-in2',
          componentPin: 'L298N IN2',
          boardPin: 'GPIO 27',
          fromAnchor: 'GPIO27',
          toAnchor: 'L298N_IN2',
          signalType: 'output',
          wireColor: 'green',
          note: { en: 'Left motor reverse bit', si: 'වම් මෝටරය පසුපස' }
        },
        {
          id: 'm08-esp32-in3',
          componentPin: 'L298N IN3',
          boardPin: 'GPIO 14',
          fromAnchor: 'GPIO14',
          toAnchor: 'L298N_IN3',
          signalType: 'output',
          wireColor: 'purple',
          note: { en: 'Right motor forward bit', si: 'දකුණු මෝටරය ඉදිරිපස' }
        },
        {
          id: 'm08-esp32-in4',
          componentPin: 'L298N IN4',
          boardPin: 'GPIO 12',
          fromAnchor: 'GPIO12',
          toAnchor: 'L298N_IN4',
          signalType: 'output',
          wireColor: 'purple',
          note: { en: 'Right motor reverse bit', si: 'දකුණු මෝටරය පසුපස' }
        },
        {
          id: 'm08-esp32-bat-pos',
          componentPin: 'L298N 12V Input',
          boardPin: '7.4V BAT (+)',
          fromAnchor: 'BAT_POS',
          toAnchor: 'L298N_12V',
          signalType: 'power',
          wireColor: 'red',
          note: { en: '7.4V battery motor supply', si: 'Motors සඳහා 7.4V Battery බලය' }
        },
        {
          id: 'm08-esp32-l298n-5v',
          componentPin: 'L298N 5V Out',
          boardPin: 'VIN (5V)',
          fromAnchor: 'L298N_5V',
          toAnchor: 'VIN',
          signalType: 'power',
          wireColor: 'red',
          note: { en: '5V regulated feed to ESP32 VIN', si: 'ESP32 VIN එකට 5V සැපයුම' }
        },
        {
          id: 'm08-esp32-bat-gnd',
          componentPin: 'L298N GND',
          boardPin: '7.4V BAT (-)',
          fromAnchor: 'BAT_GND',
          toAnchor: 'L298N_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Battery negative to L298N', si: 'Battery (-) සිට L298N GND' }
        },
        {
          id: 'm08-esp32-common-gnd',
          componentPin: 'L298N GND',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'L298N_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'MANDATORY Common GND', si: 'අනිවාර්ය Common GND' }
        }
      ]
    },
    code: {
      uno: `// PRO MISSION 08: Autonomous Line-Tracker (Arduino Uno)
const int IR_L = 2, IR_R = 3;
const int IN1 = 4, IN2 = 5, IN3 = 6, IN4 = 7;
const int ENA = 9, ENB = 10; // Remove L298N ENA/ENB jumpers for PWM!

void setMotors(int l1, int l2, int r1, int r2, int spd) {
  analogWrite(ENA, spd); analogWrite(ENB, spd);
  digitalWrite(IN1, l1); digitalWrite(IN2, l2);
  digitalWrite(IN3, r1); digitalWrite(IN4, r2);
}

void setup() {
  pinMode(IR_L, INPUT); pinMode(IR_R, INPUT);
  pinMode(IN1, OUTPUT); pinMode(IN2, OUTPUT);
  pinMode(IN3, OUTPUT); pinMode(IN4, OUTPUT);
  pinMode(ENA, OUTPUT); pinMode(ENB, OUTPUT);
}

void loop() {
  int L = digitalRead(IR_L); // 1 = Black tape detected
  int R = digitalRead(IR_R);

  if (L == 0 && R == 0)      setMotors(1, 0, 1, 0, 155); // Both white → Straight
  else if (L == 1 && R == 0) setMotors(0, 1, 1, 0, 135); // Left on black → Steer Left
  else if (L == 0 && R == 1) setMotors(1, 0, 0, 1, 135); // Right on black → Steer Right
  else                       setMotors(0, 0, 0, 0, 0);   // Finish line (Both black) → STOP
}`,
      esp32: `// PRO MISSION 08: Autonomous Line-Tracker (ESP32 — Power IR at 3.3V!)
const int IR_L = 32, IR_R = 33;
const int IN1 = 26, IN2 = 27, IN3 = 14, IN4 = 12;

void setMotors(int l1, int l2, int r1, int r2) {
  digitalWrite(IN1, l1); digitalWrite(IN2, l2);
  digitalWrite(IN3, r1); digitalWrite(IN4, r2);
}

void setup() {
  pinMode(IR_L, INPUT); pinMode(IR_R, INPUT);
  pinMode(IN1, OUTPUT); pinMode(IN2, OUTPUT);
  pinMode(IN3, OUTPUT); pinMode(IN4, OUTPUT);
}

void loop() {
  int L = digitalRead(IR_L); // 1 = Black line
  int R = digitalRead(IR_R);

  if (L == 0 && R == 0)      setMotors(1, 0, 1, 0); // Straight
  else if (L == 1 && R == 0) setMotors(0, 1, 1, 0); // Steer Left
  else if (L == 0 && R == 1) setMotors(1, 0, 0, 1); // Steer Right
  else                       setMotors(0, 0, 0, 0); // Both Black → Stop
}`
    },
    pictoBlocks: {
      uno: [
        { category: 'hat', text: 'when Arduino Uno starts up' },
        { category: 'control', text: 'forever', indent: 0 },
        { category: 'sensor', text: 'read Left IR (D2) and Right IR (D3)', indent: 1 },
        { category: 'control', text: 'if <L=0 and R=0> → Drive Straight (PWM 155)', indent: 1 },
        { category: 'control', text: 'else if <L=1 and R=0> → Pivot Left', indent: 1 },
        { category: 'control', text: 'else if <L=0 and R=1> → Pivot Right', indent: 1 },
        { category: 'actuator', text: 'else (Crossbar Black) → STOP Motors', indent: 1 }
      ],
      esp32: [
        { category: 'hat', text: 'when ESP32 starts up' },
        { category: 'control', text: 'forever', indent: 0 },
        { category: 'sensor', text: 'read Left IR (GPIO 32) and Right IR (GPIO 33)', indent: 1 },
        { category: 'control', text: 'if <L=0 and R=0> → Drive Straight', indent: 1 },
        { category: 'control', text: 'else if <L=1 and R=0> → Pivot Left', indent: 1 },
        { category: 'control', text: 'else if <L=0 and R=1> → Pivot Right', indent: 1 },
        { category: 'actuator', text: 'else (Crossbar Black) → STOP Motors', indent: 1 }
      ]
    },
    logicSteps: [
      { en: 'Position the two IR sensors straddling the black line (about 3cm apart) so both read WHITE (0) while centered.', si: 'IR Sensors දෙක කළු ඉර දෙපැත්තේ (3cm දුරින්) සවි කළාම කෙළින් යද්දී දෙකම සුදු (0) කියවනවා.' },
      { en: 'When the track curves left, the Left IR touches black (1) first — the robot immediately slows/reverses the left wheel to snap back onto the line!', si: 'පාර වමට හැරෙද්දී වම් IR එක කළු ඉරේ ගෑවෙනවා (1) — ඒ ගමන්ම වම් රෝදය නවත්තලා Robot ආපහු ඉර මැදට ගන්නවා.' },
      { en: 'Lowering PWM speed (~140–160/255) prevents the robot from overshooting tight corners!', si: 'PWM වේගය 140–160 වගේ අඩු මට්ටමක තිබ්බම තියුණු වංගු වලදී ඉරෙන් පිට පනින්නේ නෑ!' }
    ]
  },

  {
    id: 'mission-09',
    level: 9,
    tier: 'engineer',
    codeName: 'PRO MISSION 09',
    title: {
      en: '3-DOF Robotic Arm — Multi-Servo Articulated Manipulator',
      si: '3-DOF Robotic Arm — සන්ධි 3කින් කැරකෙන රොබෝ අත'
    },
    briefing: {
      en: 'Step into industrial robotics! Coordinate 3 Degrees of Freedom — Base Rotation, Shoulder Lift, and Claw Gripper — using 3 Analog Potentiometers (or smooth automated pick-and-place choreography).',
      si: 'කර්මාන්තශාලා රොබෝ අතක් හදමු! Base (පාදම), Shoulder (උරහිස) සහ Gripper (අල්ලන අඬුව) කියන සන්ධි 3 Servo Motors 3කින් එකවර පාලනය කරමු.'
    },
    components: [
      { en: '3× SG90 (or MG90S Metal Gear) Servo Motors + 3-DOF Cardboard/Acrylic Arm Frame', si: '3× SG90 හෝ MG90S Servo Motors + 3-DOF අතේ සැකිල්ල' },
      { en: '3× 10kΩ Rotary Potentiometers (Manual Joint Control)', si: '3× 10kΩ Potentiometers (අතින් කෝණ පාලනයට)' },
      { en: 'MANDATORY: Dedicated 5V 2A External Power Supply / 4×AA Pack + Common GND', si: 'අනිවාර්යයි: Servo 3ටම වෙනම 5V 2A Power Supply + Common GND' }
    ],
    safetyAlert: {
      uno: {
        en: 'NEVER POWER 3 SERVOS FROM ARDUINO 5V PIN! 3 moving servos draw >1.2A and will instantly brown-out/damage USB ports. Power servos from external 5V 2A supply and link GND to Uno GND!',
        si: 'කිසිවිටෙක Servo 3ක් Arduino 5V Pin එකෙන් දුවන්න එපා! ඒකට 1.2A ට වඩා ධාරාවක් යන නිසා Board/USB පිච්චෙන්න පුළුවන්. වෙනම 5V 2A Power Supply එකක් දීලා Common GND දාන්න!'
      },
      esp32: {
        en: 'Use <ESP32Servo.h>, wire all 3 Potentiometers to 3.3V + ADC1 pins (GPIO 32, 33, 34 — avoid ADC2 when using Wi-Fi!), and power the 3 Servos from an external 5V 2A rail + Common GND.',
        si: '<ESP32Servo.h> භාවිතා කරන්න. Potentiometers 3ට 3.3V සහ ADC1 pins (GPIO 32, 33, 34) දීලා, Servos 3ට වෙනම 5V 2A supply + Common GND දාන්න.'
      }
    },
    wiring: {
      uno: [
        {
          id: 'm09-uno-srv1-sig',
          componentPin: 'Base Servo SIG',
          boardPin: 'D9',
          fromAnchor: 'D9',
          toAnchor: 'SERVO1_SIG',
          signalType: 'output',
          wireColor: 'amber',
          note: { en: 'Base turret PWM signal', si: 'Base Servo PWM සංඥාව' }
        },
        {
          id: 'm09-uno-srv2-sig',
          componentPin: 'Shoulder Servo SIG',
          boardPin: 'D10',
          fromAnchor: 'D10',
          toAnchor: 'SERVO2_SIG',
          signalType: 'output',
          wireColor: 'amber',
          note: { en: 'Shoulder lift PWM signal', si: 'Shoulder Servo PWM සංඥාව' }
        },
        {
          id: 'm09-uno-srv3-sig',
          componentPin: 'Gripper Servo SIG',
          boardPin: 'D11',
          fromAnchor: 'D11',
          toAnchor: 'SERVO3_SIG',
          signalType: 'output',
          wireColor: 'amber',
          note: { en: 'Claw gripper PWM signal', si: 'Gripper Servo PWM සංඥාව' }
        },
        {
          id: 'm09-uno-pot1-wiper',
          componentPin: 'Pot 1 Wiper (Base)',
          boardPin: 'A0',
          fromAnchor: 'A0',
          toAnchor: 'POT1_WIPER',
          signalType: 'input',
          wireColor: 'cyan',
          note: { en: '10-bit 0–1023 → Base angle', si: '0–1023 → Base කෝණය' }
        },
        {
          id: 'm09-uno-pot2-wiper',
          componentPin: 'Pot 2 Wiper (Shoulder)',
          boardPin: 'A1',
          fromAnchor: 'A1',
          toAnchor: 'POT2_WIPER',
          signalType: 'input',
          wireColor: 'cyan',
          note: { en: '10-bit 0–1023 → Lift angle', si: '0–1023 → Shoulder කෝණය' }
        },
        {
          id: 'm09-uno-pot3-wiper',
          componentPin: 'Pot 3 Wiper (Gripper)',
          boardPin: 'A2',
          fromAnchor: 'A2',
          toAnchor: 'POT3_WIPER',
          signalType: 'input',
          wireColor: 'cyan',
          note: { en: '10-bit 0–1023 → Claw angle', si: '0–1023 → Gripper කෝණය' }
        },
        {
          id: 'm09-uno-pots-vcc',
          componentPin: 'Pots 1–3 (+) Rail',
          boardPin: '5V',
          fromAnchor: '5V',
          toAnchor: 'BB_5V',
          signalType: 'power',
          wireColor: 'red',
          note: { en: '5V ADC reference for 3 pots', si: 'Potentiometers 3 සඳහා 5V' }
        },
        {
          id: 'm09-uno-pots-gnd',
          componentPin: 'Pots 1–3 (-) Rail',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'BB_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Ground rail for all 3 pots', si: 'Potentiometers 3 පොදු GND' }
        },
        {
          id: 'm09-uno-srv1-vcc',
          componentPin: 'Base Servo Red (+)',
          boardPin: 'EXT 5V 2A (+)',
          fromAnchor: 'EXT_5V',
          toAnchor: 'SERVO1_VCC',
          signalType: 'power',
          wireColor: 'red',
          note: { en: 'Dedicated External 5V 2A!', si: 'වෙනම External 5V 2A!' }
        },
        {
          id: 'm09-uno-srv2-vcc',
          componentPin: 'Shoulder Servo Red (+)',
          boardPin: 'EXT 5V 2A (+)',
          fromAnchor: 'EXT_5V',
          toAnchor: 'SERVO2_VCC',
          signalType: 'power',
          wireColor: 'red',
          note: { en: 'Dedicated External 5V 2A!', si: 'වෙනම External 5V 2A!' }
        },
        {
          id: 'm09-uno-srv3-vcc',
          componentPin: 'Gripper Servo Red (+)',
          boardPin: 'EXT 5V 2A (+)',
          fromAnchor: 'EXT_5V',
          toAnchor: 'SERVO3_VCC',
          signalType: 'power',
          wireColor: 'red',
          note: { en: 'Dedicated External 5V 2A!', si: 'වෙනම External 5V 2A!' }
        },
        {
          id: 'm09-uno-srv1-gnd',
          componentPin: 'Base Servo Brown (-)',
          boardPin: 'EXT 5V 2A (-)',
          fromAnchor: 'EXT_GND',
          toAnchor: 'SERVO1_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Servo 1 ground return', si: 'Base Servo GND' }
        },
        {
          id: 'm09-uno-srv2-gnd',
          componentPin: 'Shoulder Servo Brown (-)',
          boardPin: 'EXT 5V 2A (-)',
          fromAnchor: 'EXT_GND',
          toAnchor: 'SERVO2_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Servo 2 ground return', si: 'Shoulder Servo GND' }
        },
        {
          id: 'm09-uno-srv3-gnd',
          componentPin: 'Gripper Servo Brown (-)',
          boardPin: 'EXT 5V 2A (-)',
          fromAnchor: 'EXT_GND',
          toAnchor: 'SERVO3_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Servo 3 ground return', si: 'Gripper Servo GND' }
        },
        {
          id: 'm09-uno-common-gnd',
          componentPin: 'External 5V 2A (-)',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'EXT_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'MANDATORY Common GND link', si: 'අනිවාර්ය Common GND සබැඳිය' }
        }
      ],
      esp32: [
        {
          id: 'm09-esp32-srv1-sig',
          componentPin: 'Base Servo SIG',
          boardPin: 'GPIO 13',
          fromAnchor: 'GPIO13',
          toAnchor: 'SERVO1_SIG',
          signalType: 'output',
          wireColor: 'amber',
          note: { en: 'ESP32Servo Base PWM', si: 'Base Servo PWM සංඥාව' }
        },
        {
          id: 'm09-esp32-srv2-sig',
          componentPin: 'Shoulder Servo SIG',
          boardPin: 'GPIO 12',
          fromAnchor: 'GPIO12',
          toAnchor: 'SERVO2_SIG',
          signalType: 'output',
          wireColor: 'amber',
          note: { en: 'ESP32Servo Shoulder PWM', si: 'Shoulder Servo PWM සංඥාව' }
        },
        {
          id: 'm09-esp32-srv3-sig',
          componentPin: 'Gripper Servo SIG',
          boardPin: 'GPIO 14',
          fromAnchor: 'GPIO14',
          toAnchor: 'SERVO3_SIG',
          signalType: 'output',
          wireColor: 'amber',
          note: { en: 'ESP32Servo Gripper PWM', si: 'Gripper Servo PWM සංඥාව' }
        },
        {
          id: 'm09-esp32-pot1-wiper',
          componentPin: 'Pot 1 Wiper (Base)',
          boardPin: 'GPIO 32',
          fromAnchor: 'GPIO32',
          toAnchor: 'POT1_WIPER',
          signalType: 'input',
          wireColor: 'cyan',
          note: { en: '12-bit ADC1 0–4095 → Base', si: '0–4095 → Base කෝණය' }
        },
        {
          id: 'm09-esp32-pot2-wiper',
          componentPin: 'Pot 2 Wiper (Shoulder)',
          boardPin: 'GPIO 33',
          fromAnchor: 'GPIO33',
          toAnchor: 'POT2_WIPER',
          signalType: 'input',
          wireColor: 'cyan',
          note: { en: '12-bit ADC1 0–4095 → Lift', si: '0–4095 → Shoulder කෝණය' }
        },
        {
          id: 'm09-esp32-pot3-wiper',
          componentPin: 'Pot 3 Wiper (Gripper)',
          boardPin: 'GPIO 34',
          fromAnchor: 'GPIO34',
          toAnchor: 'POT3_WIPER',
          signalType: 'input',
          wireColor: 'cyan',
          note: { en: '12-bit ADC1 0–4095 → Claw', si: '0–4095 → Gripper කෝණය' }
        },
        {
          id: 'm09-esp32-pots-vcc',
          componentPin: 'Pots 1–3 (+) Rail',
          boardPin: '3.3V',
          fromAnchor: '3V3',
          toAnchor: 'BB_5V',
          signalType: 'power',
          wireColor: 'red',
          note: { en: '3.3V safe reference for ADC1 pots', si: 'Potentiometers 3ට ආරක්ෂිත 3.3V' }
        },
        {
          id: 'm09-esp32-pots-gnd',
          componentPin: 'Pots 1–3 (-) Rail',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'BB_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Ground rail for all 3 pots', si: 'Potentiometers 3 පොදු GND' }
        },
        {
          id: 'm09-esp32-srv1-vcc',
          componentPin: 'Base Servo Red (+)',
          boardPin: 'EXT 5V 2A (+)',
          fromAnchor: 'EXT_5V',
          toAnchor: 'SERVO1_VCC',
          signalType: 'power',
          wireColor: 'red',
          note: { en: 'Dedicated External 5V 2A!', si: 'වෙනම External 5V 2A!' }
        },
        {
          id: 'm09-esp32-srv2-vcc',
          componentPin: 'Shoulder Servo Red (+)',
          boardPin: 'EXT 5V 2A (+)',
          fromAnchor: 'EXT_5V',
          toAnchor: 'SERVO2_VCC',
          signalType: 'power',
          wireColor: 'red',
          note: { en: 'Dedicated External 5V 2A!', si: 'වෙනම External 5V 2A!' }
        },
        {
          id: 'm09-esp32-srv3-vcc',
          componentPin: 'Gripper Servo Red (+)',
          boardPin: 'EXT 5V 2A (+)',
          fromAnchor: 'EXT_5V',
          toAnchor: 'SERVO3_VCC',
          signalType: 'power',
          wireColor: 'red',
          note: { en: 'Dedicated External 5V 2A!', si: 'වෙනම External 5V 2A!' }
        },
        {
          id: 'm09-esp32-srv1-gnd',
          componentPin: 'Base Servo Brown (-)',
          boardPin: 'EXT 5V 2A (-)',
          fromAnchor: 'EXT_GND',
          toAnchor: 'SERVO1_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Servo 1 ground return', si: 'Base Servo GND' }
        },
        {
          id: 'm09-esp32-srv2-gnd',
          componentPin: 'Shoulder Servo Brown (-)',
          boardPin: 'EXT 5V 2A (-)',
          fromAnchor: 'EXT_GND',
          toAnchor: 'SERVO2_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Servo 2 ground return', si: 'Shoulder Servo GND' }
        },
        {
          id: 'm09-esp32-srv3-gnd',
          componentPin: 'Gripper Servo Brown (-)',
          boardPin: 'EXT 5V 2A (-)',
          fromAnchor: 'EXT_GND',
          toAnchor: 'SERVO3_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Servo 3 ground return', si: 'Gripper Servo GND' }
        },
        {
          id: 'm09-esp32-common-gnd',
          componentPin: 'External 5V 2A (-)',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'EXT_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'MANDATORY Common GND link', si: 'අනිවාර්ය Common GND සබැඳිය' }
        }
      ]
    },
    code: {
      uno: `// PRO MISSION 09: 3-DOF Robotic Arm (Arduino Uno — External 5V 2A for Servos!)
#include <Servo.h>
Servo sBase, sShoulder, sGripper;

void setup() {
  sBase.attach(9);
  sShoulder.attach(10);
  sGripper.attach(11);
}

void loop() {
  // Map 10-bit ADC (0-1023) to safe joint angle limits
  int baseDeg     = map(analogRead(A0), 0, 1023, 10, 170);
  int shoulderDeg = map(analogRead(A1), 0, 1023, 25, 145);
  int gripDeg     = map(analogRead(A2), 0, 1023, 35, 110); // Clamp safe claw range

  sBase.write(baseDeg);
  sShoulder.write(shoulderDeg);
  sGripper.write(gripDeg);
  delay(20); // 50Hz smooth update cadence
}`,
      esp32: `// PRO MISSION 09: 3-DOF Robotic Arm (ESP32 — External 5V 2A for Servos!)
#include <ESP32Servo.h>
Servo sBase, sShoulder, sGripper;

void setup() {
  sBase.attach(13);
  sShoulder.attach(12);
  sGripper.attach(14);
}

void loop() {
  // ESP32 uses 12-bit ADC (0-4095)! Power pots from 3.3V.
  int baseDeg     = map(analogRead(32), 0, 4095, 10, 170);
  int shoulderDeg = map(analogRead(33), 0, 4095, 25, 145);
  int gripDeg     = map(analogRead(34), 0, 4095, 35, 110);

  sBase.write(baseDeg);
  sShoulder.write(shoulderDeg);
  sGripper.write(gripDeg);
  delay(20);
}`
    },
    pictoBlocks: {
      uno: [
        { category: 'hat', text: 'when Arduino Uno starts up' },
        { category: 'control', text: 'forever', indent: 0 },
        { category: 'actuator', text: 'set Base Servo (D9) to map(Analog A0, 0..1023 → 10°..170°)', indent: 1 },
        { category: 'actuator', text: 'set Shoulder Servo (D10) to map(Analog A1, 0..1023 → 25°..145°)', indent: 1 },
        { category: 'actuator', text: 'set Gripper Servo (D11) to map(Analog A2, 0..1023 → 35°..110°)', indent: 1 },
        { category: 'control', text: 'wait (0.02) seconds', indent: 1 }
      ],
      esp32: [
        { category: 'hat', text: 'when ESP32 starts up' },
        { category: 'control', text: 'forever', indent: 0 },
        { category: 'actuator', text: 'set Base Servo (GPIO 13) to map(ADC 32, 0..4095 → 10°..170°)', indent: 1 },
        { category: 'actuator', text: 'set Shoulder Servo (GPIO 12) to map(ADC 33, 0..4095 → 25°..145°)', indent: 1 },
        { category: 'actuator', text: 'set Gripper Servo (GPIO 14) to map(ADC 34, 0..4095 → 35°..110°)', indent: 1 },
        { category: 'control', text: 'wait (0.02) seconds', indent: 1 }
      ]
    },
    logicSteps: [
      { en: 'The map() function linearly translates raw ADC knob readings (0–1023 on Uno, 0–4095 on ESP32) into physical joint angles.', si: 'map() function එකෙන් Potentiometer එක කරකවන අගය (Uno 0–1023, ESP32 0–4095) කෙලින්ම Servo අංශක බවට හරවනවා.' },
      { en: 'Software End-Stops (e.g., Gripper 35°–110°) prevent the mechanical claw from smashing into itself and burning out the servo motor.', si: 'Gripper එක 35°–110° වගේ සීමා ඇතුළේ තියන නිසා අඬුව තද වෙලා Servo Motor එක පිච්චෙන්නේ නෑ.' },
      { en: 'A 20ms loop cadence matches the Servo 50Hz PWM refresh cycle for silky-smooth real-time arm motion.', si: '20ms පරතරය Servo එකේ 50Hz PWM වේගයට ගැලපෙන නිසා අත වෙව්ලන්නේ නැතුව සුමටව චලනය වෙනවා.' }
    ]
  },

  {
    id: 'mission-10',
    level: 10,
    tier: 'engineer',
    codeName: 'MASTER BOSS 10',
    title: {
      en: 'IoT Auto-Tracking Defense Turret & Telemetry HUD',
      si: 'IoT Auto-Tracking Turret — Wi-Fi Telemetry සහ ස්වයංක්‍රීය ඉලක්ක පද්ධතිය'
    },
    briefing: {
      en: 'The ultimate Cyber-Architect capstone! Combine non-blocking millis() scanning, HC-SR04 target locking, Servo tracking, Crimson Lock-On Indicator, and live JSON Telemetry over Wi-Fi (ESP32) or Serial HUD (Uno).',
      si: 'Academy එකේ උපරිම Master Boss ව්‍යාපෘතිය! Non-blocking millis(), Ultrasonic target lock, Servo tracking සහ සජීවී Wi-Fi / Serial JSON Telemetry එකට එකතු කරමු!'
    },
    components: [
      { en: '1× ESP32 DevKit V1 (Recommended for Wi-Fi Web HUD) or Arduino Uno (USB Telemetry)', si: '1× ESP32 DevKit V1 (Wi-Fi Web HUD සඳහා හොඳම) හෝ Arduino Uno' },
      { en: '1× SG90 Servo Turret + 1× HC-SR04 Ultrasonic Sensor (+ 1kΩ/2kΩ Divider on ESP32)', si: '1× SG90 Servo Turret + 1× HC-SR04 Sensor (ESP32 නම් 1kΩ/2kΩ Divider)' },
      { en: '1× High-Bright Crimson Lock LED + 220Ω Resistor + Active Buzzer', si: '1× Red Lock-On LED + 220Ω Resistor + Active Buzzer' }
    ],
    safetyAlert: {
      uno: {
        en: 'Use a visible Red LED (not a real laser diode) for classroom safety! Never aim optical lasers near eyes.',
        si: 'පන්ති කාමර ආරක්ෂාව සඳහා ඇත්ත Laser වෙනුවට දීප්තිමත් Red LED එකක් පාවිච්චි කරන්න! ඇස් වලට Laser එල්ල කරන්න එපා.'
      },
      esp32: {
        en: 'Keep HC-SR04 Echo behind a 1kΩ + 2kΩ Voltage Divider (GPIO 18) and use millis() so the ESP32 Wi-Fi stack NEVER disconnects due to long delay() calls!',
        si: 'HC-SR04 Echo එකට 1kΩ + 2kΩ Voltage Divider එක දාන්න. ESP32 Wi-Fi disconnect නොවී තියාගන්න අනිවාර්යයෙන්ම non-blocking millis() පාවිච්චි කරන්න!'
      }
    },
    wiring: {
      uno: [
        {
          id: 'm10-uno-servo-sig',
          componentPin: 'Turret SG90 Signal',
          boardPin: 'D9',
          fromAnchor: 'D9',
          toAnchor: 'SERVO1_SIG',
          signalType: 'output',
          wireColor: 'amber',
          note: { en: 'Tracks locked target angle', si: 'ඉලක්කය වෙත Turret එක හරවයි' }
        },
        {
          id: 'm10-uno-servo-vcc',
          componentPin: 'Turret SG90 Red (+)',
          boardPin: '5V',
          fromAnchor: '5V',
          toAnchor: 'SERVO1_VCC',
          signalType: 'power',
          wireColor: 'red',
          note: { en: '5V turret servo power', si: 'Turret Servo 5V විදුලිය' }
        },
        {
          id: 'm10-uno-servo-gnd',
          componentPin: 'Turret SG90 Brown (-)',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'SERVO1_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Servo ground return', si: 'Servo GND සම්බන්ධතාව' }
        },
        {
          id: 'm10-uno-hcsr04-vcc',
          componentPin: 'HC-SR04 VCC',
          boardPin: '5V',
          fromAnchor: '5V',
          toAnchor: 'HCSR04_VCC',
          signalType: 'power',
          wireColor: 'red',
          note: { en: '5V ultrasonic power', si: 'HC-SR04 5V විදුලිය' }
        },
        {
          id: 'm10-uno-hcsr04-gnd',
          componentPin: 'HC-SR04 GND',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'HCSR04_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Ultrasonic ground return', si: 'HC-SR04 GND සම්බන්ධතාව' }
        },
        {
          id: 'm10-uno-hcsr04-trig',
          componentPin: 'HC-SR04 TRIG',
          boardPin: 'D10',
          fromAnchor: 'D10',
          toAnchor: 'HCSR04_TRIG',
          signalType: 'output',
          wireColor: 'cyan',
          note: { en: 'Target distance trigger', si: 'ඉලක්ක දුර Trigger සංඥාව' }
        },
        {
          id: 'm10-uno-hcsr04-echo',
          componentPin: 'HC-SR04 ECHO',
          boardPin: 'D11',
          fromAnchor: 'D11',
          toAnchor: 'HCSR04_ECHO',
          signalType: 'input',
          wireColor: 'cyan',
          note: { en: 'Returning target echo', si: 'ආපසු එන Echo සංඥාව' }
        },
        {
          id: 'm10-uno-lock-led',
          componentPin: 'Lock LED (+) via 220Ω',
          boardPin: 'D6',
          fromAnchor: 'D6',
          toAnchor: 'ALERT_LED_IN',
          signalType: 'output',
          wireColor: 'red',
          note: { en: 'Illuminates on Target Lock', si: 'Target Lock වූ විට දැල්වේ' }
        },
        {
          id: 'm10-uno-buzzer-pos',
          componentPin: 'Lock Buzzer (+)',
          boardPin: 'D6',
          fromAnchor: 'D6',
          toAnchor: 'BUZZER_POS',
          signalType: 'output',
          wireColor: 'purple',
          note: { en: 'Sounds on Target Lock', si: 'Target Lock ශබ්දය' }
        },
        {
          id: 'm10-uno-alarm-gnd',
          componentPin: 'LED & Buzzer (-) Rail',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'BB_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Shared ground for LED & Buzzer', si: 'LED සහ Buzzer පොදු GND' }
        }
      ],
      esp32: [
        {
          id: 'm10-esp32-servo-sig',
          componentPin: 'Turret SG90 Signal',
          boardPin: 'GPIO 13',
          fromAnchor: 'GPIO13',
          toAnchor: 'SERVO1_SIG',
          signalType: 'output',
          wireColor: 'amber',
          note: { en: 'ESP32Servo auto-tracking PWM', si: 'ESP32Servo Turret පාලනය' }
        },
        {
          id: 'm10-esp32-servo-vcc',
          componentPin: 'Turret SG90 Red (+)',
          boardPin: 'VIN (5V)',
          fromAnchor: 'VIN',
          toAnchor: 'SERVO1_VCC',
          signalType: 'power',
          wireColor: 'red',
          note: { en: '5V turret servo supply', si: 'Turret Servo 5V විදුලිය' }
        },
        {
          id: 'm10-esp32-servo-gnd',
          componentPin: 'Turret SG90 Brown (-)',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'SERVO1_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Servo ground return', si: 'Servo GND සම්බන්ධතාව' }
        },
        {
          id: 'm10-esp32-hcsr04-vcc',
          componentPin: 'HC-SR04 VCC',
          boardPin: 'VIN (5V)',
          fromAnchor: 'VIN',
          toAnchor: 'HCSR04_VCC',
          signalType: 'power',
          wireColor: 'red',
          note: { en: '5V ultrasonic supply', si: 'HC-SR04 5V විදුලිය' }
        },
        {
          id: 'm10-esp32-hcsr04-gnd',
          componentPin: 'HC-SR04 GND',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'HCSR04_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Ultrasonic ground return', si: 'HC-SR04 GND සම්බන්ධතාව' }
        },
        {
          id: 'm10-esp32-hcsr04-trig',
          componentPin: 'HC-SR04 TRIG',
          boardPin: 'GPIO 5',
          fromAnchor: 'GPIO5',
          toAnchor: 'HCSR04_TRIG',
          signalType: 'output',
          wireColor: 'cyan',
          note: { en: 'Target distance trigger', si: 'ඉලක්ක දුර Trigger සංඥාව' }
        },
        {
          id: 'm10-esp32-echo-div-in',
          componentPin: '1kΩ Divider IN',
          boardPin: 'HC-SR04 ECHO',
          fromAnchor: 'HCSR04_ECHO',
          toAnchor: 'DIVIDER_IN',
          signalType: 'input',
          wireColor: 'cyan',
          note: { en: '5V Echo enters 1kΩ resistor', si: '5V Echo → 1kΩ Divider' }
        },
        {
          id: 'm10-esp32-echo-div-out',
          componentPin: 'Divider 3.3V Junction',
          boardPin: 'GPIO 18',
          fromAnchor: 'GPIO18',
          toAnchor: 'DIVIDER_OUT',
          signalType: 'input',
          wireColor: 'cyan',
          note: { en: '3.3V safe Echo to GPIO 18', si: 'ආරක්ෂිත 3.3V Echo → GPIO 18' }
        },
        {
          id: 'm10-esp32-div-gnd',
          componentPin: '2kΩ Divider GND',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'DIVIDER_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: '2kΩ shunt to GND', si: '2kΩ Resistor → GND' }
        },
        {
          id: 'm10-esp32-lock-led',
          componentPin: 'Lock LED (+) via 220Ω',
          boardPin: 'GPIO 19',
          fromAnchor: 'GPIO19',
          toAnchor: 'ALERT_LED_IN',
          signalType: 'output',
          wireColor: 'red',
          note: { en: 'Illuminates on Target Lock', si: 'Target Lock වූ විට දැල්වේ' }
        },
        {
          id: 'm10-esp32-buzzer-pos',
          componentPin: 'Lock Buzzer (+)',
          boardPin: 'GPIO 19',
          fromAnchor: 'GPIO19',
          toAnchor: 'BUZZER_POS',
          signalType: 'output',
          wireColor: 'purple',
          note: { en: 'Sounds on Target Lock', si: 'Target Lock ශබ්දය' }
        },
        {
          id: 'm10-esp32-alarm-gnd',
          componentPin: 'LED & Buzzer (-) Rail',
          boardPin: 'GND',
          fromAnchor: 'GND',
          toAnchor: 'BB_GND',
          signalType: 'gnd',
          wireColor: 'black',
          note: { en: 'Shared ground (Wi-Fi is built-in!)', si: 'පොදු GND (Wi-Fi ඇතුළේම ඇත!)' }
        }
      ]
    },
    code: {
      uno: `// MASTER BOSS 10: Non-Blocking Auto-Tracking Turret (Arduino Uno JSON Telemetry)
#include <Servo.h>
Servo turret;
const int TRIG = 10, ECHO = 11, LOCK_LED = 6;
int angle = 20, stepDir = 3;
unsigned long lastStep = 0;

int getCm() {
  digitalWrite(TRIG, LOW); delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long d = pulseIn(ECHO, HIGH, 18000);
  return (d == 0) ? 99 : (int)(d * 0.0343 / 2.0);
}

void setup() {
  Serial.begin(115200);
  turret.attach(9);
  pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT); pinMode(LOCK_LED, OUTPUT);
}

void loop() {
  if (millis() - lastStep >= 45) { // Non-blocking 45ms tick!
    lastStep = millis();
    int cm = getCm();
    bool locked = (cm < 25);
    digitalWrite(LOCK_LED, locked ? HIGH : LOW);

    if (!locked) { // Keep sweeping only while searching
      angle += stepDir;
      if (angle >= 160 || angle <= 20) stepDir = -stepDir;
      turret.write(angle);
    }
    Serial.print("{\"angle\":"); Serial.print(angle);
    Serial.print(",\"dist_cm\":"); Serial.print(cm);
    Serial.print(",\"lock\":"); Serial.print(locked ? "true" : "false");
    Serial.println("}");
  }
}`,
      esp32: `// MASTER BOSS 10: ESP32 Wi-Fi Telemetry & Auto-Tracking Turret
#include <WiFi.h>
#include <WebServer.h>
#include <ESP32Servo.h>

const char* SSID = "YOUR_WIFI_NAME";
const char* PASS = "YOUR_WIFI_PASS";

WebServer server(80);
Servo turret;
const int TRIG = 5, ECHO = 18, LOCK_LED = 19; // 1k/2k Divider on GPIO 18!
int angle = 20, stepDir = 3, lastCm = 99;
bool locked = false;
unsigned long lastStep = 0;

int getCm() {
  digitalWrite(TRIG, LOW); delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long d = pulseIn(ECHO, HIGH, 18000);
  return (d == 0) ? 99 : (int)(d * 0.0343 / 2.0);
}

void handleStatus() {
  String json = "{\"angle\":" + String(angle) + ",\"dist_cm\":" + String(lastCm) +
                ",\"lock\":" + String(locked ? "true" : "false") + "}";
  server.send(200, "application/json", json);
}

void setup() {
  Serial.begin(115200);
  turret.attach(13);
  pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT); pinMode(LOCK_LED, OUTPUT);
  WiFi.begin(SSID, PASS);
  server.on("/telemetry", handleStatus);
  server.begin();
}

void loop() {
  server.handleClient(); // Responsive Wi-Fi — never blocked by delay()!
  if (millis() - lastStep >= 45) {
    lastStep = millis();
    lastCm = getCm();
    locked = (lastCm < 25);
    digitalWrite(LOCK_LED, locked ? HIGH : LOW);
    if (!locked) {
      angle += stepDir;
      if (angle >= 160 || angle <= 20) stepDir = -stepDir;
      turret.write(angle);
    }
  }
}`
    },
    pictoBlocks: {
      uno: [
        { category: 'hat', text: 'when Arduino Uno starts up' },
        { category: 'control', text: 'forever (every 45ms using Timer / millis)', indent: 0 },
        { category: 'sensor', text: 'set [cm] to (ultrasonic Trig:10 Echo:11)', indent: 1 },
        { category: 'control', text: 'if <(cm) < (25)> then', indent: 1 },
        { category: 'pin', text: 'HOLD Servo Angle & Turn Lock LED (6) [HIGH]', indent: 2 },
        { category: 'control', text: 'else', indent: 1 },
        { category: 'actuator', text: 'Turn Lock LED [LOW] & Sweep Servo (9) 20°↔160°', indent: 2 }
      ],
      esp32: [
        { category: 'hat', text: 'when ESP32 starts up → Connect Wi-Fi & Start WebServer' },
        { category: 'control', text: 'forever (non-blocking 45ms timer)', indent: 0 },
        { category: 'sensor', text: 'read Ultrasonic (5,18) & broadcast JSON at /telemetry', indent: 1 },
        { category: 'control', text: 'if <(cm) < (25)> → LOCK Turret + LED (19) [HIGH]', indent: 1 },
        { category: 'actuator', text: 'else → Sweep Turret (13) 20°↔160°', indent: 1 }
      ]
    },
    logicSteps: [
      { en: 'Because we use millis() instead of delay(), ESP32 handles incoming Wi-Fi HTTP requests at the exact same millisecond the turret scans!', si: 'delay() වෙනුවට millis() පාවිච්චි කරන නිසා Turret එක කැරකෙන ගමන්ම ESP32 Wi-Fi WebServer එක හිර නොවී වැඩ කරනවා!' },
      { en: 'Target Lock State: as soon as an object enters < 25cm, the sweeping stops to hold lock on that exact angle and illuminates the Lock-On LED.', si: 'වස්තුවක් 25cm ඇතුළට ආපු ගමන් කැරකෙන එක නවත්තලා ඒ කෝණයටම Lock වෙලා Red LED එක දල්වනවා.' },
      { en: 'Broadcasting structured JSON ({"angle":92,"dist_cm":18,"lock":true}) lets any web dashboard or phone app read live robot telemetry!', si: 'JSON ආකෘතියෙන් දත්ත යවන නිසා ඕනෑම Web App එකකින් හෝ Phone එකකින් Robot ගේ Live විස්තර බලන්න පුළුවන්!' }
    ]
  }
];
