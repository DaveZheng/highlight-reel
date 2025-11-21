import type { AnalysisSettings } from '../types';

interface SettingsPanelProps {
  settings: AnalysisSettings;
  onChange: (settings: AnalysisSettings) => void;
  disabled: boolean;
}

export function SettingsPanel({ settings, onChange, disabled }: SettingsPanelProps) {
  const updateSetting = <K extends keyof AnalysisSettings>(
    key: K,
    value: AnalysisSettings[K]
  ) => {
    onChange({ ...settings, [key]: value });
  };

  return (
    <section className="settings-section">
      <h2>Analysis Settings</h2>

      <div className="settings-grid">
        <div className="setting-group">
          <label>Audio Weight: {settings.audioWeight.toFixed(1)}</label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={settings.audioWeight}
            onChange={(e) => updateSetting('audioWeight', parseFloat(e.target.value))}
            disabled={disabled}
          />
          <small style={{ color: 'var(--text-secondary)' }}>
            Importance of audio volume in detection
          </small>
        </div>

        <div className="setting-group">
          <label>Motion Weight: {settings.motionWeight.toFixed(1)}</label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={settings.motionWeight}
            onChange={(e) => updateSetting('motionWeight', parseFloat(e.target.value))}
            disabled={disabled}
          />
          <small style={{ color: 'var(--text-secondary)' }}>
            Importance of visual motion in detection
          </small>
        </div>

        <div className="setting-group">
          <label>Detection Threshold: {settings.threshold.toFixed(1)}</label>
          <input
            type="range"
            min="0.1"
            max="0.9"
            step="0.1"
            value={settings.threshold}
            onChange={(e) => updateSetting('threshold', parseFloat(e.target.value))}
            disabled={disabled}
          />
          <small style={{ color: 'var(--text-secondary)' }}>
            Higher = fewer but stronger highlights
          </small>
        </div>

        <div className="setting-group">
          <label>Min Duration (seconds)</label>
          <input
            type="number"
            min="1"
            max="60"
            value={settings.minDuration}
            onChange={(e) => updateSetting('minDuration', parseInt(e.target.value) || 5)}
            disabled={disabled}
          />
        </div>

        <div className="setting-group">
          <label>Max Duration (seconds)</label>
          <input
            type="number"
            min="5"
            max="120"
            value={settings.maxDuration}
            onChange={(e) => updateSetting('maxDuration', parseInt(e.target.value) || 30)}
            disabled={disabled}
          />
        </div>

        <div className="setting-group">
          <label>Max Highlights</label>
          <input
            type="number"
            min="1"
            max="50"
            value={settings.maxHighlights}
            onChange={(e) => updateSetting('maxHighlights', parseInt(e.target.value) || 10)}
            disabled={disabled}
          />
        </div>
      </div>
    </section>
  );
}
