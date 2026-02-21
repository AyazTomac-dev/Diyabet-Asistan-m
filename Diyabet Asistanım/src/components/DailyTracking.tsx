import React, { useState, useEffect } from 'react';
import {
  getLatestGlucose,
  getRecentMeals,
  getTodayTotalInsulin,
  getRecentDoses,
  loadProfile,
} from '../utils/storage';
import { computeTotalIOB } from '../engine/insulinCalculator';
import type { GlucoseReading, MealEntry, InsulinDose, UserProfile } from '../types';

export const DailyTracking: React.FC = () => {
  const [latestGlucose, setLatestGlucose] = useState<GlucoseReading | null>(null);
  const [recentMeals, setRecentMeals] = useState<MealEntry[]>([]);
  const [todayInsulin, setTodayInsulin] = useState<number>(0);
  const [iob, setIOB] = useState<number>(0);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [lastDoseTime, setLastDoseTime] = useState<number | null>(null);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 60000); // Her dakika güncelle
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    const [glucose, meals, insulin, doses, userProfile] = await Promise.all([
      getLatestGlucose(),
      getRecentMeals(3),
      getTodayTotalInsulin(),
      getRecentDoses(24),
      loadProfile(),
    ]);

    setLatestGlucose(glucose);
    setRecentMeals(meals);
    setTodayInsulin(insulin);
    setProfile(userProfile);

    if (userProfile && doses.length > 0) {
      const now = Date.now();
      const totalIOB = computeTotalIOB(
        doses.map((d) => ({ timestamp: d.timestamp, dose: d.dose })),
        userProfile.DIA,
        now
      );
      setIOB(totalIOB);
      const lastDose = doses.sort((a, b) => b.timestamp - a.timestamp)[0];
      setLastDoseTime(lastDose.timestamp);
    }
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('tr-TR');
  };

  const convertGlucose = (value: number, unit: 'mg/dL' | 'mmol/L') => {
    if (unit === 'mmol/L') {
      return (value / 18).toFixed(1);
    }
    return value.toFixed(0);
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">Günlük Takip</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="p-4 border rounded-lg bg-blue-50">
          <p className="text-sm text-gray-600 mb-1">Son Glikoz Ölçümü</p>
          {latestGlucose ? (
            <>
              <p className="text-2xl font-bold">
                {convertGlucose(latestGlucose.value, latestGlucose.unit)}{' '}
                {latestGlucose.unit}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {formatDate(latestGlucose.timestamp)} {formatTime(latestGlucose.timestamp)}
              </p>
            </>
          ) : (
            <p className="text-gray-500">Henüz ölçüm yok</p>
          )}
        </div>

        <div className="p-4 border rounded-lg bg-green-50">
          <p className="text-sm text-gray-600 mb-1">Aktif İnsülin (IOB)</p>
          <p className="text-2xl font-bold">{iob.toFixed(2)} birim</p>
          {lastDoseTime && (
            <p className="text-xs text-gray-500 mt-1">
              Son doz: {formatTime(lastDoseTime)}
            </p>
          )}
        </div>

        <div className="p-4 border rounded-lg bg-purple-50">
          <p className="text-sm text-gray-600 mb-1">Bugünkü Toplam İnsülin</p>
          <p className="text-2xl font-bold">{todayInsulin.toFixed(1)} birim</p>
        </div>

        {profile && (
          <div className="p-4 border rounded-lg bg-yellow-50">
            <p className="text-sm text-gray-600 mb-1">Hedef Glikoz</p>
            <p className="text-2xl font-bold">
              {convertGlucose(profile.targetBG, profile.unit)} {profile.unit}
            </p>
          </div>
        )}
      </div>

      <div className="mt-6">
        <h3 className="text-xl font-semibold mb-4">Son 3 Öğün</h3>
        {recentMeals.length > 0 ? (
          <div className="space-y-2">
            {recentMeals.map((meal, idx) => (
              <div
                key={meal.timestamp}
                className="p-4 border rounded-lg flex justify-between items-center"
              >
                <div>
                  <p className="font-medium">{meal.carbs} g karbonhidrat</p>
                  <p className="text-sm text-gray-500">
                    {formatDate(meal.timestamp)} {formatTime(meal.timestamp)}
                  </p>
                </div>
                {meal.dose !== undefined && (
                  <div className="text-right">
                    <p className="font-semibold text-blue-600">{meal.dose.toFixed(1)} birim</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500">Henüz öğün girişi yok</p>
        )}
      </div>
    </div>
  );
};
