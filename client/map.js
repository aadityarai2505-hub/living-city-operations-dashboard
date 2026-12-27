// A small isometric city illustration. Coordinates are local to the map plane.
window.renderCityMap = function renderCityMap(districts) {
  const byId = Object.fromEntries(districts.map(d => [d.id, d]));
  const tiles = [
    { id: 'industrial', x: 0, y: 0, land: '#53606b', edge: '#7d8b91', label: [380, 18] },
    { id: 'residential', x: 0, y: 140, land: '#476b70', edge: '#75a3a1', label: [105, 170] },
    { id: 'commercial', x: 140, y: 0, land: '#496575', edge: '#7897a5', label: [655, 170] },
    { id: 'green', x: 140, y: 140, land: '#396b5d', edge: '#6b9e7b', label: [380, 317] }
  ];
  const point = (x, y, z = 0) => [380 + (x - y) * 1.12, 28 + (x + y) * .49 - z];
  const coords = points => points.map(p => point(...p).map(n => n.toFixed(1)).join(',')).join(' ');
  const poly = (points, fill, extra = '') => `<polygon points="${coords(points)}" fill="${fill}" ${extra}/>`;
  const line = (a, b, stroke, width = 1, extra = '') => {
    const [x1, y1] = point(...a), [x2, y2] = point(...b);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${width}" ${extra}/>`;
  };
  let art = '';
  art += poly([[0,280],[280,280],[280,280,-11],[0,280,-11]], '#263e4a');
  art += poly([[280,0],[280,280],[280,280,-11],[280,0,-11]], '#304b55');
  art += poly([[0,0],[280,0],[280,280],[0,280]], '#293e4a', 'stroke="#64818a" stroke-width="1.3"');
  art += line([140,0],[140,280], '#91a2a5', 1.2, 'stroke-dasharray="4 5"');
  art += line([0,140],[280,140], '#91a2a5', 1.2, 'stroke-dasharray="4 5"');
  for (const t of tiles) {
    const {x,y} = t;
    art += `<g opacity="${byId[t.id]?.powerOn === false ? .4 : 1}">`;
    art += poly([[x+6,y+6],[x+134,y+6],[x+134,y+134],[x+6,y+134]], t.land, `stroke="${t.edge}" stroke-width="1"`);
    for (let k=32;k<130;k+=32) {
      art += line([x+k,y+7],[x+k,y+133], t.edge, .5, 'opacity=".25"');
      art += line([x+7,y+k],[x+133,y+k], t.edge, .5, 'opacity=".25"');
    }
    art += '</g>';
  }
  const objects = [];
  const building = (x,y,w,d,h,roof,left,right,kind='normal') => {
    let s = poly([[x,y],[x+w,y],[x+w,y+d],[x,y+d]], '#172c35', 'opacity=".35"');
    s += poly([[x,y+d,0],[x+w,y+d,0],[x+w,y+d,h],[x,y+d,h]], left);
    s += poly([[x+w,y,0],[x+w,y+d,0],[x+w,y+d,h],[x+w,y,h]], right);
    s += poly([[x,y,h],[x+w,y,h],[x+w,y+d,h],[x,y+d,h]], roof, 'stroke="#bdd0cc" stroke-width=".65"');
    for (let z=5;z<h-2;z+=6) {
      for (let a=3;a<w-2;a+=6) {
        s += poly([[x+a,y+d+.1,z],[x+a+2.5,y+d+.1,z],[x+a+2.5,y+d+.1,z+2.3],[x+a,y+d+.1,z+2.3]], '#b8e3dc', 'opacity=".76"');
      }
      for (let a=3;a<d-2;a+=6) {
        s += poly([[x+w+.1,y+a,z],[x+w+.1,y+a+2.5,z],[x+w+.1,y+a+2.5,z+2.3],[x+w+.1,y+a,z+2.3]], '#a5c8ce', 'opacity=".65"');
      }
    }
    if (kind === 'tower') s += poly([[x+4,y+4,h+.5],[x+w-4,y+4,h+.5],[x+w-4,y+d-4,h+.5],[x+4,y+d-4,h+.5]], '#718d99', 'stroke="#b8cbd0" stroke-width=".7"');
    if (kind === 'factory') {
      for (let a=5;a<w-3;a+=7) s += line([x+a,y+2,h+.5],[x+a,y+d-2,h+.5], '#e0b77d', 1.5);
    }
    return s;
  };
  const tree = (x,y,scale=1) => {
    const [cx,cy] = point(x,y);
    const r = 6*scale, h = 12*scale;
    return `<ellipse cx="${cx+2}" cy="${cy+1}" rx="${r+3}" ry="${r*.45}" fill="#1e3934" opacity=".5"/>
      <path d="M${cx} ${cy}v-${h}" stroke="#a88b65" stroke-width="2.2"/>
      <path d="M${cx-r} ${cy-h+2} Q${cx-r-1} ${cy-h-4} ${cx} ${cy-h-r} Q${cx+r+2} ${cy-h-4} ${cx+r} ${cy-h+2} Q${cx} ${cy-h+8} ${cx-r} ${cy-h+2}" fill="#76b885"/>
      <path d="M${cx} ${cy-h-r} Q${cx+r+2} ${cy-h-4} ${cx+r} ${cy-h+2} Q${cx+2} ${cy-h+6} ${cx} ${cy-h+4}Z" fill="#469463"/>`;
  };
  const addBuilding = (id,x,y,w,d,h,colors,kind) => objects.push({id, depth:x+y+w+d, svg:building(x,y,w,d,h,...colors,kind)});
  const addTree = (id,x,y,s) => objects.push({id, depth:x+y, svg:tree(x,y,s)});
  const industry = ['#87969a','#596e78','#405662'];
  const home = ['#8caaa4','#627f7b','#4d6a68'];
  const office = ['#8faeb9','#5e8293','#416575'];
  [[15,18,40,25,19],[65,16,48,32,22],[16,60,40,48,17],[70,66,49,46,24]].forEach(v=>addBuilding('industrial',...v,industry,'factory'));
  [[155,16,23,25,44],[188,16,23,26,33],[220,20,31,28,39],[155,63,30,35,31],[197,63,27,38,42],[233,67,24,34,27]].forEach(v=>addBuilding('commercial',...v,office,'tower'));
  [[16,155,25,24,17],[53,156,24,23,21],[91,156,26,24,16],[19,193,25,26,22],[55,195,25,24,17],[94,194,24,25,20],[20,232,24,24,18],[57,234,25,22,20],[96,233,22,22,15]].forEach(v=>addBuilding('residential',...v,home,'normal'));
  for (const [x,y] of [[151,151],[174,155],[199,151],[225,156],[249,151],[156,178],[183,181],[211,176],[239,183],[261,174],[151,207],[174,208],[201,203],[229,210],[252,204],[159,237],[185,240],[212,234],[239,238],[260,231],[170,258],[199,262],[225,258],[251,259]]) addTree('green',x,y,.8+(x%4)*.1);
  [[12,184],[82,184],[125,224],[43,263],[87,263]].forEach(([x,y])=>addTree('residential',x,y,.8));
  [[126,23],[126,53],[127,87],[127,119]].forEach(([x,y])=>addTree('industrial',x,y,.65));
  objects.sort((a,b)=>a.depth-b.depth);
  for (const o of objects) art += `<g opacity="${byId[o.id]?.powerOn === false ? .38 : 1}">${o.svg}</g>`;
  let hit = '';
  for (const t of tiles) {
    const d = byId[t.id];
    if (!d) continue;
    const [lx,ly] = t.label, width = d.name.length * 6.4 + 26;
    const color = d.activeEvent ? '#f3b64b' : d.powerOn ? '#70d6c6' : '#a6b2ba';
    const x = lx-width/2;
    hit += `<g class="map-district" data-district="${t.id}" role="button" tabindex="0" aria-label="Inspect ${d.name}">
      <polygon class="tile" points="${coords([[t.x+6,t.y+6],[t.x+134,t.y+6],[t.x+134,t.y+134],[t.x+6,t.y+134]])}" fill="transparent"/>
      <rect x="${x}" y="${ly}" width="${width}" height="22" rx="6" fill="#192d3a" stroke="${color}" stroke-opacity=".8"/>
      <circle cx="${x+10}" cy="${ly+11}" r="3" fill="${color}"/>
      <text x="${x+18}" y="${ly+14.5}" fill="#eaf5f4" font-size="10.5" font-weight="650">${d.name}</text>
    </g>`;
  }
  return `<svg viewBox="0 0 760 345" xmlns="http://www.w3.org/2000/svg" aria-label="Isometric map of four city districts">
    <defs><pattern id="map-grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#8babb6" stroke-opacity=".11" stroke-width="1"/></pattern>
    <radialGradient id="map-glow"><stop stop-color="#31525e"/><stop offset="1" stop-color="#172b3a"/></radialGradient></defs>
    <rect width="760" height="345" fill="url(#map-glow)"/><rect width="760" height="345" fill="url(#map-grid)"/>
    <g pointer-events="none">${art}</g>${hit}</svg>`;
};
