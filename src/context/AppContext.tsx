import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest, setAuthToken } from '../lib/api.ts';
import { deriveAllStudents } from '../lib/scoring.ts';
import { createInitialState } from '../lib/seedData.ts';
import type {
  AlertStatus,
  DerivedStudent,
  Intervention,
  NavRoute,
  PlatformConfig,
  PlatformState,
  UserProfile,
  UserRole,
} from '../lib/types.ts';

interface ToastState {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface AppContextValue {
  user: UserProfile | null;
  authView: 'login' | 'forgot' | 'reset' | null;
  setAuthView: (v: 'login' | 'forgot' | 'reset' | null) => void;
  signInWithDemo: (role: UserRole) => Promise<void>;
  signInWithCredentials: (email: string, password: string) => Promise<void>;
  registerAccount: (name: string, email: string, password: string, role: UserRole) => Promise<void>;
  logout: () => void;
  loading: boolean;
  state: PlatformState;
  derivedStudents: DerivedStudent[];
  filteredStudents: DerivedStudent[];
  selectedInstitutionId: string;
  setSelectedInstitutionId: (id: string) => void;
  selectedAcademicYear: string;
  setSelectedAcademicYear: (year: string) => void;
  activeRoute: NavRoute;
  navigate: (route: NavRoute, params?: { studentId?: string; interventionId?: string }) => void;
  selectedStudentId: string | null;
  selectedInterventionId: string | null;
  tourOpen: boolean;
  setTourOpen: (open: boolean) => void;
  toast: ToastState | null;
  showToast: (type: ToastState['type'], message: string) => void;
  dismissToast: () => void;
  updateConfig: (next: Partial<PlatformConfig>) => Promise<void>;
  addInstitution: (payload: { name: string; code: string; city: string; state: string; deanName: string }) => Promise<void>;
  addDepartment: (payload: { institutionId: string; code: string; name: string; hodName: string }) => Promise<void>;
  addBatch: (payload: { institutionId: string; departmentId: string; name: string; graduationYear: number; academicYear: string }) => Promise<void>;
  addCohort: (payload: { institutionId: string; departmentId: string; batchId: string; name: string; section: string; coordinator: string; capacity: number }) => Promise<void>;
  importAssessmentCsv: (payload: {
    fileName: string;
    assessmentName: string;
    rows: Record<string, unknown>[];
  }) => Promise<void>;
  createIntervention: (payload: {
    title: string;
    targetSkill: Intervention['targetSkill'];
    instructorName: string;
    instructorEmail: string;
    startDate: string;
    endDate: string;
    cohortIds: string[];
    studentIds: string[];
    objectives: string[];
  }) => Promise<void>;
  updateIntervention: (
    id: string,
    payload: {
      status?: Intervention['status'];
      participantUpdates?: {
        studentId: string;
        completionPct?: number;
        attendancePct?: number;
        afterScore?: number | null;
      }[];
    }
  ) => Promise<void>;
  updateAlertStatus: (id: string, status: AlertStatus) => Promise<void>;
  resetDemoWorkspace: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AVATAR_MAP: Record<UserRole, string> = {
  TPO_ADMIN: '/src/assets/images/avatar_tpo_admin_1798462785863.jpg',
  INSTRUCTOR: '/src/assets/images/avatar_instructor_1798462785679.jpg',
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authView, setAuthView] = useState<'login' | 'forgot' | 'reset' | null>(null);
  const [state, setState] = useState<PlatformState>(() => createInitialState());
  const [loading, setLoading] = useState(true);
  const [selectedInstitutionId, setSelectedInstitutionId] = useState('inst-1');
  const [selectedAcademicYear, setSelectedAcademicYear] = useState('2025-26');
  const [activeRoute, setActiveRoute] = useState<NavRoute>('overview');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [selectedInterventionId, setSelectedInterventionId] = useState<string | null>(null);
  const [tourOpen, setTourOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((type: ToastState['type'], message: string) => {
    const id = Date.now();
    setToast({ id, type, message });
    window.setTimeout(() => {
      setToast((curr) => (curr && curr.id === id ? null : curr));
    }, 4000);
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  // Bootstrap an authenticated workspace session automatically so the TPO Overview opens immediately.
  useEffect(() => {
    let active = true;
    async function bootstrap() {
      try {
        const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/demo-session', {
          method: 'POST',
          body: JSON.stringify({ role: 'TPO_ADMIN' }),
        });
        setAuthToken(res.token);
        const serverState = await apiRequest<PlatformState>('/api/state');
        if (!active) return;
        setUser(res.user);
        setState(serverState);
      } catch {
        // Fallback smoothly to initial seeded state if backend is restarting
        if (!active) return;
        setUser({
          id: 'usr-admin-1',
          name: 'Dr. Vikram Sethi',
          email: 'admin@vanguard.edu',
          role: 'TPO_ADMIN',
          title: 'Director, Training & Placement',
          institutionId: 'inst-1',
        });
      } finally {
        if (active) setLoading(false);
      }
    }
    bootstrap();
    return () => {
      active = false;
    };
  }, []);

  const signInWithDemo = useCallback(
    async (role: UserRole) => {
      setLoading(true);
      try {
        const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/demo-session', {
          method: 'POST',
          body: JSON.stringify({ role }),
        });
        setAuthToken(res.token);
        const serverState = await apiRequest<PlatformState>('/api/state');
        setUser(res.user);
        setState(serverState);
        setAuthView(null);
        setActiveRoute('overview');
        showToast('success', `Signed in as ${res.user.name} (${role === 'TPO_ADMIN' ? 'TPO / Admin' : 'Instructor'})`);
      } catch (err) {
        showToast('error', err instanceof Error ? err.message : 'Unable to start session');
      } finally {
        setLoading(false);
      }
    },
    [showToast]
  );

  const signInWithCredentials = useCallback(
    async (email: string, password: string) => {
      const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setAuthToken(res.token);
      const serverState = await apiRequest<PlatformState>('/api/state');
      setUser(res.user);
      setState(serverState);
      setAuthView(null);
      setActiveRoute('overview');
      showToast('success', `Welcome back, ${res.user.name}`);
    },
    [showToast]
  );

  const registerAccount = useCallback(
    async (name: string, email: string, password: string, role: UserRole) => {
      const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password, role }),
      });
      setAuthToken(res.token);
      const serverState = await apiRequest<PlatformState>('/api/state');
      setUser(res.user);
      setState(serverState);
      setAuthView(null);
      setActiveRoute('overview');
      showToast('success', 'Account created and signed in');
    },
    [showToast]
  );

  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    setAuthView('login');
  }, []);

  const navigate = useCallback(
    (route: NavRoute, params?: { studentId?: string; interventionId?: string }) => {
      if (params?.studentId) setSelectedStudentId(params.studentId);
      if (params?.interventionId) setSelectedInterventionId(params.interventionId);
      setActiveRoute(route);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const derivedStudents = useMemo(
    () => deriveAllStudents(state.students, state.config),
    [state.students, state.config]
  );

  const filteredStudents = useMemo(
    () =>
      derivedStudents.filter(
        (s) => s.institutionId === selectedInstitutionId && s.academicYear === selectedAcademicYear
      ),
    [derivedStudents, selectedInstitutionId, selectedAcademicYear]
  );

  const updateConfig = useCallback(
    async (next: Partial<PlatformConfig>) => {
      try {
        const res = await apiRequest<{ config: PlatformConfig; activities: PlatformState['activities'] }>(
          '/api/config',
          { method: 'PUT', body: JSON.stringify(next) }
        );
        setState((prev) => ({ ...prev, config: res.config, activities: res.activities }));
        showToast('success', 'Scoring configuration updated across all analytics');
      } catch (err) {
        showToast('error', err instanceof Error ? err.message : 'Unable to save configuration');
      }
    },
    [showToast]
  );

  const addInstitution = useCallback(
    async (payload: { name: string; code: string; city: string; state: string; deanName: string }) => {
      const created = await apiRequest<PlatformState['institutions'][number]>('/api/institutions', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setState((prev) => ({ ...prev, institutions: [...prev.institutions, created] }));
      showToast('success', `Institution "${created.name}" created`);
    },
    [showToast]
  );

  const addDepartment = useCallback(
    async (payload: { institutionId: string; code: string; name: string; hodName: string }) => {
      const created = await apiRequest<PlatformState['departments'][number]>('/api/departments', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setState((prev) => ({ ...prev, departments: [...prev.departments, created] }));
      showToast('success', `Department "${created.code}" added`);
    },
    [showToast]
  );

  const addBatch = useCallback(
    async (payload: {
      institutionId: string;
      departmentId: string;
      name: string;
      graduationYear: number;
      academicYear: string;
    }) => {
      const created = await apiRequest<PlatformState['batches'][number]>('/api/batches', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setState((prev) => ({ ...prev, batches: [...prev.batches, created] }));
      showToast('success', `Batch "${created.name}" created`);
    },
    [showToast]
  );

  const addCohort = useCallback(
    async (payload: {
      institutionId: string;
      departmentId: string;
      batchId: string;
      name: string;
      section: string;
      coordinator: string;
      capacity: number;
    }) => {
      const created = await apiRequest<PlatformState['cohorts'][number]>('/api/cohorts', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setState((prev) => ({ ...prev, cohorts: [...prev.cohorts, created] }));
      showToast('success', `Cohort "${created.name}" created`);
    },
    [showToast]
  );

  const importAssessmentCsv = useCallback(
    async (payload: { fileName: string; assessmentName: string; rows: Record<string, unknown>[] }) => {
      const nextState = await apiRequest<PlatformState>('/api/assessments/import', {
        method: 'POST',
        body: JSON.stringify({
          ...payload,
          institutionId: selectedInstitutionId,
          academicYear: selectedAcademicYear,
        }),
      });
      setState(nextState);
      showToast('success', `Assessment "${payload.assessmentName}" imported successfully`);
    },
    [selectedInstitutionId, selectedAcademicYear, showToast]
  );

  const createIntervention = useCallback(
    async (payload: {
      title: string;
      targetSkill: Intervention['targetSkill'];
      instructorName: string;
      instructorEmail: string;
      startDate: string;
      endDate: string;
      cohortIds: string[];
      studentIds: string[];
      objectives: string[];
    }) => {
      const nextState = await apiRequest<PlatformState>('/api/interventions', {
        method: 'POST',
        body: JSON.stringify({
          ...payload,
          institutionId: selectedInstitutionId,
          academicYear: selectedAcademicYear,
        }),
      });
      setState(nextState);
      showToast('success', `Intervention "${payload.title}" created`);
    },
    [selectedInstitutionId, selectedAcademicYear, showToast]
  );

  const updateIntervention = useCallback(
    async (
      id: string,
      payload: {
        status?: Intervention['status'];
        participantUpdates?: {
          studentId: string;
          completionPct?: number;
          attendancePct?: number;
          afterScore?: number | null;
        }[];
      }
    ) => {
      const nextState = await apiRequest<PlatformState>(`/api/interventions/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setState(nextState);
      showToast('success', 'Intervention updated');
    },
    [showToast]
  );

  const updateAlertStatus = useCallback(
    async (id: string, status: AlertStatus) => {
      const nextState = await apiRequest<PlatformState>(`/api/alerts/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setState(nextState);
      showToast('success', `Alert marked as ${status}`);
    },
    [showToast]
  );

  const resetDemoWorkspace = useCallback(async () => {
    try {
      const nextState = await apiRequest<PlatformState>('/api/state/reset', { method: 'POST' });
      setState(nextState);
      showToast('info', 'Workspace restored to default seed data');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to reset workspace');
    }
  }, [showToast]);

  const value: AppContextValue = {
    user,
    authView,
    setAuthView,
    signInWithDemo,
    signInWithCredentials,
    registerAccount,
    logout,
    loading,
    state,
    derivedStudents,
    filteredStudents,
    selectedInstitutionId,
    setSelectedInstitutionId,
    selectedAcademicYear,
    setSelectedAcademicYear,
    activeRoute,
    navigate,
    selectedStudentId,
    selectedInterventionId,
    tourOpen,
    setTourOpen,
    toast,
    showToast,
    dismissToast,
    updateConfig,
    addInstitution,
    addDepartment,
    addBatch,
    addCohort,
    importAssessmentCsv,
    createIntervention,
    updateIntervention,
    updateAlertStatus,
    resetDemoWorkspace,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
