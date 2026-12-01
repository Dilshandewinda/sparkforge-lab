# Upgraded Production-Hardened Master Prompt — SPARKFORGE LAB v2.0

Use this refined prompt if you want to further expand the app in AI IDEs (Cursor, Windsurf, Bolt, Lovable) without falling into scope-overload or hardware-inaccuracy traps:

1. **Enforce Phased Delivery:** Build and verify the Core Shell + Bilingual Engine + Single-Canvas Three.js Harness first, before adding Mission Hangar simulators.
2. **True LMS Layer (Required):** Add persistent `localStorage` XP/Rank progression, per-tab Knowledge Check Quizzes, and Mission Completion checklists so students actively test understanding instead of passively reading.
3. **Hardware Safety & Spec Accuracy (Mandatory):**
   - Explicitly warn that ESP32 GPIOs are strictly **3.3V tolerant** and require a **1kΩ + 2kΩ Voltage Divider** on HC-SR04 `Echo`.
   - Explicitly enforce **Common GND** + external power for L298N and multi-servo circuits.
   - Reflect **10-bit (0–1023)** ADC on Arduino Uno vs **12-bit (0–4095)** ADC on ESP32.
4. **WebGL + Performance Guardrails:**
   - Mount strictly ONE Three.js `<Canvas>` at a time inside `AnimatePresence mode="wait"` so old WebGL contexts fully dispose before mounting new ones.
   - Throttle background canvas to 30fps, pause when `document.hidden`, and include an `ECO FX` toggle for low-end school laptops.
5. **Sinhala UX Rules:**
   - Keep all technical terms in English (*Robotics, Microcontroller, Sensor, Actuator, PWM, GPIO, Voltage Divider, Common GND*).
   - Apply `line-height: 1.75` and flexible container padding in Sinhala mode to prevent pillam clipping and text overflow.
