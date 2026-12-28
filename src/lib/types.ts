export type UserRole = 'TPO_ADMIN' | 'INSTRUCTOR';

export type SkillKey = 'dsa' | 'java' | 'sql' | 'aptitude' | 'communication';

export const SKILL_LABELS: Record<SkillKey, string> = {
  dsa: 'DSA',
  java: 'Java',
  sql: 'SQL',
  aptitude: 'Aptitude',
  communication: 'Communication',
};

export const SKILL_FULL_LABELS: Record<SkillKey, string> = {
  dsa: 'Data Structures & Algorithms',
  java: 'Java Programming',
  sql: 'SQL & Databases',
  aptitude: 'Quantitative Aptitude',
  communication: 'Communication Skills',
};

export const ALL_SKILLS: SkillKey[] = ['dsa', 'java', 'sql', 'aptitude', 'communication'];

export type ReadinessCategory =
  | 'Placement Ready'
  | 'Almost Ready'
  | 'Needs Improvement'
  | 'At Risk';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  title: string;
  institutionId: string;
}

export interface ReadinessThresholds {
  readyMin: number;
  almostReadyMin: number;
  needsImprovementMin: number;
}

export interface SkillWeights {
  dsa: number;
  java: number;
  sql: number;
  aptitude: number;
  communication: number;
}

export interface AlertRules {
  lowReadinessThreshold: number;
  scoreDropThreshold: number;
  cohortSkillFloor: number;
}

export interface PlatformConfig {
  thresholds: ReadinessThresholds;
  weights: SkillWeights;
  alertRules: AlertRules;
  selectedInstitutionDefault: string;
  selectedAcademicYearDefault: string;
}

export interface Institution {
  id: string;
  name: string;
  code: string;
  city: string;
  state: string;
  deanName: string;
  academicYears: string[];
}

export interface Department {
  id: string;
  institutionId: string;
  code: string;
  name: string;
  hodName: string;
}

export interface Batch {
  id: string;
  institutionId: string;
  departmentId: string;
  name: string;
  graduationYear: number;
  academicYear: string;
}

export interface Cohort {
  id: string;
  institutionId: string;
  departmentId: string;
  batchId: string;
  name: string;
  section: string;
  coordinator: string;
  capacity: number;
}

export interface RawAssessmentRecord {
  id: string;
  importId: string;
  studentId: string;
  studentName: string;
  email: string;
  departmentCode: string;
  batchName: string;
  section: string;
  assessmentName: string;
  assessmentDate: string;
  dsa: number;
  java: number;
  sql: number;
  aptitude: number;
  communication: number;
  attendancePct: number;
}

export interface ImportHistoryEntry {
  id: string;
  fileName: string;
  assessmentName: string;
  uploadedBy: string;
  uploadedAt: string;
  totalRows: number;
  successRows: number;
  failedRows: number;
  status: 'Completed' | 'Partial';
  notes: string;
}

export interface StudentSkillHistoryPoint {
  date: string;
  assessment: string;
  dsa: number;
  java: number;
  sql: number;
  aptitude: number;
  communication: number;
  overall: number;
}

export interface Student {
  id: string;
  institutionId: string;
  departmentId: string;
  departmentCode: string;
  batchId: string;
  batchName: string;
  cohortId: string;
  section: string;
  academicYear: string;
  name: string;
  email: string;
  phone: string;
  cgpa: number;
  attendancePct: number;
  skills: Record<SkillKey, number>;
  previousReadiness: number;
  history: StudentSkillHistoryPoint[];
}

export interface DerivedStudent extends Student {
  averageScore: number;
  readinessScore: number;
  readinessDelta: number;
  category: ReadinessCategory;
  skillGaps: SkillKey[];
  weakestSkill: SkillKey;
}

export interface InterventionParticipant {
  studentId: string;
  studentName: string;
  departmentCode: string;
  section: string;
  attendancePct: number;
  completionPct: number;
  beforeScore: number;
  afterScore: number | null;
}

export interface Intervention {
  id: string;
  institutionId: string;
  academicYear: string;
  title: string;
  targetSkill: SkillKey;
  cohortIds: string[];
  instructorName: string;
  instructorEmail: string;
  startDate: string;
  endDate: string;
  status: 'Planned' | 'Active' | 'Completed';
  objectives: string[];
  participants: InterventionParticipant[];
  outcomeDataReady: boolean;
}

export type AlertSeverity = 'Critical' | 'Warning' | 'Positive';
export type AlertStatus = 'Open' | 'Acknowledged' | 'Resolved';

export interface AlertItem {
  id: string;
  institutionId: string;
  academicYear: string;
  severity: AlertSeverity;
  entityType: 'Student' | 'Cohort';
  entityId: string;
  entityName: string;
  departmentCode: string;
  reason: string;
  recommendedAction: string;
  generatedAt: string;
  status: AlertStatus;
}

export interface ActivityItem {
  id: string;
  type: 'assessment' | 'intervention' | 'student' | 'alert';
  title: string;
  detail: string;
  timestamp: string;
  actor: string;
}

export interface PlatformState {
  institutions: Institution[];
  departments: Department[];
  batches: Batch[];
  cohorts: Cohort[];
  students: Student[];
  rawAssessments: RawAssessmentRecord[];
  importHistory: ImportHistoryEntry[];
  interventions: Intervention[];
  alerts: AlertItem[];
  activities: ActivityItem[];
  config: PlatformConfig;
}

export type NavRoute =
  | 'overview'
  | 'institutions'
  | 'departments'
  | 'cohorts'
  | 'students'
  | 'student-profile'
  | 'assessments'
  | 'skills'
  | 'readiness'
  | 'interventions'
  | 'intervention-detail'
  | 'alerts'
  | 'reports'
  | 'settings';
