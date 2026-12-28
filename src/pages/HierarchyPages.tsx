import { useState } from 'react';
import { Plus, Building2, ChevronRight, Users, Layers } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { useApp } from '../context/AppContext.tsx';
import { Button, Card, Input, Modal, SectionHeader, SegmentedTabs, Select } from '../components/ui.tsx';
import { ALL_SKILLS, SKILL_LABELS } from '../lib/types.ts';

export function InstitutionManagementPage() {
  const {
    user,
    state,
    derivedStudents,
    selectedInstitutionId,
    setSelectedInstitutionId,
    addInstitution,
    addDepartment,
    addBatch,
    addCohort,
    showToast,
  } = useApp();

  const isAdmin = user?.role === 'TPO_ADMIN';
  const [tab, setTab] = useState<'institutions' | 'departments' | 'batches' | 'cohorts'>('institutions');
  const [modalType, setModalType] = useState<'institution' | 'department' | 'batch' | 'cohort' | null>(null);
  const [search, setSearch] = useState('');

  // Form states
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [extra1, setExtra1] = useState('');
  const [extra2, setExtra2] = useState('');
  const [deptId, setDeptId] = useState(state.departments.find((d) => d.institutionId === selectedInstitutionId)?.id ?? '');
  const [batchId, setBatchId] = useState(state.batches.find((b) => b.institutionId === selectedInstitutionId)?.id ?? '');
  const [saving, setSaving] = useState(false);

  const openModal = (type: typeof modalType) => {
    setName('');
    setCode('');
    setExtra1('');
    setExtra2('');
    setDeptId(state.departments.find((d) => d.institutionId === selectedInstitutionId)?.id ?? '');
    setBatchId(state.batches.find((b) => b.institutionId === selectedInstitutionId)?.id ?? '');
    setModalType(type);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (modalType === 'institution') {
        await addInstitution({ name, code, city: extra1 || 'Bengaluru', state: extra2 || 'Karnataka', deanName: 'TBD' });
      } else if (modalType === 'department') {
        await addDepartment({ institutionId: selectedInstitutionId, code, name, hodName: extra1 || 'TBD' });
      } else if (modalType === 'batch') {
        await addBatch({
          institutionId: selectedInstitutionId,
          departmentId: deptId,
          name,
          graduationYear: Number(extra1) || 2027,
          academicYear: extra2 || '2025-26',
        });
      } else if (modalType === 'cohort') {
        await addCohort({
          institutionId: selectedInstitutionId,
          departmentId: deptId,
          batchId,
          name,
          section: code || 'C',
          coordinator: extra1 || 'TBD',
          capacity: Number(extra2) || 60,
        });
      }
      setModalType(null);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to save record');
    } finally {
      setSaving(false);
    }
  };

  const q = search.trim().toLowerCase();
  const activeDepts = state.departments.filter((d) => d.institutionId === selectedInstitutionId);
  const activeBatches = state.batches.filter((b) => b.institutionId === selectedInstitutionId);
  const activeCohorts = state.cohorts.filter((c) => c.institutionId === selectedInstitutionId);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Institution Management"
        subtitle="Manage the full hierarchy: Institution → Department → Batch → Section / Cohort → Student."
        actions={
          isAdmin && (
            <Button
              variant="primary"
              size="sm"
              onClick={() =>
                openModal(
                  tab === 'institutions'
                    ? 'institution'
                    : tab === 'departments'
                      ? 'department'
                      : tab === 'batches'
                        ? 'batch'
                        : 'cohort'
                )
              }
            >
              <Plus className="w-3.5 h-3.5" />
              Add {tab === 'institutions' ? 'Institution' : tab === 'departments' ? 'Department' : tab === 'batches' ? 'Batch' : 'Cohort'}
            </Button>
          )
        }
      />

      {/* Hierarchy Breadcrumb Indicator */}
      <div className="surface-panel px-4 py-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
        <Building2 className="w-4 h-4 text-indigo-600 shrink-0" />
        <span className="font-semibold text-[#0F172A]">{state.institutions.length} Institutions</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span>{activeDepts.length} Departments</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span>{activeBatches.length} Batches</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span>{activeCohorts.length} Cohorts</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span>{derivedStudents.filter((s) => s.institutionId === selectedInstitutionId).length} Students</span>
      </div>

      <Card className="p-0 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <SegmentedTabs
            value={tab}
            onChange={setTab}
            tabs={[
              { value: 'institutions', label: 'Institutions', count: state.institutions.length },
              { value: 'departments', label: 'Departments', count: activeDepts.length },
              { value: 'batches', label: 'Batches', count: activeBatches.length },
              { value: 'cohorts', label: 'Cohorts', count: activeCohorts.length },
            ]}
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search records..."
            className="sm:w-60 py-1.5 text-xs"
          />
        </div>

        <div className="overflow-x-auto">
          {tab === 'institutions' && (
            <table className="w-full text-[13px]">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200 text-left text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Institution Name</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Dean / TPO Head</th>
                  <th className="py-3 px-4 text-right">Students</th>
                  <th className="py-3 px-4 text-right">Avg Readiness</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.institutions
                  .filter((i) => !q || i.name.toLowerCase().includes(q) || i.code.toLowerCase().includes(q))
                  .map((inst) => {
                    const students = derivedStudents.filter((s) => s.institutionId === inst.id);
                    const avg = students.length
                      ? students.reduce((a, s) => a + s.readinessScore, 0) / students.length
                      : 0;
                    const active = inst.id === selectedInstitutionId;
                    return (
                      <tr key={inst.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-mono text-xs text-slate-600">{inst.code}</td>
                        <td className="py-3 px-4 font-medium text-[#0F172A]">{inst.name}</td>
                        <td className="py-3 px-4 text-slate-600">{inst.city}, {inst.state}</td>
                        <td className="py-3 px-4 text-slate-600">{inst.deanName}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">{students.length}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#0F172A]">
                          {avg.toFixed(1)}%
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedInstitutionId(inst.id)}
                            className={`text-xs font-medium cursor-pointer ${active ? 'text-emerald-700' : 'text-indigo-600 hover:text-indigo-800'}`}
                          >
                            {active ? 'Active' : 'Set Active'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          )}

          {tab === 'departments' && (
            <table className="w-full text-[13px]">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200 text-left text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Head of Department</th>
                  <th className="py-3 px-4 text-right">Cohorts</th>
                  <th className="py-3 px-4 text-right">Students</th>
                  <th className="py-3 px-4 text-right">Avg Readiness</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeDepts
                  .filter((d) => !q || d.name.toLowerCase().includes(q) || d.code.toLowerCase().includes(q))
                  .map((dept) => {
                    const studs = derivedStudents.filter((s) => s.departmentId === dept.id);
                    const avg = studs.length ? studs.reduce((a, s) => a + s.readinessScore, 0) / studs.length : 0;
                    const cohCount = activeCohorts.filter((c) => c.departmentId === dept.id).length;
                    return (
                      <tr key={dept.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-mono text-xs text-slate-600">{dept.code}</td>
                        <td className="py-3 px-4 font-medium text-[#0F172A]">{dept.name}</td>
                        <td className="py-3 px-4 text-slate-600">{dept.hodName}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">{cohCount}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">{studs.length}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#0F172A]">
                          {avg.toFixed(1)}%
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          )}

          {tab === 'batches' && (
            <table className="w-full text-[13px]">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200 text-left text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4">Batch</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Academic Year</th>
                  <th className="py-3 px-4 text-right">Graduation</th>
                  <th className="py-3 px-4 text-right">Students</th>
                  <th className="py-3 px-4 text-right">Avg Readiness</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeBatches
                  .filter((b) => !q || b.name.toLowerCase().includes(q))
                  .map((b) => {
                    const dept = activeDepts.find((d) => d.id === b.departmentId);
                    const studs = derivedStudents.filter((s) => s.batchId === b.id);
                    const avg = studs.length ? studs.reduce((a, s) => a + s.readinessScore, 0) / studs.length : 0;
                    return (
                      <tr key={b.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-medium text-[#0F172A]">{b.name}</td>
                        <td className="py-3 px-4 text-slate-600">{dept?.code ?? '—'}</td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-600">{b.academicYear}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">{b.graduationYear}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">{studs.length}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#0F172A]">
                          {avg.toFixed(1)}%
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          )}

          {tab === 'cohorts' && (
            <table className="w-full text-[13px]">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200 text-left text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4">Cohort / Section</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Coordinator</th>
                  <th className="py-3 px-4 text-right">Enrolled / Cap</th>
                  <th className="py-3 px-4 text-right">Avg Readiness</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeCohorts
                  .filter((c) => !q || c.name.toLowerCase().includes(q))
                  .map((c) => {
                    const dept = activeDepts.find((d) => d.id === c.departmentId);
                    const studs = derivedStudents.filter((s) => s.cohortId === c.id);
                    const avg = studs.length ? studs.reduce((a, s) => a + s.readinessScore, 0) / studs.length : 0;
                    return (
                      <tr key={c.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-medium text-[#0F172A]">
                          {c.name} <span className="text-xs text-slate-400 font-mono">· Sec {c.section}</span>
                        </td>
                        <td className="py-3 px-4 text-slate-600">{dept?.code ?? '—'}</td>
                        <td className="py-3 px-4 text-slate-600">{c.coordinator}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                          {studs.length} / {c.capacity}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#0F172A]">
                          {avg.toFixed(1)}%
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          )}
        </div>
      </Card>

      <Modal
        open={modalType !== null}
        onClose={() => setModalType(null)}
        title={`Add ${modalType === 'institution' ? 'Institution' : modalType === 'department' ? 'Department' : modalType === 'batch' ? 'Batch' : 'Cohort'}`}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Name</label>
            <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter display name" />
          </div>
          {modalType !== 'batch' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {modalType === 'cohort' ? 'Section Letter' : 'Code'}
              </label>
              <Input
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder={modalType === 'cohort' ? 'C' : modalType === 'department' ? 'AI&DS' : 'MIT-PUN'}
              />
            </div>
          )}
          {(modalType === 'batch' || modalType === 'cohort') && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
              <Select value={deptId} onChange={(e) => setDeptId(e.target.value)} className="w-full">
                {activeDepts.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </Select>
            </div>
          )}
          {modalType === 'cohort' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Batch</label>
              <Select value={batchId} onChange={(e) => setBatchId(e.target.value)} className="w-full">
                {activeBatches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name} ({b.academicYear})</option>
                ))}
              </Select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {modalType === 'institution' ? 'City' : modalType === 'department' ? 'HOD Name' : modalType === 'batch' ? 'Graduation Year' : 'Coordinator'}
              </label>
              <Input value={extra1} onChange={(e) => setExtra1(e.target.value)} />
            </div>
            {modalType !== 'department' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {modalType === 'institution' ? 'State' : modalType === 'batch' ? 'Academic Year' : 'Capacity'}
                </label>
                <Input value={extra2} onChange={(e) => setExtra2(e.target.value)} />
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalType(null)}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Record'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function DepartmentsPage() {
  const { state, filteredStudents, selectedInstitutionId, navigate } = useApp();
  const depts = state.departments.filter((d) => d.institutionId === selectedInstitutionId);

  const deptRows = depts.map((d) => {
    const list = filteredStudents.filter((s) => s.departmentId === d.id);
    const avg = list.length ? list.reduce((a, s) => a + s.readinessScore, 0) / list.length : 0;
    const ready = list.filter((s) => s.category === 'Placement Ready').length;
    const atRisk = list.filter((s) => s.category === 'At Risk').length;
    const weakest = ALL_SKILLS.map((k) => ({
      skill: k,
      avg: list.length ? list.reduce((a, s) => a + s.skills[k], 0) / list.length : 0,
    })).sort((a, b) => a.avg - b.avg)[0];
    return { ...d, count: list.length, avg: Math.round(avg * 10) / 10, ready, atRisk, weakest };
  });

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Departments"
        subtitle="Comparative readiness, placement pipeline depth, and primary skill gaps by department."
        actions={
          <Button variant="outline" size="sm" onClick={() => navigate('institutions')}>
            Manage Structure
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {deptRows.map((d) => (
          <Card key={d.id} className="flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-indigo-600">{d.code}</span>
                <span className="text-xs text-slate-500 font-mono tabular-nums">{d.count} students</span>
              </div>
              <h2 className="mt-1.5 text-base font-semibold text-[#0F172A]">{d.name}</h2>
              <p className="text-xs text-slate-500 mt-0.5">{d.hodName}</p>
            </div>
            <div className="mt-5 pt-4 border-t border-slate-100 flex items-end justify-between">
              <div>
                <p className="text-xs text-slate-500">Avg Readiness</p>
                <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A]">
                  {d.avg.toFixed(1)}%
                </p>
              </div>
              <div className="text-right text-xs">
                <p className="text-emerald-700 font-medium">{d.ready} Ready · <span className="text-red-600">{d.atRisk} At Risk</span></p>
                <p className="text-slate-500 mt-0.5">
                  Weakest: {SKILL_LABELS[d.weakest.skill]} ({Math.round(d.weakest.avg)}%)
                </p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Card>
        <h2 className="text-[15px] font-semibold text-[#0F172A] mb-4">Department Readiness Comparison</h2>
        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={deptRows} margin={{ top: 8, right: 16, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="code" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
              <Bar dataKey="avg" name="Avg Readiness" fill="#0F172A" radius={[6, 6, 0, 0]} maxBarSize={54} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}

export function CohortsPage() {
  const { state, filteredStudents, selectedInstitutionId, navigate } = useApp();
  const cohorts = state.cohorts.filter((c) => c.institutionId === selectedInstitutionId);

  const rows = cohorts.map((c) => {
    const list = filteredStudents.filter((s) => s.cohortId === c.id);
    const avg = list.length ? Math.round((list.reduce((a, s) => a + s.readinessScore, 0) / list.length) * 10) / 10 : 0;
    const ready = list.filter((s) => s.category === 'Placement Ready').length;
    const almost = list.filter((s) => s.category === 'Almost Ready').length;
    const needs = list.filter((s) => s.category === 'Needs Improvement').length;
    const atRisk = list.filter((s) => s.category === 'At Risk').length;
    const dept = state.departments.find((d) => d.id === c.departmentId);
    return { ...c, deptCode: dept?.code ?? '—', count: list.length, avg, ready, almost, needs, atRisk };
  });

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Batches & Cohorts"
        subtitle="Track section-level readiness distributions, capacity utilization, and faculty coordinators."
        actions={
          <Button variant="primary" size="sm" onClick={() => navigate('institutions')}>
            <Plus className="w-3.5 h-3.5" />
            Manage Cohorts
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {rows.filter((r) => r.count > 0).map((c) => {
          const pct = (n: number) => (c.count ? `${(n / c.count) * 100}%` : '0%');
          return (
            <Card key={c.id} className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Layers className="w-3.5 h-3.5 text-indigo-600" />
                    <span className="font-mono font-semibold text-indigo-600">{c.deptCode} · Section {c.section}</span>
                  </div>
                  <h2 className="mt-1 text-base font-semibold text-[#0F172A]">{c.name}</h2>
                  <p className="text-xs text-slate-500">Coordinator: {c.coordinator}</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A]">{c.avg.toFixed(1)}%</p>
                  <p className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                    <Users className="w-3 h-3" /> {c.count} / {c.capacity}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-slate-100">
                  <div style={{ width: pct(c.ready) }} className="bg-emerald-600" title={`Ready: ${c.ready}`} />
                  <div style={{ width: pct(c.almost) }} className="bg-indigo-600" title={`Almost Ready: ${c.almost}`} />
                  <div style={{ width: pct(c.needs) }} className="bg-amber-500" title={`Needs Improvement: ${c.needs}`} />
                  <div style={{ width: pct(c.atRisk) }} className="bg-red-600" title={`At Risk: ${c.atRisk}`} />
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-600 font-mono tabular-nums">
                  <span className="text-emerald-700">{c.ready} Ready</span>
                  <span className="text-indigo-700">{c.almost} Almost</span>
                  <span className="text-amber-700">{c.needs} Needs Imp</span>
                  <span className="text-red-700">{c.atRisk} At Risk</span>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
