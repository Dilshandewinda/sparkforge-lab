import React, { useState } from 'react';
import { AlertTriangle, Cpu, CheckCircle2 } from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import { BoardModelId, MICROCONTROLLERS } from '../../data/hardware';
import { UI_TEXT } from '../../data/translations';
import { ThreeViewport } from '../three/ThreeViewport';
import { buildMicrocontrollerScene } from '../three/microcontrollerBuilders';
import { HotspotInfo } from '../../types';
import { soundEngine } from '../../utils/soundEngine';

export const NeuralCoresTab: React.FC = () => {
  const { lang, mode, trackPartInspection } = useAcademy();
  const [sub, setSub] = useState<'bay' | 'compare'>('bay');
  const [boardId, setBoardId] = useState<BoardModelId>('uno');
  const [selectedHotspot, setSelectedHotspot] = useState<HotspotInfo>(MICROCONTROLLERS.uno.hotspots[0]);

  const board = MICROCONTROLLERS[boardId];

  const handleSelectBoard = (next: BoardModelId) => {
    soundEngine.playServoTransition();
    setBoardId(next);
    setSelectedHotspot(MICROCONTROLLERS[next].hotspots[0]);
    trackPartInspection(`board-${next}`);
  };

  const handleSelectHotspot = (hs: HotspotInfo) => {
    setSelectedHotspot(hs);
    trackPartInspection(hs.id);
  };

  return (
    <div className="space-y-6">
      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2">
        {(['bay', 'compare'] as const).map((s) => (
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
            {UI_TEXT.neuralSub[s][lang]}
          </button>
        ))}
      </div>

      {/* SUB-TAB 1: 3D HARDWARE BAY */}
      {sub === 'bay' && (
        <div className="space-y-4">
          {/* Board Switcher Pills */}
          <div className="flex flex-wrap gap-3">
            {(['uno', 'esp32', 'nano'] as BoardModelId[]).map((id) => {
              const item = MICROCONTROLLERS[id];
              const active = boardId === id;
              return (
                <button
                  key={id}
                  onClick={() => handleSelectBoard(id)}
                  className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-orbitron font-bold transition ${
                    active
                      ? 'border-energon bg-energon/15 text-white shadow-energon'
                      : 'border-slate-700 bg-slateArmor/70 text-slate-400 hover:text-white'
                  }`}
                >
                  <Cpu className="h-4 w-4" style={{ color: item.accent }} />
                  {item.name}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Single Active 3D Viewport */}
            <div className="lg:col-span-7 space-y-3">
              <ThreeViewport
                sceneKey={`mcu-${boardId}`}
                buildScene={() => buildMicrocontrollerScene(boardId)}
                hotspots={board.hotspots}
                activeHotspotId={selectedHotspot.id}
                onSelectHotspot={handleSelectHotspot}
                lang={lang}
              />

              {/* Electrical Safety Banner */}
              <div className="rounded-xl border border-crimson/40 bg-crimson/10 p-3.5 text-xs text-rose-100 flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 text-crimson shrink-0 mt-0.5" />
                <div>
                  <span className="font-orbitron font-bold text-crimson mr-2">{UI_TEXT.safetyAlert[lang]}:</span>
                  {board.safetyWarning[lang]}
                </div>
              </div>
            </div>

            {/* Interactive Side HUD Inspector */}
            <div className="lg:col-span-5 cyber-panel rounded-2xl p-5 flex flex-col justify-between space-y-4">
              <div>
                <h2 className="font-orbitron text-lg font-extrabold" style={{ color: board.accent }}>
                  {board.name}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">{board.tagline[lang]}</p>
                <p className="mt-3 text-sm text-slate-200">{board.summary[mode][lang]}</p>
              </div>

              {/* Pin Selector Buttons */}
              <div>
                <p className="text-[11px] font-rajdhani font-bold uppercase tracking-widest text-energon mb-2">
                  {lang === 'en' ? 'INTERACTIVE PIN & COMPONENT INSPECTOR (+15 XP)' : 'කොටස් පරීක්ෂකය — Click කර විස්තර බලන්න'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {board.hotspots.map((hs) => (
                    <button
                      key={hs.id}
                      onClick={() => {
                        soundEngine.playClick();
                        handleSelectHotspot(hs);
                      }}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                        selectedHotspot.id === hs.id
                          ? 'border-spark bg-spark/20 text-spark'
                          : 'border-slate-700 bg-slateArmor/70 text-slate-300 hover:border-energon/60'
                      }`}
                    >
                      {hs.label[lang]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Selected Hotspot Detail Card */}
              <div className="rounded-xl border border-spark/35 bg-[#070B14]/85 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-hud text-sm font-bold text-spark">{selectedHotspot.label[lang]}</span>
                  <span className="rounded bg-energon/15 px-2 py-0.5 font-mono text-[11px] text-energon">
                    {selectedHotspot.pinSpec}
                  </span>
                </div>
                <p className="text-sm text-slate-200">{selectedHotspot.description[mode][lang]}</p>
                {selectedHotspot.safetyNote && (
                  <p className="text-xs text-crimson font-semibold pt-1 flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5" /> {selectedHotspot.safetyNote[lang]}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: CORE COMPARISON MATRIX */}
      {sub === 'compare' && (
        <div className="cyber-panel rounded-2xl p-5 md:p-6 space-y-6 overflow-x-auto">
          <h2 className="font-hud text-lg font-bold text-energon">
            {lang === 'en' ? 'MICROCONTROLLER PERFORMANCE & SAFETY MATRIX' : 'MICROCONTROLLER සංසන්දන වගුව'}
          </h2>

          {/* Visual Performance Bars */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(['uno', 'esp32', 'nano'] as BoardModelId[]).map((id) => {
              const m = MICROCONTROLLERS[id];
              return (
                <div key={id} className="rounded-xl border border-slate-700/80 bg-[#070B14]/80 p-4 space-y-3">
                  <div className="font-orbitron font-bold text-sm" style={{ color: m.accent }}>
                    {m.name}
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-slate-300 mb-1">
                      <span>CPU Speed</span>
                      <span className="font-mono text-energon">{m.specs.cpuSpeed}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div className="h-full rounded-full bg-energon" style={{ width: `${m.specs.cpuScore}%` }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-slate-300 mb-1">
                      <span>Wireless (Wi-Fi/BT)</span>
                      <span className="font-mono text-spark">{m.specs.wifiScore}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div className="h-full rounded-full bg-spark" style={{ width: `${m.specs.wifiScore}%` }} />
                    </div>
                  </div>
                  <div className="text-xs text-slate-400 pt-1">
                    <CheckCircle2 className="inline h-3.5 w-3.5 text-matrixGreen mr-1" />
                    {m.specs.bestAge[lang]}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Detailed Spec Table */}
          <table className="w-full text-left text-xs md:text-sm border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-energon/30 text-energon font-rajdhani uppercase tracking-wider">
                <th className="py-3 px-3">Feature</th>
                <th className="py-3 px-3">Arduino Uno R3</th>
                <th className="py-3 px-3">ESP32 DevKit V1</th>
                <th className="py-3 px-3">Arduino Nano</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-200">
              <tr>
                <td className="py-3 px-3 font-semibold text-slate-400">Processing Speed</td>
                <td className="py-3 px-3">{MICROCONTROLLERS.uno.specs.cpuSpeed}</td>
                <td className="py-3 px-3 text-spark font-semibold">{MICROCONTROLLERS.esp32.specs.cpuSpeed}</td>
                <td className="py-3 px-3">{MICROCONTROLLERS.nano.specs.cpuSpeed}</td>
              </tr>
              <tr>
                <td className="py-3 px-3 font-semibold text-slate-400">Wi-Fi / Bluetooth</td>
                <td className="py-3 px-3">{MICROCONTROLLERS.uno.specs.wifiBt}</td>
                <td className="py-3 px-3 text-matrixGreen font-semibold">{MICROCONTROLLERS.esp32.specs.wifiBt}</td>
                <td className="py-3 px-3">{MICROCONTROLLERS.nano.specs.wifiBt}</td>
              </tr>
              <tr>
                <td className="py-3 px-3 font-semibold text-slate-400">Logic Voltage</td>
                <td className="py-3 px-3">{MICROCONTROLLERS.uno.specs.voltage}</td>
                <td className="py-3 px-3 text-crimson font-semibold">{MICROCONTROLLERS.esp32.specs.voltage}</td>
                <td className="py-3 px-3">{MICROCONTROLLERS.nano.specs.voltage}</td>
              </tr>
              <tr>
                <td className="py-3 px-3 font-semibold text-slate-400">Analog ADC</td>
                <td className="py-3 px-3">{MICROCONTROLLERS.uno.specs.adcResolution}</td>
                <td className="py-3 px-3">{MICROCONTROLLERS.esp32.specs.adcResolution}</td>
                <td className="py-3 px-3">{MICROCONTROLLERS.nano.specs.adcResolution}</td>
              </tr>
              <tr>
                <td className="py-3 px-3 font-semibold text-slate-400">Best Use Cases</td>
                <td className="py-3 px-3">{MICROCONTROLLERS.uno.specs.bestUse[lang]}</td>
                <td className="py-3 px-3">{MICROCONTROLLERS.esp32.specs.bestUse[lang]}</td>
                <td className="py-3 px-3">{MICROCONTROLLERS.nano.specs.bestUse[lang]}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
