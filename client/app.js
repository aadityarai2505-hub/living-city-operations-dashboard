const API = (new URLSearchParams(location.search).get('api') || 'http://localhost:4000').replace(/\/$/, '');
const $ = selector => document.querySelector(selector);
const icons = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  activity: '<path d="M2 12h5l3-8 4 16 3-8h5"/>',
  building: '<path d="M3 21h18M5 21V8l7-5v18m0-14 7 4v10M8 11v2m0 3v2m7-7v2m0 3v2"/>',
  radio: '<circle cx="12" cy="12" r="2"/><path d="M8 8a6 6 0 0 0 0 8m8-8a6 6 0 0 1 0 8M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14"/>',
  refresh: '<path d="M20 8a8 8 0 0 0-14-2L3 9m0-5v5h5m-4 7a8 8 0 0 0 14 2l3-3m0 5v-5h-5"/>',
  filter: '<path d="M3 5h18l-7 8v6l-4 2v-8L3 5Z"/>',
  chart: '<path d="M3 3v18h18M6 15l5-5 4 3 6-8"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h1m-1 6h1m-1 6h1"/>',
  traffic: '<path d="m8 3-5 18m13-18 5 18M12 4v3m0 3v3m0 4v3"/>',
  power: '<path d="m13 2-9 12h7l-1 8 10-13h-7l1-7Z"/>',
  pollution: '<path d="M3 8h12a3 3 0 1 0-3-3M2 12h17a3 3 0 1 1-3 3M4 16h7a3 3 0 1 1-3 3"/>',
  home: '<path d="m3 11 9-8 9 8M5 10v11h14V10M9 21v-7h6v7"/>',
  commercial: '<path d="M3 21h18M5 21V8h6v13m0 0V3h8v18M14 7h2m-2 4h2m-2 4h2"/>',
  industrial: '<path d="M3 21V10l6 3V8l6 4V5h4l2 16H3Zm4-4h2m3 0h2m3 0h2"/>',
  green: '<path d="M12 22v-9m0 3C4 16 3 11 3 6c6 0 10 3 9 10Zm0-3c0-6 4-10 10-11 0 6-3 11-10 11Z"/>',
  bus: '<rect x="4" y="3" width="16" height="16" rx="3"/><path d="M4 11h16M8 19v3m8-3v3M8 15h1m6 0h1M8 6h8"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>'
};
const icon = name => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || ''}</svg>`;
document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); });
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const level = n => n < 40 ? 'low' : n < 70 ? 'medium' : 'high';
const metrics = [['traffic','Traffic','traffic'],['power','Power','power'],['pollution','Pollution','pollution']];
const districtIcons = { residential: 'home', commercial: 'commercial', industrial: 'industrial', green: 'green' };
const districtColors = { residential: ['#e2f1ec','#277b64'], commercial: ['#e2ecf9','#426eaa'], industrial: ['#f9ebdc','#a26930'], green: ['#e9f1dc','#648132'] };
const actions = [
  ['add_bus','Add bus','bus','Add bus route'],
  ['plant_trees','Plant trees','green','Plant trees'],
  ['toggle_power','Power','power','Toggle power']
];
const eventName = type => ({ TRAFFIC_JAM: 'Traffic jam', POWER_OUTAGE: 'Power outage' }[type] || type);
const formatTime = ts => new Date(ts).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',second:'2-digit'});
const fullTime = ts => new Date(ts).toLocaleString([], {month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'});
function duration(ts) {
  const seconds = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (seconds >= 3600) return `${Math.floor(seconds/3600)}h ${Math.floor(seconds%3600/60)}m`;
  if (seconds >= 60) return `${Math.floor(seconds/60)}m ${seconds%60}s`;
  return `${seconds}s`;
}
let city = null, mapKey = '', cardsReady = false, busy = 0, pollPromise = null;
let selected = null, highlightId = null, highlightTimer, feedbackTimer, logKey = '';
let lastHistory = [], lastEvents = [];
function updateBusy() {
  document.querySelectorAll('[data-action]').forEach(button => { button.disabled = busy > 0 || !city; });
}
async function request(path, options = {}) {
  busy++; updateBusy();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(API + path, {...options, signal: controller.signal, cache: 'no-store'});
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
    return data;
  } finally {
    clearTimeout(timeout); busy--; updateBusy();
  }
}
function connection(online, message = '') {
  $('#status-dot').className = 'status-dot ' + (online ? 'online' : 'offline');
  $('#connection-status').textContent = online ? 'Live connection' : 'Disconnected';
  $('#side-status').textContent = online ? 'Running · live' : 'Reconnecting';
  const banner = $('#connection-banner');
  banner.hidden = online;
  banner.textContent = online ? '' : `Connection lost. ${city ? 'Showing the last known city data.' : 'Waiting for the city server.'} Retrying automatically. ${message}`;
}
function feedback(message, error = false) {
  const el = $('#feedback');
  el.textContent = message;
  el.className = 'banner feedback' + (error ? ' error' : '');
  el.hidden = false;
  clearTimeout(feedbackTimer);
  feedbackTimer = setTimeout(() => { el.hidden = true; }, 5500);
}
function metricMarkup(key, label, glyph) {
  return `<div class="metric ${level(0)}" data-metric="${key}">
    <div class="metric-label"><span class="metric-name">${icon(glyph)} ${label}</span><span class="metric-value">0</span></div>
    <div class="track"><i style="width:0%"></i></div></div>`;
}
function updateMetric(container, key, value) {
  const el = container.querySelector(`[data-metric="${key}"]`);
  if (!el) return;
  el.className = 'metric ' + level(value);
  el.querySelector('.metric-value').textContent = value;
  el.querySelector('.track i').style.width = value + '%';
}
function renderPulse(summary) {
  const circumference = 2 * Math.PI * 34;
  $('#pulse').innerHTML = `<div class="happiness">
    <div class="ring"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34" fill="none" stroke="#e5eeed" stroke-width="7"/>
    <circle cx="40" cy="40" r="34" fill="none" stroke="#0c918a" stroke-width="7" stroke-linecap="round" stroke-dasharray="${circumference * summary.happiness / 100} ${circumference}"/></svg>
    <strong>${summary.happiness}</strong></div>
    <div class="happiness-text"><strong>Happiness score</strong><small>Citywide · out of 100</small></div></div>
    <div class="pulse-metrics">${metrics.map(([key,label,glyph])=>metricMarkup(key,label,glyph)).join('')}</div>`;
  for (const [key] of metrics) updateMetric($('#pulse'), key, summary['avg' + key[0].toUpperCase() + key.slice(1)]);
}
function createCards(districts) {
  $('#district-cards').innerHTML = districts.map(d => {
    const [tint,accent] = districtColors[d.id] || ['#e4f1f0','#087e83'];
    return `<article class="district-card" data-card="${escapeHtml(d.id)}" style="--tint:${tint};--accent:${accent}">
      <div class="district-title"><span class="district-icon">${icon(districtIcons[d.id])}</span>
      <button data-inspect="${escapeHtml(d.id)}"><strong>${escapeHtml(d.name)}</strong><small class="district-sub">Power on</small></button></div>
      <div class="card-event" hidden></div>
      <div class="district-metrics">${metrics.map(m=>metricMarkup(...m)).join('')}</div>
      <div class="card-actions">${actions.map(([action,label,glyph,title])=>`<button class="action-button" data-action="${action}" data-id="${escapeHtml(d.id)}" title="${title} · ${escapeHtml(d.name)}" aria-label="${title} · ${escapeHtml(d.name)}">${icon(glyph)}${label}</button>`).join('')}</div>
    </article>`;
  }).join('');
  cardsReady = true;
}
function updateCards() {
  if (!city) return;
  if (!cardsReady) createCards(city.districts);
  const filter = $('#filter').value;
  for (const d of city.districts) {
    const card = document.querySelector(`[data-card="${d.id}"]`);
    if (!card) continue;
    card.classList.toggle('off', !d.powerOn);
    card.classList.toggle('highlight', d.id === highlightId);
    card.hidden = (filter === 'events' && !d.activeEvent) || (filter === 'off' && d.powerOn);
    card.querySelector('.district-sub').textContent = d.powerOn ? 'Power on' : 'Power off';
    for (const [key] of metrics) updateMetric(card,key,d[key]);
    const ev = card.querySelector('.card-event');
    ev.hidden = !d.activeEvent;
    ev.innerHTML = d.activeEvent ? `⚠ ${escapeHtml(eventName(d.activeEvent.type))} · <span data-duration="${d.activeEvent.startedAt}">${duration(d.activeEvent.startedAt)}</span>` : '';
    card.querySelector('[data-action="toggle_power"]').title = `Turn power ${d.powerOn ? 'off' : 'on'} · ${d.name}`;
    card.querySelector('[data-action="toggle_power"]').setAttribute('aria-label', card.querySelector('[data-action="toggle_power"]').title);
  }
  $('#filter-empty').hidden = [...document.querySelectorAll('[data-card]')].some(card => !card.hidden);
  updateBusy();
}
let alertKey = '';
function renderAlert() {
  const active = city.districts.filter(d=>d.activeEvent);
  const key = JSON.stringify(active.map(d=>[d.id,d.activeEvent]));
  if (key === alertKey) return;
  alertKey = key;
  const banner = $('#event-banner');
  banner.hidden = !active.length;
  banner.innerHTML = active.length ? `<strong>Active city alerts</strong> · ${active.map(d=>`${escapeHtml(d.name)}: ${escapeHtml(eventName(d.activeEvent.type))} (<span data-duration="${d.activeEvent.startedAt}">${duration(d.activeEvent.startedAt)}</span>)`).join(' · ')}` : '';
}
function renderCity(data) {
  city = data;
  $('#loading').hidden = true;
  $('#overview-grid').hidden = false;
  $('#districts').hidden = false;
  $('#activity').hidden = false;
  renderPulse(city.summary);
  const key = JSON.stringify(city.districts.map(d=>[d.id,d.name,d.powerOn,d.activeEvent?.type]));
  if (key !== mapKey) {
    const focusId = document.activeElement?.closest?.('.map-district')?.dataset.district;
    $('#city-map').innerHTML = renderCityMap(city.districts);
    if (focusId) document.querySelector(`.map-district[data-district="${focusId}"]`)?.focus();
    mapKey = key;
  }
  updateCards(); renderAlert();
  if (selected) renderDetail();
}
function renderLog(events) {
  lastEvents = events;
  const ordered = [...events].sort((a,b)=>b.timestamp-a.timestamp || b.id-a.id);
  const key = JSON.stringify(ordered);
  if (key === logKey) return;
  logKey = key;
  $('#event-log').innerHTML = ordered.length ? ordered.map(e=>`<div class="log-entry">
    <span class="log-badge ${escapeHtml(e.type.toLowerCase())}">${escapeHtml(e.type)}</span>
    <div class="log-message">${escapeHtml(e.message)}<time datetime="${new Date(e.timestamp).toISOString()}">${fullTime(e.timestamp)}</time></div></div>`).join('')
    : '<div class="empty">No events yet. District actions and city events will appear here.</div>';
}
function renderChart(history) {
  lastHistory = history;
  if (!history.length) { $('#chart').innerHTML = '<div class="empty">Waiting for city readings.</div>'; return; }
  const x = i => history.length === 1 ? 175 : 32 + i * 310 / (history.length-1);
  const y = n => 108 - n * .92;
  const points = history.map((v,i)=>`${x(i).toFixed(1)},${y(v.happiness).toFixed(1)}`).join(' ');
  const end = history[history.length-1];
  $('#chart').innerHTML = `<svg viewBox="0 0 360 140" role="img" aria-label="Happiness trend, latest score ${end.happiness}">
    <defs><linearGradient id="chart-fill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#159b91" stop-opacity=".25"/><stop offset="1" stop-color="#159b91" stop-opacity=".02"/></linearGradient></defs>
    ${[0,50,100].map(v=>`<line x1="32" x2="342" y1="${y(v)}" y2="${y(v)}" stroke="#dce3e9" stroke-dasharray="3 3"/><text x="25" y="${y(v)+4}" text-anchor="end" font-size="10" fill="#637386">${v}</text>`).join('')}
    ${history.length > 1 ? `<polygon points="32,108 ${points} 342,108" fill="url(#chart-fill)"/><polyline points="${points}" fill="none" stroke="#087e83" stroke-width="2.5" stroke-linejoin="round"/>` : ''}
    <circle cx="${x(history.length-1)}" cy="${y(end.happiness)}" r="3.5" fill="#087e83"/>
    <text x="32" y="130" font-size="10" fill="#637386">${formatTime(history[0].timestamp)}</text>
    <text x="342" y="130" text-anchor="end" font-size="10" fill="#637386">${formatTime(end.timestamp)}</text></svg>`;
}
async function poll() {
  if (pollPromise) return pollPromise;
  pollPromise = (async () => {
    try {
      const data = await request('/api/city');
      renderCity(data); connection(true);
      await Promise.allSettled([
        request('/api/events').then(renderLog).catch(() => {
          if (!lastEvents.length) $('#event-log').innerHTML = '<div class="empty">Event log unavailable. Retrying.</div>';
        }),
        request('/api/city/history?limit=40').then(renderChart).catch(() => {
          if (!lastHistory.length) $('#chart').innerHTML = '<div class="empty">History unavailable. Retrying.</div>';
        })
      ]);
    } catch (error) { connection(false, error.message === 'Failed to fetch' || error.name === 'AbortError' ? '' : error.message); }
  })();
  try { await pollPromise; } finally { pollPromise = null; }
}
async function performAction(id, action) {
  if (busy || !city) return;
  try {
    const result = await request(`/api/districts/${encodeURIComponent(id)}/action`, {
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({action})
    });
    feedback(result.message);
    highlightId = id;
    clearTimeout(highlightTimer);
    updateCards();
    highlightTimer = setTimeout(() => { highlightId = null; updateCards(); }, 2500);
    await poll();
  } catch (error) { feedback(error.message || 'Action failed.', true); }
}
function renderDetail() {
  const d = city?.districts.find(item=>item.id === selected);
  if (!d) return;
  const key = JSON.stringify([d.id,d.powerOn,d.activeEvent]);
  if ($('#detail-content').dataset.key === key) {
    for (const [metric] of metrics) updateMetric($('#detail-content'),metric,d[metric]);
    return;
  }
  $('#detail-content').dataset.key = key;
  $('#detail-content').innerHTML = `<div class="district-title"><span class="district-icon">${icon(districtIcons[d.id])}</span>
    <div><h2>${escapeHtml(d.name)}</h2><span class="district-sub">Power ${d.powerOn ? 'on' : 'off'}</span></div></div>
    ${d.activeEvent ? `<div class="card-event">${escapeHtml(eventName(d.activeEvent.type))} · <span data-duration="${d.activeEvent.startedAt}">${duration(d.activeEvent.startedAt)}</span></div>` : '<p class="empty">No active events in this district.</p>'}
    <div class="district-metrics">${metrics.map(m=>metricMarkup(...m)).join('')}</div>
    <button class="refresh-note" id="go-controls">Go to district controls</button>`;
  for (const [key] of metrics) updateMetric($('#detail-content'),key,d[key]);
}
function inspect(id) {
  selected = id; renderDetail();
  if (!$('#detail').open) $('#detail').showModal();
}
document.addEventListener('click', e => {
  const action = e.target.closest('[data-action]');
  if (action) { performAction(action.dataset.id,action.dataset.action); return; }
  const inspectEl = e.target.closest('[data-inspect], .map-district');
  if (inspectEl) { inspect(inspectEl.dataset.inspect || inspectEl.dataset.district); return; }
  if (e.target.closest('#close-detail')) $('#detail').close();
  if (e.target.closest('#go-controls')) {
    const id = selected; $('#detail').close();
    $('#filter').value = 'all'; updateCards();
    document.querySelector(`[data-card="${id}"]`)?.scrollIntoView({behavior:'smooth',block:'center'});
    document.querySelector(`[data-inspect="${id}"]`)?.focus({preventScroll:true});
  }
  const nav = e.target.closest('.nav-link');
  if (nav) document.querySelectorAll('.nav-link').forEach(n=>n.classList.toggle('active',n===nav));
});
document.addEventListener('keydown', e => {
  const target = e.target.closest('.map-district');
  if (target && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); inspect(target.dataset.district); }
});
$('#detail').addEventListener('close', () => { selected = null; });
$('#filter').addEventListener('change', updateCards);
function updateClock() {
  $('#clock').textContent = formatTime(Date.now());
  document.querySelectorAll('[data-duration]').forEach(el=>{ el.textContent = duration(Number(el.dataset.duration)); });
}
updateClock();
setInterval(updateClock,1000);
poll();
setInterval(poll,2000);
