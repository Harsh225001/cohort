import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { ReadinessCategory } from './types.ts';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPct(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

export function formatDateShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateCompact(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function getCategoryStyles(category: ReadinessCategory): {
  text: string;
  bg: string;
  bar: string;
  chart: string;
  dot: string;
} {
  switch (category) {
    case 'Placement Ready':
      return {
        text: 'text-emerald-700',
        bg: 'bg-emerald-50',
        bar: 'bg-emerald-600',
        chart: '#16A34A',
        dot: 'bg-emerald-600',
      };
    case 'Almost Ready':
      return {
        text: 'text-indigo-700',
        bg: 'bg-indigo-50',
        bar: 'bg-indigo-600',
        chart: '#4F46E5',
        dot: 'bg-indigo-600',
      };
    case 'Needs Improvement':
      return {
        text: 'text-amber-700',
        bg: 'bg-amber-50',
        bar: 'bg-amber-500',
        chart: '#D97706',
        dot: 'bg-amber-500',
      };
    case 'At Risk':
      return {
        text: 'text-red-700',
        bg: 'bg-red-50',
        bar: 'bg-red-600',
        chart: '#DC2626',
        dot: 'bg-red-600',
      };
  }
}

export function getHeatmapCellStyle(score: number): {
  bg: string;
  text: string;
  label: string;
} {
  if (score >= 85) {
    return { bg: 'bg-emerald-100/90 hover:bg-emerald-200/80', text: 'text-emerald-900', label: 'Strong' };
  }
  if (score >= 70) {
    return { bg: 'bg-amber-100/90 hover:bg-amber-200/80', text: 'text-amber-900', label: 'Developing' };
  }
  if (score >= 50) {
    return { bg: 'bg-orange-100/95 hover:bg-orange-200/80', text: 'text-orange-900', label: 'Gap' };
  }
  return { bg: 'bg-red-100/95 hover:bg-red-200/80', text: 'text-red-900', label: 'Critical' };
}

export function downloadCSV(filename: string, headers: string[], rows: (string | number | null | undefined)[][]) {
  const escapeCell = (val: string | number | null | undefined): string => {
    const str = val === null || val === undefined ? '' : String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
