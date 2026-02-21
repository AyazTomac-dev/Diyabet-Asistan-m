import React, { useState } from 'react';
import { addMealEntry } from '../utils/storage';
import type { MealEntry } from '../types';

interface MealInputProps {
  onSubmit: (carbs: number) => void;
}

export const MealInput: React.FC<MealInputProps> = ({ onSubmit }) => {
  const [carbs, setCarbs] = useState<string>('');
  const [error, setError] = useState<string>('');

  const handleSubmit = async () => {
    const carbsNum = parseFloat(carbs);
    if (isNaN(carbsNum) || carbsNum < 0) {
      setError('Geçerli bir karbonhidrat miktarı giriniz');
      return;
    }

    const meal: MealEntry = {
      timestamp: Date.now(),
      carbs: carbsNum,
    };

    try {
      await addMealEntry(meal);
      onSubmit(carbsNum);
      setCarbs('');
      setError('');
    } catch (err) {
      setError('Veri kaydedilemedi');
    }
  };

  return (
    <div className="p-6 max-w-md mx-auto">
      <h2 className="text-2xl font-bold mb-4">Öğün Girişi</h2>
      
      <div className="mb-4">
        <label className="block text-sm font-medium mb-2">
          Karbonhidrat Miktarı (gram)
        </label>
        <input
          type="number"
          placeholder="Karbonhidrat miktarı (g)"
          value={carbs}
          onChange={(e) => {
            setCarbs(e.target.value);
            setError('');
          }}
          className="w-full border rounded p-3 text-lg"
          min="0"
          step="1"
        />
      </div>

      {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

      <button
        onClick={handleSubmit}
        className="w-full px-4 py-3 bg-green-500 text-white rounded hover:bg-green-600 font-medium"
      >
        Kaydet
      </button>

      <p className="mt-4 text-xs text-gray-600">
        Not: İleride barkod tarama ve kamera ile porsiyon tahmini özellikleri eklenecektir.
      </p>
    </div>
  );
};
