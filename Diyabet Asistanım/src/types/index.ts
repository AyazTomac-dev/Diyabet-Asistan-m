/**
 * GlucoPilot PWA için tip tanımlamaları
 */

export interface UserProfile {
  ICR: number; // İnsülin/Karbonhidrat Oranı
  ISF: number; // Duyarlılık Faktörü
  targetBG: number; // Hedef Glikoz
  DIA: number; // İnsülin Etki Süresi (saat)
  maxDose: number; // Maksimum Tek Doz
  unit: 'mg/dL' | 'mmol/L'; // Glikoz Birimi
}

export interface GlucoseReading {
  timestamp: number;
  value: number; // mg/dL cinsinden (içsel olarak)
  unit: 'mg/dL' | 'mmol/L';
}

export interface MealEntry {
  timestamp: number;
  carbs: number; // gram
  dose?: number; // uygulanan doz
}

export interface InsulinDose {
  timestamp: number;
  dose: number;
  type: 'meal' | 'correction' | 'combined';
  carbs?: number;
  glucoseBefore?: number;
}

export interface Suggestion {
  safeMin: number;
  safeMax: number;
  recommended: number;
  risk: 'Düşük' | 'Orta' | 'Yüksek';
  reason: string;
}

export type Trend = 'up' | 'down' | 'steady';
