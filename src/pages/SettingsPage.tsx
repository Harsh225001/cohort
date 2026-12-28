import { useState } from 'react';
import { Save, RotateCcw, Shield } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { Button, Card, Input, SectionHeader } from '../components/ui.tsx';
import { ALL_SKILLS, SKILL_FULL_LABELS, type SkillWeights } from '../lib/types.ts';

export function SettingsPage() {
  const { user, state, updateConfig, resetDemoWorkspace } = useApp();
  const isAdmin = user?.role === 'TPO_ADMIN';

  const [readyMin, setReadyMin] = useState(state.config.thresholds.readyMin);
  const [almostReadyMin, setAlmostReadyMin] = useState(state.config.thresholds.almostReadyMin);
  const [needsImpMin, setNeedsImpMin] = useState(state.config.thresholds.needsImprovementMin);
  const [weights, setWeights] = useState<SkillWeights>({ ...state.config.weights });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateConfig({
        thresholds: { readyMin, almostReadyMin, needsImprovementMin: needsImpMin },
        weights,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Settings"
        subtitle="Configure institutional scoring bands, deterministic skill weights, and role-based access permissions."
      />

      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7 space-y-5">
          <div>
            <h2 className="text-[15px] font-semibold text-[#0F172A]">Readiness Category Thresholds</h2>
            <p className="text-xs text-slate-500 mt-0.5">Applies uniformly across all dashboards, alerts, and exports</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-emerald-700 mb-1">Placement Ready ≥</label>
              <Input
                type="number"
                disabled={!isAdmin}
                value={readyMin}
                onChange={(e) => setReadyMin(Number(e.target.value))}
                className="font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-indigo-700 mb-1">Almost Ready ≥</label>
              <Input
                type="number"
                disabled={!isAdmin}
                value={almostReadyMin}
                onChange={(e) => setAlmostReadyMin(Number(e.target.value))}
                className="font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-amber-700 mb-1">Needs Improvement ≥</label>
              <Input
                type="number"
                disabled={!isAdmin}
                value={needsImpMin}
                onChange={(e) => setNeedsImpMin(Number(e.target.value))}
                className="font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <h2 className="text-[15px] font-semibold text-[#0F172A]">Skill Weight Allocation</h2>
            <p className="text-xs text-slate-500 mt-0.5 mb-4">Normalized automatically when computing readiness</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ALL_SKILLS.map((k) => (
                <div key={k} className="flex items-center justify-between gap-3">
                  <label className="text-xs font-medium text-slate-700">{SKILL_FULL_LABELS[k]}</label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    disabled={!isAdmin}
                    value={weights[k]}
                    onChange={(e) => setWeights((prev) => ({ ...prev, [k]: Number(e.target.value) }))}
                    className="w-20 font-mono tabular-nums text-right py-1.5"
                  />
                </div>
              ))}
            </div>
          </div>

          {isAdmin && (
            <div className="pt-3 flex items-center justify-between gap-3 flex-wrap border-t border-slate-100">
              <Button type="button" variant="outline" size="sm" onClick={resetDemoWorkspace}>
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Seed Data
              </Button>
              <Button type="submit" variant="primary" size="sm" disabled={saving}>
                <Save className="w-3.5 h-3.5" />
                {saving ? 'Saving...' : 'Save Preferences'}
              </Button>
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5 space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-indigo-600" />
            <h2 className="text-[15px] font-semibold text-[#0F172A]">Role Access Matrix</h2>
          </div>
          <p className="text-xs text-slate-500">
            Currently signed in as <strong className="text-[#0F172A]">{user?.name}</strong> ({user?.role === 'INSTRUCTOR' ? 'Training Instructor' : 'TPO / Admin'}).
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-left text-slate-500 font-semibold">
                  <th className="py-2 pr-2">Capability</th>
                  <th className="py-2 px-2 text-center">TPO/Admin</th>
                  <th className="py-2 pl-2 text-center">Instructor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[
                  ['View Dashboards & Heatmaps', 'Yes', 'Yes'],
                  ['Import CSV Assessments', 'Yes', 'Yes'],
                  ['Manage Interventions', 'Yes', 'Yes'],
                  ['Edit Readiness Thresholds', 'Yes', 'View Only'],
                  ['Manage Institutions & Batches', 'Yes', 'View Only'],
                  ['Reset Workspace Data', 'Yes', 'No'],
                ].map(([cap, admin, inst]) => (
                  <tr key={cap}>
                    <td className="py-2.5 pr-2 text-slate-700 font-medium">{cap}</td>
                    <td className="py-2.5 px-2 text-center text-emerald-700 font-semibold">{admin}</td>
                    <td className="py-2.5 pl-2 text-center text-slate-600">{inst}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </form>
    </div>
  );
}
