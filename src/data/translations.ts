import { BiText, MainTabId, QuizQuestion } from '../types';

export const UI_TEXT = {
  brandTitle: { en: 'SPARKFORGE LAB', si: 'SPARKFORGE LAB' },
  brandSub: { en: 'CYBER-ROBOTICS ACADEMY', si: 'CYBER-ROBOTICS ACADEMY' },
  cadetLabel: { en: 'CADET (5–10)', si: 'CADET (අවු. 5–10)' },
  engineerLabel: { en: 'ENGINEER (11–16)', si: 'ENGINEER (අවු. 11–16)' },
  soundOn: { en: 'SFX ON', si: 'ශබ්ද ON' },
  soundOff: { en: 'SFX OFF', si: 'ශබ්ද OFF' },
  ecoMode: { en: 'ECO FX', si: 'ECO FX' },
  xpLabel: { en: 'XP', si: 'XP' },
  takeQuiz: { en: 'Mission Check Quiz', si: 'දැනුම පරීක්ෂාව (Quiz)' },
  safetyAlert: { en: 'ELECTRICAL SAFETY ALERT', si: 'විදුලි ආරක්ෂණ අවවාදයයි' },
  engineerBanner: {
    en: 'ENGINEER PRO MODE ACTIVE — Advanced PRO LAB Simulators & Missions 06–10 Unlocked',
    si: 'ENGINEER PRO MODE සක්‍රීයයි — උසස් PRO LAB සිමියුලේටර් සහ Missions 06–10 විවෘතයි'
  },
  dragToRotate: {
    en: 'Drag to orbit 360° • Scroll to zoom • Click glowing cyan nodes to inspect',
    si: '360° කරකවන්න Drag කරන්න • Zoom කරන්න Scroll කරන්න • විස්තර බලන්න දිලිසෙන Cyan ලක්ෂ්‍ය Click කරන්න'
  },
  tabs: {
    core: { en: 'CORE MATRIX', si: 'CORE MATRIX (මූලික)' },
    neural: { en: 'NEURAL CORES', si: 'NEURAL CORES' },
    sensory: { en: 'SENSORY & ACTUATOR', si: 'SENSORS & MOTORS' },
    console: { en: 'COMMAND CONSOLE', si: 'CODING CONSOLE' },
    hangar: { en: 'MISSION HANGAR', si: 'MISSIONS (01–10)' },
    prolab: { en: 'PRO LAB (ADV)', si: 'PRO LAB (උසස්)' }
  } as Record<MainTabId, BiText>,
  coreSub: {
    robot: { en: 'What is a Robot?', si: 'Robot කෙනෙක් කියන්නේ කවුද?' },
    anatomy: { en: 'Cyber Anatomy', si: 'Cyber Anatomy (ශරීර සැකැස්ම)' },
    concepts: { en: 'Core Concepts', si: 'මූලික සංකල්ප (Core Concepts)' }
  },
  neuralSub: {
    bay: { en: '3D Hardware Bay', si: '3D Hardware Bay' },
    compare: { en: 'Core Comparison Matrix', si: 'සංසන්දන වගුව (Comparison)' }
  },
  sensorySub: {
    sensors: { en: 'Input Sensors (Eyes & Ears)', si: 'Input Sensors (ඇස් සහ කන්)' },
    actuators: { en: 'Output Actuators (Muscles & Voice)', si: 'Output Actuators (මාංශපේශි සහ හඬ)' }
  },
  consoleSub: {
    pictoblox: { en: 'PictoBlox (Visual Blocks)', si: 'PictoBlox (Blocks ක්‍රමය)' },
    arduino: { en: 'Arduino IDE (C++ Pro)', si: 'Arduino IDE (C++ Code)' },
    translator: { en: 'Logic Translator (Blocks ↔ C++)', si: 'Logic Translator (Blocks ↔ C++)' }
  },
  prolabSub: {
    timing: { en: 'Non-Blocking (millis vs delay)', si: 'Non-Blocking (millis vs delay)' },
    protocols: { en: 'Comms Bus (UART / I2C / SPI)', si: 'සන්නිවේදන ක්‍රම (UART / I2C / SPI)' },
    pid: { en: 'PID Control Tuning', si: 'PID පාලන පද්ධතිය' },
    power: { en: 'Voltage Divider & Power Lab', si: 'Voltage Divider සහ Power Lab' }
  },
  circuitViewer: {
    title: { en: '3D INTERACTIVE CIRCUIT WORKBENCH', si: '3D සජීවී පරිපථ පුවරුව (WORKBENCH)' },
    view3D: { en: '3D Interactive Circuit', si: '3D Interactive පරිපථය' },
    view2D: { en: '2D Quick Schematic', si: '2D ඉක්මන් සටහන' },
    pinLabelsOn: { en: 'Pin Labels ON', si: 'පින් නම් ON' },
    pinLabelsOff: { en: 'Pin Labels OFF', si: 'පින් නම් OFF' },
    dataFlowOn: { en: 'Data Flow ON', si: 'ඩේටා/විදුලි ප්‍රවාහය ON' },
    dataFlowOff: { en: 'Data Flow OFF', si: 'ඩේටා/විදුලි ප්‍රවාහය OFF' },
    tracingWire: { en: 'Tracing Wire', si: 'වයරය පෙන්වමින්' },
    clearTrace: { en: 'Show All', si: 'සියල්ල පෙන්වන්න' },
    traceHint: {
      en: 'Hover or click any row to isolate & trace that 3D wire',
      si: '3D තුළ වයරය වෙන්කර බැලීමට පේළියක් Hover හෝ Click කරන්න'
    },
    viewportHint: {
      en: 'Drag: 360° Orbit • Scroll: Zoom • Hover/Click Wiring Rows to Trace',
      si: 'Drag: 360° කරකවන්න • Scroll: Zoom • වයර් බැලීමට වගුවේ පේළි Hover/Click කරන්න'
    },
    dividerActive: {
      en: '1kΩ + 2kΩ 3.3V Voltage Divider Active',
      si: '1kΩ + 2kΩ 3.3V Voltage Divider සක්‍රීයයි'
    },
    internalWireless: {
      en: 'ESP32 Built-in Wireless Active',
      si: 'ESP32 Built-in Wireless සක්‍රීයයි'
    }
  }
};

export const QUIZ_BANK: QuizQuestion[] = [
  {
    id: 'q-core-1',
    tab: 'core',
    question: {
      en: 'What is the exact 3-step loop every smart Robot follows continuously?',
      si: 'සෑම smart Robot කෙනෙක්ම නොනවත්වා ක්‍රියාත්මක කරන පියවර 3 මොකක්ද?'
    },
    options: [
      { en: 'Sleep → Charge → Dance', si: 'Sleep → Charge → Dance' },
      { en: 'Sense → Think → Act', si: 'Sense → Think → Act' },
      { en: 'Print → Copy → Delete', si: 'Print → Copy → Delete' }
    ],
    correctIndex: 1,
    explanation: {
      en: 'Sensors SENSE the environment, the Microcontroller THINKS using code, and Actuators ACT physically.',
      si: 'Sensors මගින් පරිසරය හඳුනාගන්නවා (Sense), Microcontroller එක Code අනුව හිතනවා (Think), Actuators මගින් ක්‍රියා කරනවා (Act).'
    }
  },
  {
    id: 'q-neural-1',
    tab: 'neural',
    question: {
      en: 'Why must you NEVER connect a 5V Sensor output directly to an ESP32 GPIO pin?',
      si: '5V Sensor එකක Output එකක් කෙලින්ම ESP32 GPIO Pin එකකට සම්බන්ධ නොකළ යුත්තේ ඇයි?'
    },
    options: [
      { en: 'ESP32 pins are 3.3V logic max — 5V can permanently damage the chip', si: 'ESP32 pins වලට ඔරොත්තු දෙන්නේ උපරිම 3.3V — 5V දුන්නොත් Chip එක පිච්චෙන්න පුළුවන්' },
      { en: 'ESP32 does not have any GPIO pins', si: 'ESP32 එකේ GPIO pins නැති නිසා' },
      { en: '5V only works at night', si: '5V වැඩ කරන්නේ රෑට විතරක් නිසා' }
    ],
    correctIndex: 0,
    explanation: {
      en: 'Arduino Uno uses 5V logic, but ESP32 runs on 3.3V logic. Always use a Voltage Divider (1kΩ + 2kΩ resistors) on 5V signals like HC-SR04 Echo.',
      si: 'Arduino Uno එකේ 5V logic තිබුණත් ESP32 වැඩ කරන්නේ 3.3V logic වලින්. ඒ නිසා HC-SR04 Echo වගේ 5V signal එකක් දෙද්දී Voltage Divider (1kΩ + 2kΩ Resistors) එකක් පාවිච්චි කරන්නම ඕනේ.'
    }
  },
  {
    id: 'q-sensory-1',
    tab: 'sensory',
    question: {
      en: 'How does an Ultrasonic Sensor (HC-SR04) calculate distance to an obstacle?',
      si: 'Ultrasonic Sensor (HC-SR04) එක බාධකයකට තියෙන දුර මනින්නේ කොහොමද?'
    },
    options: [
      { en: 'By taking a color photograph', si: 'වර්ණ ඡායාරූපයක් අරගෙන' },
      { en: 'By measuring the time taken for a sound wave to bounce back (Trigger → Echo)', si: 'ශබ්ද තරංගයක් ගිහින් ආපසු හැරී එන්න ගතවන කාලය මැනලා (Trigger → Echo)' },
      { en: 'By weighing the obstacle', si: 'බාධකයේ බර කිරලා' }
    ],
    correctIndex: 1,
    explanation: {
      en: 'Distance = (Duration × 0.0343 cm/µs) / 2. We divide by 2 because the sound travels to the wall AND back.',
      si: 'Distance = (Duration × 0.0343) / 2. ශබ්ද තරංගය බිත්තියට ගිහින් ආපහු එන නිසා ගමන් කළ දුර දෙකෙන් බෙදනවා.'
    }
  },
  {
    id: 'q-console-1',
    tab: 'console',
    question: {
      en: 'In Arduino C++, what is the difference between void setup() and void loop()?',
      si: 'Arduino C++ වල void setup() සහ void loop() අතර වෙනස මොකක්ද?'
    },
    options: [
      { en: 'setup() runs ONCE at startup; loop() repeats forever', si: 'setup() එක පාරක් විතරක් run වෙනවා; loop() දිගින් දිගටම repeat වෙනවා' },
      { en: 'loop() runs once and stops the robot', si: 'loop() එක පාරක් run වෙලා Robot නවතිනවා' },
      { en: 'Both do the exact same thing', si: 'දෙකම කරන්නේ එකම දේ' }
    ],
    correctIndex: 0,
    explanation: {
      en: 'We configure pinMode() and Serial.begin() inside setup(), and put continuous Sense-Think-Act logic inside loop().',
      si: 'pinMode() වගේ මූලික සැකසුම් setup() ඇතුළෙත්, Robot දිගටම කරන්න ඕනේ Sense-Think-Act වැඩ ටික loop() ඇතුළෙත් ලියනවා.'
    }
  },
  {
    id: 'q-hangar-1',
    tab: 'hangar',
    question: {
      en: 'When powering DC Motors or 3 Servos with an external battery, what critical wire MUST connect the battery negative to Arduino/ESP32?',
      si: 'DC Motors හෝ Servo Motors 3කට වෙනම Battery එකක් දෙද්දී, Arduino/ESP32 එකට අනිවාර්යයෙන්ම සම්බන්ධ කරන්න ඕනේ වයර් එක මොකක්ද?'
    },
    options: [
      { en: 'Common GND (Ground) wire', si: 'Common GND (Ground) වයර් එක' },
      { en: 'An extra antenna wire', si: 'අමතර Antenna වයර් එකක්' },
      { en: 'No wire is needed between them', si: 'කිසිම වයර් එකක් ඕනේ නෑ' }
    ],
    correctIndex: 0,
    explanation: {
      en: 'Without a Common GND, control signals from the Microcontroller have no voltage reference and motors/servos will glitch or fail to move.',
      si: 'Common GND එක නැත්නම් Microcontroller එකෙන් යවන signal වලට reference එකක් නැති වෙලා Motors සහ Servos හරියට වැඩ කරන්නේ නෑ.'
    }
  },
  {
    id: 'q-prolab-1',
    tab: 'prolab',
    question: {
      en: 'Why do professional robotics engineers prefer millis() over delay(3000) in multi-tasking robots?',
      si: 'වැඩ කිහිපයක් එකවර කරන Robots වලදී Engineers ලා delay(3000) වෙනුවට millis() පාවිච්චි කරන්නේ ඇයි?'
    },
    options: [
      { en: 'delay() completely freezes the CPU so Emergency Stop & Sensors cannot respond; millis() is non-blocking', si: 'delay() දැම්මම CPU එක සම්පූර්ණයෙන් හිරවෙලා Sensors/Buttons වැඩ කරන්නේ නෑ; millis() වලදී CPU එක නවතින්නේ නෑ' },
      { en: 'millis() makes the robot battery last 10 years', si: 'millis() දැම්මම Battery එක අවුරුදු 10ක් තියෙන නිසා' },
      { en: 'Arduino does not support delay()', si: 'Arduino වල delay() වැඩ නැති නිසා' }
    ],
    correctIndex: 0,
    explanation: {
      en: 'millis() checks elapsed time like glancing at a wristwatch without stopping the loop, allowing LEDs, Bluetooth, and Emergency Stops to work simultaneously!',
      si: 'millis() කියන්නේ අතේ ඔරලෝසුව බලනවා වගේ ක්‍රමයක්. Robot නවතින්නේ නැතුව LED, Bluetooth සහ Emergency Stop ඔක්කොම එකවර වැඩ කරනවා!'
    }
  }
];
