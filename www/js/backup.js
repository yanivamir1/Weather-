// Export / import of the user's own data (places, "my location" row, settings). The Google key is NEVER included:
// it stays only on the phone. Native: write a file to the cache and open the share sheet (Capacitor Filesystem + Share via
// the injected bridge); plain browser: download the file.
import { loadGps, loadPlaces, loadSettings, savePlaces, saveGps, saveSettings } from './storage.js';
import { APP_VERSION } from './version.js';

const FORMAT = 'weather-backup';

function filename() {
  const d = new Date(), p = (n) => String(n).padStart(2, '0');
  return `weather-backup-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`;
}

export function buildBackup() {
  return { format: FORMAT, app: APP_VERSION, exportedAt: new Date().toISOString(), places: loadPlaces(), gps: loadGps(), settings: loadSettings() };
}

// Validates and stores a parsed backup. Returns the number of places restored; throws Error(Hebrew message) when invalid.
export function applyBackup(data) {
  if (!data || data.format !== FORMAT || !Array.isArray(data.places)) throw new Error('זה לא קובץ גיבוי של האפליקציה');
  const places = data.places.filter((p) => p && typeof p.name === 'string' && Number.isFinite(+p.lat) && Number.isFinite(+p.lon));
  savePlaces(places);
  if (data.gps && typeof data.gps === 'object') saveGps(data.gps);
  if (data.settings && typeof data.settings === 'object') saveSettings({ ...loadSettings(), ...data.settings });
  return places.length;
}

const native = () => {
  const C = window.Capacitor;
  return C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.Filesystem && C.Plugins.Share ? C.Plugins : null;
};

// Resolves to {ok:true} or {ok:false, error}. Closing the share sheet counts as ok.
export async function exportBackup() {
  const name = filename(), data = JSON.stringify(buildBackup(), null, 2), P = native();
  if (P) {
    try {
      const { uri } = await P.Filesystem.writeFile({ path: name, data, directory: 'CACHE', encoding: 'utf8' });
      await P.Share.share({ title: 'גיבוי מזג אוויר', url: uri, dialogTitle: 'שמירת גיבוי' });
    } catch (err) {
      const msg = String((err && err.message) || err);
      if (!/cancel/i.test(msg)) return { ok: false, error: msg };
    }
    return { ok: true };
  }
  const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { ok: true };
}

export async function importBackup(file) {
  let json;
  try { json = JSON.parse(await file.text()); } catch (e) { throw new Error('הקובץ אינו JSON תקין'); }
  return applyBackup(json);
}
