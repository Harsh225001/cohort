import { useMemo, useState } from 'react';
import { Bell, Check, SlidersHorizontal, Save } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { Button, Card, EmptyState, Input, SectionHeader, SegmentedTabs, Select } from '../components/ui.tsx';
import type { AlertSeverity, AlertStatus } from '../lib/types.ts';
import { formatDateShort } from '../lib/utils.ts';

export function AlertsPage() {
  const { user, state, selectedInstitutionId, updateAlertStatus, updateConfig, navigate } = useApp();
  const isAdmin = user?.role === 'TPO_ADMIN';

  const [statusTab, setStatusTab] = useState<'ALL' | AlertStatus>('ALL');
  const [severityFilter, setSeverityFilter] = useState<'ALL' | AlertSeverity>('ALL');

  const [lowReadiness, setLowReadiness] = useState(state.config.alertRules.lowReadinessThreshold);
  const [scoreDrop, setScoreDrop] = useState(state.config.alertRules.scoreDropThreshold);
  const [skillFloor, setSkillFloor] = useState(state.config.alertRules.cohortSkillFloor);
  const [savingRules, setSavingRules] = useState(false);

  const alerts = useMemo(
    () =>
      state.alerts
        .filter((a) => a.institutionId === selectedInstitutionId)
        .filter((a) => (statusTab === 'ALL' ? true : a.status === statusTab))
        .filter((a) => (severityFilter === 'ALL' ? true : a.severity === severityFilter)),
    [state.alerts, selectedInstitutionId, statusTab, severityFilter]
  );

  const openCount = state.alerts.filter((a) => a.institutionId === selectedInstitutionId && a.status === 'Open').length;

  const handleSaveRules = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingRules(true);
    try {
      await updateConfig({
        alertRules: {
          lowReadinessThreshold: Number(lowReadiness),
          scoreDropThreshold: Number(scoreDrop),
          cohortSkillFloor: Number(skillFloor),
        },
      });
    } finally {
      setSavingRules(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Alerts & Notifications"
        subtitle="Prioritized early-warning triggers generated from readiness scores, assessment trends, and cohort floors."
        actions={
          <Button variant="outline" size="sm" onClick={() => navigate('interventions')}>
            Assign Intervention
          </Button>
        }
      />

      {/* Configurable Alert Threshold Rules */}
      <Card>
        <form onSubmit={handleSaveRules} className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
              <h2 className="text-sm font-semibold text-[#0F172A]">Configurable Alert Rules</h2>
            </div>
            {isAdmin && (
              <Button type="submit" variant="secondary" size="sm" disabled={savingRules}>
                <Save className="w-3.5 h-3.5" />
                {savingRules ? 'Saving...' : 'Save Rules'}
              </Button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-slate-600 mb-1">Low readiness alert threshold (%)</label>
              <Input
                type="number"
                min={25}
                max={80}
                disabled={!isAdmin}
                value={lowReadiness}
                onChange={(e) => setLowReadiness(Number(e.target.value))}
                className="font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">Declining score delta trigger (pts)</label>
              <Input
                type="number"
                min={2}
                max={30}
                disabled={!isAdmin}
                value={scoreDrop}
                onChange={(e) => setScoreDrop(Number(e.target.value))}
                className="font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">Cohort skill floor alert (%)</label>
              <Input
                type="number"
                min={30}
                max={85}
                disabled={!isAdmin}
                value={skillFloor}
                onChange={(e) => setSkillFloor(Number(e.target.value))}
                className="font-mono tabular-nums"
              />
            </div>
          </div>
        </form>
      </Card>

      {/* Alerts List Table */}
      <Card className="p-0 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <SegmentedTabs
            value={statusTab}
            onChange={setStatusTab}
            tabs={[
              { value: 'ALL', label: 'All Alerts' },
              { value: 'Open', label: 'Open', count: openCount },
              { value: 'Acknowledged', label: 'Acknowledged' },
              { value: 'Resolved', label: 'Resolved' },
            ]}
          />
          <Select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value as 'ALL' | AlertSeverity)}
            aria-label="Filter by severity"
            className="text-xs py-1.5"
          >
            <option value="ALL">All Severities</option>
            <option value="Critical">Critical</option>
            <option value="Warning">Warning</option>
            <option value="Positive">Positive</option>
          </Select>
        </div>

        {alerts.length === 0 ? (
          <EmptyState
            icon={<Bell className="w-5 h-5" />}
            title="No alerts match these filters"
            description="Adjust severity or resolution status tabs to review past notifications."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200 text-left text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4">Student / Cohort</th>
                  <th className="py-3 px-4">Reason & Recommended Action</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {alerts.map((al) => {
                  const sevClass =
                    al.severity === 'Critical'
                      ? 'text-red-700'
                      : al.severity === 'Warning'
                        ? 'text-amber-700'
                        : 'text-emerald-700';
                  return (
                    <tr key={al.id} className="hover:bg-slate-50/70 align-top">
                      <td className={`py-3.5 px-4 text-xs font-semibold whitespace-nowrap ${sevClass}`}>
                        {al.severity}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <p className="font-medium text-[#0F172A]">{al.entityName}</p>
                        <p className="text-[11px] text-slate-500">
                          {al.entityType} · {al.departmentCode}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 max-w-md">
                        <p className="text-xs text-[#0F172A] font-medium">{al.reason}</p>
                        <p className="text-xs text-slate-500 mt-1">Recommended: {al.recommendedAction}</p>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-500 whitespace-nowrap">
                        {formatDateShort(al.generatedAt)}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-slate-700 whitespace-nowrap">
                        {al.status}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {al.status === 'Open' && (
                            <button
                              type="button"
                              onClick={() => updateAlertStatus(al.id, 'Acknowledged')}
                              className="text-xs font-medium text-slate-600 hover:text-[#0F172A] cursor-pointer"
                            >
                              Acknowledge
                            </button>
                          )}
                          {al.status !== 'Resolved' && (
                            <button
                              type="button"
                              onClick={() => updateAlertStatus(al.id, 'Resolved')}
                              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" /> Resolve
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
