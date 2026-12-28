import { useState } from 'react';
import { ArrowLeft, Plus, Mail, Phone, Calendar, Award, AlertCircle } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useApp } from '../context/AppContext.tsx';
import { Avatar, Button, Card, EmptyState, Input, Modal, Select } from '../components/ui.tsx';
import { ALL_SKILLS, SKILL_FULL_LABELS, SKILL_LABELS, type SkillKey } from '../lib/types.ts';
import { computeSkillContributions } from '../lib/scoring.ts';
import { formatDateShort, getCategoryStyles } from '../lib/utils.ts';

export function StudentProfilePage() {
  const {
    state,
    derivedStudents,
    selectedStudentId,
    navigate,
    createIntervention,
  } = useApp();

  const student = derivedStudents.find((s) => s.id === selectedStudentId) ?? derivedStudents[0];
  const [assignOpen, setAssignOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [targetSkill, setTargetSkill] = useState<SkillKey>(student?.weakestSkill ?? 'dsa');
  const [instructor, setInstructor] = useState('Elena Rostova');
  const [submitting, setSubmitting] = useState(false);

  if (!student) {
    return (
      <Card>
        <EmptyState
          title="Student not found"
          description="Return to the student directory to select a valid profile."
          action={
            <Button variant="outline" onClick={() => navigate('students')}>
              Back to Students
            </Button>
          }
        />
      </Card>
    );
  }

  const st = getCategoryStyles(student.category);
  const contributions = computeSkillContributions(student.skills, state.config.weights);

  const assignedInterventions = state.interventions.filter((i) =>
    i.participants.some((p) => p.studentId === student.id)
  );

  const handleQuickAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createIntervention({
        title: newTitle.trim() || `${SKILL_LABELS[targetSkill]} Focus Sprint`,
        targetSkill,
        instructorName: instructor,
        instructorEmail: `${instructor.toLowerCase().replace(/\s+/g, '.')}@vanguard.edu`,
        startDate: new Date().toISOString().slice(0, 10),
        endDate: new Date(Date.now() + 21 * 86400000).toISOString().slice(0, 10),
        cohortIds: [],
        studentIds: [student.id],
        objectives: [`Address ${SKILL_FULL_LABELS[targetSkill]} gap identified on ${student.name}'s profile.`],
      });
      setAssignOpen(false);
      setNewTitle('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <button
          type="button"
          onClick={() => navigate('students')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F172A] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Students
        </button>
        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            setTargetSkill(student.weakestSkill);
            setNewTitle(`${SKILL_LABELS[student.weakestSkill]} Mentoring Sprint`);
            setAssignOpen(true);
          }}
        >
          <Plus className="w-3.5 h-3.5" />
          Assign Intervention
        </Button>
      </div>

      {/* Header Profile Card */}
      <Card className="p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4 min-w-0">
            <Avatar name={student.name} size="lg" />
            <div className="min-w-0">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">{student.name}</h1>
                <span className={`text-xs font-semibold ${st.text}`}>{student.category}</span>
              </div>
              <p className="text-sm text-slate-500 mt-0.5 font-mono">
                {student.id} · {student.departmentCode} · {student.batchName} · Section {student.section}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-slate-400" /> {student.email}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400" /> {student.phone}
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                  <Award className="w-3.5 h-3.5 text-slate-400" /> CGPA {student.cgpa.toFixed(2)}
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" /> {student.attendancePct}% Attendance
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-6 shrink-0 pt-4 md:pt-0 border-t md:border-t-0 border-slate-100">
            <div>
              <p className="text-xs text-slate-500">Readiness Score</p>
              <p className="text-4xl font-bold font-mono tabular-nums text-[#0F172A]">
                {student.readinessScore.toFixed(1)}
              </p>
              <p
                className={`text-xs font-mono tabular-nums font-semibold mt-0.5 ${
                  student.readinessDelta >= 0 ? 'text-emerald-600' : 'text-red-600'
                }`}
              >
                {student.readinessDelta >= 0 ? '+' : ''}
                {student.readinessDelta.toFixed(1)} pts vs. prior
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Skill Average</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-slate-700">
                {student.averageScore.toFixed(1)}%
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {student.skillGaps.length} active gap{student.skillGaps.length === 1 ? '' : 's'}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Skill Progress + Performance Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-5">
          <h2 className="text-[15px] font-semibold text-[#0F172A]">Skill-wise Performance</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-5">Latest scores with weighted contribution to readiness</p>
          <div className="space-y-4">
            {contributions.map((c) => {
              const below = c.score < state.config.thresholds.almostReadyMin;
              return (
                <div key={c.skill} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#0F172A]">{SKILL_FULL_LABELS[c.skill]}</span>
                    <span className="font-mono tabular-nums text-slate-600">
                      <strong className={below ? 'text-red-600' : 'text-[#0F172A]'}>{c.score}%</strong> · wt {c.weightPct}% (+{c.contribution.toFixed(1)})
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        c.score >= 85
                          ? 'bg-emerald-600'
                          : c.score >= 70
                            ? 'bg-indigo-600'
                            : c.score >= 50
                              ? 'bg-amber-500'
                              : 'bg-red-600'
                      }`}
                      style={{ width: `${c.score}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="lg:col-span-7">
          <h2 className="text-[15px] font-semibold text-[#0F172A]">Performance Trend</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">Overall readiness and core technical trajectory over assessments</p>
          <div className="h-[265px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={student.history} margin={{ top: 8, right: 16, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="assessment" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis domain={[20, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="overall" name="Readiness" stroke="#0F172A" strokeWidth={2.5} dot={{ r: 3.5 }} />
                <Line type="monotone" dataKey="dsa" name="DSA" stroke="#4F46E5" strokeWidth={1.75} />
                <Line type="monotone" dataKey="sql" name="SQL" stroke="#0EA5E9" strokeWidth={1.75} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Identified Skill Gaps + Assigned Interventions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-5">
          <h2 className="text-[15px] font-semibold text-[#0F172A]">Identified Skill Gaps</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Skills scoring below the {state.config.thresholds.almostReadyMin}% benchmark
          </p>
          {student.skillGaps.length === 0 ? (
            <p className="text-sm text-emerald-700 font-medium py-4">
              No active skill gaps detected across the 5 core competencies.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {student.skillGaps.map((sk) => (
                <div key={sk} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-[#0F172A]">{SKILL_FULL_LABELS[sk]}</p>
                      <p className="text-xs text-slate-500">
                        {state.config.thresholds.almostReadyMin - student.skills[sk]} points below target benchmark
                      </p>
                    </div>
                  </div>
                  <span className="font-mono tabular-nums text-sm font-bold text-red-600">
                    {student.skills[sk]}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-7">
          <h2 className="text-[15px] font-semibold text-[#0F172A]">Assigned Interventions</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">Training participation and completion status</p>
          {assignedInterventions.length === 0 ? (
            <EmptyState
              title="No interventions assigned"
              description="Assign this student to a targeted bootcamp or workshop to close identified skill gaps."
              action={
                <Button variant="outline" size="sm" onClick={() => setAssignOpen(true)}>
                  Assign Intervention
                </Button>
              }
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {assignedInterventions.map((intv) => {
                const p = intv.participants.find((item) => item.studentId === student.id)!;
                return (
                  <div
                    key={intv.id}
                    onClick={() => navigate('intervention-detail', { interventionId: intv.id })}
                    className="py-3.5 first:pt-1 last:pb-1 cursor-pointer hover:bg-slate-50/70 -mx-2 px-2 rounded-lg transition-colors"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[#0F172A]">{intv.title}</p>
                        <p className="text-xs text-slate-500">
                          {SKILL_LABELS[intv.targetSkill]} · {intv.instructorName} · {intv.status}
                        </p>
                      </div>
                      <span className="font-mono tabular-nums text-xs font-semibold text-[#0F172A]">
                        {p.completionPct}% complete
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 rounded-full"
                        style={{ width: `${p.completionPct}%` }}
                      />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 font-mono tabular-nums">
                      <span>Attendance: {p.attendancePct}%</span>
                      <span>
                        Before: {p.beforeScore}
                        {p.afterScore !== null ? ` → After: ${p.afterScore} (+${p.afterScore - p.beforeScore})` : ' · Post-score pending'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Assessment History Table */}
      <Card>
        <h2 className="text-[15px] font-semibold text-[#0F172A] mb-4">Assessment History</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-left font-semibold text-slate-500">
                <th className="py-2.5 pr-4">Assessment</th>
                <th className="py-2.5 px-3">Date</th>
                {ALL_SKILLS.map((k) => (
                  <th key={k} className="py-2.5 px-3 text-right">{SKILL_LABELS[k]}</th>
                ))}
                <th className="py-2.5 pl-3 text-right">Readiness</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[...student.history].reverse().map((h) => (
                <tr key={`${h.date}-${h.assessment}`}>
                  <td className="py-2.5 pr-4 font-medium text-[#0F172A]">{h.assessment}</td>
                  <td className="py-2.5 px-3 text-slate-500 font-mono tabular-nums">
                    {formatDateShort(h.date)}
                  </td>
                  {ALL_SKILLS.map((k) => (
                    <td key={k} className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {h[k]}
                    </td>
                  ))}
                  <td className="py-2.5 pl-3 text-right font-mono tabular-nums font-bold text-[#0F172A]">
                    {h.overall.toFixed(1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Assign intervention modal */}
      <Modal
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        title={`Assign Intervention — ${student.name}`}
        description="Creates a targeted training record and attaches it to this student profile."
      >
        <form onSubmit={handleQuickAssign} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Intervention Title</label>
            <Input
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g., DSA Foundations Sprint"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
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
              <label className="block text-xs font-medium text-slate-700 mb-1">Instructor</label>
              <Input value={instructor} onChange={(e) => setInstructor(e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAssignOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting ? 'Assigning...' : 'Assign Student'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
