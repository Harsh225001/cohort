import { useMemo, useState } from 'react';
import {
  Search,
  Download,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Users,
  Eye,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { Button, Card, EmptyState, Input, SectionHeader, Select } from '../components/ui.tsx';
import type { ReadinessCategory } from '../lib/types.ts';
import { downloadCSV, getCategoryStyles } from '../lib/utils.ts';

type SortKey = 'name' | 'id' | 'averageScore' | 'readinessScore';

export function StudentsPage() {
  const { state, filteredStudents, selectedInstitutionId, navigate, showToast } = useApp();

  const [query, setQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [batchFilter, setBatchFilter] = useState('ALL');
  const [sectionFilter, setSectionFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<ReadinessCategory | 'ALL'>('ALL');
  const [sortBy, setSortBy] = useState<SortKey>('readinessScore');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const departments = state.departments.filter((d) => d.institutionId === selectedInstitutionId);
  const batches = Array.from(new Set(filteredStudents.map((s) => s.batchName)));
  const sections = Array.from(new Set(filteredStudents.map((s) => s.section)));

  const processed = useMemo(() => {
    const q = query.trim().toLowerCase();
    return filteredStudents
      .filter((s) => (deptFilter === 'ALL' ? true : s.departmentCode === deptFilter))
      .filter((s) => (batchFilter === 'ALL' ? true : s.batchName === batchFilter))
      .filter((s) => (sectionFilter === 'ALL' ? true : s.section === sectionFilter))
      .filter((s) => (statusFilter === 'ALL' ? true : s.category === statusFilter))
      .filter((s) =>
        q
          ? s.name.toLowerCase().includes(q) ||
            s.id.toLowerCase().includes(q) ||
            s.email.toLowerCase().includes(q)
          : true
      )
      .sort((a, b) => {
        const mult = sortDir === 'asc' ? 1 : -1;
        if (sortBy === 'name' || sortBy === 'id') {
          return a[sortBy].localeCompare(b[sortBy]) * mult;
        }
        return (a[sortBy] - b[sortBy]) * mult;
      });
  }, [filteredStudents, query, deptFilter, batchFilter, sectionFilter, statusFilter, sortBy, sortDir]);

  const totalPages = Math.max(1, Math.ceil(processed.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = processed.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key: SortKey) => {
    if (sortBy === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(key);
      setSortDir(key === 'name' || key === 'id' ? 'asc' : 'desc');
    }
  };

  const handleExport = () => {
    downloadCSV(
      'cohort_iq_students.csv',
      ['Student ID', 'Name', 'Email', 'Department', 'Batch', 'Section', 'Average Score', 'Readiness Score', 'Status'],
      processed.map((s) => [
        s.id,
        s.name,
        s.email,
        s.departmentCode,
        s.batchName,
        s.section,
        s.averageScore,
        s.readinessScore,
        s.category,
      ])
    );
    showToast('success', `Exported ${processed.length} student records to CSV`);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Students"
        subtitle={`${filteredStudents.length} enrolled students with live readiness classification and skill histories.`}
        actions={
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </Button>
        }
      />

      <Card className="p-0 overflow-hidden">
        {/* Filters toolbar */}
        <div className="p-4 border-b border-slate-100 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, ID, or email..."
              className="pl-9 py-1.5 text-xs"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={deptFilter}
              onChange={(e) => {
                setDeptFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter department"
              className="text-xs py-1.5"
            >
              <option value="ALL">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.code}>{d.code}</option>
              ))}
            </Select>
            <Select
              value={batchFilter}
              onChange={(e) => {
                setBatchFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter batch"
              className="text-xs py-1.5"
            >
              <option value="ALL">All Batches</option>
              {batches.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </Select>
            <Select
              value={sectionFilter}
              onChange={(e) => {
                setSectionFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter section"
              className="text-xs py-1.5"
            >
              <option value="ALL">All Sections</option>
              {sections.map((s) => (
                <option key={s} value={s}>Sec {s}</option>
              ))}
            </Select>
            <Select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as ReadinessCategory | 'ALL');
                setPage(1);
              }}
              aria-label="Filter readiness status"
              className="text-xs py-1.5"
            >
              <option value="ALL">All Statuses</option>
              <option value="Placement Ready">Placement Ready</option>
              <option value="Almost Ready">Almost Ready</option>
              <option value="Needs Improvement">Needs Improvement</option>
              <option value="At Risk">At Risk</option>
            </Select>
          </div>
        </div>

        {pageRows.length === 0 ? (
          <EmptyState
            icon={<Users className="w-5 h-5" />}
            title="No students match your filters"
            description="Try clearing search keywords or widening your department and status filters."
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setQuery('');
                  setDeptFilter('ALL');
                  setBatchFilter('ALL');
                  setSectionFilter('ALL');
                  setStatusFilter('ALL');
                }}
              >
                Clear Filters
              </Button>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="bg-slate-50/70 border-b border-slate-200 text-left text-xs font-semibold text-slate-500">
                    <th className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => toggleSort('id')}
                        className="inline-flex items-center gap-1 hover:text-[#0F172A] cursor-pointer"
                      >
                        Student ID <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => toggleSort('name')}
                        className="inline-flex items-center gap-1 hover:text-[#0F172A] cursor-pointer"
                      >
                        Name <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">Batch</th>
                    <th className="py-3 px-4 text-center">Section</th>
                    <th className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort('averageScore')}
                        className="inline-flex items-center gap-1 hover:text-[#0F172A] cursor-pointer"
                      >
                        Avg Score <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort('readinessScore')}
                        className="inline-flex items-center gap-1 hover:text-[#0F172A] cursor-pointer"
                      >
                        Readiness <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pageRows.map((s) => {
                    const st = getCategoryStyles(s.category);
                    return (
                      <tr
                        key={s.id}
                        className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                        onClick={() => navigate('student-profile', { studentId: s.id })}
                      >
                        <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                          {s.id}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#0F172A] whitespace-nowrap">
                          {s.name}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                          {s.email}
                        </td>
                        <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                          {s.departmentCode}
                        </td>
                        <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                          {s.batchName}
                        </td>
                        <td className="py-3 px-4 text-center font-mono text-slate-600">
                          {s.section}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                          {s.averageScore.toFixed(1)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#0F172A]">
                          {s.readinessScore.toFixed(1)}
                        </td>
                        <td className={`py-3 px-4 text-xs font-semibold whitespace-nowrap ${st.text}`}>
                          {s.category}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate('student-profile', { studentId: s.id });
                            }}
                            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" /> Profile
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span className="font-mono tabular-nums">
                Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, processed.length)} of {processed.length}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="px-2 font-mono tabular-nums font-medium text-[#0F172A]">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  aria-label="Next page"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
