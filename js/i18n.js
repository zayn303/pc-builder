/*
 * PC Builder 3D – i18n.js
 * Language switch (English / Slovak). Every module registers its own
 * texts with addMessages() and reads them with t().
 * Author:  Andrii Kolomiiets
 * Version: 3.0, 2026-12-01
 */

const LANGS = ['en', 'sk'];
const messages = { en: {}, sk: {} };
const listeners = [];
let lang = LANGS.includes(localStorage.getItem('pcb-lang')) ? localStorage.getItem('pcb-lang') : 'en';

// Registers texts. in: dict – { en: { key: text }, sk: { key: text } }
export function addMessages(dict) {
  for (const l of LANGS) Object.assign(messages[l], dict[l]);
}

// Text for a key in the current language; "{name}" is replaced from params.
// Falls back to English, then to the key itself.
export function t(key, params = {}) {
  const text = messages[lang][key] ?? messages.en[key] ?? key;
  return text.replace(/\{(\w+)\}/g, (m, name) => params[name] ?? m);
}

export const getLang = () => lang;

// Switches the language and tells every listener to redraw its texts
export function setLang(next) {
  if (!LANGS.includes(next) || next === lang) return;
  lang = next;
  localStorage.setItem('pcb-lang', lang);
  document.documentElement.lang = lang;
  listeners.forEach(fn => fn(lang));
}

// in: fn(lang) – called after each language change
export function onLangChange(fn) {
  listeners.push(fn);
}
