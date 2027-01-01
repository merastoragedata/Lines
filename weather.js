/* Open-Meteo forecast at the substations and along the lines, and the hours worth watching. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.Weather = make(root); })(typeof self !== 'undefined' ? self : this, function (win) {
  'use strict';
  const TEXT = { 0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast', 45: 'Fog', 48: 'Freezing fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 80: 'Light showers', 81: 'Showers', 82: 'Violent showers', 95: 'Thunderstorm', 96: 'Thunderstorm with hail', 99: 'Thunderstorm with heavy hail' };
  const look = c => c >= 95 ? 'storm' : c >= 51 ? 'rain' : c === 45 || c === 48 ? 'fog' : c >= 2 ? 'cloud' : 'sun';
  const text = c => TEXT[c] || (c > 50 && c < 70 ? 'Rain' : c > 70 && c < 80 ? 'Snow' : 'Cloudy');
  /* Our own watch levels for overhead lines, not MSETCL limits. 0 none, 1 watch, 2 high. */
  function watch(h) {
    const r = [];
    if (h.code >= 95) r.push([2, 'thunderstorm']);
    if (h.gust >= 70) r.push([2, `gusts ${Math.round(h.gust)} km/h`]); else if (h.gust >= 50) r.push([1, `gusts ${Math.round(h.gust)} km/h`]);
    if (h.rain >= 15) r.push([2, `rain ${Math.round(h.rain)} mm/h`]); else if (h.rain >= 7) r.push([1, `rain ${Math.round(h.rain)} mm/h`]);
    if (h.code === 45 || h.code === 48) r.push([1, 'fog, flashover risk on dirty insulators']); else if (h.rh >= 95 && h.rain < 0.2) r.push([1, `humidity ${Math.round(h.rh)} %, flashover risk on dirty insulators`]);
    return { level: r.reduce((m, x) => Math.max(m, x[0]), 0), why: r.sort((a, b) => b[0] - a[0]).map(x => x[1]) };
  }
  /** Next n hours of one place. Times are the local times the service sends, compared as text so the device's own time zone does not matter. */
  function hours(w, n = 24) {
    const h = w.hourly, i0 = Math.max(0, h.time.findIndex(t => t >= w.current.time.slice(0, 13) + ':00'));
    return h.time.slice(i0, i0 + n).map((t, k) => { const i = i0 + k, x = { time: t, temp: h.temperature_2m[i], code: h.weather_code[i], chance: h.precipitation_probability[i], rain: h.precipitation[i], gust: h.wind_gusts_10m[i], rh: h.relative_humidity_2m[i] }; return { ...x, ...watch(x) }; });
  }
  /** Worst of several places, hour by hour. */
  const worst = lists => lists[0].map((_, i) => lists.map(l => l[i]).reduce((a, b) => b.level > a.level ? b : a));
  /** points: [{ key, lat, lon }]. Answer kept 20 minutes. */
  async function load(points) {
    const KEY = 'lines.weather.v2', now = Date.now(), sig = points.map(p => p.key).join();
    try { const c = JSON.parse(win.sessionStorage.getItem(KEY)); if (c && c.sig === sig && now - c.at < 12e5) return c; } catch { /* ask again */ }
    const r = await win.fetch(`https://api.open-meteo.com/v1/forecast?latitude=${points.map(p => p.lat.toFixed(3))}&longitude=${points.map(p => p.lon.toFixed(3))}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,wind_gusts_10m&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,weather_code,wind_gusts_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_gusts_10m_max&forecast_days=16&timezone=Asia%2FKolkata`);
    if (!r.ok) throw new Error('Weather service answered ' + r.status);
    const j = await r.json(), list = Array.isArray(j) ? j : [j], out = { sig, at: now, by: Object.fromEntries(points.map((p, i) => [p.key, list[i]])) };
    try { win.sessionStorage.setItem(KEY, JSON.stringify(out)); } catch { /* too large or blocked: ask again next time */ }
    return out;
  }
  return { text, look, watch, hours, worst, load };
});
