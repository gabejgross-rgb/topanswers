// Holiday Edition: a theme on top of the normal game (colors, decorations, sounds, question packs).
//
//   mode     'auto' (on from December 1 to 31) | 'on' (always) | 'off'
//   focus    'all' (Christmas, Winter & New Year's) | 'christmas' | 'winter' (Winter & New Year's)
//   decor    'full' (animated) | 'light' (still pictures, no snow or twinkling) | 'off' (colors only)
//   sounds   holiday versions of the sound effects
//
// Settings are remembered per device in localStorage. The active theme is written onto <html> as
// data-holiday="all|christmas|winter" and data-decor="full|light|off", which styles.css keys off.

import { useEffect, useState } from 'react';

const KEY = 'top-answers.holiday.v1';
const DEFAULTS = { mode: 'auto', focus: 'all', decor: 'full', sounds: true };

export const FOCUS_OPTIONS = [
  ['all', 'All of them (Christmas, Winter & New Year\'s)'],
  ['christmas', 'Christmas'],
  ['winter', 'Winter & New Year\'s'],
];

export const EDITION_NAME = { all: 'Holiday Edition', christmas: 'Christmas Edition', winter: 'Winter & New Year\'s Edition' };
export const GREETING = { all: 'Happy Holidays!', christmas: 'Merry Christmas!', winter: 'Happy New Year!' };

let settings = load();
const listeners = new Set();

function load() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return { ...DEFAULTS };
  }
}

/** December 1 to December 31, by this device's clock. */
export const isHolidaySeason = (date = new Date()) => date.getMonth() === 11;

/** The current theme: { active, focus, decor, sounds, mode }. */
export function getHoliday() {
  const active = settings.mode === 'on' || (settings.mode === 'auto' && isHolidaySeason());
  return { ...settings, active };
}

export function setHolidaySettings(patch) {
  settings = { ...settings, ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* storage full/blocked */ }
  applyTheme();
  listeners.forEach((fn) => fn(getHoliday()));
}

export function onHoliday(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** React hook: the live holiday theme. */
export function useHoliday() {
  const [h, setH] = useState(getHoliday);
  useEffect(() => onHoliday(setH), []);
  return h;
}

function applyTheme() {
  if (typeof document === 'undefined') return;
  const h = getHoliday();
  const root = document.documentElement;
  if (h.active) {
    root.dataset.holiday = h.focus;
    root.dataset.decor = h.decor;
  } else {
    delete root.dataset.holiday;
    delete root.dataset.decor;
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    if (!meta.dataset.base) meta.dataset.base = meta.content;
    meta.content = h.active ? ({ christmas: '#0c1f15', winter: '#0a1430', all: '#0b1830' })[h.focus] : meta.dataset.base;
  }
}

applyTheme();

// Another tab on this device (e.g. the answer key window) changed the settings.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    settings = load();
    applyTheme();
    listeners.forEach((fn) => fn(getHoliday()));
  });
}
