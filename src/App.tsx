import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Cpu, Layers, Radio, TerminalSquare, Rocket, Zap, Shield } from 'lucide-react';
import { AcademyProvider, useAcademy } from './context/AcademyContext';
import { CyberBackground } from './components/layout/CyberBackground';
import { TopCommandBar } from './components/layout/TopCommandBar';
import { QuizModal } from './components/layout/QuizModal';
import { CoreMatrixTab } from './components/tabs/CoreMatrixTab';
import { NeuralCoresTab } from './components/tabs/NeuralCoresTab';
import { SensoryActuatorTab } from './components/tabs/SensoryActuatorTab';
import { CommandConsoleTab } from './components/tabs/CommandConsoleTab';
import { MissionHangarTab } from './components/tabs/MissionHangarTab';
import { ProLabTab } from './components/tabs/ProLabTab';
import { UI_TEXT } from './data/translations';
import { MainTabId } from './types';
import { soundEngine } from './utils/soundEngine';

const NAV_ITEMS: { id: MainTabId; icon: React.ComponentType<{ className?: string }>; proBadge?: boolean }[] = [
  { id: 'core', icon: Layers },
  { id: 'neural', icon: Cpu },
  { id: 'sensory', icon: Radio },
  { id: 'console', icon: TerminalSquare },
  { id: 'hangar', icon: Rocket },
  { id: 'prolab', icon: Zap, proBadge: true }
];

const AcademyShell: React.FC = () => {
  const { lang, mode, activeTab, setActiveTab, reducedMotion } = useAcademy();
  const [quizOpen, setQuizOpen] = useState(false);

  return (
    <div data-lang={lang} className="relative min-h-screen bg-gunmetal text-slate-100 flex flex-col">
      <CyberBackground />
      <TopCommandBar onOpenQuiz={() => setQuizOpen(true)} />

      {/* Engineer Pro Mode Tactical Status Strip */}
      {mode === 'engineer' && (
        <div className="relative z-20 border-b border-spark/35 bg-gradient-to-r from-spark/15 via-amber-950/40 to-spark/15 px-4 py-1.5 text-center">
          <span className="inline-flex items-center gap-2 font-rajdhani text-xs font-bold uppercase tracking-widest text-spark">
            <Shield className="h-3.5 w-3.5" />
            {UI_TEXT.engineerBanner[lang]}
          </span>
        </div>
      )}

      {/* Main Navigation HUD Tabs (6 Tabs) */}
      <nav className="relative z-20 mx-auto w-full max-w-7xl px-4 pt-5">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {NAV_ITEMS.map(({ id, icon: Icon, proBadge }) => {
            const active = activeTab === id;
            const isProTab = Boolean(proBadge);
            return (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                onMouseEnter={() => soundEngine.playHover()}
                className={`chamfer-btn flex items-center justify-center gap-2 px-3 py-3 text-xs font-hud font-bold uppercase transition-all ${
                  active
                    ? isProTab
                      ? 'bg-gradient-to-r from-spark/30 to-amber-500/20 text-spark border border-spark shadow-spark'
                      : 'bg-gradient-to-r from-energon/25 to-spark/15 text-energon border border-energon shadow-energon'
                    : isProTab
                    ? 'bg-slateArmor/85 text-amber-200/90 border border-spark/35 hover:border-spark hover:text-spark'
                    : 'bg-slateArmor/80 text-slate-400 border border-slate-800 hover:border-energon/40 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{UI_TEXT.tabs[id][lang]}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Active Tab Content — mode="wait" guarantees previous WebGL canvas unmounts cleanly BEFORE next mounts */}
      <main className="relative z-20 mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        <AnimatePresence mode="wait">
          <motion.section
            key={activeTab}
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
            transition={{ duration: reducedMotion ? 0.05 : 0.2 }}
          >
            {activeTab === 'core' && <CoreMatrixTab />}
            {activeTab === 'neural' && <NeuralCoresTab />}
            {activeTab === 'sensory' && <SensoryActuatorTab />}
            {activeTab === 'console' && <CommandConsoleTab />}
            {activeTab === 'hangar' && <MissionHangarTab />}
            {activeTab === 'prolab' && <ProLabTab />}
          </motion.section>
        </AnimatePresence>
      </main>

      <footer className="relative z-20 border-t border-energon/15 bg-[#060912]/90 py-4 text-center text-xs text-slate-500">
        SPARKFORGE LAB v2.1 — Cyber-Robotics Academy • Bilingual (EN / සිංහල) • Cadet (5–10) & Engineer Pro (11–16)
      </footer>

      <QuizModal open={quizOpen} onClose={() => setQuizOpen(false)} />
    </div>
  );
};

export const App: React.FC = () => (
  <AcademyProvider>
    <AcademyShell />
  </AcademyProvider>
);

export default App;
