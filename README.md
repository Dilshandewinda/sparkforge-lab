# SPARKFORGE LAB v2.1 — Cyber-Robotics Academy (Engineer Pro Edition)

Production-grade, crash-proof, bilingual (**English / සිංහල**) 3D Robotics LMS for students aged **5–16**.

## Quick Start
```bash
npm install
npm run dev
```

## What's New in v2.1 (Engineer Pro Upgrade)
1. **New 6th Tab — `PRO LAB (ADV)`:**
   - **Non-Blocking Timing Simulator (`delay()` vs `millis()`):** Live Emergency Stop test proving why `delay()` freezes robots.
   - **Comms Bus Visualizer (`UART` / `I2C` / `SPI`):** Interactive SVG wiring topology + Uno/ESP32 pinouts.
   - **PID Control Tuning Lab:** Live physics oscilloscope & sliders for `Kp`, `Ki`, `Kd`.
   - **ESP32 3.3V Voltage Divider & Current Budget Calculator:** Live $V_{out}$ formula + 500mA USB overload detector.
2. **5 New Engineer Pro Projects (`Missions 06–10`) with Interactive Simulators:**
   - **Mission 06:** Bluetooth Cyber-Commander (Uno + HC-05 / ESP32 Built-in BT + live D-Pad arena).
   - **Mission 07:** 180° Sonar Radar Turret (live sweeping radar screen + target blip).
   - **Mission 08:** Autonomous Line-Tracker (animated curved track + Dual IR indicators).
   - **Mission 09:** 3-DOF Robotic Arm (3 live sliders moving an articulated SVG arm & grabbing an Energon cube).
   - **Mission 10 (Master Boss):** IoT Auto-Tracking Turret & Live JSON Telemetry HUD.
3. **Visual Engineer Mode Shift & Tier Filtering:** Switching to `ENGINEER (11–16)` activates the Amber Tactical HUD strip, unlocks Pro Lab, and auto-filters Missions 06–10.
