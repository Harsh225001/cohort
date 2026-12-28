import { useMemo } from 'react';
import { Download, Printer, Info } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useApp } from '../context/AppContext.tsx';
import { Button, Card, SectionHeader } from '../components/ui.tsx';
import { SKILL_LABELS } from '../lib/types.ts';
import { downloadCSV } from '../lib/utils.ts';

export function ImpactReportsPage() {
  const { state, filteredStudents, selectedInstitutionId, showToast } = useApp();

  const report = useMemo(() => {
    const interventions = state.interventions.filter((i) => i.institutionId === selectedInstitutionId);
    const eligible = interventions.filter((i) => i.outcomeDataReady && i.participants.some((p) => p.afterScore !== null));
    const pending = interventions.filter((i) => !i.outcomeDataReady || !i.participants.some((p) => p.afterScore !== null));

    const chartData = eligible.map((intv) => {
      const scored = intv.participants.filter((p) => p.afterScore !== null);
      const before = scored.reduce((a, p) => a + p.beforeScore, 0) / scored.length;
      const after = scored.reduce((a, p) => a + (p.afterScore ?? 0), 0) / scored.length;
      const completion =
        intv.participants.reduce((a, p) => a + p.completionPct, 0) / Math.max(1, intv.participants.length);
      return {
        id: intv.id,
        title: intv.title,
        skill: SKILL_LABELS[intv.targetSkill],
        before: Math.round(before * 10) / 10,
        after: Math.round(after * 10) / 10,
        gain: Math.round((after - before) * 10) / 10,
        gainPct: Math.round(((after - before) / Math.max(1, before)) * 1000) / 10,
        completion: Math.round(completion),
        sampleSize: scored.length,
      };
    });

    const allScored = eligible.flatMap((i) => i.participants.filter((p) => p.afterScore !== null));
    const overallBefore = allScored.length
      ? Math.round((allScored.reduce((a, p) => a + p.beforeScore, 0) / allScored.length) * 10) / 10
      : null;
    const overallAfter = allScored.length
      ? Math.round((allScored.reduce((a, p) => a + (p.afterScore ?? 0), 0) / allScored.length) * 10) / 10
      : null;
    const overallCompletion = eligible.length
      ? Math.round(chartData.reduce((a, c) => a + c.completion, 0) / eligible.length)
      : 0;

    // Cohort-wise baseline vs latest comparison
    const cohortComparison = state.cohorts
      .filter((c) => c.institutionId === selectedInstitutionId)
      .map((c) => {
        const studs = filteredStudents.filter((s) => s.cohortId === c.id);
        if (studs.length === 0) return null;
        const firstVals = studs.map((s) => s.history[0]?.overall ?? 0);
        const lastVals = studs.map((s) => s.readinessScore);
        return {
          cohort: c.name.replace(' General Placement', '').replace(' Embedded & IT', ''),
          Baseline: Math.round((firstVals.reduce((a, b) => a + b, 0) / studs.length) * 10) / 10,
          Current: Math.round((lastVals.reduce((a, b) => a + b, 0) / studs.length) * 10) / 10,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return { eligible, pending, chartData, overallBefore, overallAfter, overallCompletion, cohortComparison };
  }, [state.interventions, state.cohorts, filteredStudents, selectedInstitutionId]);

  const handleExportCsv = () => {
    downloadCSV(
      'cohort_iq_impact_report.csv',
      ['Intervention', 'Target Skill', 'Sample Size', 'Before Score', 'After Score', 'Gain (pts)', 'Improvement %', 'Completion %'],
      report.chartData.map((r) => [r.title, r.skill, r.sampleSize, r.before, r.after, r.gain, r.gainPct, r.completion])
    );
    showToast('success', 'Impact report exported as CSV');
  };

  const handleExportPdf = () => {
    showToast('info', 'Opening print-formatted PDF report view');
    window.setTimeout(() => window.print(), 200);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Impact Reports"
        subtitle="Measured pre- and post-intervention readiness outcomes across cohorts with data sufficiency safeguards."
        actions={
          <div className="flex items-center gap-2 no-print">
            <Button variant="outline" size="sm" onClick={handleExportCsv}>
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </Button>
            <Button variant="primary" size="sm" onClick={handleExportPdf}>
              <Printer className="w-3.5 h-3.5" />
              Export PDF
            </Button>
          </div>
        }
      />

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-slate-50 to-white">
          <p className="text-xs font-medium text-slate-500">Readiness Before Intervention</p>
          <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-slate-700">
            {report.overallBefore !== null ? `${report.overallBefore.toFixed(1)}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-400">Mean pre-training baseline</p>
        </Card>
        <Card className="bg-gradient-to-br from-indigo-50/80 to-white border-indigo-200/70">
          <p className="text-xs font-medium text-indigo-700">Readiness After Intervention</p>
          <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-[#0F172A]">
            {report.overallAfter !== null ? `${report.overallAfter.toFixed(1)}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">Mean post-training evaluation</p>
        </Card>
        <Card className="bg-gradient-to-br from-emerald-50/85 to-white border-emerald-200/70">
          <p className="text-xs font-medium text-emerald-700">Average Improvement</p>
          <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-emerald-700">
            {report.overallBefore !== null && report.overallAfter !== null
              ? `+${(report.overallAfter - report.overallBefore).toFixed(1)} pts`
              : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">Measured across {report.eligible.length} completed programs</p>
        </Card>
        <Card className="bg-gradient-to-br from-violet-50/80 to-white border-violet-200/70">
          <p className="text-xs font-medium text-violet-700">Student Completion Rate</p>
          <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-indigo-600">
            {report.overallCompletion}%
          </p>
          <p className="mt-1 text-xs text-slate-500">Programs with verified post-data</p>
        </Card>
      </div>

      {/* Before / After Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <h2 className="text-[15px] font-semibold text-[#0F172A]">Intervention Before vs. After</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">Only programs with verified post-intervention assessments are plotted</p>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.chartData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="title" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="before" name="Before" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="after" name="After" fill="#4F46E5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h2 className="text-[15px] font-semibold text-[#0F172A]">Cohort-wise Baseline vs. Current</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">Diagnostic baseline compared against latest weighted readiness</p>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.cohortComparison} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="cohort" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Baseline" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Current" fill="#0F172A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Detailed Outcomes Table */}
      <Card className="p-0 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-[15px] font-semibold text-[#0F172A]">Verified Skill Improvement Summary</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-200 text-left text-xs font-semibold text-slate-500">
                <th className="py-3 px-4">Intervention</th>
                <th className="py-3 px-4">Target Skill</th>
                <th className="py-3 px-4 text-right">Students</th>
                <th className="py-3 px-4 text-right">Before</th>
                <th className="py-3 px-4 text-right">After</th>
                <th className="py-3 px-4 text-right">Avg Gain</th>
                <th className="py-3 px-4 text-right">Improvement %</th>
                <th className="py-3 px-4 text-right">Completion</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.chartData.map((r) => (
                <tr key={r.id}>
                  <td className="py-3 px-4 font-medium text-[#0F172A]">{r.title}</td>
                  <td className="py-3 px-4 text-slate-600">{r.skill}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{r.sampleSize}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">{r.before.toFixed(1)}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#0F172A]">{r.after.toFixed(1)}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700">+{r.gain.toFixed(1)}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700">+{r.gainPct.toFixed(1)}%</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{r.completion}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Data sufficiency guard for pending interventions */}
      {report.pending.length > 0 && (
        <div className="surface-panel p-4 bg-amber-50/60 border-amber-200 flex items-start gap-3">
          <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-950">
            <p className="font-semibold">Insufficient outcome data — impact conclusions withheld</p>
            <p className="mt-0.5 text-amber-900">
              The following programs do not yet have follow-up post-assessment scores recorded:{' '}
              <strong>{report.pending.map((p) => p.title).join(', ')}</strong>. Impact metrics will appear automatically after post-training CSV imports.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
