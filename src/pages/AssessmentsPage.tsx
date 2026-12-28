import { useRef, useState } from 'react';
import {
  UploadCloud,
  Download,
  CheckCircle2,
  AlertTriangle,
  Database,
  FileSpreadsheet,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { Button, Card, Input, SectionHeader, SegmentedTabs } from '../components/ui.tsx';
import { downloadCSV, formatDateShort } from '../lib/utils.ts';

interface ParsedRow {
  rowNum: number;
  studentId: string;
  studentName: string;
  email: string;
  departmentCode: string;
  batchName: string;
  section: string;
  dsa: number;
  java: number;
  sql: number;
  aptitude: number;
  communication: number;
  attendancePct: number;
  valid: boolean;
  error?: string;
}

const REQUIRED_HEADERS = [
  'studentId',
  'studentName',
  'email',
  'departmentCode',
  'batchName',
  'section',
  'dsa',
  'java',
  'sql',
  'aptitude',
  'communication',
  'attendancePct',
];

function parseCsvText(text: string): { rows: ParsedRow[]; missingColumns: string[] } {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return { rows: [], missingColumns: REQUIRED_HEADERS };

  const headers = lines[0].split(',').map((h) => h.trim());
  const missingColumns = REQUIRED_HEADERS.filter((req) => !headers.includes(req));
  if (missingColumns.length > 0) {
    return { rows: [], missingColumns };
  }

  const colIndex = (name: string) => headers.indexOf(name);
  const seenIds = new Set<string>();

  const rows: ParsedRow[] = lines.slice(1).map((line, i) => {
    const cells = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    const studentId = cells[colIndex('studentId')] ?? '';
    const studentName = cells[colIndex('studentName')] ?? '';
    const email = cells[colIndex('email')] ?? '';
    const departmentCode = cells[colIndex('departmentCode')] ?? 'CSE';
    const batchName = cells[colIndex('batchName')] ?? 'Batch 2026';
    const section = cells[colIndex('section')] ?? 'A';
    const dsa = Number(cells[colIndex('dsa')]);
    const java = Number(cells[colIndex('java')]);
    const sql = Number(cells[colIndex('sql')]);
    const aptitude = Number(cells[colIndex('aptitude')]);
    const communication = Number(cells[colIndex('communication')]);
    const attendancePct = Number(cells[colIndex('attendancePct')]);

    let error: string | undefined;
    if (!studentId) error = 'Missing studentId';
    else if (seenIds.has(studentId)) error = 'Duplicate studentId in file';
    else if (!studentName) error = 'Missing studentName';
    else if (!email.includes('@')) error = 'Invalid email format';
    else if (
      [dsa, java, sql, aptitude, communication].some(
        (n) => !Number.isFinite(n) || n < 0 || n > 100
      )
    ) {
      error = 'Skill score must be between 0 and 100';
    }
    seenIds.add(studentId);

    return {
      rowNum: i + 2,
      studentId,
      studentName,
      email,
      departmentCode,
      batchName,
      section,
      dsa,
      java,
      sql,
      aptitude,
      communication,
      attendancePct: Number.isFinite(attendancePct) ? attendancePct : 85,
      valid: !error,
      error,
    };
  });

  return { rows, missingColumns: [] };
}

export function AssessmentsPage() {
  const { state, importAssessmentCsv, showToast } = useApp();
  const [tab, setTab] = useState<'upload' | 'history' | 'raw'>('upload');
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState('');
  const [assessmentName, setAssessmentName] = useState('Cohort Evaluation 5');
  const [parsedRows, setParsedRows] = useState<ParsedRow[]>([]);
  const [missingCols, setMissingCols] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);
  const [summary, setSummary] = useState<{ total: number; ok: number; failed: number; name: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setFileName(file.name);
    setSummary(null);
    const text = await file.text();
    const result = parseCsvText(text);
    setMissingCols(result.missingColumns);
    setParsedRows(result.rows);
    if (result.missingColumns.length > 0) {
      showToast('error', `Missing required columns: ${result.missingColumns.join(', ')}`);
    } else {
      showToast('info', `Parsed ${result.rows.length} rows. Review preview before importing.`);
    }
  };

  const handleDownloadTemplate = () => {
    downloadCSV(
      'cohort_iq_assessment_template.csv',
      REQUIRED_HEADERS,
      [
        ['VIT-CSE-101', 'Aarav Sharma', 'aarav.sharma@vanguard.edu', 'CSE', 'Batch 2026', 'A', 84, 88, 79, 82, 85, 92],
        ['VIT-ECE-131', 'Riya Patel', 'riya.patel@vanguard.edu', 'ECE', 'Batch 2026', 'A', 52, 61, 58, 74, 70, 81],
        ['VIT-ME-142', 'Harsh Verma', 'harsh.verma@vanguard.edu', 'ME', 'Batch 2026', 'A', 46, 55, 50, 68, 66, 76],
      ]
    );
    showToast('success', 'Sample CSV template downloaded');
  };

  const handleConfirmImport = async () => {
    const validRows = parsedRows.filter((r) => r.valid);
    if (validRows.length === 0) {
      showToast('error', 'No valid rows available to import.');
      return;
    }
    setImporting(true);
    try {
      await importAssessmentCsv({
        fileName: fileName || 'assessment_upload.csv',
        assessmentName: assessmentName.trim() || 'Uploaded Assessment',
        rows: parsedRows.map((r) => ({ ...r })),
      });
      setSummary({
        total: parsedRows.length,
        ok: validRows.length,
        failed: parsedRows.length - validRows.length,
        name: assessmentName.trim() || 'Uploaded Assessment',
      });
      setParsedRows([]);
      setFileName('');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Import failed');
    } finally {
      setImporting(false);
    }
  };

  const validCount = parsedRows.filter((r) => r.valid).length;
  const invalidCount = parsedRows.length - validCount;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Assessment Management"
        subtitle="CSV-first assessment ingestion preserving raw records separately from derived readiness analytics."
        actions={
          <Button variant="outline" size="sm" onClick={handleDownloadTemplate}>
            <Download className="w-3.5 h-3.5" />
            Sample CSV Template
          </Button>
        }
      />

      <SegmentedTabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'upload', label: 'Import CSV' },
          { value: 'history', label: 'Import History', count: state.importHistory.length },
          { value: 'raw', label: 'Raw Assessment Records', count: state.rawAssessments.length },
        ]}
      />

      {tab === 'upload' && (
        <div className="space-y-5">
          {summary && (
            <div className="surface-panel p-4 bg-emerald-50/70 border-emerald-200 flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-emerald-950">
                    {summary.name} imported cleanly
                  </p>
                  <p className="text-xs text-emerald-800">
                    {summary.ok} succeeded · {summary.failed} rejected · Raw records archived separately and readiness scores recalculated.
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => setTab('raw')}>
                View Raw Archive
              </Button>
            </div>
          )}

          <Card className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Assessment Label</label>
                <Input
                  value={assessmentName}
                  onChange={(e) => setAssessmentName(e.target.value)}
                  placeholder="e.g., Cohort Evaluation 5"
                />
              </div>
              <div className="flex flex-col justify-end">
                <p className="text-xs text-slate-500">
                  Required skills: Data Structures & Algorithms, Java, SQL, Aptitude, Communication (0–100).
                </p>
              </div>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                const f = e.dataTransfer.files?.[0];
                if (f) handleFile(f);
              }}
              onClick={() => fileRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-10 text-center transition-colors cursor-pointer ${
                dragActive
                  ? 'border-indigo-500 bg-indigo-50/50'
                  : 'border-slate-300 bg-slate-50/60 hover:border-indigo-400 hover:bg-indigo-50/20'
              }`}
            >
              <input
                ref={fileRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFile(f);
                  e.target.value = '';
                }}
              />
              <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center mx-auto mb-3">
                <UploadCloud className="w-5 h-5 text-indigo-600" />
              </div>
              <p className="text-sm font-semibold text-[#0F172A]">
                {fileName ? `Loaded: ${fileName}` : 'Drop your assessment CSV here, or click to browse'}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Automatic validation for required columns, duplicate IDs, email format, and 0–100 score ranges.
              </p>
            </div>

            {missingCols.length > 0 && (
              <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-800">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Schema validation failed</p>
                  <p className="mt-0.5">Missing columns: {missingCols.join(', ')}</p>
                </div>
              </div>
            )}

            {parsedRows.length > 0 && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
                  <div className="text-xs text-slate-600">
                    Previewing <strong className="text-[#0F172A]">{parsedRows.length}</strong> rows ·{' '}
                    <span className="text-emerald-700 font-semibold">{validCount} valid</span> ·{' '}
                    <span className={invalidCount > 0 ? 'text-red-600 font-semibold' : 'text-slate-500'}>
                      {invalidCount} failed validation
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => { setParsedRows([]); setFileName(''); }}>
                      Clear Preview
                    </Button>
                    <Button variant="secondary" size="sm" onClick={handleConfirmImport} disabled={importing || validCount === 0}>
                      {importing ? 'Importing...' : `Import ${validCount} Valid Rows`}
                    </Button>
                  </div>
                </div>

                <div className="overflow-x-auto max-h-80 overflow-y-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-xs">
                    <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-left font-semibold text-slate-500">
                      <tr>
                        <th className="py-2 px-3">Row</th>
                        <th className="py-2 px-3">Student ID</th>
                        <th className="py-2 px-3">Name</th>
                        <th className="py-2 px-3">Dept</th>
                        <th className="py-2 px-3 text-right">DSA</th>
                        <th className="py-2 px-3 text-right">Java</th>
                        <th className="py-2 px-3 text-right">SQL</th>
                        <th className="py-2 px-3 text-right">Apt</th>
                        <th className="py-2 px-3 text-right">Comm</th>
                        <th className="py-2 px-3">Validation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {parsedRows.map((r) => (
                        <tr key={r.rowNum} className={r.valid ? '' : 'bg-red-50/50'}>
                          <td className="py-2 px-3 font-mono text-slate-400">{r.rowNum}</td>
                          <td className="py-2 px-3 font-mono text-slate-700">{r.studentId}</td>
                          <td className="py-2 px-3 font-medium text-[#0F172A]">{r.studentName}</td>
                          <td className="py-2 px-3 text-slate-600">{r.departmentCode}</td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">{r.dsa}</td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">{r.java}</td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">{r.sql}</td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">{r.aptitude}</td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">{r.communication}</td>
                          <td className="py-2 px-3 font-medium">
                            {r.valid ? (
                              <span className="text-emerald-700">Valid</span>
                            ) : (
                              <span className="text-red-600">{r.error}</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === 'history' && (
        <Card className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200 text-left text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4">File Name</th>
                  <th className="py-3 px-4">Assessment</th>
                  <th className="py-3 px-4">Uploaded By</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Succeeded</th>
                  <th className="py-3 px-4 text-right">Failed</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.importHistory.map((imp) => (
                  <tr key={imp.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-xs text-[#0F172A] flex items-center gap-2">
                      <FileSpreadsheet className="w-4 h-4 text-slate-400 shrink-0" />
                      {imp.fileName}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#0F172A]">{imp.assessmentName}</td>
                    <td className="py-3 px-4 text-slate-600">{imp.uploadedBy}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-500">{formatDateShort(imp.uploadedAt)}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 font-semibold">{imp.successRows}</td>
                    <td className={`py-3 px-4 text-right font-mono tabular-nums font-semibold ${imp.failedRows > 0 ? 'text-red-600' : 'text-slate-400'}`}>{imp.failedRows}</td>
                    <td className={`py-3 px-4 text-xs font-semibold ${imp.status === 'Completed' ? 'text-emerald-700' : 'text-amber-700'}`}>
                      {imp.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'raw' && (
        <Card className="p-0 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2 text-xs text-slate-600 bg-slate-50/50">
            <Database className="w-4 h-4 text-indigo-600 shrink-0" />
            Immutable raw assessment records preserved independently from derived readiness scores.
          </div>
          <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-white border-b border-slate-200 text-left font-semibold text-slate-500">
                <tr>
                  <th className="py-2.5 px-4">Import ID</th>
                  <th className="py-2.5 px-3">Student ID</th>
                  <th className="py-2.5 px-3">Student</th>
                  <th className="py-2.5 px-3">Assessment</th>
                  <th className="py-2.5 px-3 text-right">DSA</th>
                  <th className="py-2.5 px-3 text-right">Java</th>
                  <th className="py-2.5 px-3 text-right">SQL</th>
                  <th className="py-2.5 px-3 text-right">Apt</th>
                  <th className="py-2.5 px-3 text-right">Comm</th>
                  <th className="py-2.5 px-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.rawAssessments.map((raw) => (
                  <tr key={raw.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-mono text-slate-500">{raw.importId}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-700">{raw.studentId}</td>
                    <td className="py-2.5 px-3 font-medium text-[#0F172A]">{raw.studentName}</td>
                    <td className="py-2.5 px-3 text-slate-600">{raw.assessmentName}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{raw.dsa}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{raw.java}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{raw.sql}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{raw.aptitude}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{raw.communication}</td>
                    <td className="py-2.5 px-4 font-mono text-slate-500">{raw.assessmentDate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
