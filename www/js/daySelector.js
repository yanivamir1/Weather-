// Day tiles (Google style): the past days to the right of today, then the week ahead. Each shows the country-wide
// average rain for that day.
import { WEEKDAY_FULL, WEEKDAY_SHORT, addDays, parseDay } from './i18n.js';
import { dayInfo, dayRain, rainedOn } from './forecast.js';
import { FORECAST_DAYS } from './api.js';
import { glossy, iconOf, isWet } from './weatherCodes.js';

export function dayLabel(d, date) {
  if (d === 0) return 'היום';
  if (d === 1) return 'מחר';
  if (d === -1) return 'אתמול';
  if (d === -2) return 'שלשום';
  return WEEKDAY_SHORT[date.getDay()];
}

/** Does this place expect (or did it get) rain on day d? */
export function wetDay(data, d) {
  if (!data) return false;
  if (d < 0) return rainedOn(data, d);
  const di = dayInfo(data, d);
  return !!di && ((di.pprob || 0) >= 50 || (di.psum || 0) >= 1);
}

/** Average rain (mm) over all places for day d: what fell (past) or what is forecast (ahead). Null when no place has data. */
export function nationalRain(rows, d) {
  const vals = rows.filter((r) => r.data).map((r) => {
    if (d < 0) return dayRain(r.data, d);
    const di = dayInfo(r.data, d);
    return di ? di.psum || 0 : null;
  }).filter((v) => v != null);
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
}

/** The icon for the country as a whole on day d: if rain is the general picture (the average, or most places) the commonest wet condition, else the commonest condition. */
export function nationalIcon(rows, d, avgRain) {
  const codes = rows.filter((r) => r.data).map((r) => { const di = dayInfo(r.data, d); return di ? di.code : null; }).filter((c) => c != null);
  if (!codes.length) return null;
  const wet = codes.filter(isWet);
  const useWet = wet.length && (wet.length * 2 >= codes.length || (avgRain || 0) >= 1);
  const pool = useWet ? wet : codes.filter((c) => !isWet(c));
  const list = pool.length ? pool : codes;
  const count = new Map();
  list.forEach((c) => count.set(c, (count.get(c) || 0) + 1));
  const code = [...count.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0];
  return iconOf(code, true);
}

/**
 * Day tiles: the past days to the right of today, then the week ahead. Each tile shows the country-wide average rain for that
 * day (mm over all places), so you see at a glance which days are rainy and which are dry. High and low are in each place's card.
 */
export function dayTilesHtml({ todayIso, pastDays, selected, rows }) {
  const base = parseDay(todayIso);
  let html = '';
  for (let d = -pastDays; d < FORECAST_DAYS; d++) {
    const date = addDays(base, d);
    const avg = nationalRain(rows, d);
    const wet = avg != null && avg >= 0.2;
    const icon = nationalIcon(rows, d, avg);
    const rain = avg == null ? '' : wet ? `${avg < 10 ? avg.toFixed(1) : Math.round(avg)} מ״מ` : 'יבש';
    const aria = `${WEEKDAY_FULL[date.getDay()]} ${date.getDate()}${d < 0 ? ' (מה שהיה)' : ''}${avg == null ? '' : `, ממוצע גשם בארץ ${rain}`}`;
    html += `<button class="gp-day${d === selected ? ' on' : ''}${d < 0 ? ' past' : ''}${wet ? ' wet' : ''}" data-act="day" data-d="${d}" aria-pressed="${d === selected}" aria-label="${aria}"><span class="n">${dayLabel(d, date)}</span>${icon ? `<img class="ic" src="${glossy(icon)}" alt="">` : ''}<span class="dn num">${date.getDate()}</span><span class="rn num">${rain}</span></button>`;
  }
  return html;
}
