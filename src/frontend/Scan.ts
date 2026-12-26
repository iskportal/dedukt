import type { ScanWarning } from './ScanWarning.ts';

export interface Scan {
  code: string;
  regions: [number, number][];
  unclosed: number | null;
  warnings: ScanWarning[];
}
