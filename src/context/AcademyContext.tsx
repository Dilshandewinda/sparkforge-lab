import React, { createContext, useContext, useEffect, useState } from 'react';
import { AcademyProgress, Language, MainTabId, SkillMode } from '../types';
import { soundEngine } from '../utils/soundEngine';

const STORAGE_KEY = 'sparkforge_lab_progress_v2';

const DEFAULT_PROGRESS: AcademyProgress = {
  xp: 0,
  completedMissions: [],
  completedQuizzes: [],
  inspectedParts: []
};

interface AcademyContextValue {
  lang: Language;
  setLang: (l: Language) => void;
  mode: SkillMode;
  setMode: (m: SkillMode) => void;
  activeTab: MainTabId;
  setActiveTab: (tab: MainTabId) => void;
  soundOn: boolean;
  toggleSound: () => void;
  reducedMotion: boolean;
  toggleReducedMotion: () => void;
  progress: AcademyProgress;
  awardMission: (missionId: string) => void;
  awardQuiz: (quizId: string) => void;
  trackPartInspection: (partId: string) => void;
  resetProgress: () => void;
  getRank: () => { titleEn: string; titleSi: string; level: number; nextXp: number };
}

const AcademyContext = createContext<AcademyContextValue | null>(null);

export const AcademyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>('en');
  const [mode, setModeState] = useState<SkillMode>('cadet');
  const [activeTab, setActiveTabState] = useState<MainTabId>('core');
  const [soundOn, setSoundOn] = useState<boolean>(true);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const [progress, setProgress] = useState<AcademyProgress>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AcademyProgress>;
        return {
          xp: parsed.xp ?? 0,
          completedMissions: parsed.completedMissions ?? [],
          completedQuizzes: parsed.completedQuizzes ?? [],
          inspectedParts: parsed.inspectedParts ?? []
        };
      }
    } catch {
      // Ignore storage failures in private browsing
    }
    return DEFAULT_PROGRESS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore quota errors
    }
  }, [progress]);

  const setLang = (l: Language) => {
    soundEngine.playClick();
    setLangState(l);
  };

  const setMode = (m: SkillMode) => {
    soundEngine.playServoTransition();
    setModeState(m);
  };

  const setActiveTab = (tab: MainTabId) => {
    if (tab !== activeTab) {
      soundEngine.playServoTransition();
      setActiveTabState(tab);
    }
  };

  const toggleSound = () => {
    const next = !soundOn;
    soundEngine.setEnabled(next);
    setSoundOn(next);
    if (next) soundEngine.playEnergonChime();
  };

  const toggleReducedMotion = () => {
    soundEngine.playClick();
    setReducedMotion((prev) => !prev);
  };

  const awardMission = (missionId: string) => {
    setProgress((prev) => {
      if (prev.completedMissions.includes(missionId)) return prev;
      soundEngine.playEnergonChime();
      return {
        ...prev,
        xp: prev.xp + 120,
        completedMissions: [...prev.completedMissions, missionId]
      };
    });
  };

  const awardQuiz = (quizId: string) => {
    setProgress((prev) => {
      if (prev.completedQuizzes.includes(quizId)) return prev;
      soundEngine.playEnergonChime();
      return {
        ...prev,
        xp: prev.xp + 50,
        completedQuizzes: [...prev.completedQuizzes, quizId]
      };
    });
  };

  const trackPartInspection = (partId: string) => {
    setProgress((prev) => {
      if (prev.inspectedParts.includes(partId)) return prev;
      return {
        ...prev,
        xp: prev.xp + 15,
        inspectedParts: [...prev.inspectedParts, partId]
      };
    });
  };

  const resetProgress = () => {
    soundEngine.playWarning();
    setProgress(DEFAULT_PROGRESS);
  };

  const getRank = () => {
    const xp = progress.xp;
    if (xp >= 1200) return { titleEn: 'Prime Cyber-Architect', titleSi: 'Prime Cyber-Architect', level: 5, nextXp: 1600 };
    if (xp >= 750) return { titleEn: 'Spark Commander', titleSi: 'Spark Commander', level: 4, nextXp: 1200 };
    if (xp >= 450) return { titleEn: 'Cyber-Engineer', titleSi: 'Cyber-Engineer', level: 3, nextXp: 750 };
    if (xp >= 180) return { titleEn: 'Mecha Technician', titleSi: 'Mecha Technician', level: 2, nextXp: 450 };
    return { titleEn: 'Robotics Cadet', titleSi: 'Robotics Cadet', level: 1, nextXp: 180 };
  };

  return (
    <AcademyContext.Provider
      value={{
        lang,
        setLang,
        mode,
        setMode,
        activeTab,
        setActiveTab,
        soundOn,
        toggleSound,
        reducedMotion,
        toggleReducedMotion,
        progress,
        awardMission,
        awardQuiz,
        trackPartInspection,
        resetProgress,
        getRank
      }}
    >
      {children}
    </AcademyContext.Provider>
  );
};

export const useAcademy = (): AcademyContextValue => {
  const ctx = useContext(AcademyContext);
  if (!ctx) throw new Error('useAcademy must be used inside AcademyProvider');
  return ctx;
};
