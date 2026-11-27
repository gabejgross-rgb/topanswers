import { useEffect, useState } from 'react';
import { getSoundSettings, onSoundSettings, play, setSoundSettings } from '../lib/sound.js';

const TESTS = [
  ['reveal', 'Correct answer'],
  ['strike', 'Strike'],
  ['buzz', 'Buzz-in'],
  ['question', 'Question appears'],
  ['win', 'Round won'],
  ['steal', 'Steal!'],
  ['stealFail', 'Steal failed'],
  ['tick', 'Clock tick'],
  ['timeup', 'Time up'],
  ['zero', 'No points'],
  ['fanfare', 'Final fanfare'],
];

/** Live sound settings, shared by every component that shows them. */
export function useSoundSettings() {
  const [settings, setSettings] = useState(getSoundSettings);
  useEffect(() => onSoundSettings(setSettings), []);
  return settings;
}

export default function SoundSettings({ onClose }) {
  const settings = useSoundSettings();

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal card sound-panel" role="dialog" aria-label="Sound settings" onClick={(e) => e.stopPropagation()}>
        <button className="btn btn-ghost modal-close" onClick={onClose} aria-label="Close">✕</button>
        <h2>Sound</h2>

        <label className="check">
          <input type="checkbox" checked={!settings.muted} onChange={(e) => setSoundSettings({ muted: !e.target.checked })} />
          Sound effects on
        </label>
        <label className="field">
          <span>Volume: {Math.round(settings.volume * 100)}%</span>
          <input type="range" min={0} max={1} step={0.05} value={settings.volume} disabled={settings.muted}
            onChange={(e) => setSoundSettings({ volume: Number(e.target.value) })} />
        </label>
        <label className="check">
          <input type="checkbox" checked={settings.crowd} disabled={settings.muted}
            onChange={(e) => setSoundSettings({ crowd: e.target.checked })} />
          Studio audience (applause, cheers, groans)
        </label>

        <div className="field">
          <span>Try the sounds</span>
          <div className="sound-tests">
            {TESTS.map(([name, label]) => (
              <button key={name} className="btn" disabled={settings.muted} onClick={() => play(name)}>▶ {label}</button>
            ))}
          </div>
        </div>
        <p className="hint small">Tip: when casting to a TV, turn the laptop volume up and use the TV speakers. The crowd sounds really need them.</p>

        <div className="modal-actions">
          <button className="btn btn-primary" onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  );
}
