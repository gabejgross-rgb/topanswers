import { useEffect, useState } from 'react';
import { FOCUS_OPTIONS, isHolidaySeason, setHolidaySettings, useHoliday } from '../lib/holiday.js';

const MODES = [
  ['auto', 'Automatic: on December 1–31'],
  ['on', 'Always on'],
  ['off', 'Off'],
];
const DECOR = [
  ['full', 'Full', 'Falling snow, twinkling lights, pictures and fireworks'],
  ['light', 'Light', 'Lights and pictures, but nothing moves'],
  ['off', 'Off', 'Holiday colors only, no pictures'],
];

export default function HolidaySettings({ onClose }) {
  const h = useHoliday();

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal card holiday-panel" role="dialog" aria-label="Holiday Edition settings" onClick={(e) => e.stopPropagation()}>
        <button className="btn btn-ghost modal-close" onClick={onClose} aria-label="Close">✕</button>
        <h2>Holiday Edition</h2>
        <p className="hint small holiday-status">
          {h.active ? 'On now.' : 'Off now.'}
          {h.mode === 'auto' && (isHolidaySeason() ? ' It turns off by itself on January 1.' : ' It turns on by itself on December 1.')}
        </p>

        <fieldset className="field choice-group">
          <legend>Holiday Edition</legend>
          {MODES.map(([value, label]) => (
            <label key={value} className="check">
              <input type="radio" name="holiday-mode" checked={h.mode === value} onChange={() => setHolidaySettings({ mode: value })} />
              {label}
            </label>
          ))}
        </fieldset>

        <fieldset className="field choice-group" disabled={!h.active}>
          <legend>Celebrating</legend>
          {FOCUS_OPTIONS.map(([value, label]) => (
            <label key={value} className="check">
              <input type="radio" name="holiday-focus" checked={h.focus === value} onChange={() => setHolidaySettings({ focus: value })} />
              {label}
            </label>
          ))}
        </fieldset>

        <fieldset className="field choice-group" disabled={!h.active}>
          <legend>Decorations</legend>
          <div className="segmented">
            {DECOR.map(([value, label, title]) => (
              <button key={value} type="button" title={title} className={`btn ${h.decor === value ? 'btn-primary' : ''}`}
                onClick={() => setHolidaySettings({ decor: value })}>{label}</button>
            ))}
          </div>
          <span className="hint small">{DECOR.find(([v]) => v === h.decor)?.[2]}</span>
        </fieldset>

        <label className="check">
          <input type="checkbox" checked={h.sounds} disabled={!h.active} onChange={(e) => setHolidaySettings({ sounds: e.target.checked })} />
          Holiday sounds (sleigh bells, chimes and carols)
        </label>

        <p className="hint small">These settings are saved on this device. Holiday question packs are in the question set list in setup.</p>
        <div className="modal-actions">
          <button className="btn btn-primary" onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  );
}

/** A button that opens the Holiday Edition settings. `onlyWhenActive` hides it while the edition is off. */
export function HolidayButton({ label = 'Holiday', onlyWhenActive = false, className = 'btn btn-ghost' }) {
  const h = useHoliday();
  const [open, setOpen] = useState(false);
  if (onlyWhenActive && !h.active) return null;
  return (
    <>
      <button className={`${className} ${h.active && h.decor !== 'off' ? 'on' : ''}`} onClick={() => setOpen(true)}
        title="Holiday Edition: turn it on or off, choose what you're celebrating, reduce or remove decorations">
        {label}
      </button>
      {open && <HolidaySettings onClose={() => setOpen(false)} />}
    </>
  );
}
