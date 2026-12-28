import {
  ALL_SKILLS,
  type DerivedStudent,
  type PlatformConfig,
  type ReadinessCategory,
  type SkillKey,
  type SkillWeights,
  type Student,
} from './types.ts';

export function normalizeWeights(weights: SkillWeights): Record<SkillKey, number> {
  const total = ALL_SKILLS.reduce((sum, key) => sum + Math.max(0, weights[key]), 0);
  if (total <= 0) {
    return { dsa: 0.2, java: 0.2, sql: 0.2, aptitude: 0.2, communication: 0.2 };
  }
  return {
    dsa: Math.max(0, weights.dsa) / total,
    java: Math.max(0, weights.java) / total,
    sql: Math.max(0, weights.sql) / total,
    aptitude: Math.max(0, weights.aptitude) / total,
    communication: Math.max(0, weights.communication) / total,
  };
}

export function computeReadinessScore(
  skills: Record<SkillKey, number>,
  weights: SkillWeights
): number {
  const w = normalizeWeights(weights);
  const score =
    skills.dsa * w.dsa +
    skills.java * w.java +
    skills.sql * w.sql +
    skills.aptitude * w.aptitude +
    skills.communication * w.communication;
  return Math.round(score * 10) / 10;
}

export function computeAverageScore(skills: Record<SkillKey, number>): number {
  const sum = ALL_SKILLS.reduce((acc, k) => acc + skills[k], 0);
  return Math.round((sum / ALL_SKILLS.length) * 10) / 10;
}

export function classifyReadiness(
  score: number,
  thresholds: PlatformConfig['thresholds']
): ReadinessCategory {
  if (score >= thresholds.readyMin) return 'Placement Ready';
  if (score >= thresholds.almostReadyMin) return 'Almost Ready';
  if (score >= thresholds.needsImprovementMin) return 'Needs Improvement';
  return 'At Risk';
}

export function deriveStudent(student: Student, config: PlatformConfig): DerivedStudent {
  const averageScore = computeAverageScore(student.skills);
  const readinessScore = computeReadinessScore(student.skills, config.weights);
  const readinessDelta = Math.round((readinessScore - student.previousReadiness) * 10) / 10;
  const category = classifyReadiness(readinessScore, config.thresholds);

  const skillGaps = ALL_SKILLS.filter((k) => student.skills[k] < config.thresholds.almostReadyMin).sort(
    (a, b) => student.skills[a] - student.skills[b]
  );

  const weakestSkill = [...ALL_SKILLS].sort((a, b) => student.skills[a] - student.skills[b])[0];

  return {
    ...student,
    averageScore,
    readinessScore,
    readinessDelta,
    category,
    skillGaps,
    weakestSkill,
  };
}

export function deriveAllStudents(students: Student[], config: PlatformConfig): DerivedStudent[] {
  return students.map((s) => deriveStudent(s, config));
}

export function computeSkillContributions(
  skills: Record<SkillKey, number>,
  weights: SkillWeights
): { skill: SkillKey; score: number; weightPct: number; contribution: number }[] {
  const w = normalizeWeights(weights);
  return ALL_SKILLS.map((skill) => {
    const weightPct = Math.round(w[skill] * 100);
    const contribution = Math.round(skills[skill] * w[skill] * 10) / 10;
    return {
      skill,
      score: skills[skill],
      weightPct,
      contribution,
    };
  });
}
