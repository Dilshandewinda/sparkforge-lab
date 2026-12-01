import React from 'react';
import { Volume2, VolumeX, Cpu, Shield, Sparkles, Award, Gauge } from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import { UI_TEXT } from '../../data/translations';
import { soundEngine } from '../../utils/soundEngine';

interface TopCommandBarProps {
  onOpenQuiz: () => void;
}

export const TopCommandBar: React.FC<TopCommandBarProps> = ({ onOpenQuiz }) => {
  const { lang, setLang, mode, setMode, soundOn, toggleSound, reducedMotion, toggleReducedMotion, progress, getRank } =
    useAcademy();
  const rank = getRank();
  const pct = Math.min(100, Math.round((progress.xp / rank.nextXp) * 100));

  return (
    <header className="sticky top-0 z-40 border-b border-energon/25 bg-[#070B14]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        {/* Brand Emblem */}
        <div className="flex items-center gap-3">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-energon/50 bg-slateArmor shadow-energon">
            <Cpu className="h-5 w-5 text-energon" />
            <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-spark animate-pulse" />
          </div>
          <div>
            <h1 className="font-orbitron text-base md:text-lg font-extrabold tracking-wider text-white">
              SPARK<span className="text-energon">FORGE</span> LAB
            </h1>
            <p className="font-rajdhani text-[11px] font-semibold tracking-[0.2em] text-spark/90 uppercase">
              {UI_TEXT.brandSub[lang]}
            </p>
          </div>
        </div>

        {/* LMS Rank & XP Bar */}
        <div className="hidden lg:flex items-center gap-3 rounded-lg border border-energon/20 bg-slateArmor/70 px-3 py-1.5">
          <Award className="h-4 w-4 text-spark" />
          <div className="min-w-[140px]">
            <div className="flex items-center justify-between text-[11px] font-rajdhani font-bold uppercase tracking-wider">
              <span className="text-energon">{lang === 'en' ? rank.titleEn : rank.titleSi}</span>
              <span className="text-spark">{progress.xp} XP</span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-energon to-spark transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Global Command Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Age/Skill Mode Toggle */}
          <div className="flex rounded-lg border border-energon/25 bg-slateArmor/90 p-0.5 text-xs font-rajdhani font-bold">
            <button
              onClick={() => setMode('cadet')}
              onMouseEnter={() => soundEngine.playHover()}
              className={`flex items-center gap-1 rounded-md px-2.5 py-1.5 transition ${
                mode === 'cadet' ? 'bg-energon text-gunmetal shadow-energon' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {UI_TEXT.cadetLabel[lang]}
            </button>
            <button
              onClick={() => setMode('engineer')}
              onMouseEnter={() => soundEngine.playHover()}
              className={`flex items-center gap-1 rounded-md px-2.5 py-1.5 transition ${
                mode === 'engineer' ? 'bg-spark text-gunmetal shadow-spark' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              {UI_TEXT.engineerLabel[lang]}
            </button>
          </div>

          {/* Bilingual EN / සිංහල Switcher */}
          <div className="flex rounded-lg border border-energon/25 bg-slateArmor/90 p-0.5 text-xs font-bold">
            <button
              onClick={() => setLang('en')}
              className={`rounded-md px-2.5 py-1.5 transition ${
                lang === 'en' ? 'bg-energon/20 text-energon border border-energon/40' : 'text-slate-400 hover:text-white'
              }`}
            >
              EN
            </button>
            <button
              onClick={() => setLang('si')}
              className={`rounded-md px-2.5 py-1.5 font-sinhala transition ${
                lang === 'si' ? 'bg-energon/20 text-energon border border-energon/40' : 'text-slate-400 hover:text-white'
              }`}
            >
              සිංහල
            </button>
          </div>

          {/* Quiz Trigger */}
          <button
            onClick={() => {
              soundEngine.playClick();
              onOpenQuiz();
            }}
            className="rounded-lg border border-spark/40 bg-spark/15 px-3 py-1.5 text-xs font-rajdhani font-bold uppercase tracking-wider text-spark hover:bg-spark/25 transition"
          >
            {UI_TEXT.takeQuiz[lang]}
          </button>

          {/* Eco / Low-Power FX Toggle */}
          <button
            onClick={toggleReducedMotion}
            title="Toggle background animations for low-power devices"
            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-rajdhani font-bold transition ${
              reducedMotion
                ? 'border-matrixGreen/50 bg-matrixGreen/20 text-matrixGreen'
                : 'border-slate-700 bg-slateArmor text-slate-400 hover:text-white'
            }`}
          >
            <Gauge className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{UI_TEXT.ecoMode[lang]}</span>
          </button>

          {/* Web Audio Sound Synthesizer Toggle */}
          <button
            onClick={toggleSound}
            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-rajdhani font-bold transition ${
              soundOn
                ? 'border-energon/40 bg-energon/15 text-energon'
                : 'border-crimson/40 bg-crimson/15 text-crimson'
            }`}
          >
            {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{soundOn ? UI_TEXT.soundOn[lang] : UI_TEXT.soundOff[lang]}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
