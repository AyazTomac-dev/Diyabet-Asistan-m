import React, { useState } from 'react';
import { addGlucoseReading } from '../utils/storage';
import type { GlucoseReading } from '../types';

interface GlucoseInputProps {
  onSubmit: (value: number) => void;
  currentUnit: 'mg/dL' | 'mmol/L';
}

export const GlucoseInput: React.FC<GlucoseInputProps> = ({ onSubmit, currentUnit }) => {
  const [value, setValue] = useState<string>('');
  const [unit, setUnit] = useState<'mg/dL' | 'mmol/L'>(currentUnit);
  const [error, setError] = useState<string>('');

  const handleSubmit = async () => {
    const num = parseFloat(value);
    if (isNaN(num) || num <= 0) {
      setError('Geçerli bir değer giriniz');
      return;
    }

    let valueInMgDl = num;
    if (unit === 'mmol/L') {
      valueInMgDl = num * 18; // mmol/L -> mg/dL dönüşümü
    }

    // Veriyi kaydet
    const reading: GlucoseReading = {
      timestamp: Date.now(),
      value: valueInMgDl,
      unit,
    };

    try {
      await addGlucoseReading(reading);
      onSubmit(valueInMgDl);
      setValue('');
      setError('');
    } catch (err) {
      setError('Veri kaydedilemedi');
    }
  };

  return (
    <div className="p-6 max-w-md mx-auto">
      <h2 className="text-2xl font-bold mb-4">Glikoz Verisi Girişi</h2>
      
      <div className="mb-4">
        <label className="block text-sm font-medium mb-2">Birim Seçiniz</label>
        <div className="flex gap-4">
          <label className="flex items-center">
            <input
              type="radio"
              value="mg/dL"
              checked={unit === 'mg/dL'}
              onChange={() => setUnit('mg/dL')}
              className="mr-2"
            />
            mg/dL
          </label>
          <label className="flex items-center">
            <input
              type="radio"
              value="mmol/L"
              checked={unit === 'mmol/L'}
              onChange={() => setUnit('mmol/L')}
              className="mr-2"
            />
            mmol/L
          </label>
        </div>
      </div>

      <div className="mb-4">
        <label className="block text-sm font-medium mb-2">
          Glikoz Değeri ({unit})
        </label>
        <input
          type="number"
          placeholder={`Glikoz değeri (${unit})`}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError('');
          }}
          className="w-full border rounded p-3 text-lg"
          min="0"
          step={unit === 'mmol/L' ? '0.1' : '1'}
        />
      </div>

      {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

      <button
        onClick={handleSubmit}
        className="w-full px-4 py-3 bg-blue-500 text-white rounded hover:bg-blue-600 font-medium"
      >
        Kaydet
      </button>

      <p className="mt-4 text-xs text-gray-600">
        Not: Eğer ölçüm 15 dakikadan eskiyse, lütfen güncel bir değer giriniz.
      </p>
    </div>
  );
};
