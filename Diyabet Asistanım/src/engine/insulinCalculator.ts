/**
 * İnsülin hesaplama motoru
 * GlucoPilot PWA için temel hesaplama fonksiyonları
 */

/** Karbonhidrat bolusunu hesaplar (karbonhidrat grammı ÷ ICR). */
export function computeCarbBolus(carbs: number, ICR: number): number {
  return Math.max(carbs / ICR, 0);
}

/** Düzeltme bolusunu hesaplar: (şu ankiBG - hedefBG) ÷ ISF. */
export function computeCorrectionBolus(
  currentBG: number,
  targetBG: number,
  ISF: number
): number {
  if (currentBG <= targetBG) return 0;
  return (currentBG - targetBG) / ISF;
}

/** Son enjeksiyondan kalan aktif insülini (IOB) basit bir modelle hesaplar. */
export function computeIOB(
  lastDoseTime: number,
  dose: number,
  DIA: number,
  now: number = Date.now()
): number {
  const elapsedMin = (now - lastDoseTime) / 60000;
  const activeDuration = DIA * 60;
  if (elapsedMin >= activeDuration) return 0;
  // Basit doğrusal model: geriye kalan insülin oranı = (kalan süre / toplam süre)
  const remainingInsulin = dose * (1 - elapsedMin / activeDuration);
  return Math.max(remainingInsulin, 0);
}

/** Tüm geçmiş dozlardan toplam aktif insülini hesaplar */
export function computeTotalIOB(
  doses: Array<{ timestamp: number; dose: number }>,
  DIA: number,
  now: number = Date.now()
): number {
  return doses.reduce((total, dose) => {
    return total + computeIOB(dose.timestamp, dose.dose, DIA, now);
  }, 0);
}

export type Trend = 'up' | 'down' | 'steady';

export interface SafetyRulesParams {
  bolus: number;
  IOB: number;
  trend: Trend;
  maxDose: number;
  currentBG: number;
  targetBG: number;
}

/** Güvenlik kurallarını uygulayarak önerilen dozu getirir. */
export function applySafetyRules(params: SafetyRulesParams): {
  adjusted: number;
  risk: 'Düşük' | 'Orta' | 'Yüksek';
  reason: string;
} {
  const { bolus, IOB, trend, maxDose, currentBG, targetBG } = params;
  let adjusted = bolus;
  let risk: 'Düşük' | 'Orta' | 'Yüksek' = 'Düşük';
  const reasons: string[] = [];

  // Hipoglisemi kontrolü
  if (currentBG < 80) {
    return {
      adjusted: 0,
      risk: 'Yüksek',
      reason: 'Kan şekeri düşük (hipoglisemi riski), doz önerilmez.',
    };
  }

  // IOB yüksekse azalt
  if (IOB > 2) {
    adjusted *= 0.9; // %10 azaltma
    reasons.push('Aktif insülin yüksek olduğu için doz %10 azaltıldı.');
    risk = 'Orta';
  }

  // Trend okuna göre +/- %5 ek ayar
  if (trend === 'up') {
    adjusted *= 1.05;
    reasons.push('Trend artışta olduğu için doz %5 artırıldı.');
  } else if (trend === 'down') {
    adjusted *= 0.95;
    reasons.push('Trend düşüşte olduğu için doz %5 azaltıldı.');
  }

  // Maksimum doz sınırı (clamp) - her zaman uygulanır
  const originalAdjusted = adjusted;
  adjusted = Math.min(adjusted, maxDose);
  if (originalAdjusted > maxDose) {
    reasons.push(`Maksimum doz sınırı (${maxDose}u) uygulandı.`);
    risk = 'Orta';
  }

  // Yüksek glikoz kontrolü
  if (currentBG > 250) {
    risk = 'Yüksek';
    reasons.push('Yüksek glikoz seviyesi tespit edildi.');
  }

  adjusted = Math.max(adjusted, 0);

  return {
    adjusted,
    risk,
    reason: reasons.length > 0 ? reasons.join(' ') : 'Normal hesaplama.',
  };
}

/** Güvenli aralığı hesaplar (±%5) */
export function computeSafeRange(dose: number): { min: number; max: number } {
  return {
    min: Math.max(dose * 0.95, 0),
    max: dose * 1.05,
  };
}
