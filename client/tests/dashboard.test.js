const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const http = require('node:http');
const { spawn } = require('node:child_process');

test('metric levels and elapsed time use the specified boundaries', () => {
  const element = { textContent: '', addEventListener() {} };
  const context = vm.createContext({
    document: { querySelector: () => element, querySelectorAll: () => [], addEventListener() {} },
    location: { search: '' }, URLSearchParams, AbortController, Date,
    setInterval() {}, setTimeout() {}, clearTimeout() {},
    fetch: () => new Promise(() => {})
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8'), context);
  for (const [value, expected] of [[0,'low'],[39,'low'],[40,'medium'],[69,'medium'],[70,'high'],[100,'high']]) {
    assert.equal(vm.runInContext(`level(${value})`, context), expected);
  }
  assert.equal(vm.runInContext('duration(Date.now() + 1000)', context), '0s');
  assert.equal(vm.runInContext('duration(Date.now() - 65000)', context), '1m 5s');
});

test('map renders four selectable districts and dims powered-off areas', () => {
  const context = vm.createContext({ window: {} });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../map.js'), 'utf8'), context);
  const districts = ['residential','commercial','industrial','green'].map(id => ({
    id, name: id, powerOn: id !== 'green', activeEvent: null
  }));
  const svg = context.window.renderCityMap(districts);
  assert.equal((svg.match(/class="map-district"/g) || []).length, 4);
  assert.match(svg, /data-district="green"/);
  assert.match(svg, /opacity="0.4"/);
});

test('dashboard API actions, errors, events and history', async t => {
  const port = await new Promise(resolve => {
    const listener = http.createServer();
    listener.listen(0, '127.0.0.1', () => {
      const port = listener.address().port;
      listener.close(() => resolve(port));
    });
  });
  const child = spawn(process.execPath, [path.join(__dirname, '../../server/index.js')], {
    env: { ...process.env, PORT: String(port) }, stdio: ['ignore','pipe','pipe']
  });
  t.after(() => child.kill());
  await new Promise((resolve,reject) => {
    child.stdout.once('data', resolve);
    child.once('error', reject);
    child.once('exit', code => reject(new Error('Server exited: ' + code)));
  });
  const base = 'http://127.0.0.1:' + port;
  const city = await fetch(base + '/api/city').then(r => r.json());
  assert.equal(city.districts.length, 4);
  assert.equal(typeof city.summary.happiness, 'number');
  const act = action => fetch(base + '/api/districts/residential/action', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action })
  });
  assert.equal((await act('toggle_power')).status, 200);
  const trees = await act('plant_trees');
  assert.equal(trees.status, 400);
  assert.match((await trees.json()).error, /No power/);
  assert.equal((await act('toggle_power')).status, 200);
  assert.equal((await act('add_bus')).status, 200);
  const events = await fetch(base + '/api/events').then(r => r.json());
  assert.equal(events.length, 3);
  assert.equal(events[2].type, 'ACTION');
  const history = await fetch(base + '/api/city/history?limit=5').then(r => r.json());
  assert.ok(history.length >= 1 && history.length <= 5);
});
