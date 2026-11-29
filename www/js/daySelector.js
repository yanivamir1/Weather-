// Day tiles (Google style): the past days to the right of today, then the week ahead. Icon and high/low are those of
// the focused place; a small blue dot marks past days on which it rained somewhere.
import { WEEKDAY_FULL, WEEKDAY_SHORT, addDays, parseDay } from './i18n.js';
import { dayInfo, rainedOn } from './forecast.js';
import { FORECAST_DAYS } from './api.js';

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

/**
 * Day tiles: the past days to the right of today, then the week ahead. A tile says which day and whether it rained (past) or is
 * expected to rain (ahead) in ANY of the places, with a small blue dot. High and low are in every place's own card.
 */
export function dayTilesHtml({ todayIso, pastDays, selected, rows }) {
  const base = parseDay(todayIso);
  let html = '';
  for (let d = -pastDays; d < FORECAST_DAYS; d++) {
    const date = addDays(base, d);
    const wet = rows.filter((r) => r.data && wetDay(r.data, d)).length;
    const aria = `${WEEKDAY_FULL[date.getDay()]} ${date.getDate()}${d < 0 ? ' (מה שהיה)' : ''}${wet ? (d < 0 ? ', ירד גשם' : ', צפוי גשם') + (rows.length > 1 ? ` ב-${wet} מקומות` : '') : ''}`;
    html += `<button class="gp-day${d === selected ? ' on' : ''}${d < 0 ? ' past' : ''}" data-act="day" data-d="${d}" aria-pressed="${d === selected}" aria-label="${aria}"><span class="n">${dayLabel(d, date)}</span><span class="dn num">${date.getDate()}</span><i class="wd${wet ? ' on' : ''}" aria-hidden="true"></i></button>`;
  }
  return html;
}
