export type Language = 'en' | 'si';
export type SkillMode = 'cadet' | 'engineer';
export type MainTabId = 'core' | 'neural' | 'sensory' | 'console' | 'hangar' | 'prolab';
export type MissionTier = 'cadet' | 'engineer';
export type BoardType = 'uno' | 'esp32';
export type EnvType = 'pictoblox' | 'arduino';

export interface BiText {
  en: string;
  si: string;
}

export interface AdaptiveText {
  cadet: BiText;
  engineer: BiText;
}

export interface HotspotInfo {
  id: string;
  label: BiText;
  position: [number, number, number];
  pinSpec: string;
  description: AdaptiveText;
  safetyNote?: BiText;
}

export interface QuizQuestion {
  id: string;
  tab: MainTabId;
  question: BiText;
  options: BiText[];
  correctIndex: number;
  explanation: BiText;
}

export interface AcademyProgress {
  xp: number;
  completedMissions: string[];
  completedQuizzes: string[];
  inspectedParts: string[];
}
