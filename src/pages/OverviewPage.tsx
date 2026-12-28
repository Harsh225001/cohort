import React, { useMemo, useState } from 'react';
import {
  Users,
  CheckCircle2,
  Target,
  AlertTriangle,
  ClipboardCheck,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  FileSpreadsheet,
  Bell,
  UserCheck,
  Plus,
  Compass,
  ChevronRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from 'recharts';
import { useApp } from '../context/AppContext.tsx';
import { Button, Card, EmptyState, SegmentedTabs } from '../components/ui.tsx';
import {
  ALL_SKILLS,
  SKILL_FULL_LABELS,
  SKILL_LABELS,
  type NavRoute,
  type ReadinessCategory,
} from '../lib/types.ts';
import { formatDateCompact } from '../lib/utils.ts';

const DEPT_COLORS = ['#4F46E5', '#0EA5E9', '#8B5CF6', '#F59E0B', '#EC4899'];
const SKILL_COLORS = ['#4F46E5', '#0EA5E9', '#10B981', '#F59E0B', '#8B5CF6'];

export function OverviewPage() {
  const {
    user,
    state,
    filteredStudents,
    selectedInstitutionId,
    selectedAcademicYear,
    navigate,
    setTourOpen,
  } = useApp();
  const [skillView, setSkillView] = useState<'bar' | 'radar'>('bar');
  const [selectedBand, setSelectedBand] = useState<ReadinessCategory | null>(null);

  const analytics = useMemo(() => {
    const total = filteredStudents.length;
    const ready = filteredStudents.filter((s) => s.category === 'Placement Ready').length;
    const almostReady = filteredStudents.filter((s) => s.category === 'Almost Ready').length;
    const needsImp = filteredStudents.filter((s) => s.category === 'Needs Improvement').length;
    const atRisk = filteredStudents.filter((s) => s.category === 'At Risk').length;

    const avgReadiness = total
      ? Math.round((filteredStudents.reduce((sum, s) => sum + s.readinessScore, 0) / total) * 10) / 10
      : 0;
    const prevAvgReadiness = total
      ? Math.round((filteredStudents.reduce((sum, s) => sum + s.previousReadiness, 0) / total) * 10) / 10
      : 0;

    const avgOverallSkill = total
      ? Math.round((filteredStudents.reduce((sum, s) => sum + s.averageScore, 0) / total) * 10) / 10
      : 0;

    const activeInterventions = state.interventions.filter(
      (i) => i.institutionId === selectedInstitutionId && i.status === 'Active'
    ).length;

    const distribution: { name: ReadinessCategory; value: number; color: string; softBg: string }[] = [
      { name: 'Placement Ready', value: ready, color: '#10B981', softBg: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
      { name: 'Almost Ready', value: almostReady, color: '#4F46E5', softBg: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
      { name: 'Needs Improvement', value: needsImp, color: '#F59E0B', softBg: 'bg-amber-50 text-amber-800 border-amber-200' },
      { name: 'At Risk', value: atRisk, color: '#EF4444', softBg: 'bg-rose-50 text-rose-800 border-rose-200' },
    ];

    const depts = state.departments.filter((d) => d.institutionId === selectedInstitutionId);
    const deptData = depts
      .map((d, idx) => {
        const list = filteredStudents.filter((s) => s.departmentId === d.id);
        const score = list.length
          ? Math.round((list.reduce((a, s) => a + s.readinessScore, 0) / list.length) * 10) / 10
          : 0;
        const readyPct = list.length
          ? Math.round((list.filter((s) => s.category === 'Placement Ready').length / list.length) * 100)
          : 0;
        return {
          department: d.code,
          readiness: score,
          readyPct,
          students: list.length,
          fill: DEPT_COLORS[idx % DEPT_COLORS.length],
        };
      })
      .filter((d) => d.students > 0);

    const topDept = [...deptData].sort((a, b) => b.readiness - a.readiness)[0];

    const skillData = ALL_SKILLS.map((key, idx) => {
      const avg = total
        ? Math.round((filteredStudents.reduce((a, s) => a + s.skills[key], 0) / total) * 10) / 10
        : 0;
      const belowFloor = filteredStudents.filter(
        (s) => s.skills[key] < state.config.thresholds.almostReadyMin
      ).length;
      return {
        skillKey: key,
        skill: SKILL_LABELS[key],
        fullLabel: SKILL_FULL_LABELS[key],
        average: avg,
        gapCount: belowFloor,
        gapPct: total ? Math.round((belowFloor / total) * 100) : 0,
        fill: SKILL_COLORS[idx % SKILL_COLORS.length],
      };
    });

    const rankedGaps = [...skillData].sort((a, b) => a.average - b.average);

    const dateLabels = ['Diagnostic', 'Sprint 1', 'Mid-Term', 'Mock 1', 'Eval 4'];
    const trendData = dateLabels.map((label, idx) => {
      const vals = filteredStudents
        .map((s) => s.history[idx]?.overall)
        .filter((v): v is number => typeof v === 'number');
      const avg = vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10 : 0;
      return { label, readiness: avg };
    });

    return {
      total,
      ready,
      almostReady,
      needsImp,
      atRisk,
      avgReadiness,
      readinessDelta: Math.round((avgReadiness - prevAvgReadiness) * 10) / 10,
      avgOverallSkill,
      activeInterventions,
      distribution,
      deptData,
      topDept,
      skillData,
      rankedGaps,
      trendData,
    };
  }, [filteredStudents, state.departments, state.interventions, state.config.thresholds, selectedInstitutionId]);

  const currentInst = state.institutions.find((i) => i.id === selectedInstitutionId);

  const selectedBandStudents = useMemo(() => {
    if (!selectedBand) return [];
    return filteredStudents
      .filter((s) => s.category === selectedBand)
      .sort((a, b) => a.readinessScore - b.readinessScore)
      .slice(0, 6);
  }, [filteredStudents, selectedBand]);

  const kpiCards: {
    label: string;
    value: string;
    delta: string;
    positive: boolean;
    comparison: string;
    icon: React.FC<{ className?: string; style?: React.CSSProperties }>;
    color: string;
    iconBg: string;
    route: NavRoute;
    spark: { i: number; v: number }[];
  }[] = [
    {
      label: 'Total Students',
      value: String(analytics.total),
      delta: '+6.1%',
      positive: true,
      comparison: `Active in AY ${selectedAcademicYear}`,
      icon: Users,
      color: '#0EA5E9',
      iconBg: 'bg-sky-50 border-sky-100',
      route: 'students',
      spark: [42, 44, 46, 47, analytics.total || 49].map((v, i) => ({ i, v })),
    },
    {
      label: 'Placement Ready Students',
      value: String(analytics.ready),
      delta: analytics.total ? `${Math.round((analytics.ready / analytics.total) * 100)}%` : '0%',
      positive: true,
      comparison: `Score ≥ ${state.config.thresholds.readyMin}% threshold`,
      icon: CheckCircle2,
      color: '#10B981',
      iconBg: 'bg-emerald-50 border-emerald-100',
      route: 'readiness',
      spark: [4, 6, 7, 9, analytics.ready].map((v, i) => ({ i, v })),
    },
    {
      label: 'Average Readiness Score',
      value: `${analytics.avgReadiness.toFixed(1)}%`,
      delta: `${analytics.readinessDelta >= 0 ? '+' : ''}${analytics.readinessDelta.toFixed(1)} pts`,
      positive: analytics.readinessDelta >= 0,
      comparison: 'vs. previous assessment',
      icon: Target,
      color: '#4F46E5',
      iconBg: 'bg-indigo-50 border-indigo-100',
      route: 'readiness',
      spark: analytics.trendData.map((t, i) => ({ i, v: t.readiness })),
    },
    {
      label: 'Students At Risk',
      value: String(analytics.atRisk),
      delta: analytics.total ? `${Math.round((analytics.atRisk / analytics.total) * 100)}%` : '0%',
      positive: analytics.atRisk === 0,
      comparison: `Score < ${state.config.thresholds.needsImprovementMin}% threshold`,
      icon: AlertTriangle,
      color: '#EF4444',
      iconBg: 'bg-rose-50 border-rose-100',
      route: 'alerts',
      spark: [12, 10, 9, 7, analytics.atRisk].map((v, i) => ({ i, v })),
    },
    {
      label: 'Active Interventions',
      value: String(analytics.activeInterventions),
      delta: `${state.interventions.filter((i) => i.institutionId === selectedInstitutionId).length} total`,
      positive: true,
      comparison: 'Running this semester',
      icon: ClipboardCheck,
      color: '#8B5CF6',
      iconBg: 'bg-violet-50 border-violet-100',
      route: 'interventions',
      spark: [1, 2, 3, 2, analytics.activeInterventions].map((v, i) => ({ i, v })),
    },
    {
      label: 'Overall Skill Performance',
      value: `${analytics.avgOverallSkill.toFixed(1)}%`,
      delta: '+3.8%',
      positive: true,
      comparison: 'Mean across 5 core skills',
      icon: TrendingUp,
      color: '#F59E0B',
      iconBg: 'bg-amber-50 border-amber-100',
      route: 'skills',
      spark: [61, 63, 65, 67, analytics.avgOverallSkill].map((v, i) => ({ i, v })),
    },
  ];

  const activityMeta = (type: string) => {
    switch (type) {
      case 'assessment':
        return { Icon: FileSpreadsheet, cls: 'bg-teal-50 text-teal-600 border-teal-100' };
      case 'intervention':
        return { Icon: ClipboardCheck, cls: 'bg-violet-50 text-violet-600 border-violet-100' };
      case 'alert':
        return { Icon: Bell, cls: 'bg-rose-50 text-rose-600 border-rose-100' };
      default:
        return { Icon: UserCheck, cls: 'bg-emerald-50 text-emerald-600 border-emerald-100' };
    }
  };

  if (analytics.total === 0) {
    return (
      <Card>
        <EmptyState
          icon={<Users className="w-5 h-5" />}
          title="No students found for this academic cycle"
          description="Select a different institution or academic year, or import an assessment CSV to populate readiness intelligence."
          action={
            <Button variant="secondary" onClick={() => navigate('assessments')}>
              Import Assessment CSV
            </Button>
          }
        />
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Vibrant Executive Hero Banner */}
      <div className="hero-mesh rounded-2xl p-6 sm:p-7 text-white shadow-lg shadow-indigo-950/15 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Good Morning, {user?.role === 'INSTRUCTOR' ? user.name.split(' ')[0] : 'Admin'}
            </h1>
            <p className="text-sm text-indigo-100/90 leading-relaxed">
              Here&rsquo;s your institution&rsquo;s placement readiness overview · {currentInst?.name} · AY {selectedAcademicYear}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setTourOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-[#0F172A] text-xs font-semibold hover:bg-indigo-50 transition-colors cursor-pointer shadow-sm"
              >
                <Compass className="w-3.5 h-3.5 text-indigo-600" />
                Start Project Tour
              </button>
              <button
                type="button"
                onClick={() => navigate('assessments')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/12 hover:bg-white/20 text-white text-xs font-medium border border-white/20 transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                Import CSV
              </button>
              <button
                type="button"
                onClick={() => navigate('interventions')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-400/20 hover:bg-teal-400/30 text-teal-100 text-xs font-medium border border-teal-300/30 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                New Intervention
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 sm:gap-6 shrink-0 pt-4 lg:pt-0 border-t lg:border-t-0 border-white/15">
            <div>
              <p className="text-[11px] font-medium text-indigo-200/80">Readiness Index</p>
              <p className="mt-1 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-white">
                {analytics.avgReadiness.toFixed(1)}%
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-indigo-200/80">Top Department</p>
              <p className="mt-1 text-2xl sm:text-3xl font-bold text-teal-300">
                {analytics.topDept?.department ?? '—'}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-indigo-200/80">Priority Skill</p>
              <p className="mt-1 text-2xl sm:text-3xl font-bold text-amber-300">
                {analytics.rankedGaps[0]?.skill ?? '—'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 6 Interactive Color-Coded KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={() => navigate(kpi.route)}
              className="surface-card surface-card-interactive p-5 flex flex-col justify-between text-left cursor-pointer group"
            >
              <div className="flex items-start justify-between gap-3 w-full">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500 flex items-center gap-1">
                    {kpi.label}
                    <ChevronRight className="w-3 h-3 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-indigo-500" />
                  </p>
                  <p className="mt-2 text-3xl font-bold tracking-tight font-mono tabular-nums text-[#0F172A]">
                    {kpi.value}
                  </p>
                </div>
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${kpi.iconBg}`}>
                  <Icon className="w-4.5 h-4.5" style={{ color: kpi.color }} />
                </div>
              </div>

              <div className="mt-4 flex items-end justify-between gap-3 w-full">
                <div className="text-xs">
                  <span
                    className={`inline-flex items-center gap-0.5 font-mono tabular-nums font-semibold ${
                      kpi.label === 'Students At Risk'
                        ? analytics.atRisk > 0
                          ? 'text-rose-600'
                          : 'text-emerald-600'
                        : kpi.positive
                          ? 'text-emerald-600'
                          : 'text-rose-600'
                    }`}
                  >
                    {kpi.positive ? (
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    ) : (
                      <ArrowDownRight className="w-3.5 h-3.5" />
                    )}
                    {kpi.delta}
                  </span>
                  <span className="ml-1.5 text-slate-500">{kpi.comparison}</span>
                </div>
                <div className="w-24 h-10 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={kpi.spark} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id={`spark-${kpi.label.replace(/\s+/g, '')}`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={kpi.color} stopOpacity={0.3} />
                          <stop offset="95%" stopColor={kpi.color} stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <Area
                        type="monotone"
                        dataKey="v"
                        stroke={kpi.color}
                        strokeWidth={2}
                        fill={`url(#spark-${kpi.label.replace(/\s+/g, '')})`}
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Row 2: Interactive Cross-Filterable Distribution + Colorful Department Bars */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-5 flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div>
              <h2 className="text-[15px] font-semibold text-[#0F172A]">Placement Readiness Distribution</h2>
              <p className="text-xs text-slate-500 mt-0.5">Click any category slice or row to preview matching students</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('readiness')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 whitespace-nowrap cursor-pointer"
            >
              Configure
            </button>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-5 min-h-[210px]">
            <div className="w-44 h-44 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.distribution}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={3}
                    strokeWidth={0}
                    onClick={(entry) => {
                      const next = entry?.name as ReadinessCategory;
                      setSelectedBand((curr) => (curr === next ? null : next));
                    }}
                    className="cursor-pointer"
                  >
                    {analytics.distribution.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={entry.color}
                        opacity={!selectedBand || selectedBand === entry.name ? 1 : 0.35}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val) => [`${val} students`, 'Count']}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                      boxShadow: '0 8px 20px rgba(15,23,42,0.08)',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 w-full space-y-2">
              {analytics.distribution.map((row) => {
                const pct = analytics.total ? Math.round((row.value / analytics.total) * 100) : 0;
                const active = selectedBand === row.name;
                return (
                  <button
                    key={row.name}
                    type="button"
                    onClick={() => setSelectedBand((curr) => (curr === row.name ? null : row.name))}
                    className={`w-full text-left p-2 rounded-xl transition-colors cursor-pointer ${
                      active ? 'bg-slate-100 ring-1 ring-indigo-200' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 font-medium text-[#0F172A]">
                        <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: row.color }} />
                        {row.name}
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-700">
                        {row.value} · {pct}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: row.color }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {selectedBand && (
            <div className="mt-4 pt-3 border-t border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-[#0F172A]">
                  {selectedBand} preview ({selectedBandStudents.length})
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedBand(null)}
                  className="text-[11px] font-medium text-slate-500 hover:text-[#0F172A] cursor-pointer"
                >
                  Clear
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {selectedBandStudents.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => navigate('student-profile', { studentId: s.id })}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-indigo-50 text-xs transition-colors cursor-pointer"
                  >
                    <span className="truncate font-medium text-[#0F172A]">{s.name}</span>
                    <span className="font-mono tabular-nums font-semibold text-indigo-600 ml-2">
                      {s.readinessScore.toFixed(0)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card className="lg:col-span-7 flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h2 className="text-[15px] font-semibold text-[#0F172A]">Department-wise Readiness</h2>
              <p className="text-xs text-slate-500 mt-0.5">Color-coded average readiness across active departments</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('departments')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 whitespace-nowrap cursor-pointer"
            >
              View departments
            </button>
          </div>
          <div className="h-[255px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.deptData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="department" tick={{ fontSize: 12, fill: '#334155', fontWeight: 500 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v) => [`${v}%`, 'Avg Readiness']}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px', boxShadow: '0 8px 20px rgba(15,23,42,0.08)' }}
                />
                <Bar
                  dataKey="readiness"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={56}
                  onClick={() => navigate('departments')}
                  className="cursor-pointer"
                >
                  {analytics.deptData.map((entry) => (
                    <Cell key={entry.department} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Row 3: Colorful Skill Performance Overview + Gradient Readiness Trends */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-6 flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-4 flex-wrap">
            <div>
              <h2 className="text-[15px] font-semibold text-[#0F172A]">Skill Performance Overview</h2>
              <p className="text-xs text-slate-500 mt-0.5">Switch between Bar and Radar visualizations</p>
            </div>
            <SegmentedTabs
              value={skillView}
              onChange={setSkillView}
              tabs={[
                { value: 'bar', label: 'Bar' },
                { value: 'radar', label: 'Radar' },
              ]}
            />
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              {skillView === 'bar' ? (
                <BarChart data={analytics.skillData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="skill" tick={{ fontSize: 12, fill: '#334155', fontWeight: 500 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(v) => [`${v}%`, 'Institutional Avg']}
                    contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                  />
                  <Bar dataKey="average" radius={[8, 8, 0, 0]} maxBarSize={50}>
                    {analytics.skillData.map((entry) => (
                      <Cell key={entry.skillKey} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              ) : (
                <RadarChart data={analytics.skillData} outerRadius="74%">
                  <PolarGrid stroke="#CBD5E1" />
                  <PolarAngleAxis dataKey="skill" tick={{ fontSize: 12, fill: '#334155', fontWeight: 500 }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#94A3B8' }} />
                  <Radar name="Average" dataKey="average" stroke="#4F46E5" fill="#6366F1" fillOpacity={0.28} strokeWidth={2.5} />
                  <Tooltip
                    formatter={(v) => [`${v}%`, 'Institutional Avg']}
                    contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                  />
                </RadarChart>
              )}
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-6 flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h2 className="text-[15px] font-semibold text-[#0F172A]">Readiness Trends</h2>
              <p className="text-xs text-slate-500 mt-0.5">Weighted readiness score progression across evaluations</p>
            </div>
            <span className="text-xs font-mono tabular-nums text-emerald-700 font-semibold">
              {analytics.readinessDelta >= 0 ? '+' : ''}{analytics.readinessDelta.toFixed(1)} pts latest
            </span>
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.trendData} margin={{ top: 8, right: 16, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="readinessTrendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.26} />
                    <stop offset="95%" stopColor="#4F46E5" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#334155' }} axisLine={false} tickLine={false} />
                <YAxis domain={[40, 100]} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v) => [`${v}%`, 'Avg Readiness']}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                />
                <Area
                  type="monotone"
                  dataKey="readiness"
                  stroke="#4F46E5"
                  strokeWidth={2.5}
                  fill="url(#readinessTrendFill)"
                  dot={{ r: 4, fill: '#FFFFFF', stroke: '#4F46E5', strokeWidth: 2.5 }}
                  activeDot={{ r: 6, fill: '#4F46E5' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Row 4: Top Skill Gaps + Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-[15px] font-semibold text-[#0F172A]">Top Skill Gaps</h2>
              <p className="text-xs text-slate-500 mt-0.5">Ranked weakest competencies below {state.config.thresholds.almostReadyMin}% benchmark</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('skills')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 whitespace-nowrap cursor-pointer"
            >
              Open heatmap
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {analytics.rankedGaps.map((gap, index) => (
              <button
                key={gap.skillKey}
                type="button"
                onClick={() => navigate('skills')}
                className="w-full text-left py-3 first:pt-1 last:pb-1 hover:bg-slate-50/70 -mx-2 px-2 rounded-xl transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#0F172A]">
                      {index + 1}. {gap.fullLabel}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {gap.gapCount} students below benchmark ({gap.gapPct}%)
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-sm font-bold text-[#0F172A] shrink-0">
                    {gap.average.toFixed(1)}%
                  </span>
                </div>
                <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      gap.average < 60
                        ? 'bg-gradient-to-r from-rose-500 to-orange-500'
                        : gap.average < 70
                          ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
                          : 'bg-gradient-to-r from-indigo-600 to-sky-500'
                    }`}
                    style={{ width: `${gap.average}%` }}
                  />
                </div>
              </button>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-7">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-[15px] font-semibold text-[#0F172A]">Recent Activities</h2>
              <p className="text-xs text-slate-500 mt-0.5">Assessments, interventions, readiness milestones, and alerts</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('alerts')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 whitespace-nowrap cursor-pointer"
            >
              View alerts
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {state.activities.slice(0, 6).map((act) => {
              const { Icon, cls } = activityMeta(act.type);
              return (
                <div key={act.id} className="py-3 first:pt-1 last:pb-1 flex items-start gap-3">
                  <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${cls}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-[#0F172A] truncate">{act.title}</p>
                      <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                        {formatDateCompact(act.timestamp)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{act.detail}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{act.actor}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
