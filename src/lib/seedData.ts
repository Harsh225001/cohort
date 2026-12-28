import type {
  ActivityItem,
  AlertItem,
  Batch,
  Cohort,
  Department,
  ImportHistoryEntry,
  Institution,
  Intervention,
  PlatformConfig,
  PlatformState,
  RawAssessmentRecord,
  Student,
  StudentSkillHistoryPoint,
} from './types.ts';

// Deterministic pseudo-random helper so seed data is stable across restarts
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v: number, min = 28, max = 98): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

export const INITIAL_CONFIG: PlatformConfig = {
  thresholds: {
    readyMin: 85,
    almostReadyMin: 70,
    needsImprovementMin: 50,
  },
  weights: {
    dsa: 30,
    java: 20,
    sql: 20,
    aptitude: 15,
    communication: 15,
  },
  alertRules: {
    lowReadinessThreshold: 55,
    scoreDropThreshold: 8,
    cohortSkillFloor: 62,
  },
  selectedInstitutionDefault: 'inst-1',
  selectedAcademicYearDefault: '2025-26',
};

const INSTITUTIONS: Institution[] = [
  {
    id: 'inst-1',
    name: 'Vanguard Institute of Technology',
    code: 'VIT-BLR',
    city: 'Bengaluru',
    state: 'Karnataka',
    deanName: 'Dr. Arvind Kulkarni',
    academicYears: ['2025-26', '2024-25', '2023-24'],
  },
  {
    id: 'inst-2',
    name: 'Deccan College of Engineering',
    code: 'DCE-HYD',
    city: 'Hyderabad',
    state: 'Telangana',
    deanName: 'Dr. Meenakshi Rao',
    academicYears: ['2025-26', '2024-25'],
  },
];

const DEPARTMENTS: Department[] = [
  { id: 'dept-cse', institutionId: 'inst-1', code: 'CSE', name: 'Computer Science & Engineering', hodName: 'Dr. Rajeshwar Nair' },
  { id: 'dept-it', institutionId: 'inst-1', code: 'IT', name: 'Information Technology', hodName: 'Prof. Sunita Deshmukh' },
  { id: 'dept-ece', institutionId: 'inst-1', code: 'ECE', name: 'Electronics & Communication', hodName: 'Dr. Vivek Menon' },
  { id: 'dept-me', institutionId: 'inst-1', code: 'ME', name: 'Mechanical Engineering', hodName: 'Prof. Pradeep Sharma' },
  { id: 'dept-civil', institutionId: 'inst-1', code: 'Civil', name: 'Civil Engineering', hodName: 'Dr. Ananya Bose' },
  { id: 'dept-cse-2', institutionId: 'inst-2', code: 'CSE', name: 'Computer Science & Engineering', hodName: 'Dr. Sanjay Reddy' },
  { id: 'dept-it-2', institutionId: 'inst-2', code: 'IT', name: 'Information Technology', hodName: 'Prof. Kavita Iyer' },
  { id: 'dept-ece-2', institutionId: 'inst-2', code: 'ECE', name: 'Electronics & Communication', hodName: 'Dr. Mohan Varma' },
];

const BATCHES: Batch[] = [
  { id: 'batch-2026-cse', institutionId: 'inst-1', departmentId: 'dept-cse', name: 'Batch 2026', graduationYear: 2026, academicYear: '2025-26' },
  { id: 'batch-2026-it', institutionId: 'inst-1', departmentId: 'dept-it', name: 'Batch 2026', graduationYear: 2026, academicYear: '2025-26' },
  { id: 'batch-2026-ece', institutionId: 'inst-1', departmentId: 'dept-ece', name: 'Batch 2026', graduationYear: 2026, academicYear: '2025-26' },
  { id: 'batch-2026-me', institutionId: 'inst-1', departmentId: 'dept-me', name: 'Batch 2026', graduationYear: 2026, academicYear: '2025-26' },
  { id: 'batch-2026-civil', institutionId: 'inst-1', departmentId: 'dept-civil', name: 'Batch 2026', graduationYear: 2026, academicYear: '2025-26' },
  { id: 'batch-2025-cse', institutionId: 'inst-1', departmentId: 'dept-cse', name: 'Batch 2025', graduationYear: 2025, academicYear: '2024-25' },
  { id: 'batch-2026-cse-2', institutionId: 'inst-2', departmentId: 'dept-cse-2', name: 'Batch 2026', graduationYear: 2026, academicYear: '2025-26' },
  { id: 'batch-2026-it-2', institutionId: 'inst-2', departmentId: 'dept-it-2', name: 'Batch 2026', graduationYear: 2026, academicYear: '2025-26' },
  { id: 'batch-2026-ece-2', institutionId: 'inst-2', departmentId: 'dept-ece-2', name: 'Batch 2026', graduationYear: 2026, academicYear: '2025-26' },
];

const COHORTS: Cohort[] = [
  { id: 'coh-cse-a', institutionId: 'inst-1', departmentId: 'dept-cse', batchId: 'batch-2026-cse', name: 'CSE-A Core Track', section: 'A', coordinator: 'Dr. Priya Raman', capacity: 60 },
  { id: 'coh-cse-b', institutionId: 'inst-1', departmentId: 'dept-cse', batchId: 'batch-2026-cse', name: 'CSE-B Product Track', section: 'B', coordinator: 'Prof. Vikram Joshi', capacity: 60 },
  { id: 'coh-it-a', institutionId: 'inst-1', departmentId: 'dept-it', batchId: 'batch-2026-it', name: 'IT-A Full Stack', section: 'A', coordinator: 'Prof. Neha Kapoor', capacity: 55 },
  { id: 'coh-ece-a', institutionId: 'inst-1', departmentId: 'dept-ece', batchId: 'batch-2026-ece', name: 'ECE-A Embedded & IT', section: 'A', coordinator: 'Dr. Harish Rao', capacity: 55 },
  { id: 'coh-me-a', institutionId: 'inst-1', departmentId: 'dept-me', batchId: 'batch-2026-me', name: 'ME-A Core & Analytics', section: 'A', coordinator: 'Prof. Anil Verma', capacity: 50 },
  { id: 'coh-civil-a', institutionId: 'inst-1', departmentId: 'dept-civil', batchId: 'batch-2026-civil', name: 'Civil-A General Placement', section: 'A', coordinator: 'Dr. Rekha Mishra', capacity: 45 },
  { id: 'coh-cse-25', institutionId: 'inst-1', departmentId: 'dept-cse', batchId: 'batch-2025-cse', name: 'CSE-A Alumni Cohort', section: 'A', coordinator: 'Dr. Priya Raman', capacity: 60 },
  { id: 'coh-d-cse-a', institutionId: 'inst-2', departmentId: 'dept-cse-2', batchId: 'batch-2026-cse-2', name: 'DCE CSE-A', section: 'A', coordinator: 'Prof. Manoj Kumar', capacity: 60 },
  { id: 'coh-d-it-a', institutionId: 'inst-2', departmentId: 'dept-it-2', batchId: 'batch-2026-it-2', name: 'DCE IT-A', section: 'A', coordinator: 'Prof. Deepa Nair', capacity: 55 },
  { id: 'coh-d-ece-a', institutionId: 'inst-2', departmentId: 'dept-ece-2', batchId: 'batch-2026-ece-2', name: 'DCE ECE-A', section: 'A', coordinator: 'Dr. Srinivas Rao', capacity: 50 },
];

const FIRST_NAMES = [
  'Aarav', 'Aditi', 'Rohan', 'Sneha', 'Karthik', 'Nandini', 'Ishaan', 'Meera',
  'Siddharth', 'Anjali', 'Varun', 'Divya', 'Pranav', 'Pooja', 'Nikhil', 'Riya',
  'Arjun', 'Shruti', 'Dev', 'Tanvi', 'Gaurav', 'Aishwarya', 'Rahul', 'Kritika',
  'Yash', 'Bhavna', 'Harsh', 'Sakshi', 'Vivek', 'Swati', 'Manish', 'Priyanka',
  'Kunal', 'Neha', 'Abhishek', 'Shreya', 'Tarun', 'Komala', 'Ritesh', 'Mansi',
  'Sagar', 'Pallavi', 'Akash', 'Vaishnavi', 'Sameer', 'Ishita', 'Chirag', 'Radhika',
];

const LAST_NAMES = [
  'Sharma', 'Patel', 'Verma', 'Nair', 'Reddy', 'Iyer', 'Kulkarni', 'Gupta',
  'Deshmukh', 'Joshi', 'Mehta', 'Bhat', 'Menon', 'Sinha', 'Banerjee', 'Rao',
  'Chopra', 'Malhotra', 'Kapoor', 'Tiwari', 'Choudhary', 'Pandey', 'Agarwal', 'Bose',
];

function generateStudentsAndRaw(): {
  students: Student[];
  rawAssessments: RawAssessmentRecord[];
} {
  const rand = mulberry32(4219);
  const students: Student[] = [];
  const rawAssessments: RawAssessmentRecord[] = [];

  const deptProfiles: Record<string, { dsa: number; java: number; sql: number; apt: number; comm: number }> = {
    'CSE': { dsa: 74, java: 78, sql: 73, apt: 76, comm: 79 },
    'IT': { dsa: 68, java: 75, sql: 70, apt: 73, comm: 77 },
    'ECE': { dsa: 58, java: 63, sql: 61, apt: 71, comm: 72 },
    'ME': { dsa: 48, java: 54, sql: 53, apt: 68, comm: 69 },
    'Civil': { dsa: 45, java: 50, sql: 52, apt: 65, comm: 67 },
  };

  const cohortPlans: { cohort: Cohort; deptCode: string; batchName: string; year: string; count: number }[] = [
    { cohort: COHORTS[0], deptCode: 'CSE', batchName: 'Batch 2026', year: '2025-26', count: 10 },
    { cohort: COHORTS[1], deptCode: 'CSE', batchName: 'Batch 2026', year: '2025-26', count: 9 },
    { cohort: COHORTS[2], deptCode: 'IT', batchName: 'Batch 2026', year: '2025-26', count: 9 },
    { cohort: COHORTS[3], deptCode: 'ECE', batchName: 'Batch 2026', year: '2025-26', count: 8 },
    { cohort: COHORTS[4], deptCode: 'ME', batchName: 'Batch 2026', year: '2025-26', count: 7 },
    { cohort: COHORTS[5], deptCode: 'Civil', batchName: 'Batch 2026', year: '2025-26', count: 6 },
    { cohort: COHORTS[6], deptCode: 'CSE', batchName: 'Batch 2025', year: '2024-25', count: 6 },
    { cohort: COHORTS[7], deptCode: 'CSE', batchName: 'Batch 2026', year: '2025-26', count: 6 },
    { cohort: COHORTS[8], deptCode: 'IT', batchName: 'Batch 2026', year: '2025-26', count: 5 },
    { cohort: COHORTS[9], deptCode: 'ECE', batchName: 'Batch 2026', year: '2025-26', count: 5 },
  ];

  const dates = [
    { date: '2025-08-18', assessment: 'Diagnostic Baseline' },
    { date: '2025-09-22', assessment: 'Sprint Assessment 1' },
    { date: '2025-10-20', assessment: 'Mid-Term Technical' },
    { date: '2025-11-19', assessment: 'Pre-Placement Mock 1' },
    { date: '2025-12-15', assessment: 'Cohort Evaluation 4' },
  ];

  let idx = 1;
  for (const plan of cohortPlans) {
    const base = deptProfiles[plan.deptCode];
    for (let i = 0; i < plan.count; i++) {
      const fn = FIRST_NAMES[(idx * 7 + i) % FIRST_NAMES.length];
      const ln = LAST_NAMES[(idx * 5 + i * 3) % LAST_NAMES.length];
      const fullName = `${fn} ${ln}`;
      const prefix = plan.cohort.institutionId === 'inst-1' ? 'VIT' : 'DCE';
      const studentId = `${prefix}-${plan.deptCode}-${String(100 + idx)}`;
      const email = `${fn.toLowerCase()}.${ln.toLowerCase()}${idx}@${plan.cohort.institutionId === 'inst-1' ? 'vanguard.edu' : 'deccan.edu'}`;
      const spread = (rand() - 0.45) * 34; // Creates realistic spread across Ready/Almost/Needs/At Risk
      const trendSlope = (rand() - 0.25) * 14; // Some improving, a few declining

      const dsaFinal = clamp(base.dsa + spread + (rand() - 0.5) * 16 - 5);
      const javaFinal = clamp(base.java + spread + (rand() - 0.5) * 14);
      const sqlFinal = clamp(base.sql + spread + (rand() - 0.5) * 14 - 3);
      const aptFinal = clamp(base.apt + spread * 0.8 + (rand() - 0.5) * 12);
      const commFinal = clamp(base.comm + spread * 0.7 + (rand() - 0.5) * 12);

      const history: StudentSkillHistoryPoint[] = dates.map((d, tIdx) => {
        const ratio = tIdx / (dates.length - 1);
        const offset = (1 - ratio) * -trendSlope;
        const dsa = clamp(dsaFinal + offset + (rand() - 0.5) * 5);
        const java = clamp(javaFinal + offset + (rand() - 0.5) * 5);
        const sql = clamp(sqlFinal + offset + (rand() - 0.5) * 5);
        const apt = clamp(aptFinal + offset * 0.7 + (rand() - 0.5) * 4);
        const comm = clamp(commFinal + offset * 0.6 + (rand() - 0.5) * 4);
        const overall = Math.round((dsa * 0.3 + java * 0.2 + sql * 0.2 + apt * 0.15 + comm * 0.15) * 10) / 10;
        return {
          date: d.date,
          assessment: d.assessment,
          dsa,
          java,
          sql,
          aptitude: apt,
          communication: comm,
          overall,
        };
      });

      const last = history[history.length - 1];
      const prev = history[history.length - 2];

      const attendancePct = clamp(78 + spread * 0.35 + (rand() - 0.5) * 12, 58, 99);
      const cgpa = Math.round((6.6 + ((last.overall - 45) / 55) * 2.8 + (rand() - 0.5) * 0.4) * 100) / 100;

      const student: Student = {
        id: studentId,
        institutionId: plan.cohort.institutionId,
        departmentId: plan.cohort.departmentId,
        departmentCode: plan.deptCode,
        batchId: plan.cohort.batchId,
        batchName: plan.batchName,
        cohortId: plan.cohort.id,
        section: plan.cohort.section,
        academicYear: plan.year,
        name: fullName,
        email,
        phone: `+91 98${String(10000000 + idx * 17349).slice(0, 8)}`,
        cgpa: Math.max(5.4, Math.min(9.8, cgpa)),
        attendancePct,
        skills: {
          dsa: last.dsa,
          java: last.java,
          sql: last.sql,
          aptitude: last.aptitude,
          communication: last.communication,
        },
        previousReadiness: prev.overall,
        history,
      };
      students.push(student);

      // Keep raw records strictly separated from derived analytics
      if (plan.cohort.institutionId === 'inst-1' && plan.year === '2025-26' && i < 6) {
        rawAssessments.push({
          id: `raw-${idx}-4`,
          importId: 'imp-104',
          studentId,
          studentName: fullName,
          email,
          departmentCode: plan.deptCode,
          batchName: plan.batchName,
          section: plan.cohort.section,
          assessmentName: 'Cohort Evaluation 4',
          assessmentDate: '2025-12-15',
          dsa: last.dsa,
          java: last.java,
          sql: last.sql,
          aptitude: last.aptitude,
          communication: last.communication,
          attendancePct,
        });
      }

      idx++;
    }
  }

  return { students, rawAssessments };
}

export function createInitialState(): PlatformState {
  const { students, rawAssessments } = generateStudentsAndRaw();

  const importHistory: ImportHistoryEntry[] = [
    {
      id: 'imp-104',
      fileName: 'cohort_eval_4_dec2025.csv',
      assessmentName: 'Cohort Evaluation 4',
      uploadedBy: 'Dr. Vikram Sethi',
      uploadedAt: '2025-12-15T14:32:00Z',
      totalRows: 49,
      successRows: 49,
      failedRows: 0,
      status: 'Completed',
      notes: 'All 5 skills validated cleanly; raw snapshot preserved.',
    },
    {
      id: 'imp-103',
      fileName: 'pre_placement_mock_nov2025.csv',
      assessmentName: 'Pre-Placement Mock 1',
      uploadedBy: 'Dr. Vikram Sethi',
      uploadedAt: '2025-11-19T11:18:00Z',
      totalRows: 52,
      successRows: 49,
      failedRows: 3,
      status: 'Partial',
      notes: '3 duplicate Student ID rows rejected during schema validation.',
    },
    {
      id: 'imp-102',
      fileName: 'mid_term_tech_oct2025.csv',
      assessmentName: 'Mid-Term Technical',
      uploadedBy: 'Ananya Deshpande',
      uploadedAt: '2025-10-20T09:45:00Z',
      totalRows: 49,
      successRows: 49,
      failedRows: 0,
      status: 'Completed',
      notes: 'Imported across CSE, IT, ECE, ME, and Civil cohorts.',
    },
    {
      id: 'imp-101',
      fileName: 'diagnostic_baseline_aug2025.csv',
      assessmentName: 'Diagnostic Baseline',
      uploadedBy: 'Dr. Vikram Sethi',
      uploadedAt: '2025-08-18T16:10:00Z',
      totalRows: 50,
      successRows: 49,
      failedRows: 1,
      status: 'Partial',
      notes: '1 row flagged for out-of-range DSA score (>100).',
    },
  ];

  const vitStudents = students.filter((s) => s.institutionId === 'inst-1' && s.academicYear === '2025-26');
  const dsaCandidates = [...vitStudents].sort((a, b) => a.skills.dsa - b.skills.dsa).slice(0, 12);
  const sqlCandidates = [...vitStudents].sort((a, b) => a.skills.sql - b.skills.sql).slice(0, 10);
  const javaCandidates = [...vitStudents].sort((a, b) => a.skills.java - b.skills.java).slice(0, 9);
  const aptCandidates = [...vitStudents].sort((a, b) => a.skills.aptitude - b.skills.aptitude).slice(0, 8);
  const commCandidates = [...vitStudents].sort((a, b) => a.skills.communication - b.skills.communication).slice(0, 8);

  const interventions: Intervention[] = [
    {
      id: 'int-1',
      institutionId: 'inst-1',
      academicYear: '2025-26',
      title: 'DSA Bootcamp',
      targetSkill: 'dsa',
      cohortIds: ['coh-ece-a', 'coh-me-a', 'coh-it-a'],
      instructorName: 'Elena Rostova',
      instructorEmail: 'elena.rostova@vanguard.edu',
      startDate: '2025-10-05',
      endDate: '2025-11-28',
      status: 'Completed',
      objectives: [
        'Master arrays, hashing, sliding window, and two-pointer patterns',
        'Solve 40 timed tree, graph, and dynamic programming problems',
        'Reduce median problem-solving latency below 25 minutes',
      ],
      outcomeDataReady: true,
      participants: dsaCandidates.map((s, idx) => ({
        studentId: s.id,
        studentName: s.name,
        departmentCode: s.departmentCode,
        section: s.section,
        attendancePct: Math.min(98, 76 + (idx % 5) * 5),
        completionPct: Math.min(100, 72 + (idx % 4) * 9),
        beforeScore: Math.max(30, s.skills.dsa - 14),
        afterScore: Math.min(96, s.skills.dsa + 4),
      })),
    },
    {
      id: 'int-2',
      institutionId: 'inst-1',
      academicYear: '2025-26',
      title: 'SQL Masterclass',
      targetSkill: 'sql',
      cohortIds: ['coh-cse-b', 'coh-it-a', 'coh-ece-a'],
      instructorName: 'Prof. Arvind Menon',
      instructorEmail: 'arvind.menon@vanguard.edu',
      startDate: '2025-10-18',
      endDate: '2025-12-08',
      status: 'Completed',
      objectives: [
        'Query optimization with joins, CTEs, and window functions',
        'Database normalization and indexing fundamentals',
        'Hands-on schema design for placement interview rounds',
      ],
      outcomeDataReady: true,
      participants: sqlCandidates.map((s, idx) => ({
        studentId: s.id,
        studentName: s.name,
        departmentCode: s.departmentCode,
        section: s.section,
        attendancePct: Math.min(97, 80 + (idx % 4) * 4),
        completionPct: Math.min(100, 78 + (idx % 4) * 7),
        beforeScore: Math.max(32, s.skills.sql - 12),
        afterScore: Math.min(95, s.skills.sql + 3),
      })),
    },
    {
      id: 'int-3',
      institutionId: 'inst-1',
      academicYear: '2025-26',
      title: 'Java Programming Workshop',
      targetSkill: 'java',
      cohortIds: ['coh-me-a', 'coh-civil-a'],
      instructorName: 'Elena Rostova',
      instructorEmail: 'elena.rostova@vanguard.edu',
      startDate: '2025-11-22',
      endDate: '2026-01-12',
      status: 'Active',
      objectives: [
        'OOP principles, collections framework, and exception handling',
        'Writing modular, testable Java solutions under time constraints',
        'Debugging concurrency basics and memory management concepts',
      ],
      outcomeDataReady: true,
      participants: javaCandidates.map((s, idx) => ({
        studentId: s.id,
        studentName: s.name,
        departmentCode: s.departmentCode,
        section: s.section,
        attendancePct: Math.min(96, 70 + (idx % 5) * 6),
        completionPct: Math.min(92, 54 + (idx % 5) * 9),
        beforeScore: Math.max(34, s.skills.java - 9),
        afterScore: Math.min(92, s.skills.java + 2),
      })),
    },
    {
      id: 'int-4',
      institutionId: 'inst-1',
      academicYear: '2025-26',
      title: 'Aptitude Training',
      targetSkill: 'aptitude',
      cohortIds: ['coh-civil-a', 'coh-me-a'],
      instructorName: 'Dr. Ramesh Iyer',
      instructorEmail: 'ramesh.iyer@vanguard.edu',
      startDate: '2025-12-01',
      endDate: '2026-01-24',
      status: 'Active',
      objectives: [
        'Quantitative shortcuts for probability, permutation, and ratios',
        'Logical reasoning and data interpretation under 60-second pacing',
      ],
      outcomeDataReady: false,
      participants: aptCandidates.map((s, idx) => ({
        studentId: s.id,
        studentName: s.name,
        departmentCode: s.departmentCode,
        section: s.section,
        attendancePct: 74 + (idx % 4) * 5,
        completionPct: 40 + (idx % 5) * 8,
        beforeScore: s.skills.aptitude,
        afterScore: null,
      })),
    },
    {
      id: 'int-5',
      institutionId: 'inst-1',
      academicYear: '2025-26',
      title: 'Communication Skills Workshop',
      targetSkill: 'communication',
      cohortIds: ['coh-ece-a', 'coh-me-a', 'coh-civil-a'],
      instructorName: 'Meera Krishnan',
      instructorEmail: 'meera.krishnan@vanguard.edu',
      startDate: '2026-01-06',
      endDate: '2026-02-14',
      status: 'Planned',
      objectives: [
        'Structured project explanations using STAR framing',
        'Group discussion clarity, active listening, and executive brevity',
      ],
      outcomeDataReady: false,
      participants: commCandidates.map((s) => ({
        studentId: s.id,
        studentName: s.name,
        departmentCode: s.departmentCode,
        section: s.section,
        attendancePct: 0,
        completionPct: 0,
        beforeScore: s.skills.communication,
        afterScore: null,
      })),
    },
  ];

  const lowestStudents = [...vitStudents]
    .sort((a, b) => a.skills.dsa + a.skills.sql - (b.skills.dsa + b.skills.sql))
    .slice(0, 4);

  const improvedStudent = [...vitStudents]
    .sort(
      (a, b) =>
        (b.history[b.history.length - 1].overall - b.history[0].overall) -
        (a.history[a.history.length - 1].overall - a.history[0].overall)
    )[0];

  const alerts: AlertItem[] = [
    {
      id: 'al-1',
      institutionId: 'inst-1',
      academicYear: '2025-26',
      severity: 'Critical',
      entityType: 'Student',
      entityId: lowestStudents[0]?.id ?? 'VIT-ME-137',
      entityName: lowestStudents[0]?.name ?? 'Student',
      departmentCode: lowestStudents[0]?.departmentCode ?? 'ME',
      reason: 'Readiness score below 50 threshold with concurrent gaps in DSA and SQL.',
      recommendedAction: 'Enroll in DSA Bootcamp and schedule weekly 1:1 mentor review.',
      generatedAt: '2025-12-16T09:12:00Z',
      status: 'Open',
    },
    {
      id: 'al-2',
      institutionId: 'inst-1',
      academicYear: '2025-26',
      severity: 'Critical',
      entityType: 'Cohort',
      entityId: 'coh-civil-a',
      entityName: 'Civil-A General Placement',
      departmentCode: 'Civil',
      reason: 'Average cohort DSA performance fell below the 62% institutional floor.',
      recommendedAction: 'Launch targeted foundational DSA & problem-solving sprint.',
      generatedAt: '2025-12-15T15:05:00Z',
      status: 'Open',
    },
    {
      id: 'al-3',
      institutionId: 'inst-1',
      academicYear: '2025-26',
      severity: 'Warning',
      entityType: 'Student',
      entityId: lowestStudents[1]?.id ?? 'VIT-ECE-131',
      entityName: lowestStudents[1]?.name ?? 'Student',
      departmentCode: lowestStudents[1]?.departmentCode ?? 'ECE',
      reason: 'Multiple skill gaps detected across DSA, Java, and SQL assessments.',
      recommendedAction: 'Assign to active Java Programming Workshop cohort.',
      generatedAt: '2025-12-15T14:55:00Z',
      status: 'Open',
    },
    {
      id: 'al-4',
      institutionId: 'inst-1',
      academicYear: '2025-26',
      severity: 'Warning',
      entityType: 'Cohort',
      entityId: 'coh-me-a',
      entityName: 'ME-A Core & Analytics',
      departmentCode: 'ME',
      reason: 'SQL average trailed CSE/IT cohorts by more than 16 percentage points.',
      recommendedAction: 'Assign cohort to next SQL Masterclass cycle.',
      generatedAt: '2025-12-14T11:30:00Z',
      status: 'Acknowledged',
    },
    {
      id: 'al-5',
      institutionId: 'inst-1',
      academicYear: '2025-26',
      severity: 'Warning',
      entityType: 'Student',
      entityId: lowestStudents[2]?.id ?? 'VIT-ME-139',
      entityName: lowestStudents[2]?.name ?? 'Student',
      departmentCode: lowestStudents[2]?.departmentCode ?? 'ME',
      reason: 'Declining performance trend across the last two technical evaluations.',
      recommendedAction: 'Review attendance pattern and assign peer coding partner.',
      generatedAt: '2025-12-13T16:40:00Z',
      status: 'Open',
    },
    {
      id: 'al-6',
      institutionId: 'inst-1',
      academicYear: '2025-26',
      severity: 'Positive',
      entityType: 'Student',
      entityId: improvedStudent?.id ?? 'VIT-CSE-101',
      entityName: improvedStudent?.name ?? 'Student',
      departmentCode: improvedStudent?.departmentCode ?? 'CSE',
      reason: 'Sustained readiness improvement across 4 consecutive assessments.',
      recommendedAction: 'Consider nominating as peer mentor for Cohort B.',
      generatedAt: '2025-12-15T14:48:00Z',
      status: 'Resolved',
    },
  ];

  const activities: ActivityItem[] = [
    {
      id: 'act-1',
      type: 'assessment',
      title: 'Cohort Evaluation 4 imported',
      detail: '49 student records validated cleanly across 5 departments (0 errors).',
      timestamp: '2025-12-15T14:32:00Z',
      actor: 'Dr. Vikram Sethi',
    },
    {
      id: 'act-2',
      type: 'alert',
      title: 'Critical cohort alert generated',
      detail: 'Civil-A General Placement DSA average fell below configured 62% floor.',
      timestamp: '2025-12-15T15:05:00Z',
      actor: 'Threshold Monitor',
    },
    {
      id: 'act-3',
      type: 'intervention',
      title: 'SQL Masterclass marked Completed',
      detail: '10 enrolled students recorded post-intervention scores for impact review.',
      timestamp: '2025-12-08T17:15:00Z',
      actor: 'Prof. Arvind Menon',
    },
    {
      id: 'act-4',
      type: 'student',
      title: 'Placement readiness milestone reached',
      detail: `${improvedStudent?.name ?? 'Top performer'} moved into the Placement Ready tier.`,
      timestamp: '2025-12-06T10:22:00Z',
      actor: 'Scoring Engine',
    },
    {
      id: 'act-5',
      type: 'intervention',
      title: 'Aptitude Training launched',
      detail: '8 students enrolled across Civil-A and ME-A cohorts.',
      timestamp: '2025-12-01T09:00:00Z',
      actor: 'Dr. Ramesh Iyer',
    },
  ];

  return {
    institutions: INSTITUTIONS,
    departments: DEPARTMENTS,
    batches: BATCHES,
    cohorts: COHORTS,
    students,
    rawAssessments,
    importHistory,
    interventions,
    alerts,
    activities,
    config: INITIAL_CONFIG,
  };
}
