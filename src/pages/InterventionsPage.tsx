import { useMemo, useState } from 'react';
import {
  Plus,
  ArrowLeft,
  Calendar,
  User,
  Users,
  CheckCircle2,
  Info,
} from 'lucide-react';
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
import {
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  SectionHeader,
  SegmentedTabs,
  Select,
  Textarea,
} from '../components/ui.tsx';
import { ALL_SKILLS, SKILL_FULL_LABELS, SKILL_LABELS, type Intervention, type SkillKey } from '../lib/types.ts';
import { formatDateShort } from '../lib/utils.ts';

export function InterventionsPage() {
  const { state, selectedInstitutionId, navigate, createIntervention } = useApp();
  const [statusFilter, setStatusFilter] = useState<'ALL' | Intervention['status']>('ALL');
  const [createOpen, setCreateOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [targetSkill, setTargetSkill] = useState<SkillKey>('dsa');
  const [instructorName, setInstructorName] = useState('Elena Rostova');
  const [instructorEmail, setInstructorEmail] = useState('elena.rostova@vanguard.edu');
  const [startDate, setStartDate] = useState('2026-01-10');
  const [endDate, setEndDate] = useState('2026-02-20');
  const [selectedCohorts, setSelectedCohorts] = useState<string[]>([]);
  const [objectivesText, setObjectivesText] = useState(
    'Complete guided lab modules\nRaise cohort competency benchmark by 12+ points'
  );
  const [submitting, setSubmitting] = useState(false);

  const cohorts = state.cohorts.filter((c) => c.institutionId === selectedInstitutionId);
  const items = state.interventions
    .filter((i) => i.institutionId === selectedInstitutionId)
    .filter((i) => (statusFilter === 'ALL' ? true : i.status === statusFilter));

  const toggleCohort = (id: string) => {
    setSelectedCohorts((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createIntervention({
        title: title.trim(),
        targetSkill,
        instructorName: instructorName.trim(),
        instructorEmail: instructorEmail.trim(),
        startDate,
        endDate,
        cohortIds: selectedCohorts.length > 0 ? selectedCohorts : cohorts.slice(0, 1).map((c) => c.id),
        studentIds: [],
        objectives: objectivesText
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
      });
      setCreateOpen(false);
      setTitle('');
      setSelectedCohorts([]);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Interventions"
        subtitle="Plan, assign, and track targeted training workshops tied directly to identified skill gaps."
        actions={
          <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            Create Intervention
          </Button>
        }
      />

      <SegmentedTabs
        value={statusFilter}
        onChange={setStatusFilter}
        tabs={[
          { value: 'ALL', label: 'All', count: state.interventions.filter((i) => i.institutionId === selectedInstitutionId).length },
          { value: 'Active', label: 'Active' },
          { value: 'Completed', label: 'Completed' },
          { value: 'Planned', label: 'Planned' },
        ]}
      />

      {items.length === 0 ? (
        <Card>
          <EmptyState
            title="No interventions in this status"
            description="Launch a new bootcamp or workshop targeting an institutional skill gap."
            action={
              <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
                Create Intervention
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((intv) => {
            const count = intv.participants.length;
            const avgCompletion = count
              ? Math.round(intv.participants.reduce((a, p) => a + p.completionPct, 0) / count)
              : 0;
            const withAfter = intv.participants.filter((p) => p.afterScore !== null);
            const avgDelta =
              withAfter.length > 0
                ? Math.round(
                    (withAfter.reduce((a, p) => a + ((p.afterScore ?? 0) - p.beforeScore), 0) /
                      withAfter.length) *
                      10
                  ) / 10
                : null;

            return (
              <Card
                key={intv.id}
                className="flex flex-col justify-between cursor-pointer surface-card-interactive overflow-hidden p-0"
              >
                <div
                  className={`h-1.5 w-full ${
                    intv.targetSkill === 'dsa'
                      ? 'bg-gradient-to-r from-indigo-500 to-violet-500'
                      : intv.targetSkill === 'java'
                        ? 'bg-gradient-to-r from-sky-500 to-blue-500'
                        : intv.targetSkill === 'sql'
                          ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                          : intv.targetSkill === 'aptitude'
                            ? 'bg-gradient-to-r from-amber-400 to-orange-500'
                            : 'bg-gradient-to-r from-fuchsia-500 to-pink-500'
                  }`}
                />
                <div className="p-5 flex-1 flex flex-col justify-between">
                <div onClick={() => navigate('intervention-detail', { interventionId: intv.id })}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-indigo-600">{SKILL_LABELS[intv.targetSkill]}</span>
                    <span
                      className={`font-semibold ${
                        intv.status === 'Completed'
                          ? 'text-emerald-700'
                          : intv.status === 'Active'
                            ? 'text-indigo-700'
                            : 'text-slate-500'
                      }`}
                    >
                      {intv.status}
                    </span>
                  </div>
                  <h2 className="mt-2 text-base font-semibold text-[#0F172A]">{intv.title}</h2>
                  <p className="mt-1 text-xs text-slate-500 inline-flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-slate-400" /> {intv.instructorName}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 inline-flex items-center gap-1.5 font-mono">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {formatDateShort(intv.startDate)} – {formatDateShort(intv.endDate)}
                  </p>

                  <div className="mt-5 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600">Completion progress</span>
                      <span className="font-mono tabular-nums font-semibold text-[#0F172A]">{avgCompletion}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-indigo-600 to-teal-500 rounded-full transition-all"
                        style={{ width: `${avgCompletion}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div
                  onClick={() => navigate('intervention-detail', { interventionId: intv.id })}
                  className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs"
                >
                  <span className="text-slate-500 inline-flex items-center gap-1 font-mono tabular-nums">
                    <Users className="w-3.5 h-3.5" /> {count} enrolled
                  </span>
                  {avgDelta !== null ? (
                    <span className="font-mono tabular-nums font-semibold text-emerald-700">
                      +{avgDelta} avg gain
                    </span>
                  ) : (
                    <span className="text-slate-400">Outcome pending</span>
                  )}
                </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Targeted Intervention"
        description="Assign an entire cohort or track completion toward a measurable skill objective."
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Intervention Title</label>
            <Input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Graph Algorithms Intensive"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Target Skill</label>
              <Select
                value={targetSkill}
                onChange={(e) => setTargetSkill(e.target.value as SkillKey)}
                className="w-full"
              >
                {ALL_SKILLS.map((k) => (
                  <option key={k} value={k}>{SKILL_FULL_LABELS[k]}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Lead Instructor</label>
              <Input value={instructorName} onChange={(e) => setInstructorName(e.target.value)} required />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Start Date</label>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">End Date</label>
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Instructor Email</label>
            <Input type="email" value={instructorEmail} onChange={(e) => setInstructorEmail(e.target.value)} required />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Assign Cohorts</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto p-2 rounded-lg border border-slate-200 bg-slate-50/50">
              {cohorts.map((c) => (
                <label key={c.id} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedCohorts.includes(c.id)}
                    onChange={() => toggleCohort(c.id)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="truncate">{c.name}</span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Training Objectives (one per line)</label>
            <Textarea
              rows={3}
              value={objectivesText}
              onChange={(e) => setObjectivesText(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create Intervention'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function InterventionDetailPage() {
  const { state, selectedInterventionId, navigate, updateIntervention } = useApp();
  const intervention =
    state.interventions.find((i) => i.id === selectedInterventionId) ?? state.interventions[0];

  const [editingStatus, setEditingStatus] = useState(false);

  const metrics = useMemo(() => {
    if (!intervention) return null;
    const count = intervention.participants.length;
    const avgCompletion = count
      ? Math.round(intervention.participants.reduce((a, p) => a + p.completionPct, 0) / count)
      : 0;
    const avgAttendance = count
      ? Math.round(intervention.participants.reduce((a, p) => a + p.attendancePct, 0) / count)
      : 0;
    const withOutcome = intervention.participants.filter((p) => p.afterScore !== null);
    const avgBefore = withOutcome.length
      ? Math.round((withOutcome.reduce((a, p) => a + p.beforeScore, 0) / withOutcome.length) * 10) / 10
      : null;
    const avgAfter = withOutcome.length
      ? Math.round((withOutcome.reduce((a, p) => a + (p.afterScore ?? 0), 0) / withOutcome.length) * 10) / 10
      : null;
    const chartData = withOutcome.map((p) => ({
      name: p.studentName.split(' ')[0],
      Before: p.beforeScore,
      After: p.afterScore,
    }));
    return { count, avgCompletion, avgAttendance, withOutcome, avgBefore, avgAfter, chartData };
  }, [intervention]);

  if (!intervention || !metrics) {
    return (
      <Card>
        <EmptyState
          title="Intervention not found"
          description="Return to Interventions to select an active program."
          action={<Button variant="outline" onClick={() => navigate('interventions')}>Back</Button>}
        />
      </Card>
    );
  }

  const handleStatusChange = async (status: Intervention['status']) => {
    setEditingStatus(true);
    try {
      await updateIntervention(intervention.id, { status });
    } finally {
      setEditingStatus(false);
    }
  };

  const handleQuickProgress = async (studentId: string, nextCompletion: number) => {
    await updateIntervention(intervention.id, {
      participantUpdates: [{ studentId, completionPct: nextCompletion }],
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('interventions')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F172A] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Interventions
        </button>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">Status:</span>
          <Select
            disabled={editingStatus}
            value={intervention.status}
            onChange={(e) => handleStatusChange(e.target.value as Intervention['status'])}
            className="text-xs py-1.5 font-medium"
          >
            <option value="Planned">Planned</option>
            <option value="Active">Active</option>
            <option value="Completed">Completed</option>
          </Select>
        </div>
      </div>

      {/* Overview Header Card */}
      <Card className="p-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-semibold text-indigo-600">
              {SKILL_FULL_LABELS[intervention.targetSkill]} · {intervention.status}
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">{intervention.title}</h1>
            <p className="text-xs text-slate-500 font-mono">
              {formatDateShort(intervention.startDate)} – {formatDateShort(intervention.endDate)} · Instructor: {intervention.instructorName} ({intervention.instructorEmail})
            </p>
            <ul className="pt-2 space-y-1.5">
              {intervention.objectives.map((obj, idx) => (
                <li key={idx} className="text-xs text-slate-700 flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-3 gap-5 shrink-0 pt-4 lg:pt-0 border-t lg:border-t-0 border-slate-100">
            <div>
              <p className="text-xs text-slate-500">Enrolled</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A]">{metrics.count}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Completion</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-indigo-600">{metrics.avgCompletion}%</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Attendance</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A]">{metrics.avgAttendance}%</p>
            </div>
          </div>
        </div>
      </Card>

      {/* Before/After Performance */}
      <Card>
        <div className="flex items-start justify-between gap-2 mb-4">
          <div>
            <h2 className="text-[15px] font-semibold text-[#0F172A]">Before & After Performance</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Measured strictly on {SKILL_FULL_LABELS[intervention.targetSkill]} assessments
            </p>
          </div>
          {metrics.avgBefore !== null && metrics.avgAfter !== null && (
            <span className="font-mono tabular-nums text-sm font-bold text-emerald-700">
              {metrics.avgBefore.toFixed(1)} → {metrics.avgAfter.toFixed(1)} (+{(metrics.avgAfter - metrics.avgBefore).toFixed(1)} pts)
            </span>
          )}
        </div>

        {metrics.withOutcome.length === 0 ? (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5 text-xs text-slate-600">
            <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <span>
              Insufficient post-intervention outcome data exists to calculate impact yet. Once follow-up assessments are imported, before-and-after comparisons will render here automatically.
            </span>
          </div>
        ) : (
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.chartData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Before" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="After" fill="#4F46E5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {/* Assigned Students Table */}
      <Card className="p-0 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-[15px] font-semibold text-[#0F172A]">Assigned Students & Participation</h2>
          <p className="text-xs text-slate-500 mt-0.5">Click completion presets to log workshop progress</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-200 text-left text-xs font-semibold text-slate-500">
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Dept / Sec</th>
                <th className="py-3 px-4 text-right">Attendance</th>
                <th className="py-3 px-4 text-right">Before</th>
                <th className="py-3 px-4 text-right">After</th>
                <th className="py-3 px-4">Completion Progress</th>
                <th className="py-3 px-4 text-right">Quick Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {intervention.participants.map((p) => (
                <tr key={p.studentId} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => navigate('student-profile', { studentId: p.studentId })}
                      className="text-left cursor-pointer"
                    >
                      <p className="font-medium text-[#0F172A] hover:text-indigo-600">{p.studentName}</p>
                      <p className="text-[11px] font-mono text-slate-500">{p.studentId}</p>
                    </button>
                  </td>
                  <td className="py-3 px-4 text-slate-600">{p.departmentCode} · {p.section}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{p.attendancePct}%</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">{p.beforeScore}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#0F172A]">
                    {p.afterScore !== null ? (
                      <span className="text-emerald-700">{p.afterScore}</span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="py-3 px-4 min-w-[180px]">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${p.completionPct}%` }} />
                      </div>
                      <span className="font-mono tabular-nums text-xs text-slate-600 w-9 text-right">
                        {p.completionPct}%
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleQuickProgress(p.studentId, Math.min(100, p.completionPct + 20))}
                      className="text-xs font-medium text-indigo-600 hover:text-indigo-800 whitespace-nowrap cursor-pointer"
                    >
                      +20% Progress
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
