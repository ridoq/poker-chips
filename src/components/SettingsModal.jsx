import React from 'react';
import {
  closeSettingsModal,
  onSfxRangeInput,
  resetSettingsToDefault,
  saveSettingsFromModal
} from '../engine/pokerEngine';

export default function SettingsModal() {
  return (
    <div
      id="settingsModal"
      className="modal-overlay hidden"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeSettingsModal();
      }}
    >
      <div className="modal-content" style={{ maxWidth: '440px' }}>
        <div className="modal-header-bar">
          <h3 className="modal-header-title">
            <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
              <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            <span>Pengaturan Aplikasi</span>
          </h3>
          <button type="button" onClick={closeSettingsModal} className="btn-close-modal" aria-label="Tutup">
            <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>

        <div className="settings-list">
          <div className="sfx-range-card">
            <div className="sfx-range-header">
              <div>
                <div className="setting-label">Volume SFX</div>
                <div className="setting-hint">Suara chip, check, fold, dan notifikasi giliran</div>
              </div>
              <span id="settingSfxValue" className="mono sfx-value-badge">100%</span>
            </div>
            <input
              type="range"
              id="settingSfxVolume"
              className="sfx-range-slider"
              min="0"
              max="100"
              step="1"
              defaultValue="100"
              onInput={(e) => onSfxRangeInput(e.target.value)}
            />
            <div className="sfx-range-scale">
              <span>0% (Mati)</span>
              <span>50%</span>
              <span>100%</span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
          <button type="button" onClick={resetSettingsToDefault} className="btn-submit btn-apple-secondary" style={{ margin: 0 }}>
            Reset Default
          </button>
          <button type="button" onClick={saveSettingsFromModal} className="btn-submit btn-emerald" style={{ margin: 0 }}>
            Simpan
          </button>
        </div>
      </div>
    </div>
  );
}
