import { useMemo, useState } from 'react';
import { SlidersHorizontal, Save, Info, ArrowRight, RotateCcw } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
  Legend,
} from 'recharts';
import { useApp } from '../context/AppContext.tsx';
import { Button, Card, SectionHeader } from '../components/ui.tsx';
import { ALL_SKILLS, SKILL_LABELS, type SkillWeights } from '../lib/types.ts';
import { getCategoryStyles } from '../lib/utils.ts';
import { classifyReadiness, computeReadinessScore, normalizeWeights } from '../lib/scoring.ts';

export function ReadinessPage() {
  const { user, state, filteredStudents, selectedInstitutionId, updateConfig, navigate } = useApp();

  const [readyMin, setReadyMin] = useState(state.config.thresholds.readyMin);
  const [almostReadyMin, setAlmostReadyMin] = useState(state.config.thresholds.almostReadyMin);
  const [needsImprovementMin, setNeedsImprovementMin] = useState(
    state.config.thresholds.needsImprovementMin
  );
  const [weights, setWeights] = useState<SkillWeights>({ ...state.config.weights });
  const [saving, setSaving] = useState(false);

  const isAdmin = user?.role === 'TPO_ADMIN';
  const totalWeight = ALL_SKILLS.reduce((sum, k) => sum + weights[k], 0);
  const normalized = normalizeWeights(weights);

  const hasUnsavedChanges =
    readyMin !== state.config.thresholds.readyMin ||
    almostReadyMin !== state.config.thresholds.almostReadyMin ||
    needsImprovementMin !== state.config.thresholds.needsImprovementMin ||
    ALL_SKILLS.some((k) => weights[k] !== state.config.weights[k]);

  // Live "What-If" preview computed directly from slider values!
  const previewDistribution = useMemo(() => {
    const draftThresholds = { readyMin, almostReadyMin, needsImprovementMin };
    let ready = 0;
    let almost = 0;
    let needs = 0;
    let atRisk = 0;
    let sum = 0;
    for (const s of filteredStudents) {
      const score = computeReadinessScore(s.skills, weights);
      sum += score;
      const cat = classifyReadiness(score, draftThresholds);
      if (cat === 'Placement Ready') ready++;
      else if (cat === 'Almost Ready') almost++;
      else if (cat === 'Needs Improvement') needs++;
      else atRisk++;
    }
    const avg = filteredStudents.length ? Math.round((sum / filteredStudents.length) * 10) / 10 : 0;
    return { ready, almost, needs, atRisk, avg };
  }, [filteredStudents, readyMin, almostReadyMin, needsImprovementMin, weights]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateConfig({
        thresholds: { readyMin, almostReadyMin, needsImprovementMin },
        weights,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setReadyMin(85);
    setAlmostReadyMin(70);
    setNeedsImprovementMin(50);
    setWeights({ dsa: 30, java: 20, sql: 20, aptitude: 15, communication: 15 });
  };

  const summary = useMemo(() => {
    const total = filteredStudents.length;
    const avg = previewDistribution.avg;

    const cohorts = state.cohorts.filter((c) => c.institutionId === selectedInstitutionId);
    const cohortComparison = cohorts
      .map((c) => {
        const list = filteredStudents.filter((s) => s.cohortId === c.id);
        if (list.length === 0) return null;
        return {
          cohort: c.name.replace(' General Placement', '').replace(' Embedded & IT', ''),
          readiness:
            Math.round((list.reduce((a, s) => a + computeReadinessScore(s.skills, weights), 0) / list.length) * 10) / 10,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const draftThresholds = { readyMin, almostReadyMin, needsImprovementMin };
    const deptComparison = state.departments
      .filter((d) => d.institutionId === selectedInstitutionId)
      .map((d) => {
        const list = filteredStudents.filter((s) => s.departmentId === d.id);
        if (list.length === 0) return null;
        const cats = list.map((s) => classifyReadiness(computeReadinessScore(s.skills, weights), draftThresholds));
        return {
          department: d.code,
          ready: cats.filter((c) => c === 'Placement Ready').length,
          almost: cats.filter((c) => c === 'Almost Ready').length,
          needs: cats.filter((c) => c === 'Needs Improvement').length,
          atRisk: cats.filter((c) => c === 'At Risk').length,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const batchPerformance = Array.from(new Set(filteredStudents.map((s) => s.batchName))).map((batchName) => {
      const list = filteredStudents.filter((s) => s.batchName === batchName);
      const mean = list.reduce((a, s) => a + computeReadinessScore(s.skills, weights), 0) / list.length;
      const readyCount = list.filter(
        (s) => classifyReadiness(computeReadinessScore(s.skills, weights), draftThresholds) === 'Placement Ready'
      ).length;
      return {
        batchName,
        count: list.length,
        avgReadiness: Math.round(mean * 10) / 10,
        readyPct: Math.round((readyCount / list.length) * 100),
      };
    });

    const dateLabels = ['Diagnostic', 'Sprint 1', 'Mid-Term', 'Mock 1', 'Eval 4'];
    const trendData = dateLabels.map((label, idx) => {
      const vals = filteredStudents
        .map((s) => s.history[idx]?.overall)
        .filter((v): v is number => typeof v === 'number');
      const dsaVals = filteredStudents
        .map((s) => s.history[idx]?.dsa)
        .filter((v): v is number => typeof v === 'number');
      return {
        label,
        overall: vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10 : 0,
        dsa: dsaVals.length ? Math.round((dsaVals.reduce((a, b) => a + b, 0) / dsaVals.length) * 10) / 10 : 0,
      };
    });

    const attentionList = [...filteredStudents]
      .filter((s) => s.category === 'At Risk' || s.category === 'Needs Improvement')
      .sort((a, b) => a.readinessScore - b.readinessScore)
      .slice(0, 10);

    const skillBreakdown = ALL_SKILLS.map((key) => {
      const avgScore = total
        ? Math.round((filteredStudents.reduce((a, s) => a + s.skills[key], 0) / total) * 10) / 10
        : 0;
      const wPct = Math.round(normalized[key] * 100);
      return {
        skill: key,
        label: SKILL_LABELS[key],
        avgScore,
        weightPct: wPct,
        contribution: Math.round(avgScore * normalized[key] * 10) / 10,
      };
    });

    return { avg, total, cohortComparison, deptComparison, batchPerformance, trendData, attentionList, skillBreakdown };
  }, [filteredStudents, state.cohorts, state.departments, selectedInstitutionId, normalized, weights, readyMin, almostReadyMin, needsImprovementMin, previewDistribution.avg]);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Readiness Intelligence"
        subtitle="Drag any cutoff or weight slider to simulate cohort outcomes in real time."
      />

      {/* Transparency note */}
      <div className="surface-panel px-4 py-3 flex items-start gap-3 bg-gradient-to-r from-indigo-50/80 to-sky-50/60 border-indigo-100">
        <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
        <p className="text-xs text-slate-700 leading-relaxed">
          Cohort IQ computes readiness strictly as a <span className="font-semibold text-[#0F172A]">deterministic weighted average</span> of recorded assessment scores—not an opaque prediction. Every slider change below previews updated counts instantly across every chart.
        </p>
      </div>

      {/* Live Preview Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 bg-gradient-to-br from-emerald-50/90 to-white border-emerald-200/80">
          <p className="text-xs font-medium text-emerald-800">Placement Ready</p>
          <p className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-emerald-700">
            {previewDistribution.ready}
          </p>
          <p className="text-[11px] text-emerald-700/80 mt-0.5">Score ≥ {readyMin}%</p>
        </Card>
        <Card className="p-4 bg-gradient-to-br from-indigo-50/90 to-white border-indigo-200/80">
          <p className="text-xs font-medium text-indigo-800">Almost Ready</p>
          <p className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-indigo-700">
            {previewDistribution.almost}
          </p>
          <p className="text-[11px] text-indigo-700/80 mt-0.5">{almostReadyMin}–{readyMin - 1}%</p>
        </Card>
        <Card className="p-4 bg-gradient-to-br from-amber-50/90 to-white border-amber-200/80">
          <p className="text-xs font-medium text-amber-800">Needs Improvement</p>
          <p className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-amber-700">
            {previewDistribution.needs}
          </p>
          <p className="text-[11px] text-amber-700/80 mt-0.5">{needsImprovementMin}–{almostReadyMin - 1}%</p>
        </Card>
        <Card className="p-4 bg-gradient-to-br from-rose-50/90 to-white border-rose-200/80">
          <p className="text-xs font-medium text-rose-800">At Risk</p>
          <p className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-rose-700">
            {previewDistribution.atRisk}
          </p>
          <p className="text-[11px] text-rose-700/80 mt-0.5">Below {needsImprovementMin}%</p>
        </Card>
      </div>

      {/* Top row: Overall Score & Contribution Breakdown + Live Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-5 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {hasUnsavedChanges ? 'Simulated Readiness Index (Preview)' : 'Institutional Readiness Index'}
            </p>
            <div className="mt-2 flex items-baseline gap-3">
              <span className="text-5xl font-bold font-mono tabular-nums tracking-tight bg-gradient-to-r from-[#0F172A] to-indigo-600 bg-clip-text text-transparent">
                {summary.avg.toFixed(1)}
              </span>
              <span className="text-sm text-slate-500 font-mono">/ 100</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Weighted across {summary.total} students · Active formula updates live
            </p>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-100 space-y-3">
            <p className="text-xs font-semibold text-[#0F172A]">Skill Contribution Breakdown</p>
            {summary.skillBreakdown.map((item, idx) => {
              const barColors = ['bg-indigo-600', 'bg-sky-500', 'bg-emerald-500', 'bg-amber-500', 'bg-violet-500'];
              return (
                <div key={item.skill} className="grid grid-cols-12 items-center gap-2 text-xs">
                  <span className="col-span-4 font-medium text-slate-700">{item.label}</span>
                  <span className="col-span-3 font-mono tabular-nums text-slate-500 text-right">
                    {item.avgScore.toFixed(0)} × {item.weightPct}%
                  </span>
                  <div className="col-span-3 h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${barColors[idx % barColors.length]}`}
                      style={{ width: `${item.avgScore}%` }}
                    />
                  </div>
                  <span className="col-span-2 font-mono tabular-nums font-bold text-[#0F172A] text-right">
                    +{item.contribution.toFixed(1)}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="lg:col-span-7">
          <div className="flex items-start justify-between gap-3 mb-4 flex-wrap">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <SlidersHorizontal className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-[15px] font-semibold text-[#0F172A]">Live Threshold & Weight Simulator</h2>
                <p className="text-xs text-slate-500">
                  {isAdmin
                    ? 'Preview updates immediately. Click Apply Rules to save to the workspace.'
                    : 'Read-only in Training Instructor role. Switch to TPO / Admin to modify.'}
                </p>
              </div>
            </div>
            {isAdmin && (
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={handleReset}>
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </Button>
                <Button variant="secondary" size="sm" onClick={handleSave} disabled={saving}>
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Applying...' : hasUnsavedChanges ? 'Apply Rules' : 'Saved'}
                </Button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <p className="text-xs font-semibold text-[#0F172A]">Category Cutoff Thresholds</p>
              {[
                { label: 'Placement Ready (min)', value: readyMin, setter: setReadyMin, min: 65, max: 98, color: 'text-emerald-700', accent: 'accent-emerald-600' },
                { label: 'Almost Ready (min)', value: almostReadyMin, setter: setAlmostReadyMin, min: 50, max: readyMin - 5, color: 'text-indigo-700', accent: 'accent-indigo-600' },
                { label: 'Needs Improvement (min)', value: needsImprovementMin, setter: setNeedsImprovementMin, min: 25, max: almostReadyMin - 5, color: 'text-amber-700', accent: 'accent-amber-500' },
              ].map((ctrl) => (
                <div key={ctrl.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className={`font-medium ${ctrl.color}`}>{ctrl.label}</span>
                    <span className="font-mono tabular-nums font-semibold text-[#0F172A]">
                      {ctrl.value}–{ctrl.label.includes('Placement') ? '100' : ctrl.label.includes('Almost') ? readyMin - 1 : almostReadyMin - 1}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={ctrl.min}
                    max={ctrl.max}
                    value={ctrl.value}
                    disabled={!isAdmin}
                    onChange={(e) => ctrl.setter(Number(e.target.value))}
                    className={`w-full cursor-pointer disabled:opacity-50 ${ctrl.accent}`}
                  />
                </div>
              ))}
              <p className="text-xs text-rose-700 font-medium">
                At Risk: Below {needsImprovementMin}
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#0F172A]">Deterministic Skill Weights</p>
                <span className={`text-xs font-mono tabular-nums font-semibold ${totalWeight === 100 ? 'text-emerald-700' : 'text-amber-700'}`}>
                  Sum: {totalWeight}% {totalWeight !== 100 ? '(auto-normalized)' : ''}
                </span>
              </div>
              {ALL_SKILLS.map((key) => (
                <div key={key} className="flex items-center gap-3">
                  <span className="w-28 text-xs font-medium text-slate-700">{SKILL_LABELS[key]}</span>
                  <input
                    type="range"
                    min={0}
                    max={60}
                    value={weights[key]}
                    disabled={!isAdmin}
                    onChange={(e) => setWeights((prev) => ({ ...prev, [key]: Number(e.target.value) }))}
                    className="flex-1 accent-indigo-600 cursor-pointer disabled:opacity-50"
                  />
                  <span className="w-10 text-right font-mono tabular-nums text-xs font-semibold text-[#0F172A]">
                    {weights[key]}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Cohort + Department Comparisons (live reactive to sliders!) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <h2 className="text-[15px] font-semibold text-[#0F172A]">Cohort Comparison</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">Updates live as you tune the skill weights above</p>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.cohortComparison} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="cohort" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                <Bar dataKey="readiness" name="Avg Readiness" fill="#6366F1" radius={[8, 8, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h2 className="text-[15px] font-semibold text-[#0F172A]">Department Category Distribution</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">Stacked student counts by readiness band (live simulated)</p>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.deptComparison} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="department" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="ready" name="Ready" stackId="a" fill="#10B981" />
                <Bar dataKey="almost" name="Almost Ready" stackId="a" fill="#6366F1" />
                <Bar dataKey="needs" name="Needs Imp" stackId="a" fill="#F59E0B" />
                <Bar dataKey="atRisk" name="At Risk" stackId="a" fill="#EF4444" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Trends + Batch Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <h2 className="text-[15px] font-semibold text-[#0F172A]">Readiness vs. DSA Progression</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">Evaluation trajectory across the academic semester</p>
          <div className="h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={summary.trendData} margin={{ top: 8, right: 16, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis domain={[35, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="overall" name="Overall Readiness" stroke="#0F172A" strokeWidth={2.5} dot={{ r: 3.5 }} />
                <Line type="monotone" dataKey="dsa" name="DSA Average" stroke="#6366F1" strokeWidth={2.2} strokeDasharray="5 3" dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <h2 className="text-[15px] font-semibold text-[#0F172A]">Batch-wise Performance</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">Aggregated readiness summary per graduation batch</p>
          <div className="divide-y divide-slate-100">
            {summary.batchPerformance.map((bp) => (
              <div key={bp.batchName} className="py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-[#0F172A]">{bp.batchName}</p>
                  <p className="text-xs text-slate-500">{bp.count} students · {bp.readyPct}% Placement Ready</p>
                </div>
                <span className="font-mono tabular-nums text-lg font-bold text-indigo-600">
                  {bp.avgReadiness.toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Students requiring immediate attention */}
      <Card>
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-[15px] font-semibold text-[#0F172A]">Students Requiring Immediate Attention</h2>
            <p className="text-xs text-slate-500 mt-0.5">Lowest readiness scores prioritized for targeted training interventions</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate('interventions')}>
            Create Intervention
          </Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs font-medium text-slate-500">
                <th className="py-2.5 pr-4">Student</th>
                <th className="py-2.5 px-4">Dept / Sec</th>
                <th className="py-2.5 px-4">Weakest Skill</th>
                <th className="py-2.5 px-4 text-right">Readiness</th>
                <th className="py-2.5 px-4">Category</th>
                <th className="py-2.5 pl-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.attentionList.map((student) => {
                const st = getCategoryStyles(student.category);
                return (
                  <tr key={student.id} className="hover:bg-indigo-50/40 transition-colors">
                    <td className="py-2.5 pr-4">
                      <p className="font-medium text-[#0F172A]">{student.name}</p>
                      <p className="text-xs text-slate-500 font-mono">{student.id}</p>
                    </td>
                    <td className="py-2.5 px-4 text-slate-600">
                      {student.departmentCode} · {student.section}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700">
                      {SKILL_LABELS[student.weakestSkill]}{' '}
                      <span className="font-mono tabular-nums text-xs text-rose-600 font-semibold">
                        ({student.skills[student.weakestSkill]})
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-[#0F172A]">
                      {student.readinessScore.toFixed(1)}
                    </td>
                    <td className={`py-2.5 px-4 text-xs font-semibold ${st.text}`}>
                      {student.category}
                    </td>
                    <td className="py-2.5 pl-4 text-right">
                      <button
                        type="button"
                        onClick={() => navigate('student-profile', { studentId: student.id })}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                      >
                        Inspect <ArrowRight className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
