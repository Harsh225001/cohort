import { AnimatePresence, motion } from 'framer-motion';
import { AppProvider, useApp } from './context/AppContext.tsx';
import { AppShell } from './components/AppShell.tsx';
import { DashboardSkeleton } from './components/ui.tsx';
import { AuthScreen } from './pages/AuthPages.tsx';
import { OverviewPage } from './pages/OverviewPage.tsx';
import { ReadinessPage } from './pages/ReadinessPage.tsx';
import { SkillAnalyticsPage } from './pages/SkillAnalyticsPage.tsx';
import { StudentsPage } from './pages/StudentsPage.tsx';
import { StudentProfilePage } from './pages/StudentProfilePage.tsx';
import {
  InstitutionManagementPage,
  DepartmentsPage,
  CohortsPage,
} from './pages/HierarchyPages.tsx';
import { AssessmentsPage } from './pages/AssessmentsPage.tsx';
import { InterventionsPage, InterventionDetailPage } from './pages/InterventionsPage.tsx';
import { AlertsPage } from './pages/AlertsPage.tsx';
import { ImpactReportsPage } from './pages/ImpactReportsPage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';

function WorkspaceRouter() {
  const { user, authView, loading, activeRoute } = useApp();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] p-6 sm:p-10 max-w-[1440px] mx-auto">
        <DashboardSkeleton />
      </div>
    );
  }

  if (!user || authView !== null) {
    return <AuthScreen />;
  }

  const renderPage = () => {
    switch (activeRoute) {
      case 'overview':
        return <OverviewPage />;
      case 'institutions':
        return <InstitutionManagementPage />;
      case 'departments':
        return <DepartmentsPage />;
      case 'cohorts':
        return <CohortsPage />;
      case 'students':
        return <StudentsPage />;
      case 'student-profile':
        return <StudentProfilePage />;
      case 'assessments':
        return <AssessmentsPage />;
      case 'skills':
        return <SkillAnalyticsPage />;
      case 'readiness':
        return <ReadinessPage />;
      case 'interventions':
        return <InterventionsPage />;
      case 'intervention-detail':
        return <InterventionDetailPage />;
      case 'alerts':
        return <AlertsPage />;
      case 'reports':
        return <ImpactReportsPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <OverviewPage />;
    }
  };

  return (
    <AppShell>
      <AnimatePresence mode="wait">
        <motion.div
          key={activeRoute}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        >
          {renderPage()}
        </motion.div>
      </AnimatePresence>
    </AppShell>
  );
}

export default function App() {
  return (
    <AppProvider>
      <WorkspaceRouter />
    </AppProvider>
  );
}
