import { AdaptiveText, BiText, HotspotInfo } from '../types';

export type BoardModelId = 'uno' | 'esp32' | 'nano';

export interface MicrocontrollerSpec {
  id: BoardModelId;
  name: string;
  tagline: BiText;
  accent: string;
  summary: AdaptiveText;
  specs: {
    cpuSpeed: string;
    cpuScore: number; // 0-100
    wifiBt: string;
    wifiScore: number;
    voltage: string;
    adcResolution: string;
    bestAge: BiText;
    bestUse: BiText;
  };
  safetyWarning: BiText;
  hotspots: HotspotInfo[];
}

export const MICROCONTROLLERS: Record<BoardModelId, MicrocontrollerSpec> = {
  uno: {
    id: 'uno',
    name: 'Arduino Uno R3',
    tagline: {
      en: 'The Armored Training Core — Tough, Reliable, Beginner-Proof',
      si: 'ආරම්භකයන් සඳහා හොඳම සහ ශක්තිමත්ම Microcontroller පුවරුව'
    },
    accent: '#00F0FF',
    summary: {
      cadet: {
        en: 'Think of Arduino Uno as the sturdy training brain for new Robot builders. Its big sockets make plugging wires super easy!',
        si: 'Arduino Uno කියන්නේ අලුතින් Robotics ඉගෙන ගන්න අයට හදපු ශක්තිමත් මොළයක් වගේ. මේකේ තියෙන ලොකු pin holes වලට වයර් ගහන්න හරිම ලේසියි!'
      },
      engineer: {
        en: 'Built around the 8-bit ATmega328P running at 16 MHz with 5V TTL logic, 14 Digital I/O pins (6 PWM), and 6 10-bit Analog inputs (0–1023).',
        si: '16 MHz වේගයෙන් වැඩ කරන 8-bit ATmega328P Chip එක, 5V logic, Digital Pins 14 (PWM 6) සහ 10-bit Analog Pins 6 (0–1023) මේකේ අඩංගුයි.'
      }
    },
    specs: {
      cpuSpeed: '16 MHz (8-bit)',
      cpuScore: 28,
      wifiBt: 'None (External Shield needed)',
      wifiScore: 10,
      voltage: '5V Logic (7–12V Barrel)',
      adcResolution: '10-bit (0–1023)',
      bestAge: { en: 'Ages 6–14 (First Robotics Kit)', si: 'අවු. 6–14 (පළමු Robotics Kit එකට)' },
      bestUse: { en: 'Sensors, LEDs, Servos, Classroom Bots', si: 'Sensors, LEDs, Servo Motors, පාසල් ව්‍යාපෘති' }
    },
    safetyWarning: {
      en: 'Never draw more than 40mA per pin or power heavy DC motors directly from the 5V pin — use an external battery pack for motors.',
      si: 'එක Pin එකකින් 40mA ට වඩා විදුලිය අදින්න එපා. DC Motors කෙලින්ම Arduino 5V Pin එකෙන් දුවන්න එපා — ඒකට වෙනම Battery එකක් ගන්න.'
    },
    hotspots: [
      {
        id: 'uno-usb',
        label: { en: 'USB-B Command Port', si: 'USB-B Command Port' },
        position: [-2.1, 0.45, -0.65],
        pinSpec: '5V / 500mA Data + Power',
        description: {
          cadet: {
            en: 'Connects your computer to upload robot instructions (Code) and gives the board power.',
            si: 'ඔයාගේ Computer එකෙන් Code එක Arduino එකට දාන්නත්, 5V විදුලිය දෙන්නත් මේ USB Port එක පාවිච්චි කරනවා.'
          },
          engineer: {
            en: 'USB-to-Serial bridge (ATmega16U2 / CH340) enabling UART flashing at 115200 baud and Serial Monitor telemetry.',
            si: 'USB-to-Serial bridge (ATmega16U2) හරහා Code upload කිරීමට සහ Serial Monitor හරහා data බැලීමට භාවිතා වෙනවා.'
          }
        }
      },
      {
        id: 'uno-mcu',
        label: { en: 'ATmega328P Brain Chip', si: 'ATmega328P ප්‍රධාන Chip එක' },
        position: [0.55, 0.35, 0.35],
        pinSpec: '32KB Flash • 2KB SRAM • 16MHz',
        description: {
          cadet: {
            en: 'The actual Robot Brain! It remembers your code even after you unplug the battery.',
            si: 'මේ තමයි Robot ගේ ඇත්තම මොළය! Battery එක ගැලෙව්වත් ඔයා දාපු Code එක මේකේ මතක තියාගන්නවා.'
          },
          engineer: {
            en: '28-pin DIP AVR Microcontroller executing compiled C++ instructions at 16 MIPS with 32KB non-volatile Flash.',
            si: '16 MIPS වේගයෙන් C++ උපදෙස් ක්‍රියාත්මක කරන 28-pin AVR Microcontroller එක. මේකේ 32KB Flash Memory තියෙනවා.'
          }
        }
      },
      {
        id: 'uno-digital',
        label: { en: 'Digital I/O & PWM Pins (D0–D13)', si: 'Digital & PWM Pins (D0–D13)' },
        position: [0.3, 0.45, -1.25],
        pinSpec: '14 Pins • PWM on 3,5,6,9,10,11 (~)',
        description: {
          cadet: {
            en: 'Turns LEDs and buzzers ON (1) or OFF (0). Pins marked with "~" can also control speed and angles!',
            si: 'LEDs සහ Buzzers ON (1) හෝ OFF (0) කරන්න පාවිච්චි කරනවා. "~" ලකුණ තියෙන Pins වලින් වේගය සහ Servo කෝණ පාලනය කරන්න පුළුවන්!'
          },
          engineer: {
            en: '5V Digital I/O pins. Avoid D0/D1 (Hardware UART RX/TX) during uploads. Pins 3,5,6,9,10,11 output 8-bit PWM (~490/980Hz).',
            si: '5V Digital I/O pins. Code upload කරද්දී D0/D1 (RX/TX) භාවිතා නොකර ඉන්න. 3,5,6,9,10,11 pins වලින් PWM signal ලබා දෙනවා.'
          }
        }
      },
      {
        id: 'uno-analog',
        label: { en: 'Analog Input Pins (A0–A5)', si: 'Analog Input Pins (A0–A5)' },
        position: [1.15, 0.45, 1.25],
        pinSpec: '6 Channels • 10-bit ADC (0–1023)',
        description: {
          cadet: {
            en: 'Measures smooth levels like how bright the sunlight is or how warm a room feels.',
            si: 'ඉර එළිය කොච්චර තියෙනවද, රස්නේ කොච්චරද වගේ ක්‍රමයෙන් වෙනස් වෙන අගයන් මනින්න මේ Analog Pins උදව් වෙනවා.'
          },
          engineer: {
            en: 'Reads 0–5V analog voltages into 1024 discrete integer levels (4.88mV per step) via internal SAR ADC.',
            si: '0–5V අතර Analog Voltage එක 0 සිට 1023 දක්වා 10-bit අගයන් බවට පරිවර්තනය කරනවා (පියවරකට 4.88mV).'
          }
        }
      },
      {
        id: 'uno-power',
        label: { en: 'Power Bus (5V / 3.3V / GND / VIN)', si: 'Power Pins (5V / 3.3V / GND)' },
        position: [-0.45, 0.45, 1.25],
        pinSpec: '5V Out • 3.3V Out • GND Reference',
        description: {
          cadet: {
            en: 'Supplies clean electricity to small sensors. GND is the negative (-) return path every circuit needs.',
            si: 'පොඩි Sensors වලට විදුලිය දෙන්නේ මෙතනින්. GND කියන්නේ සෑම circuit එකකටම අනිවාර්ය negative (-) මාර්ගය.'
          },
          engineer: {
            en: 'Onboard NCP1117 regulator outputs regulated 5V from VIN/Barrel (7–12V). Always share GND across external motor drivers.',
            si: 'VIN/Barrel jack එකෙන් එන 7–12V වලින් ස්ථාවර 5V හදනවා. External Motor Drivers එක්ක හැමවිටම Common GND සම්බන්ධ කරන්න.'
          }
        }
      },
      {
        id: 'uno-reset',
        label: { en: 'Reset Switch', si: 'Reset Button එක' },
        position: [-1.8, 0.42, -1.15],
        pinSpec: 'Active-LOW Hardware Reset',
        description: {
          cadet: {
            en: 'Restarts your robot program from line 1 without erasing your code.',
            si: 'Code එක මකන්නේ නැතුව Robot ගේ වැඩේ මුල ඉඳන් ආයෙත් පටන් ගන්න මේ Button එක ඔබනවා.'
          },
          engineer: {
            en: 'Pulls the ATmega328P RESET pin to GND, rebooting the bootloader and restarting void setup().',
            si: 'RESET pin එක GND කරමින් Microcontroller එක reboot කර නැවත void setup() එකේ සිට ක්‍රියාත්මක කරනවා.'
          }
        }
      }
    ]
  },

  esp32: {
    id: 'esp32',
    name: 'ESP32 DevKit V1',
    tagline: {
      en: 'Dual-Core Wireless Neural Engine — Built-in Wi-Fi & Bluetooth',
      si: 'Wi-Fi සහ Bluetooth සහිත අධිවේගී Dual-Core Microcontroller පුවරුව'
    },
    accent: '#FFB800',
    summary: {
      cadet: {
        en: 'A super-fast mini robot brain that can talk to smartphones and Wi-Fi without any extra parts!',
        si: 'වෙනම කොටස් නැතුවම Phone එකත් එක්ක Bluetooth සහ Wi-Fi වලින් කතා කරන්න පුළුවන් අධිවේගී සුපිරි Robot මොළයක්!'
      },
      engineer: {
        en: 'Dual-core 32-bit Xtensa LX6 up to 240 MHz, 520KB SRAM, 4MB Flash, Wi-Fi 802.11 b/g/n + BLE, 12-bit ADC (0–4095), STRICT 3.3V GPIO logic.',
        si: '240 MHz Dual-core 32-bit CPU, 520KB SRAM, 4MB Flash, Wi-Fi + Bluetooth, 12-bit ADC (0–4095) සහ අනිවාර්ය 3.3V GPIO logic.'
      }
    },
    specs: {
      cpuSpeed: '240 MHz (Dual-Core 32-bit)',
      cpuScore: 95,
      wifiBt: 'Built-in Wi-Fi + Bluetooth BLE',
      wifiScore: 100,
      voltage: '3.3V Logic ONLY! (5V via USB/VIN)',
      adcResolution: '12-bit (0–4095)',
      bestAge: { en: 'Ages 11–16 (IoT & Smart Rovers)', si: 'අවු. 11–16 (IoT සහ Smart Robots)' },
      bestUse: { en: 'Wi-Fi Bots, Phone Control, IoT Telemetry', si: 'Wi-Fi Robots, Phone Control, Smart Home IoT' }
    },
    safetyWarning: {
      en: 'CRITICAL: ESP32 GPIO pins are NOT 5V tolerant! Always use a 1kΩ + 2kΩ Voltage Divider when connecting 5V outputs like HC-SR04 Echo.',
      si: 'වැදගත්: ESP32 GPIO Pins වලට 5V ඔරොත්තු දෙන්නේ නෑ! HC-SR04 Echo වගේ 5V output එකක් ගහද්දී අනිවාර්යයෙන්ම 1kΩ + 2kΩ Voltage Divider එකක් දාන්න.'
    },
    hotspots: [
      {
        id: 'esp-antenna',
        label: { en: '2.4GHz PCB Wi-Fi / BT Antenna', si: 'Wi-Fi / Bluetooth Antenna' },
        position: [-1.85, 0.32, 0],
        pinSpec: '2.4GHz ISM Band • Wi-Fi + BLE 4.2',
        description: {
          cadet: {
            en: 'Sends and receives invisible wireless signals so you can drive your robot from a tablet or phone!',
            si: 'ඔයාගේ Phone එකෙන් හෝ Tablet එකෙන් රැහැන් රහිතව (Wireless) Robot පාලනය කරන්න signal අල්ලගන්නේ මේ Antenna එකෙන්.'
          },
          engineer: {
            en: 'Meandered PCB trace antenna tuned to 2.4GHz. Keep metal chassis parts away from this edge to avoid RF attenuation.',
            si: '2.4GHz සංඛ්‍යාතයට සැකසූ PCB Antenna එක. RF signal අඩු නොවෙන්න මේ අද්දරට ලෝහ කොටස් ලං කරන්න එපා.'
          }
        }
      },
      {
        id: 'esp-module',
        label: { en: 'ESP-WROOM-32 Metal RF Shield', si: 'ESP-WROOM-32 ප්‍රධාන Chip කවරය' },
        position: [-0.6, 0.42, 0],
        pinSpec: 'Dual-Core 240MHz • 4MB Flash',
        description: {
          cadet: {
            en: 'Inside this shiny armor shield lives a twin-engine brain 15× faster than Arduino Uno!',
            si: 'මේ දිලිසෙන ලෝහ ආවරණය ඇතුළේ Arduino Uno එකට වඩා 15 ගුණයක් වේගවත් Dual-Core මොළයක් තියෙනවා!'
          },
          engineer: {
            en: 'EMI-shielded SiP containing the ESP32-D0WDQ6 dual-core MCU, 40MHz crystal oscillator, and QSPI Flash memory.',
            si: 'ESP32 Dual-Core MCU එක, 40MHz Crystal එක සහ QSPI Flash Memory එක අඩංගු EMI-shielded Module එක.'
          }
        }
      },
      {
        id: 'esp-gpio-top',
        label: { en: '3.3V GPIO / PWM / Touch Pins', si: '3.3V GPIO / PWM / Touch Pins' },
        position: [0.3, 0.4, -0.95],
        pinSpec: '3.3V MAX • Software PWM on almost all pins',
        description: {
          cadet: {
            en: 'Connects sensors, LEDs, and motors. Even detects when your finger touches special Touch pins!',
            si: 'Sensors, LEDs, සහ Motors සම්බන්ධ කරනවා. සමහර pins ඔයාගේ ඇඟිල්ල ගෑවුණත් හඳුනාගන්නවා (Capacitive Touch)!'
          },
          engineer: {
            en: 'Flexible GPIO matrix supporting PWM (LEDC), I2C, SPI, UART. Avoid strapping pins (GPIO 0, 2, 12, 15) for critical inputs.',
            si: 'PWM, I2C, SPI, UART සඳහා භාවිතා කළ හැකි 3.3V GPIO pins. Boot ප්‍රශ්න මගහරින්න Strapping pins (GPIO 0, 2, 12, 15) පරිස්සමින් භාවිතා කරන්න.'
          }
        },
        safetyNote: {
          en: 'MAX 3.3V input! Never connect 5V directly here.',
          si: 'උපරිම 3.3V පමණයි! 5V කෙලින්ම දෙන්න එපා.'
        }
      },
      {
        id: 'esp-usb',
        label: { en: 'Micro-USB / CP2102 Port', si: 'Micro-USB Port එක' },
        position: [2.05, 0.32, 0],
        pinSpec: '5V Input → Regulated to 3.3V',
        description: {
          cadet: {
            en: 'Plugs into your PC for programming and power.',
            si: 'Computer එකට සම්බන්ධ කරලා Code දාන්න සහ විදුලිය දෙන්න භාවිතා වෙනවා.'
          },
          engineer: {
            en: 'Feeds the AMS1117-3.3V LDO regulator and CP2102 USB-UART converter for flashing firmware.',
            si: 'AMS1117-3.3V regulator එකට විදුලිය සහ CP2102 USB-UART chip එක හරහා firmware upload පහසුකම දෙනවා.'
          }
        }
      },
      {
        id: 'esp-buttons',
        label: { en: 'EN (Reset) & BOOT Buttons', si: 'EN (Reset) සහ BOOT Buttons' },
        position: [1.55, 0.34, 0.45],
        pinSpec: 'EN = Reset • BOOT = Flash Mode (GPIO0)',
        description: {
          cadet: {
            en: 'EN restarts the robot. Hold BOOT if your computer asks for help uploading code.',
            si: 'EN එකෙන් Robot restart වෙනවා. Code upload වෙන්නේ නැත්නම් BOOT button එක තත්පර දෙකක් ඔබාගෙන ඉන්න.'
          },
          engineer: {
            en: 'Pressing BOOT pulls GPIO0 LOW during reset to enter serial bootloader mode on older DevKit boards.',
            si: 'Reset වෙද්දී BOOT එබීමෙන් GPIO0 LOW වී Serial Bootloader Mode එකට ඇතුල් වෙනවා.'
          }
        }
      }
    ]
  },

  nano: {
    id: 'nano',
    name: 'Arduino Nano',
    tagline: {
      en: 'Compact Stealth Micro-Core — Full Uno Power in Breadboard Size',
      si: 'Breadboard එකටම ගහන්න පුළුවන් කුඩා ප්‍රමාණයේ Arduino Uno බලය'
    },
    accent: '#10B981',
    summary: {
      cadet: {
        en: 'The tiny pocket-sized twin of Arduino Uno! Perfect when your robot is small and lightweight.',
        si: 'Arduino Uno එකේම පොඩි නිවුන් සහෝදරයා! කුඩා, සැහැල්ලු Robots සහ Breadboard ව්‍යාපෘති වලට නියමයි.'
      },
      engineer: {
        en: 'Same ATmega328P (16 MHz, 5V logic) as Uno R3 in a compact 45×18mm DIP form factor, adding 2 extra Analog inputs (A6, A7).',
        si: 'Uno R3 එකේම ATmega328P (16 MHz, 5V) Chip එක කුඩා 45×18mm ප්‍රමාණයකට හදලා. අමතර Analog Pins 2ක් (A6, A7) තියෙනවා.'
      }
    },
    specs: {
      cpuSpeed: '16 MHz (8-bit)',
      cpuScore: 28,
      wifiBt: 'None (Ultra-compact)',
      wifiScore: 10,
      voltage: '5V Logic (7–12V VIN)',
      adcResolution: '10-bit (0–1023) • 8 Channels',
      bestAge: { en: 'Ages 9–16 (Breadboard & Mini-Bots)', si: 'අවු. 9–16 (Breadboard සහ කුඩා Robots)' },
      bestUse: { en: 'Wearables, Line Followers, Compact PCBs', si: 'Line-Following Bots, කුඩා Robots, Breadboards' }
    },
    safetyWarning: {
      en: 'Its tiny onboard 5V regulator overheats quickly if you feed >12V on VIN or drive servos through it.',
      si: 'VIN එකට 12V ට වඩා දුන්නොත් හෝ Servo Motors මේකේ 5V pin එකෙන් දුවන්න ගියොත් Nano එකේ කුඩා regulator එක ඉක්මනින් රත් වෙලා පිච්චෙන්න පුළුවන්.'
    },
    hotspots: [
      {
        id: 'nano-usb',
        label: { en: 'Mini/USB-C Port', si: 'USB Port එක' },
        position: [-1.85, 0.34, 0],
        pinSpec: '5V Power + Serial Programming',
        description: {
          cadet: {
            en: 'Tiny USB connector to load code straight from your laptop.',
            si: 'Laptop එකෙන් කෙලින්ම Code එක Nano එකට දාන්න පාවිච්චි කරන කුඩා USB Port එක.'
          },
          engineer: {
            en: 'Connects via FT232RL or CH340G UART bridge; note CH340 clones require driver installation on some Windows PCs.',
            si: 'FT232RL හෝ CH340G UART chip එක හරහා සම්බන්ධ වේ (CH340 boards සඳහා සමහර විට driver එක install කරන්න ඕනේ).'
          }
        }
      },
      {
        id: 'nano-mcu',
        label: { en: 'ATmega328P SMD Chip', si: 'ATmega328P SMD Chip එක' },
        position: [0.0, 0.28, 0],
        pinSpec: 'TQFP-32 Package • 16MHz',
        description: {
          cadet: {
            en: 'Same brain as the big Arduino Uno, shrunk into a tiny square diamond!',
            si: 'ලොකු Arduino Uno එකේ මොළයම පුංචි හතරැස් Chip එකකට කුඩා කරලා!'
          },
          engineer: {
            en: 'Surface-mount TQFP-32 variant of ATmega328P exposing two extra analog-only channels (A6 and A7).',
            si: 'ATmega328P හි Surface-mount (SMD) සංස්කරණය. මේ නිසා අමතර Analog-only pins දෙකක් (A6, A7) ලැබෙනවා.'
          }
        }
      },
      {
        id: 'nano-pins',
        label: { en: 'Breadboard Header Pins', si: 'Breadboard Header Pins' },
        position: [0.2, 0.1, 0.72],
        pinSpec: '30-Pin Dual Inline • 2.54mm Pitch',
        description: {
          cadet: {
            en: 'Plugs straight into a Breadboard like LEGO bricks — no loose wires!',
            si: 'LEGO කෑල්ලක් වගේ කෙලින්ම Breadboard එකට ගහන්න පුළුවන්!'
          },
          engineer: {
            en: 'Standard 0.1-inch (2.54mm) pitch male headers straddling the center trench of a solderless breadboard.',
            si: 'Breadboard එකේ මැද කානුව දෙපැත්තට හරියටම සවිවන 2.54mm pitch male header pins.'
          }
        }
      },
      {
        id: 'nano-reset',
        label: { en: 'Tactile Reset Button', si: 'Reset Button එක' },
        position: [0.85, 0.34, 0],
        pinSpec: 'Reboots Sketch',
        description: {
          cadet: {
            en: 'Tap to restart your miniature robot brain.',
            si: 'කුඩා Robot මොළය නැවත මුල සිට පටන් ගන්න ඔබන්න.'
          },
          engineer: {
            en: 'Momentary switch tied to RESET pin for immediate firmware restart.',
            si: 'RESET pin එකට සම්බන්ධ කර ඇති switch එක මගින් code එක නැවත පටන් ගනී.'
          }
        }
      }
    ]
  }
};
