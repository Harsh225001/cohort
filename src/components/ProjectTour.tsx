import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  X,
  Compass,
  Lightbulb,
  MousePointerClick,
  ArrowRight,
  Minimize2,
  Maximize2,
} from 'lucide-react';
import type { NavRoute } from '../lib/types.ts';
import { useApp } from '../context/AppContext.tsx';

interface TourStep {
  title: string;
  route: NavRoute;
  accent: string;
  whatItDoes: string;
  explainPoint: string;
  tryAction: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    title: 'Overview Command Center',
    route: 'overview',
    accent: 'from-indigo-600 to-violet-600',
    whatItDoes: 'Executive snapshot combining 6 KPI cards, cohort readiness bands, department benchmarks, and trends.',
    explainPoint:
      'Instead of scattered spreadsheets, a Placement Officer sees placement readiness health, weakest skills, and students at risk on a single screen.',
    tryAction: 'Click any donut chart slice or KPI card to drill straight into matching students.',
  },
  {
    title: 'Institution Hierarchy',
    route: 'institutions',
    accent: 'from-sky-600 to-blue-600',
    whatItDoes: 'Multi-level structure: Institution → Department → Batch → Section / Cohort → Student.',
    explainPoint:
      'Supports universities with multiple campuses and departments while keeping analytics cleanly segmented by academic year.',
    tryAction: 'Switch between Institutions, Departments, Batches, and Cohorts tabs or add a new record.',
  },
  {
    title: 'CSV Assessment Pipeline',
    route: 'assessments',
    accent: 'from-teal-600 to-emerald-600',
    whatItDoes: 'Validates uploaded CSV sheets for required columns, duplicate IDs, and 0–100 score ranges.',
    explainPoint:
      'Original raw records are archived separately from calculated readiness scores so data audits are always traceable.',
    tryAction: 'Download the sample CSV template, drop it back in, and inspect the live preview table.',
  },
  {
    title: 'Readiness Intelligence Engine',
    route: 'readiness',
    accent: 'from-violet-600 to-indigo-600',
    whatItDoes: 'Transparent weighted formula turning 5 skill scores into Placement Ready, Almost Ready, Needs Improvement, or At Risk.',
    explainPoint:
      'No black-box AI guesses—every point traces directly to explicit skill weights that admins can tune live.',
    tryAction: 'Drag the DSA weight or cutoff sliders to watch the live readiness counts recalculate instantly.',
  },
  {
    title: 'Skill Analytics & Heatmap',
    route: 'skills',
    accent: 'from-amber-500 to-orange-600',
    whatItDoes: 'Color-coded Student × Skill matrix spotlighting strong areas (green) vs. critical gaps (red).',
    explainPoint:
      'Quickly reveals both institutional skill gaps and individual students struggling across multiple competencies.',
    tryAction: 'Hover any colored cell to inspect it live, or toggle "Multiple gaps" to isolate priority students.',
  },
  {
    title: 'Interventions & Impact Reports',
    route: 'reports',
    accent: 'from-emerald-600 to-teal-600',
    whatItDoes: 'Measures real before-and-after improvement for completed bootcamps and workshops.',
    explainPoint:
      'Built-in sufficiency guard: the platform refuses to claim impact on programs that lack post-training assessment data.',
    tryAction: 'Compare Before vs. After bars, then click Export CSV or Export PDF to share with leadership.',
  },
];

export function ProjectTour({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { navigate } = useApp();
  const [stepIdx, setStepIdx] = useState(0);
  const [minimized, setMinimized] = useState(false);

  const step = TOUR_STEPS[stepIdx];
  const progressPct = ((stepIdx + 1) / TOUR_STEPS.length) * 100;

  const goToStep = (idx: number) => {
    const safe = Math.max(0, Math.min(TOUR_STEPS.length - 1, idx));
    setStepIdx(safe);
    navigate(TOUR_STEPS[safe].route);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 18, scale: 0.96 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="fixed bottom-5 left-5 sm:left-auto sm:right-5 z-40 w-[calc(100vw-2.5rem)] max-w-sm no-print"
        >
          <div className="rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            {/* Colored top header */}
            <div className={`bg-gradient-to-r ${step.accent} px-4 py-3 text-white flex items-center justify-between gap-2`}>
              <div className="flex items-center gap-2 min-w-0">
                <Compass className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-white/85">
                    Presentation Guide · {stepIdx + 1} of {TOUR_STEPS.length}
                  </p>
                  <p className="text-sm font-bold truncate">{step.title}</p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setMinimized((m) => !m)}
                  aria-label={minimized ? 'Expand guide' : 'Minimize guide'}
                  className="p-1.5 rounded-lg hover:bg-white/20 transition-colors cursor-pointer"
                >
                  {minimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close presentation guide"
                  className="p-1.5 rounded-lg hover:bg-white/20 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Thin progress bar */}
            <div className="h-1 bg-slate-100">
              <div
                className={`h-full bg-gradient-to-r ${step.accent} transition-all duration-300`}
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {!minimized && (
              <div className="p-4 space-y-3.5">
                <p className="text-xs text-slate-600 leading-relaxed">{step.whatItDoes}</p>

                <div className="rounded-xl bg-indigo-50/70 border border-indigo-100 p-3 space-y-1">
                  <p className="text-[11px] font-semibold text-indigo-800 inline-flex items-center gap-1.5">
                    <Lightbulb className="w-3.5 h-3.5" /> How to explain this
                  </p>
                  <p className="text-xs text-indigo-950 leading-relaxed">{step.explainPoint}</p>
                </div>

                <div className="rounded-xl bg-emerald-50/70 border border-emerald-100 p-3 space-y-1">
                  <p className="text-[11px] font-semibold text-emerald-800 inline-flex items-center gap-1.5">
                    <MousePointerClick className="w-3.5 h-3.5" /> Live demo action
                  </p>
                  <p className="text-xs text-emerald-950 leading-relaxed">{step.tryAction}</p>
                </div>

                {/* Step dots + controls */}
                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    disabled={stepIdx === 0}
                    onClick={() => goToStep(stepIdx - 1)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> Back
                  </button>

                  <div className="flex items-center gap-1.5">
                    {TOUR_STEPS.map((s, idx) => (
                      <button
                        key={s.title}
                        type="button"
                        onClick={() => goToStep(idx)}
                        aria-label={`Jump to step ${idx + 1}: ${s.title}`}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          idx === stepIdx ? 'w-5 bg-indigo-600' : 'w-2 bg-slate-200 hover:bg-slate-300'
                        }`}
                      />
                    ))}
                  </div>

                  {stepIdx < TOUR_STEPS.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => goToStep(stepIdx + 1)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0F172A] text-white hover:bg-indigo-600 transition-colors cursor-pointer"
                    >
                      Next <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        navigate('overview');
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer"
                    >
                      Finish <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
