// One place for the app's spoken voice (assistant replies and the welcome intro).
//  - Picks the most natural voice the phone has: "Natural", "Neural", "Online" and Google voices first, a woman's
//    voice first, or the voice the member picked in Settings > Assistant.
//  - Never speaks duas, Quranic verses or Arabic phrases: a computer voice mispronounces them. Those stay as text only.
//    Any sentence with Arabic vowel marks (harakat), text inside « », or a known dua opening is skipped.
//  Everything is free: it uses the voices built into the phone. A truly human-sounding live voice needs a paid service.
const NATURAL = /natural|neural|online|google|enhanced|premium|siri/i;
const FEMALE = /female|woman|uzma|gul|salma|asma|zira|swara|aditi|kalpana|heera|veena|lekha|samantha|karen|moira|tessa/i;
const DUA = /\b(rabbana|rabbi|allahumma|bismillah|subhan|astaghfir|hasbun|la ilaha|inna lillahi|alhamdu|ayat|surah|quran|qur'an|bi-?smi)\b/i;
const HARAKAT = /[\u064B-\u065F\u0670\u06D6-\u06ED\uFD3E\uFD3F]/;
// remove religious text before speaking
export function speakable(text) {
  const t = String(text || '').replace(/«[^»]*»/g, ' ').replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu, '');
  const parts = t.split(/(?<=[.!?۔؟\n])\s+/);
  return parts.filter(p => !HARAKAT.test(p) && !DUA.test(p) && !/\((?:al-)?[a-z' -]*\d+:\d+\)|\(القرآن|\(سورۃ|\(المائدہ/i.test(p)).join(' ').replace(/\s+/g, ' ').trim();
}
const voices = () => { try { return window.speechSynthesis?.getVoices?.() || []; } catch (e) { return []; } };
const score = (v, urdu) => (NATURAL.test(v.name) ? 4 : 0) + (FEMALE.test(v.name) ? 2 : 0) + (v.localService === false ? 1 : 0) + (/en-(PK|IN)/i.test(v.lang) ? 1 : 0);
export function bestVoice(urdu, chosen) {
  const vs = voices();
  if (chosen) { const c = vs.find(v => v.name === chosen); if (c && (/^ur/i.test(c.lang) === urdu || !urdu)) return c; }
  const pool = urdu ? vs.filter(v => /^ur/i.test(v.lang)) : vs.filter(v => /^(en-(IN|PK|GB|US))/i.test(v.lang));
  return pool.sort((a, b) => score(b, urdu) - score(a, urdu))[0] || (urdu ? null : vs.find(v => /^en/i.test(v.lang)) || null);
}
export function voiceList() { return voices().filter(v => /^(ur|en|hi)/i.test(v.lang)).map(v => ({ name: v.name, lang: v.lang, natural: NATURAL.test(v.name) })); }
let chosenName = ''; try { chosenName = localStorage.getItem('voiceName') || ''; } catch (e) {}
export const setVoiceName = n => { chosenName = n || ''; try { localStorage.setItem('voiceName', chosenName); } catch (e) {} };
export const voiceName = () => chosenName;
// speak, or say nothing if only religious text was given; returns the utterance (or null)
export const hasUrduVoice = () => voices().some(v => /^ur/i.test(v.lang));
export function say(text, { rate = 1, onend, fallback = '' } = {}) {
  if (!('speechSynthesis' in window) || typeof window.SpeechSynthesisUtterance !== 'function') { onend?.(); return null; }
  let t = speakable(text); if (!t) { onend?.(); return null; }
  let urdu = /[\u0600-\u06FF]/.test(t), v = bestVoice(urdu, chosenName);
  if (urdu && !v) {
    const f = speakable(fallback); if (!f || /[\u0600-\u06FF]/.test(f)) { onend?.(); return null; }
    t = f; urdu = false; v = bestVoice(false, chosenName);
  }
  const u = new window.SpeechSynthesisUtterance(t);
  if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-IN';
  u.rate = rate * (urdu ? 0.95 : 1); u.pitch = 1.02;
  if (onend) { u.onend = onend; u.onerror = onend; }
  try { window.speechSynthesis.cancel(); window.speechSynthesis.speak(u); } catch (e) { onend?.(); return null; }
  return u;
}
