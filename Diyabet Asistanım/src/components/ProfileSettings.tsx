import React, { useState, useEffect } from 'react';
import { saveProfile, loadProfile, exportProfile, importProfile } from '../utils/storage';
import type { UserProfile } from '../types';

interface ProfileSettingsProps {
  onProfileSaved: () => void;
}

export const ProfileSettings: React.FC<ProfileSettingsProps> = ({ onProfileSaved }) => {
  const [profile, setProfile] = useState<UserProfile>({
    ICR: 10,
    ISF: 40,
    targetBG: 100,
    DIA: 4,
    maxDose: 10,
    unit: 'mg/dL',
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    loadProfile().then((loaded) => {
      if (loaded) {
        setProfile(loaded);
      }
    });
  }, []);

  const handleSave = async () => {
    await saveProfile(profile);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    onProfileSaved();
  };

  const handleExport = async () => {
    const json = await exportProfile();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'glucopilot-profile.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    await importProfile(text);
    const loaded = await loadProfile();
    if (loaded) {
      setProfile(loaded);
      onProfileSaved();
    }
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">Kullanıcı Profili / Ayarlar</h2>
      
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">
            ICR (İnsülin/Karbonhidrat Oranı)
          </label>
          <p className="text-xs text-gray-600 mb-2">
            1 birim insülinle kaç gram karbonhidrat karşılanacağı
          </p>
          <input
            type="number"
            value={profile.ICR}
            onChange={(e) => setProfile({ ...profile, ICR: parseFloat(e.target.value) || 0 })}
            className="w-full border rounded p-2"
            min="1"
            step="0.1"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            ISF (Duyarlılık Faktörü)
          </label>
          <p className="text-xs text-gray-600 mb-2">
            1 birim insülinin kan glikozunu kaç mg/dL düşüreceği
          </p>
          <input
            type="number"
            value={profile.ISF}
            onChange={(e) => setProfile({ ...profile, ISF: parseFloat(e.target.value) || 0 })}
            className="w-full border rounded p-2"
            min="1"
            step="1"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Hedef Glikoz
          </label>
          <input
            type="number"
            value={profile.targetBG}
            onChange={(e) => setProfile({ ...profile, targetBG: parseFloat(e.target.value) || 0 })}
            className="w-full border rounded p-2"
            min="70"
            max="180"
            step="1"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            DIA (İnsülin Etki Süresi) - Saat
          </label>
          <input
            type="number"
            value={profile.DIA}
            onChange={(e) => setProfile({ ...profile, DIA: parseFloat(e.target.value) || 0 })}
            className="w-full border rounded p-2"
            min="2"
            max="8"
            step="0.5"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Maksimum Tek Doz
          </label>
          <input
            type="number"
            value={profile.maxDose}
            onChange={(e) => setProfile({ ...profile, maxDose: parseFloat(e.target.value) || 0 })}
            className="w-full border rounded p-2"
            min="1"
            step="0.5"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Glikoz Birimi
          </label>
          <div className="flex gap-4 mt-2">
            <label className="flex items-center">
              <input
                type="radio"
                value="mg/dL"
                checked={profile.unit === 'mg/dL'}
                onChange={() => setProfile({ ...profile, unit: 'mg/dL' })}
                className="mr-2"
              />
              mg/dL
            </label>
            <label className="flex items-center">
              <input
                type="radio"
                value="mmol/L"
                checked={profile.unit === 'mmol/L'}
                onChange={() => setProfile({ ...profile, unit: 'mmol/L' })}
                className="mr-2"
              />
              mmol/L
            </label>
          </div>
        </div>
      </div>

      <div className="mt-6 flex gap-4">
        <button
          onClick={handleSave}
          className="px-6 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          {saved ? '✓ Kaydedildi' : 'Kaydet'}
        </button>
        <button
          onClick={handleExport}
          className="px-6 py-2 bg-green-500 text-white rounded hover:bg-green-600"
        >
          Dışa Aktar
        </button>
        <label className="px-6 py-2 bg-purple-500 text-white rounded hover:bg-purple-600 cursor-pointer">
          İçe Aktar
          <input
            type="file"
            accept=".json"
            onChange={handleImport}
            className="hidden"
          />
        </label>
      </div>

      <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded">
        <p className="text-sm text-yellow-800">
          <strong>Uyarı:</strong> Bu sistem sadece karar destek amacıyla öneride bulunur. 
          Otomatik dozlama değildir. Tüm doz kararları doktorunuzun önerileri doğrultusunda alınmalıdır.
        </p>
      </div>
    </div>
  );
};
