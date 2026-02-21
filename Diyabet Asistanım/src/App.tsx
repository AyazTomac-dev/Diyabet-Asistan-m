import React, { useState, useEffect } from 'react';
import { ProfileSettings } from './components/ProfileSettings';
import { GlucoseInput } from './components/GlucoseInput';
import { MealInput } from './components/MealInput';
import { SuggestionScreen } from './components/SuggestionScreen';
import { DailyTracking } from './components/DailyTracking';
import {
  loadProfile,
  getLatestGlucose,
  getRecentDoses,
  addInsulinDose,
  initDB,
} from './utils/storage';
import {
  computeCarbBolus,
  computeCorrectionBolus,
  computeTotalIOB,
  applySafetyRules,
  computeSafeRange,
} from './engine/insulinCalculator';
import type { UserProfile, Suggestion, Trend } from './types';

type Page = 'home' | 'profile' | 'glucose' | 'meal' | 'suggestion' | 'tracking';

function App() {
  const [currentPage, setCurrentPage] = useState<Page>('home');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [currentGlucose, setCurrentGlucose] = useState<number | null>(null);
  const [currentCarbs, setCurrentCarbs] = useState<number | null>(null);
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const [trend, setTrend] = useState<Trend>('steady');

  useEffect(() => {
    initDB().then(() => {
      loadProfile().then((p) => {
        if (p) {
          setProfile(p);
        } else {
          setCurrentPage('profile');
        }
      });
      loadLatestGlucose();
    });
  }, []);

  const loadLatestGlucose = async () => {
    const glucose = await getLatestGlucose();
    if (glucose) {
      setCurrentGlucose(glucose.value);
    }
  };

  const handleProfileSaved = async () => {
    const p = await loadProfile();
    if (p) {
      setProfile(p);
      setCurrentPage('home');
    }
  };

  const handleGlucoseSubmitted = async (value: number) => {
    setCurrentGlucose(value);
    await loadLatestGlucose();
    if (currentCarbs !== null) {
      calculateSuggestion(value, currentCarbs);
    } else {
      setCurrentPage('meal');
    }
  };

  const handleMealSubmitted = async (carbs: number) => {
    setCurrentCarbs(carbs);
    if (currentGlucose !== null) {
      calculateSuggestion(currentGlucose, carbs);
    } else {
      setCurrentPage('glucose');
    }
  };

  const calculateSuggestion = async (
    glucose: number,
    carbs: number
  ) => {
    if (!profile) {
      alert('Lütfen önce profil ayarlarınızı tamamlayın.');
      setCurrentPage('profile');
      return;
    }

    // Veri güncelliği kontrolü
    const latestGlucose = await getLatestGlucose();
    if (latestGlucose) {
      const minutesAgo = (Date.now() - latestGlucose.timestamp) / 60000;
      if (minutesAgo > 15) {
        alert('Son ölçüm 15 dakikadan eski. Lütfen güncel bir glikoz değeri giriniz.');
        setCurrentPage('glucose');
        return;
      }
    }

    // Hipoglisemi kontrolü
    if (glucose < 80) {
      alert('Kan şekeri düşük (hipoglisemi riski). Doz önerisi yapılamadı.');
      return;
    }

    // IOB hesaplama (her hesapta yeniden hesaplanır, deterministik için now parametresi geçilir)
    const now = Date.now();
    const recentDoses = await getRecentDoses(profile.DIA * 2);
    const iob = computeTotalIOB(
      recentDoses.map((d) => ({ timestamp: d.timestamp, dose: d.dose })),
      profile.DIA,
      now
    );

    // Bolus hesaplamaları
    const carbBolus = computeCarbBolus(carbs, profile.ICR);
    const correctionBolus = computeCorrectionBolus(
      glucose,
      profile.targetBG,
      profile.ISF
    );
    const totalBolus = carbBolus + correctionBolus;

    // Güvenlik kuralları
    const safetyResult = applySafetyRules({
      bolus: totalBolus,
      IOB: iob,
      trend,
      maxDose: profile.maxDose,
      currentBG: glucose,
      targetBG: profile.targetBG,
    });

    // Güvenli aralık
    const safeRange = computeSafeRange(safetyResult.adjusted);

    const newSuggestion: Suggestion = {
      safeMin: safeRange.min,
      safeMax: safeRange.max,
      recommended: safetyResult.adjusted,
      risk: safetyResult.risk,
      reason: safetyResult.reason,
    };

    setSuggestion(newSuggestion);
    setCurrentPage('suggestion');
  };

  const handleDecision = async (choice: 'confirm' | 'lower' | 'higher') => {
    if (!suggestion || !profile) return;

    let finalDose = suggestion.recommended;

    if (choice === 'lower') {
      finalDose = Math.max(suggestion.recommended * 0.9, suggestion.safeMin);
    } else if (choice === 'higher') {
      finalDose = Math.min(suggestion.recommended * 1.1, suggestion.safeMax);
    }

    // Dozu kaydet
    await addInsulinDose({
      timestamp: Date.now(),
      dose: finalDose,
      type: currentCarbs ? 'combined' : 'correction',
      carbs: currentCarbs || undefined,
      glucoseBefore: currentGlucose || undefined,
    });

    alert(`Doz kaydedildi: ${finalDose.toFixed(1)} birim`);
    
    // Reset
    setCurrentGlucose(null);
    setCurrentCarbs(null);
    setSuggestion(null);
    setCurrentPage('home');
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'profile':
        return <ProfileSettings onProfileSaved={handleProfileSaved} />;
      case 'glucose':
        return (
          <GlucoseInput
            onSubmit={handleGlucoseSubmitted}
            currentUnit={profile?.unit || 'mg/dL'}
          />
        );
      case 'meal':
        return <MealInput onSubmit={handleMealSubmitted} />;
      case 'suggestion':
        return suggestion ? (
          <SuggestionScreen suggestion={suggestion} onDecision={handleDecision} />
        ) : null;
      case 'tracking':
        return <DailyTracking />;
      default:
        return (
          <div className="p-6 max-w-2xl mx-auto">
            <h1 className="text-3xl font-bold mb-6">GlucoPilot</h1>
            <p className="text-gray-600 mb-8">
              Tip 1 diyabet karar destek yardımcısı
            </p>

            {!profile && (
              <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded">
                <p className="text-yellow-800">
                  Lütfen önce profil ayarlarınızı tamamlayın.
                </p>
              </div>
            )}

            <div className="space-y-4">
              <button
                onClick={() => setCurrentPage('glucose')}
                className="w-full px-6 py-4 bg-blue-500 text-white rounded-lg hover:bg-blue-600 font-medium text-lg"
              >
                Glikoz Değeri Gir
              </button>
              <button
                onClick={() => setCurrentPage('meal')}
                className="w-full px-6 py-4 bg-green-500 text-white rounded-lg hover:bg-green-600 font-medium text-lg"
              >
                Öğün Girişi
              </button>
              <button
                onClick={() => setCurrentPage('tracking')}
                className="w-full px-6 py-4 bg-purple-500 text-white rounded-lg hover:bg-purple-600 font-medium text-lg"
              >
                Günlük Takip
              </button>
              <button
                onClick={() => setCurrentPage('profile')}
                className="w-full px-6 py-4 bg-gray-500 text-white rounded-lg hover:bg-gray-600 font-medium text-lg"
              >
                Profil Ayarları
              </button>
            </div>

            {currentGlucose !== null && (
              <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded">
                <p className="text-sm text-blue-800">
                  Son glikoz: {currentGlucose.toFixed(0)} mg/dL
                </p>
              </div>
            )}
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-3 flex justify-between items-center">
          <h1 className="text-xl font-bold text-blue-600">GlucoPilot</h1>
          <button
            onClick={() => setCurrentPage('home')}
            className="text-gray-600 hover:text-gray-900"
          >
            Ana Sayfa
          </button>
        </div>
      </nav>
      <main className="py-6">{renderPage()}</main>
    </div>
  );
}

export default App;
