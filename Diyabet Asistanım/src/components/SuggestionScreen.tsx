import React from 'react';
import type { Suggestion } from '../types';

interface SuggestionScreenProps {
  suggestion: Suggestion;
  onDecision: (choice: 'confirm' | 'lower' | 'higher') => void;
}

export const SuggestionScreen: React.FC<SuggestionScreenProps> = ({
  suggestion,
  onDecision,
}) => {
  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'Düşük':
        return 'text-green-600';
      case 'Orta':
        return 'text-yellow-600';
      case 'Yüksek':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  const getRiskBgColor = (risk: string) => {
    switch (risk) {
      case 'Düşük':
        return 'bg-green-50 border-green-200';
      case 'Orta':
        return 'bg-yellow-50 border-yellow-200';
      case 'Yüksek':
        return 'bg-red-50 border-red-200';
      default:
        return 'bg-gray-50 border-gray-200';
    }
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">İnsülin Doz Önerisi</h2>

      <div className={`p-6 border-2 rounded-lg mb-6 ${getRiskBgColor(suggestion.risk)}`}>
        <div className="mb-4">
          <p className="text-gray-600 text-sm mb-1">Güvenli Aralık</p>
          <p className="text-xl font-semibold">
            {suggestion.safeMin.toFixed(1)} – {suggestion.safeMax.toFixed(1)} birim
          </p>
        </div>

        <div className="mb-4">
          <p className="text-gray-600 text-sm mb-1">Önerilen Doz</p>
          <h3 className="text-4xl font-bold text-blue-600">
            {suggestion.recommended.toFixed(1)} birim
          </h3>
        </div>

        <div className="mb-4">
          <p className="text-gray-600 text-sm mb-1">Risk Düzeyi</p>
          <p className={`text-xl font-semibold ${getRiskColor(suggestion.risk)}`}>
            {suggestion.risk}
          </p>
        </div>

        <div className="mt-4 pt-4 border-t">
          <p className="text-gray-600 text-sm mb-1">Açıklama</p>
          <p className="italic text-gray-700">{suggestion.reason}</p>
        </div>
      </div>

      <div className="space-y-3">
        <button
          onClick={() => onDecision('confirm')}
          className="w-full px-6 py-4 bg-green-500 text-white rounded-lg hover:bg-green-600 font-medium text-lg"
        >
          ✓ Onayla
        </button>
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => onDecision('lower')}
            className="px-6 py-3 bg-yellow-400 text-white rounded-lg hover:bg-yellow-500 font-medium"
          >
            ↓ Biraz Azalt
          </button>
          <button
            onClick={() => onDecision('higher')}
            className="px-6 py-3 bg-orange-500 text-white rounded-lg hover:bg-orange-600 font-medium"
          >
            ↑ Biraz Artır
          </button>
        </div>
      </div>

      <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded">
        <p className="text-sm text-red-800">
          <strong>Önemli:</strong> Bu sistem sadece karar destek amacıyla öneride bulunur. 
          Otomatik dozlama değildir. Tüm doz kararları doktorunuzun önerileri doğrultusunda alınmalıdır.
        </p>
      </div>
    </div>
  );
};
