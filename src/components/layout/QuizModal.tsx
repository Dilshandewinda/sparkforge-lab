import React, { useState } from 'react';
import { X, CheckCircle2, AlertTriangle, Award } from 'lucide-react';
import { useAcademy } from '../../context/AcademyContext';
import { QUIZ_BANK } from '../../data/translations';
import { soundEngine } from '../../utils/soundEngine';

interface QuizModalProps {
  open: boolean;
  onClose: () => void;
}

export const QuizModal: React.FC<QuizModalProps> = ({ open, onClose }) => {
  const { lang, activeTab, progress, awardQuiz } = useAcademy();
  const [selected, setSelected] = useState<number | null>(null);

  if (!open) return null;

  const q = QUIZ_BANK.find((item) => item.tab === activeTab) ?? QUIZ_BANK[0];
  const alreadyDone = progress.completedQuizzes.includes(q.id);
  const isCorrect = selected === q.correctIndex;

  const handleChoose = (idx: number) => {
    setSelected(idx);
    if (idx === q.correctIndex) {
      awardQuiz(q.id);
    } else {
      soundEngine.playWarning();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="cyber-panel relative w-full max-w-xl rounded-2xl p-6">
        <button
          onClick={() => {
            setSelected(null);
            onClose();
          }}
          className="absolute right-4 top-4 rounded-lg border border-slate-700 p-1.5 text-slate-400 hover:border-energon hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-4 flex items-center gap-2 text-xs font-rajdhani font-bold uppercase tracking-widest text-spark">
          <Award className="h-4 w-4" />
          <span>{lang === 'en' ? 'ACADEMY KNOWLEDGE CHECK (+50 XP)' : 'ACADEMY දැනුම පරීක්ෂාව (+50 XP)'}</span>
          {alreadyDone && (
            <span className="ml-2 rounded bg-matrixGreen/20 px-2 py-0.5 text-matrixGreen">
              {lang === 'en' ? 'PASSED' : 'සමත්'}
            </span>
          )}
        </div>

        <h3 className="text-lg font-bold text-white mb-5">{q.question[lang]}</h3>

        <div className="space-y-3">
          {q.options.map((opt, idx) => {
            const chosen = selected === idx;
            const style =
              selected === null
                ? 'border-slate-700 hover:border-energon/60 bg-slateArmor/80'
                : idx === q.correctIndex
                ? 'border-matrixGreen bg-matrixGreen/20 text-white'
                : chosen
                ? 'border-crimson bg-crimson/20 text-white'
                : 'border-slate-800 bg-slateArmor/40 opacity-60';

            return (
              <button
                key={idx}
                onClick={() => handleChoose(idx)}
                className={`w-full rounded-xl border p-3.5 text-left text-sm transition ${style}`}
              >
                <span className="mr-2 font-orbitron text-xs text-energon">{String.fromCharCode(65 + idx)}.</span>
                {opt[lang]}
              </button>
            );
          })}
        </div>

        {selected !== null && (
          <div
            className={`mt-5 rounded-xl border p-4 text-sm ${
              isCorrect
                ? 'border-matrixGreen/50 bg-matrixGreen/10 text-emerald-100'
                : 'border-crimson/50 bg-crimson/10 text-rose-100'
            }`}
          >
            <div className="mb-1 flex items-center gap-2 font-bold">
              {isCorrect ? <CheckCircle2 className="h-4 w-4 text-matrixGreen" /> : <AlertTriangle className="h-4 w-4 text-crimson" />}
              <span>
                {isCorrect
                  ? lang === 'en'
                    ? 'Direct Hit! +50 XP Earned'
                    : 'නියමයි! නිවැරදි පිළිතුර (+50 XP)'
                  : lang === 'en'
                  ? 'Not quite — check the engineering logic:'
                  : 'පොඩි වැරදීමක් — මේ විස්තරය බලන්න:'}
              </span>
            </div>
            <p className="text-slate-200">{q.explanation[lang]}</p>
          </div>
        )}
      </div>
    </div>
  );
};
