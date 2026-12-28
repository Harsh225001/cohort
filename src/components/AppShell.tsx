import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Building2,
  GitBranch,
  Layers,
  Users,
  FileSpreadsheet,
  Grid3X3,
  Target,
  ClipboardCheck,
  Bell,
  BarChart3,
  Settings,
  Search,
  LogOut,
  Menu,
  X,
  ChevronDown,
  UserCheck,
  Compass,
} from 'lucide-react';
import { CohortIQLogo } from './Logo.tsx';
import { Avatar, ToastBanner } from './ui.tsx';
import { ProjectTour } from './ProjectTour.tsx';
import { AVATAR_MAP, useApp } from '../context/AppContext.tsx';
import type { NavRoute } from '../lib/types.ts';
import { cn, formatDateCompact } from '../lib/utils.ts';

interface NavItem {
  id: NavRoute;
  label: string;
  icon: React.FC<{ className?: string }>;
  accent: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, accent: 'text-indigo-300' },
  { id: 'institutions', label: 'Institution Management', icon: Building2, accent: 'text-sky-300' },
  { id: 'departments', label: 'Departments', icon: GitBranch, accent: 'text-blue-300' },
  { id: 'cohorts', label: 'Batches & Cohorts', icon: Layers, accent: 'text-cyan-300' },
  { id: 'students', label: 'Students', icon: Users, accent: 'text-teal-300' },
  { id: 'assessments', label: 'Assessments', icon: FileSpreadsheet, accent: 'text-emerald-300' },
  { id: 'skills', label: 'Skill Analytics', icon: Grid3X3, accent: 'text-amber-300' },
  { id: 'readiness', label: 'Readiness Intelligence', icon: Target, accent: 'text-violet-300' },
  { id: 'interventions', label: 'Interventions', icon: ClipboardCheck, accent: 'text-fuchsia-300' },
  { id: 'alerts', label: 'Alerts & Notifications', icon: Bell, accent: 'text-rose-300' },
  { id: 'reports', label: 'Impact Reports', icon: BarChart3, accent: 'text-emerald-300' },
  { id: 'settings', label: 'Settings', icon: Settings, accent: 'text-slate-300' },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    user,
    logout,
    signInWithDemo,
    state,
    filteredStudents,
    selectedInstitutionId,
    setSelectedInstitutionId,
    selectedAcademicYear,
    setSelectedAcademicYear,
    activeRoute,
    navigate,
    tourOpen,
    setTourOpen,
    toast,
    dismissToast,
  } = useApp();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchFocused(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const currentInstitution =
    state.institutions.find((i) => i.id === selectedInstitutionId) ?? state.institutions[0];

  const openAlerts = useMemo(
    () =>
      state.alerts.filter(
        (a) => a.institutionId === selectedInstitutionId && a.status === 'Open'
      ),
    [state.alerts, selectedInstitutionId]
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { students: [], cohorts: [], interventions: [] };
    return {
      students: filteredStudents
        .filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.id.toLowerCase().includes(q) ||
            s.departmentCode.toLowerCase().includes(q)
        )
        .slice(0, 5),
      cohorts: state.cohorts
        .filter(
          (c) =>
            c.institutionId === selectedInstitutionId &&
            c.name.toLowerCase().includes(q)
        )
        .slice(0, 3),
      interventions: state.interventions
        .filter(
          (i) =>
            i.institutionId === selectedInstitutionId &&
            i.title.toLowerCase().includes(q)
        )
        .slice(0, 3),
    };
  }, [searchQuery, filteredStudents, state.cohorts, state.interventions, selectedInstitutionId]);

  const hasSearchHits =
    searchResults.students.length > 0 ||
    searchResults.cohorts.length > 0 ||
    searchResults.interventions.length > 0;

  const isNavActive = (itemId: NavRoute) => {
    if (itemId === 'students' && activeRoute === 'student-profile') return true;
    if (itemId === 'interventions' && activeRoute === 'intervention-detail') return true;
    return activeRoute === itemId;
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col sidebar-dark text-white border-r border-slate-800/80">
      <div className="flex h-16 items-center justify-between px-5 border-b border-white/10 shrink-0">
        <button
          type="button"
          onClick={() => {
            navigate('overview');
            setMobileOpen(false);
          }}
          className="cursor-pointer"
        >
          <CohortIQLogo dark />
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-300 hover:bg-white/10 cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isNavActive(item.id);
          const count = item.id === 'alerts' ? openAlerts.length : undefined;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                navigate(item.id);
                setMobileOpen(false);
              }}
              className={cn(
                'w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-[13.5px] font-medium transition-all duration-150 cursor-pointer whitespace-nowrap',
                active
                  ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-md shadow-indigo-950/50'
                  : 'text-slate-300 hover:bg-white/8 hover:text-white'
              )}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className={cn('w-4 h-4 shrink-0', active ? 'text-white' : item.accent)} />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof count === 'number' && count > 0 && (
                <span className={cn('font-mono tabular-nums text-[11px] font-bold', active ? 'text-white' : 'text-rose-400')}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3.5 border-t border-white/10 shrink-0">
        <div className="flex items-center gap-3 px-2.5 py-2.5 rounded-xl bg-white/5 border border-white/10">
          <Avatar
            name={user?.name ?? 'Admin'}
            src={user ? AVATAR_MAP[user.role] : AVATAR_MAP.TPO_ADMIN}
            size="md"
          />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-white truncate">
              {user?.name ?? 'Dr. Vikram Sethi'}
            </p>
            <p className="text-[11.5px] text-indigo-200/80 truncate">
              {user?.role === 'INSTRUCTOR' ? 'Training Instructor' : 'TPO / Admin'}
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            title="Log out"
            aria-label="Log out"
            className="p-1.5 rounded-lg text-slate-300 hover:text-rose-300 hover:bg-rose-500/20 transition-colors cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex app-canvas text-[#0F172A]">
      {/* Desktop persistent dark navy sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen z-30">
        {renderSidebarContent()}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-1 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="relative w-full max-w-md" ref={searchRef}>
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                placeholder="Search students, cohorts, interventions..."
                className="w-full pl-9 pr-3 py-1.5 text-sm rounded-xl border border-slate-200 bg-slate-50/80 focus:bg-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15 transition-colors"
              />
              {searchFocused && searchQuery.trim() && (
                <div className="absolute left-0 right-0 mt-1.5 rounded-xl bg-white border border-slate-200 shadow-xl py-2 z-40 max-h-80 overflow-y-auto">
                  {!hasSearchHits ? (
                    <p className="px-4 py-3 text-xs text-slate-500">No matches for &ldquo;{searchQuery}&rdquo;</p>
                  ) : (
                    <>
                      {searchResults.students.length > 0 && (
                        <div className="px-2 pb-1">
                          <p className="px-2 py-1 text-[11px] font-semibold text-slate-400">Students</p>
                          {searchResults.students.map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => {
                                navigate('student-profile', { studentId: s.id });
                                setSearchFocused(false);
                                setSearchQuery('');
                              }}
                              className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-indigo-50/70 flex items-center justify-between gap-2 cursor-pointer"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-medium text-[#0F172A] truncate">{s.name}</p>
                                <p className="text-[11px] text-slate-500">
                                  {s.id} · {s.departmentCode} · Sec {s.section}
                                </p>
                              </div>
                              <span className="font-mono tabular-nums text-xs font-semibold text-indigo-700">
                                {s.readinessScore.toFixed(0)}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                      {searchResults.cohorts.length > 0 && (
                        <div className="px-2 py-1 border-t border-slate-100">
                          <p className="px-2 py-1 text-[11px] font-semibold text-slate-400">Cohorts</p>
                          {searchResults.cohorts.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => {
                                navigate('cohorts');
                                setSearchFocused(false);
                                setSearchQuery('');
                              }}
                              className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-indigo-50/70 text-xs font-medium text-[#0F172A] cursor-pointer"
                            >
                              {c.name}
                            </button>
                          ))}
                        </div>
                      )}
                      {searchResults.interventions.length > 0 && (
                        <div className="px-2 pt-1 border-t border-slate-100">
                          <p className="px-2 py-1 text-[11px] font-semibold text-slate-400">Interventions</p>
                          {searchResults.interventions.map((i) => (
                            <button
                              key={i.id}
                              type="button"
                              onClick={() => {
                                navigate('intervention-detail', { interventionId: i.id });
                                setSearchFocused(false);
                                setSearchQuery('');
                              }}
                              className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-indigo-50/70 text-xs font-medium text-[#0F172A] cursor-pointer"
                            >
                              {i.title}
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTourOpen(!tourOpen)}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 border',
                tourOpen
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                  : 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100'
              )}
            >
              <Compass className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Project Tour</span>
            </button>

            <select
              aria-label="Select institution"
              value={selectedInstitutionId}
              onChange={(e) => {
                const nextId = e.target.value;
                setSelectedInstitutionId(nextId);
                const nextInst = state.institutions.find((i) => i.id === nextId);
                if (nextInst && !nextInst.academicYears.includes(selectedAcademicYear)) {
                  setSelectedAcademicYear(nextInst.academicYears[0] ?? '2025-26');
                }
              }}
              className="hidden xl:block rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A] focus:border-indigo-500 focus:outline-none max-w-[205px] truncate cursor-pointer"
            >
              {state.institutions.map((inst) => (
                <option key={inst.id} value={inst.id}>
                  {inst.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Select academic year"
              value={selectedAcademicYear}
              onChange={(e) => setSelectedAcademicYear(e.target.value)}
              className="hidden md:block rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium font-mono tabular-nums text-[#0F172A] focus:border-indigo-500 focus:outline-none cursor-pointer"
            >
              {(currentInstitution?.academicYears ?? ['2025-26', '2024-25']).map((yr) => (
                <option key={yr} value={yr}>
                  AY {yr}
                </option>
              ))}
            </select>

            {/* Notifications button */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
                className="relative p-2 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-[#0F172A] transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {openAlerts.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500" />
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-1.5 w-80 rounded-xl bg-white border border-slate-200 shadow-xl py-2 z-40">
                  <div className="flex items-center justify-between px-4 py-2 border-b border-slate-100">
                    <span className="text-xs font-semibold text-[#0F172A]">Open Alerts ({openAlerts.length})</span>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('alerts');
                      }}
                      className="text-xs font-medium text-indigo-600 hover:text-indigo-800 cursor-pointer"
                    >
                      View all
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {openAlerts.length === 0 ? (
                      <p className="px-4 py-5 text-xs text-slate-500 text-center">No open alerts right now.</p>
                    ) : (
                      openAlerts.slice(0, 5).map((al) => (
                        <button
                          key={al.id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            navigate('alerts');
                          }}
                          className="w-full text-left px-4 py-2.5 hover:bg-slate-50 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span
                              className={cn(
                                'font-semibold',
                                al.severity === 'Critical' ? 'text-rose-600' : 'text-amber-600'
                              )}
                            >
                              {al.severity}
                            </span>
                            <span className="text-slate-400 font-mono tabular-nums">
                              {formatDateCompact(al.generatedAt)}
                            </span>
                          </div>
                          <p className="text-xs font-medium text-[#0F172A] mt-0.5 truncate">{al.entityName}</p>
                          <p className="text-[11.5px] text-slate-500 line-clamp-2 mt-0.5">{al.reason}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((o) => !o)}
                className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label="Account menu"
              >
                <Avatar
                  name={user?.name ?? 'Admin'}
                  src={user ? AVATAR_MAP[user.role] : AVATAR_MAP.TPO_ADMIN}
                  size="sm"
                />
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-1.5 w-60 rounded-xl bg-white border border-slate-200 shadow-xl py-1.5 z-40">
                  <div className="px-4 py-2.5 border-b border-slate-100">
                    <p className="text-xs font-semibold text-[#0F172A] truncate">{user?.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                    <p className="text-[11px] text-indigo-600 font-semibold mt-1">
                      {user?.role === 'INSTRUCTOR' ? 'Training Instructor' : 'TPO / Admin'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      signInWithDemo(user?.role === 'TPO_ADMIN' ? 'INSTRUCTOR' : 'TPO_ADMIN');
                    }}
                    className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-indigo-50/60 flex items-center gap-2 cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5 text-indigo-500" />
                    <span>
                      Switch to {user?.role === 'TPO_ADMIN' ? 'Instructor View' : 'TPO / Admin View'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('settings');
                    }}
                    className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5 text-slate-400" />
                    <span>Workspace Settings</span>
                  </button>
                  <div className="border-t border-slate-100 mt-1 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        logout();
                      }}
                      className="w-full text-left px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>
      </div>

      <ProjectTour open={tourOpen} onClose={() => setTourOpen(false)} />
      <ToastBanner toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
