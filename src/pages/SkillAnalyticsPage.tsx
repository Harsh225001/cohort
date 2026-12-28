import { useMemo, useState } from 'react';
import { Filter, AlertTriangle, MousePointerClick } from 'lucide-react';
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
import { Card, SectionHeader, Select, EmptyState } from '../components/ui.tsx';
import { ALL_SKILLS, SKILL_FULL_LABELS, SKILL_LABELS, type SkillKey } from '../lib/types.ts';
import { getHeatmapCellStyle } from '../lib/utils.ts';

export function SkillAnalyticsPage() {
  const { state, filteredStudents, selectedInstitutionId, navigate } = useApp();

  const [deptFilter, setDeptFilter] = useState('ALL');
  const [batchFilter, setBatchFilter] = useState('ALL');
  const [sectionFilter, setSectionFilter] = useState('ALL');
  const [focusSkill, setFocusSkill] = useState<SkillKey | 'ALL'>('ALL');
  const [onlyMultiGap, setOnlyMultiGap] = useState(false);
  const [hoveredCell, setHoveredCell] = useState<{
    studentName: string;
    studentId: string;
    skill: SkillKey;
    score: number;
    label: string;
  } | null>(null);

  const departments = state.departments.filter((d) => d.institutionId === selectedInstitutionId);
  const batches = Array.from(new Set(filteredStudents.map((s) => s.batchName)));
  const sections = Array.from(new Set(filteredStudents.map((s) => s.section)));

  const visibleStudents = useMemo(() => {
    return filteredStudents
      .filter((s) => (deptFilter === 'ALL' ? true : s.departmentCode === deptFilter))
      .filter((s) => (batchFilter === 'ALL' ? true : s.batchName === batchFilter))
      .filter((s) => (sectionFilter === 'ALL' ? true : s.section === sectionFilter))
      .filter((s) => (onlyMultiGap ? s.skillGaps.length >= 2 : true))
      .sort((a, b) =>
        focusSkill === 'ALL'
          ? a.averageScore - b.averageScore
          : a.skills[focusSkill] - b.skills[focusSkill]
      );
  }, [filteredStudents, deptFilter, batchFilter, sectionFilter, onlyMultiGap, focusSkill]);

  const skillAverages = useMemo(() => {
    const list = visibleStudents;
    return ALL_SKILLS.map((key) => {
      const avg = list.length
        ? Math.round((list.reduce((sum, s) => sum + s.skills[key], 0) / list.length) * 10) / 10
        : 0;
      const gapCount = list.filter((s) => s.skills[key] < state.config.thresholds.almostReadyMin).length;
      return { key, label: SKILL_LABELS[key], fullLabel: SKILL_FULL_LABELS[key], avg, gapCount };
    });
  }, [visibleStudents, state.config.thresholds.almostReadyMin]);

  const cohortComparison = useMemo(() => {
    const cohorts = state.cohorts.filter((c) => c.institutionId === selectedInstitutionId);
    return cohorts
      .map((c) => {
        const list = filteredStudents.filter((s) => s.cohortId === c.id);
        if (list.length === 0) return null;
        return {
          name: c.name.split(' ')[0],
          DSA: Math.round(list.reduce((a, s) => a + s.skills.dsa, 0) / list.length),
          Java: Math.round(list.reduce((a, s) => a + s.skills.java, 0) / list.length),
          SQL: Math.round(list.reduce((a, s) => a + s.skills.sql, 0) / list.length),
          Aptitude: Math.round(list.reduce((a, s) => a + s.skills.aptitude, 0) / list.length),
          Communication: Math.round(list.reduce((a, s) => a + s.skills.communication, 0) / list.length),
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [filteredStudents, state.cohorts, selectedInstitutionId]);

  const topGaps = [...skillAverages].sort((a, b) => a.avg - b.avg);
  const visibleColumns: SkillKey[] = focusSkill === 'ALL' ? ALL_SKILLS : [focusSkill];
  const multiGapCount = filteredStudents.filter((s) => s.skillGaps.length >= 2).length;

  const skillCardAccents = [
    'from-indigo-50/90 to-white border-indigo-200/70',
    'from-sky-50/90 to-white border-sky-200/70',
    'from-emerald-50/90 to-white border-emerald-200/70',
    'from-amber-50/90 to-white border-amber-200/70',
    'from-violet-50/90 to-white border-violet-200/70',
  ];

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Skill Analytics & Heatmap"
        subtitle="Hover any cell for an instant gap inspection, or click a row to open that student's profile."
      />

      {/* Average Skill Performance Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {skillAverages.map((sk, idx) => {
          const style = getHeatmapCellStyle(sk.avg);
          return (
            <button
              key={sk.key}
              type="button"
              onClick={() => setFocusSkill((curr) => (curr === sk.key ? 'ALL' : sk.key))}
              className={`surface-card surface-card-interactive p-4 text-left cursor-pointer bg-gradient-to-br ${skillCardAccents[idx % skillCardAccents.length]} ${
                focusSkill === sk.key ? 'ring-2 ring-indigo-500' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">{sk.label}</span>
                <span className={`text-[11px] font-semibold ${style.text}`}>{style.label}</span>
              </div>
              <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#0F172A]">
                {sk.avg.toFixed(1)}%
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {sk.gapCount} below {state.config.thresholds.almostReadyMin}%
              </p>
            </button>
          );
        })}
      </div>

      {/* Live Cell Inspector Bar */}
      <div className="surface-panel px-4 py-2.5 flex items-center justify-between gap-4 bg-slate-900 text-white text-xs">
        {hoveredCell ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-semibold text-white">{hoveredCell.studentName}</span>
            <span className="font-mono text-indigo-300">{hoveredCell.studentId}</span>
            <span className="text-slate-300">
              {SKILL_FULL_LABELS[hoveredCell.skill]}:{' '}
              <strong className="font-mono text-white">{hoveredCell.score}%</strong> ({hoveredCell.label})
            </span>
            <span
              className={
                hoveredCell.score < state.config.thresholds.almostReadyMin
                  ? 'text-amber-300 font-semibold'
                  : 'text-emerald-300 font-semibold'
              }
            >
              {hoveredCell.score < state.config.thresholds.almostReadyMin
                ? `${state.config.thresholds.almostReadyMin - hoveredCell.score} pts below benchmark`
                : `Meets ${state.config.thresholds.almostReadyMin}% benchmark`}
            </span>
          </div>
        ) : (
          <span className="inline-flex items-center gap-2 text-slate-300">
            <MousePointerClick className="w-3.5 h-3.5 text-indigo-400" />
            Hover over any colored cell in the heatmap below to inspect the student&rsquo;s skill gap live.
          </span>
        )}
      </div>

      {/* Interactive Heatmap Card */}
      <Card>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between mb-5">
          <div>
            <h2 className="text-[15px] font-semibold text-[#0F172A]">Interactive Student Skill Heatmap</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Showing {visibleStudents.length} students · Sorted lowest-first to surface priority learners
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} aria-label="Filter by department" className="text-xs py-1.5">
              <option value="ALL">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.code}>{d.code}</option>
              ))}
            </Select>
            <Select value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)} aria-label="Filter by batch" className="text-xs py-1.5">
              <option value="ALL">All Batches</option>
              {batches.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </Select>
            <Select value={sectionFilter} onChange={(e) => setSectionFilter(e.target.value)} aria-label="Filter by section" className="text-xs py-1.5">
              <option value="ALL">All Sections</option>
              {sections.map((s) => (
                <option key={s} value={s}>Section {s}</option>
              ))}
            </Select>
            <Select
              value={focusSkill}
              onChange={(e) => setFocusSkill(e.target.value as SkillKey | 'ALL')}
              aria-label="Filter by skill"
              className="text-xs py-1.5"
            >
              <option value="ALL">All Skills</option>
              {ALL_SKILLS.map((k) => (
                <option key={k} value={k}>{SKILL_LABELS[k]}</option>
              ))}
            </Select>
            <button
              type="button"
              onClick={() => setOnlyMultiGap((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 ${
                onlyMultiGap
                  ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                  : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Multiple gaps ({multiGapCount})
            </button>
          </div>
        </div>

        {/* Color Legend */}
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 mb-4 pb-3 border-b border-slate-100">
          <span className="font-medium text-slate-500">Performance bands:</span>
          <span className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-md bg-emerald-200 border border-emerald-300" /> 85–100 Strong
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-md bg-amber-200 border border-amber-300" /> 70–84 Developing
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-md bg-orange-200 border border-orange-300" /> 50–69 Gap
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-md bg-red-200 border border-red-300" /> &lt;50 Critical
          </span>
        </div>

        {visibleStudents.length === 0 ? (
          <EmptyState
            icon={<Filter className="w-5 h-5" />}
            title="No matching students"
            description="Adjust your department, batch, or multi-gap filters to display the heatmap."
          />
        ) : (
          <div className="overflow-x-auto max-h-[480px] overflow-y-auto">
            <table className="w-full text-xs border-separate border-spacing-1.5">
              <thead className="sticky top-0 bg-white z-10">
                <tr className="text-slate-500 font-semibold">
                  <th className="text-left py-2 px-2 min-w-[210px]">Student</th>
                  <th className="text-left py-2 px-2 min-w-[90px]">Cohort</th>
                  {visibleColumns.map((col) => (
                    <th key={col} className="text-center py-2 px-2 min-w-[96px]">
                      {SKILL_LABELS[col]}
                    </th>
                  ))}
                  <th className="text-right py-2 px-2 min-w-[90px]">Readiness</th>
                  <th className="text-center py-2 px-2 min-w-[80px]">Gaps</th>
                </tr>
              </thead>
              <tbody>
                {visibleStudents.map((s) => (
                  <tr
                    key={s.id}
                    onClick={() => navigate('student-profile', { studentId: s.id })}
                    onMouseLeave={() => setHoveredCell(null)}
                    className="group cursor-pointer"
                  >
                    <td className="px-2.5 py-2 rounded-lg bg-slate-50/80 group-hover:bg-indigo-50 transition-colors">
                      <p className="font-medium text-[#0F172A]">{s.name}</p>
                      <p className="text-[11px] font-mono text-slate-500">{s.id}</p>
                    </td>
                    <td className="px-2.5 py-2 rounded-lg bg-slate-50/80 group-hover:bg-indigo-50 text-slate-600 transition-colors">
                      {s.departmentCode}-{s.section}
                    </td>
                    {visibleColumns.map((col) => {
                      const val = s.skills[col];
                      const style = getHeatmapCellStyle(val);
                      return (
                        <td
                          key={col}
                          onMouseEnter={() =>
                            setHoveredCell({
                              studentName: s.name,
                              studentId: s.id,
                              skill: col,
                              score: val,
                              label: style.label,
                            })
                          }
                          className={`px-2 py-2.5 rounded-lg text-center font-mono tabular-nums font-bold transition-transform hover:scale-[1.05] hover:shadow-sm ${style.bg} ${style.text}`}
                        >
                          {val}
                        </td>
                      );
                    })}
                    <td className="px-2.5 py-2 rounded-lg bg-slate-50/80 group-hover:bg-indigo-50 text-right font-mono tabular-nums font-bold text-[#0F172A] transition-colors">
                      {s.readinessScore.toFixed(1)}
                    </td>
                    <td
                      className={`px-2 py-2 rounded-lg text-center font-mono tabular-nums font-bold ${
                        s.skillGaps.length >= 2
                          ? 'bg-rose-100 text-rose-800'
                          : s.skillGaps.length === 1
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {s.skillGaps.length}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Bottom: Cohort Skill Comparison + Top 5 Institutional Gaps */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-8">
          <h2 className="text-[15px] font-semibold text-[#0F172A]">Cohort-to-Cohort Skill Comparison</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">Side-by-side average performance across sections</p>
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cohortComparison} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="DSA" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Java" fill="#0EA5E9" radius={[4, 4, 0, 0]} />
                <Bar dataKey="SQL" fill="#10B981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Aptitude" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Communication" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-4">
          <h2 className="text-[15px] font-semibold text-[#0F172A]">Top Five Institutional Gaps</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">Prioritized weakest-to-strongest skills</p>
          <div className="divide-y divide-slate-100">
            {topGaps.map((g, i) => (
              <div key={g.key} className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#0F172A] truncate">
                    {i + 1}. {g.fullLabel}
                  </p>
                  <p className="text-xs text-slate-500">
                    {g.gapCount} students below {state.config.thresholds.almostReadyMin}%
                  </p>
                </div>
                <span className="font-mono tabular-nums text-sm font-bold text-[#0F172A]">
                  {g.avg.toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
