/**
 * Automatisierter 3D-Karten-Okklusions-, Pad-Ebenheits- & Terrain-Vertex-Test (v0.762)
 * Prüft in echtem Three.js/WebGL über erlaubte Kamera-Grenzposen (yaw ±35°, pitch 36°–74°, dist 6.2–19.8):
 *  1. Jede Karte (Support, Front, NML-Token, Hand) liegt plan & auf exakter Pad-Höhe (kein Clipping, keine Neigung).
 *  2. Kein einziger Terrain-Vertex ragt innerhalb des Karten-Footprints über die Pad-Höhe hinaus.
 *  3. Raycast auf Zentrum + alle 4 Ecken jeder Karte trifft aus jeder Kamerapose als ERSTES die Karte selbst (0 Occluder).
 */
'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');
const assert = require('assert');
const { chromium } = require('playwright');

const WEB_DIR = path.join(__dirname, '..', 'Division_Command', 'web');
const MIME = {
  '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.json': 'application/json', '.glb': 'model/gltf-binary',
  '.hdr': 'application/octet-stream', '.woff2': 'font/woff2'
};

function startServer() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const clean = decodeURIComponent((req.url || '/').split('?')[0]);
      const fp = path.join(WEB_DIR, clean === '/' ? 'index.html' : clean);
      if (fs.existsSync(fp) && fs.statSync(fp).isFile()) {
        res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' });
        fs.createReadStream(fp).pipe(res);
      } else {
        res.writeHead(404); res.end('Not found');
      }
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, port: srv.address().port }));
  });
}

function assertScenery(f) {
  assert.ok(f, 'Szenen-Prüfung vorhanden');
  assert.strictEqual(f.scenery, 10, '10 Zelt- und Planenplätze erwartet');
  assert.strictEqual(f.tentSites, 5, '5 Plätze mit Feldzelten');
  assert.strictEqual(f.tarpSites, 5, '5 Plätze mit offenen Planen');
  assert.strictEqual(f.tents, 7, '3 große Feldzelte und 4 kleine Zelte');
  assert.strictEqual(f.tarps, 5, '5 abgespannte Planen');
  assert.strictEqual(f.visibleNets, 12, 'Alle Zelt- und Planenstoffe sind sichtbar');
  assert.strictEqual(f.garnished, 4, '4 Unterstände mit spärlicher Tarnnetz-Garnierung');
  assert.strictEqual(f.netsInsideSlots, 0, 'Kein Zelt innerhalb eines Karten-Pads');
  assert.strictEqual(f.padViolations, 0, 'Zelte, Pfosten und Abspannungen halten Abstand zu allen Pads');
  assert.strictEqual(f.edgeViolations, 0, 'Stoff bleibt innerhalb seiner Abmessungen');
  assert.strictEqual(f.geometryErrors, 0, 'Zeltgeometrie endlich und oberhalb des Bodens');
  assert.strictEqual(f.occlusionRisk, 0, 'Zelte und Planen verdecken auch bei 36° keine Karten');
  assert.strictEqual(f.guyErrors, 0, 'Abspannleinen verbinden befestigte Stoffpunkte mit Holzheringen am Boden');
  assert.ok(f.guyCount >= 60, 'Ausreichend viele Abspannleinen');
  assert.ok(f.maxHeight < 0.170, 'Zelte und Planen bleiben niedrig');
  assert.deepStrictEqual(f.forms, ['aframe', 'leanto', 'pup', 'ridge']);
  assert.deepStrictEqual(f.kinds, ['ammo', 'artillery', 'dugout', 'mortar', 'tent'].sort());
}

async function run() {
  const { srv, port } = await startServer();
  const url = 'http://127.0.0.1:' + port + '/';
  const browser = await chromium.launch({
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']
  });

  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 760 } });
    const page = await ctx.newPage();
    const unexpectedConsoleErrors = [];
    page.on('pageerror', (e) => unexpectedConsoleErrors.push('PAGEERROR: ' + e.message));
    page.on('console', (m) => {
      if (m.type() !== 'error') return;
      const loc = m.location() || {};
      const resource = loc.url || '';
      const audio404 = /Failed to load resource:.*\b404\b/.test(m.text()) &&
        (/\/(?:audio|sounds?|sfx|music)\//i.test(resource) || /\.(?:mp3|ogg|wav|m4a|aac|opus|flac)(?:[?#]|$)/i.test(resource));
      if (!audio404) unexpectedConsoleErrors.push(m.text() + (resource ? ' @ ' + resource : ''));
    });
    page.on('pageerror', (e) => console.error('PAGEERROR:', e.message));
    page.on('console', (m) => { if (m.type() === 'error') console.error('CONSOLE:', m.text()); });
    await page.addInitScript(() => {// Prüft Weltkoordinaten: kein Tarnnetz, Pfosten oder Abspannseil liegt auf einem Karten-Pad.
window.inspectSceneryFootprints = function () {
  const scene = window.DCTable3D.getScene();
  scene.updateMatrixWorld(true);
  const pads = [];
  const zs = [-4.28, -2.55, -1.14, 0.54, 1.92, 3.48];
  zs.forEach((z, r) => {
    for (let c = 0; c < 9; c++) {
      const support = r === 0 || r === 5, nml = r === 2 || r === 3;
      const x = support ? -4.8 + c * 1.2 : [-3.65, 0, 3.65][Math.floor(c / 3)] + ((c % 3) - 1) * (nml ? 0.96 : 1.06);
      pads.push({ x, z, hw: nml ? 0.364 : 0.49, hd: nml ? 0.364 : 0.67, y: support ? 0.02 : ((r === 1 || r === 4) ? -0.015 : 0) });
    }
  });
  [[6.08,-3.45],[6.08,-2],[6.08,2],[6.08,3.45]].forEach(p => pads.push({x:p[0],z:p[1],hw:.49,hd:.67,y:.05}));
  [[-6.08,-2.6],[-6.08,2.6]].forEach(p => pads.push({x:p[0],z:p[1],hw:.49,hd:1.55,y:.05}));
  const out = { scenery: 0, tentSites:0, tarpSites:0, tents:0, tarps:0, garnished:0,
    netsInsideSlots: 0, edgeViolations: 0, padViolations: 0, occlusionRisk: 0, geometryErrors: 0,
    minGap: Infinity, maxHeight: -Infinity, kinds: [], forms:[], visibleNets: 0, guyErrors:0, guyCount:0 };
  const margin = 0.08;
  const slope=1/Math.tan(36*Math.PI/180);
  scene.traverse(g => {
    if (g.name !== 'supportCamoScenery') return;
    out.scenery++;
    if(g.userData.shelterType==='tent')out.tentSites++;
    if(g.userData.shelterType==='tarp')out.tarpSites++;
    if (out.kinds.indexOf(g.userData.sceneryKind) < 0) out.kinds.push(g.userData.sceneryKind);
    if (out.forms.indexOf(g.userData.shelterForm) < 0) out.forms.push(g.userData.shelterForm);
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity,ytop=-Infinity;
    g.traverse(m => {
      if (!m.isMesh) return;
      const a=m.geometry.attributes.position, e=m.matrixWorld.elements;
      const canvas=m.name==='supportTentCanvas'||m.name==='supportTarpCanvas';
      const cloth=canvas||m.name==='supportCamoScrim';
      if(m.name==='supportTentCanvas')out.tents++;
      if(m.name==='supportTarpCanvas')out.tarps++;
      if(m.name==='supportCamoScrim')out.garnished++;
      if(canvas&&m.visible&&g.visible)out.visibleNets++;
      let inside=false,risk=false;
      let meshMinX=Infinity,meshMaxX=-Infinity,meshMinY=Infinity,meshMaxY=-Infinity,meshMinZ=Infinity,meshMaxZ=-Infinity;
      for(let i=0;i<a.count;i++){
        const lx=a.getX(i),ly=a.getY(i),lz=a.getZ(i);
        const x=e[0]*lx+e[4]*ly+e[8]*lz+e[12];
        const y=e[1]*lx+e[5]*ly+e[9]*lz+e[13];
        const z=e[2]*lx+e[6]*ly+e[10]*lz+e[14];
        if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(z)){out.geometryErrors++;break;}
        x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);ytop=Math.max(ytop,y);
        meshMinX=Math.min(meshMinX,lx);meshMaxX=Math.max(meshMaxX,lx);
        meshMinY=Math.min(meshMinY,ly);meshMaxY=Math.max(meshMaxY,ly);
        meshMinZ=Math.min(meshMinZ,lz);meshMaxZ=Math.max(meshMaxZ,lz);
        for(let k=0;k<pads.length;k++){
          const p=pads[k];
          const dx=Math.max(0,Math.abs(x-p.x)-p.hw), dz=Math.max(0,Math.abs(z-p.z)-p.hd);
          if(dx<=margin&&dz<=margin)inside=true;
          // Entfernte Pads können wegen der begrenzten Höhe ausgeschlossen werden.
          if(dx>.35||dz>.35)continue;
          const h=Math.max(0,y-(p.y+.040));
          if(h>0&&Math.hypot(dx,dz)<h*slope)risk=true;
        }
        if(cloth){
          if(Math.abs(lx)>.16||Math.abs(lz)>.18)out.edgeViolations++;
          if(ly<0||y-g.position.y<0)out.geometryErrors++;
        }
      }
      if(inside)out.padViolations++;
      if(risk)out.occlusionRisk++;
      if(canvas){
        const length=meshMaxZ-meshMinZ, height=meshMaxY;
        if(g.userData.shelterForm==='pup'){
          if(length<.095||length>.14||height<.05||height>.085)out.geometryErrors++;
        }else if(length<.18||length>.34||height>.17)out.geometryErrors++;
        if(g.userData.shelterType==='tent'&&meshMinY>.002)out.geometryErrors++;
      }
      if(m.name==='supportTentGuys'){
        const guys=m.userData.guys||[],sides=m.userData.sides||4;
        const canvasMesh=m.parent.children.find(c=>c.name==='supportTentCanvas'||c.name==='supportTarpCanvas');
        const poles=m.parent.children.find(c=>c.name==='supportTentPoles');
        if(!canvasMesh||!poles||guys.length<4||a.count!==guys.length*sides*2){out.guyErrors++;return;}
        const cp=canvasMesh.geometry.attributes.position,pp=poles.geometry.attributes.position;
        guys.forEach((guy,r)=>{
          out.guyCount++;
          const center=[0,1].map(end=>{
            const c=[0,0,0];
            for(let k=0;k<sides;k++){
              const i=r*sides*2+end*sides+k;
              c[0]+=a.getX(i)/sides;c[1]+=a.getY(i)/sides;c[2]+=a.getZ(i)/sides;
            }
            return c;
          });
          const start=center[0],end=center[1];
          let canvasDist=Infinity,stakeDist=Infinity;
          for(let i=0;i<cp.count;i++){
            const d=Math.hypot(cp.getX(i)-start[0],cp.getY(i)-start[1],cp.getZ(i)-start[2]);
            if(d<canvasDist)canvasDist=d;
          }
          for(let i=0;i<pp.count;i++){
            const d=Math.hypot(pp.getX(i)-end[0],pp.getY(i)-end[1],pp.getZ(i)-end[2]);
            if(d<stakeDist)stakeDist=d;
          }
          const run=Math.hypot(end[0]-start[0],end[2]-start[2]);
          const drop=start[1]-end[1];
          const angle=Math.atan2(drop,run)*180/Math.PI;
          if(canvasDist>.004||stakeDist>.012||end[1]<0||end[1]>.012||run<=0||
             Math.hypot(end[0]-guy.stake[0],end[1]-guy.stake[1],end[2]-guy.stake[2])>1e-5)out.guyErrors++;
          if(start[1]>.02&&(angle<25||angle>65))out.guyErrors++;
        });
      }
    });
    for(const p of pads){
      const dx=Math.max(0,p.x-p.hw-x1,x0-(p.x+p.hw));
      const dz=Math.max(0,p.z-p.hd-z1,z0-(p.z+p.hd));
      const gap=Math.hypot(dx,dz);
      out.minGap=Math.min(out.minGap,gap);
      if(gap===0)out.netsInsideSlots++;
    }
    out.maxHeight=Math.max(out.maxHeight,ytop-g.position.y);
  });
  // Abspannleinen müssen an fixierten Punkten des simulierten Stoffs hängen.
  const debug=window.DCTable3D.getSupportClothDebug();
  debug.forEach(d=>{if(!d.tent||!d.guysPinned)out.guyErrors++;});
  out.kinds.sort();out.forms.sort();
  return out;
};
});
    await page.addInitScript(() => {
      localStorage.setItem('dc_camera_prefs', JSON.stringify({ mode: '3d', enabled: false, autoFocus: true }));
      localStorage.setItem('dc_settings', JSON.stringify({ timeOfDay: 'day' }));
      localStorage.setItem('dc_tutorial_done', '1');
    });

    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#title-root', { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(800);
    await page.evaluate(() => {
      const t = document.getElementById('title-root'); if (t) t.click();
      const enter = document.getElementById('title-enter') || document.querySelector('#title-root button');
      if (enter) enter.click();
    });
    await page.waitForTimeout(700);
  await page.waitForTimeout(450);
  await page.evaluate(() => {
    const inp = document.querySelector('#setup-name, input[name="name"], #profile-setup input[type="text"]');
    if (inp && !inp.value) { inp.value = 'Test'; inp.dispatchEvent(new Event('input', { bubbles: true })); }
    const ok = document.getElementById('setup-ok');
    if (ok && ok.offsetParent) ok.click();
  });
  await page.waitForTimeout(450);
    await page.evaluate(() => {
      const goSingle = document.querySelector('#go-single, [data-go="single"], [data-screen="single"], #nav-single');
      if (goSingle) goSingle.click();
    });
    await page.waitForTimeout(700);
    await page.evaluate(() => { const r = document.getElementById('btn-single-ready'); if (r) r.click(); });
    await page.waitForTimeout(500);
    await page.evaluate(() => { const s = document.getElementById('btn-start'); if (s) s.click(); });
    await page.waitForFunction(() => window.DCTable3D && window.DCTable3D.isActive(), { timeout: 25000 });
    await page.waitForTimeout(1200);

    // DOM mit Test-Karten in ALLEN Zonen (enemy/my support, enemy/my front, enemy/my nml) befüllen,
    // damit der Okklusionstest jede einzelne Zone & Kartenposition real prüft!
    await page.evaluate(() => {
      function fillSlot(el, uid, name) {
        if (!el) return;
        el.classList.add('filled');
        el.setAttribute('data-uid', uid);
        el.innerHTML = '<div class="unit-name">' + name + '</div><div class="unit-stats">2 AP · A4/V5</div>';
      }
      const es = document.querySelectorAll('#enemy-support .slot');
      [0, 4, 8].forEach((i) => fillSlot(es[i], 't_es_' + i, 'Artillerie ' + i));
      const ms = document.querySelectorAll('#my-support .slot');
      [0, 4, 8].forEach((i) => fillSlot(ms[i], 't_ms_' + i, 'Flak ' + i));
      const ef = document.querySelectorAll('#enemy-front .slot');
      [0, 1, 4, 7, 8].forEach((i) => fillSlot(ef[i], 't_ef_' + i, 'Gegner-Front ' + i));
      const mf = document.querySelectorAll('#my-front .slot');
      [0, 1, 4, 7, 8].forEach((i) => fillSlot(mf[i], 't_mf_' + i, 'Meine Front ' + i));

      // NML-Tokens in beiden NML-Reihen (L, C, R)
      const enml = document.getElementById('enemy-nml');
      const mnml = document.getElementById('my-nml');
      if (enml) {
        ['L', 'C', 'R'].forEach((sec) => {
          const d = document.createElement('div');
          d.className = 'nml-cell filled';
          d.setAttribute('data-section', sec);
          d.setAttribute('data-row', '1');
          d.setAttribute('data-uid', 't_enml_' + sec);
          d.innerHTML = '<div class="unit-name">Mine ' + sec + '</div>';
          enml.appendChild(d);
        });
      }
      if (mnml) {
        ['L', 'C', 'R'].forEach((sec) => {
          const d = document.createElement('div');
          d.className = 'nml-cell filled';
          d.setAttribute('data-section', sec);
          d.setAttribute('data-row', '1');
          d.setAttribute('data-uid', 't_mnml_' + sec);
          d.innerHTML = '<div class="unit-name">Sperre ' + sec + '</div>';
          mnml.appendChild(d);
        });
      }
      if (window.DCTable3D) window.DCTable3D.syncBoard();
    });
    await page.waitForTimeout(800);

    const poses = [
      { yawDeg:   0, pitchDeg: 48, distance: 16.5, targetX: 0, targetZ: -0.20 }, // Standard
      { yawDeg: -35, pitchDeg: 36, distance: 16.5, targetX: 0, targetZ: -0.20 }, // Extrem links flach
      { yawDeg:  35, pitchDeg: 36, distance: 16.5, targetX: 0, targetZ: -0.20 }, // Extrem rechts flach
      { yawDeg:   0, pitchDeg: 36, distance: 19.8, targetX: 0, targetZ: -0.20 }, // Max-Zoom-Out flach
      { yawDeg: -35, pitchDeg: 74, distance:  9.0, targetX: 0, targetZ: -0.20 }, // Extrem steil links
      { yawDeg:  35, pitchDeg: 74, distance:  9.0, targetX: 0, targetZ: -0.20 }, // Extrem steil rechts
      { yawDeg:   0, pitchDeg: 35, distance: 10.5, targetX: 0, targetZ:  0.00 }  // Mittlerer Nah-Zoom
    ];

    const scenarios = [
      { name: 'seed-1944-default', cfg: { seed: 1944, baseBiome: 'weide' } },
      {
        name: 'merged-multi-slot-town',
        cfg: {
          seed: 1945, baseBiome: 'weide',
          slotTerrain: {
            'enemy:support': ['wald','wald','weide','stadt','stadt','weide','acker','acker','wald'],
            'enemy:front':   { L0:'wald', L1:'stadt', L2:'stadt', C0:'stadt', C1:'stadt', C2:'weide', R0:'acker', R1:'krater', R2:'krater' },
            'enemy:nml':     { L0:'stadt', L1:'stadt', L2:'stadt', C0:'stadt', C1:'stadt', C2:'stadt', R0:'krater', R1:'krater', R2:'wald' },
            'my:nml':        { L0:'stadt', L1:'stadt', L2:'stadt', C0:'stadt', C1:'stadt', C2:'weide', R0:'krater', R1:'krater', R2:'wald' },
            'my:front':      { L0:'weide', L1:'stadt', L2:'stadt', C0:'stadt', C1:'weide', C2:'weide', R0:'acker', R1:'acker', R2:'wald' },
            'my:support':    ['weide','weide','acker','acker','weide','weide','wald','wald','weide']
          }
        }
      }
    ];

    let totalViolations = 0;
    let totalPadViolations = 0;
    let totalRays = 0;

    for (const sc of scenarios) {
      const res = await page.evaluate(({ cfg, poses }) => {
        if (window.DCTable3D.setQuality) window.DCTable3D.setQuality('high');
          window.DCTable3D.setTerrainConfig(cfg);
        window.DCTable3D.syncBoard();
        return window.DCTable3D.verifyCardClearance(poses);
      }, { cfg: sc.cfg, poses });

      console.log('SCENARIO', sc.name, '-> cards:', res.cardCount, 'rays:', res.checkedRays,
        'occViolations:', res.violations.length, 'padViolations:', res.padViolations.length);
      if (res.padViolations.length) console.log('  PAD VIOLATIONS:', JSON.stringify(res.padViolations.slice(0, 10)));
      if (res.violations.length) console.log('  OCC VIOLATIONS (first 15):', JSON.stringify(res.violations.slice(0, 15)));
      totalViolations += res.violations.length;
      totalPadViolations += res.padViolations.length;
      totalRays += res.checkedRays;
    }

    assert.strictEqual(totalPadViolations, 0, 'Alle Karten-Pads müssen eben sein (0 Pad-Verletzungen)');
    assert.strictEqual(totalViolations, 0, 'Keine Karte darf aus irgendeiner erlaubten Kamerapose verdeckt sein (0 Okklusionen)');
    // Prüfe, dass Slot-Rahmen & detaillierte Feldstellungen wirklich gerendert & deterministisch sind
  const fortCheck = await page.evaluate(() => {
    const names = {};
    const scene = window.DCTable3D && window.DCTable3D.getScene ? window.DCTable3D.getScene() : null;
    if (scene) {
      scene.traverse((o) => {
        if (o && o.isMesh && o.name) names[o.name] = (names[o.name] || 0) + (o.isInstancedMesh ? o.count : 1);
      });
    }
    return names;
  });
  console.log('EMPLACEMENTS:', JSON.stringify({
    slotPlatform: fortCheck.slotPlatform || 0,
    trenchDuckboardStrip: fortCheck.trenchDuckboardStrip || 0,
    craterMesh: fortCheck.craterMesh || 0,
    trenchChannel: fortCheck.trenchChannel || 0,
    supportPitRing: fortCheck.supportPitRing || 0,
    supportCamoFrame: fortCheck.supportCamoFrame || 0,
    supportCamoNet: fortCheck.supportCamoNet || 0,
    fieldBase: fortCheck.fieldBase || 0,
    slotFrameWood: fortCheck.slotFrameWood || 0,
    sandbag: fortCheck.sandbag || 0,
    revetment: fortCheck.revetment || 0,
    duckboard: fortCheck.duckboard || 0,
    barbedWire: fortCheck.barbedWire || 0,
    ammoCrate: fortCheck.ammoCrate || 0,
    mgNest: fortCheck.mgNest || 0
  }));
  assert.ok(Object.keys(fortCheck).length > 0, '3D-Szene muss über DCTable3D.getScene() inspizierbar sein');
  {
    assert.strictEqual(fortCheck.slotFrameWood || 0, 0, 'Keine gezeichneten Slot-Gitterrahmen mehr');
    assert.strictEqual(fortCheck.slotPlatform || 0, 0, 'Keine repetitiven Paletten-/Leiter-Roste auf leeren Slots');
    assert.strictEqual(fortCheck.trenchDuckboardStrip || 0, 0, 'Keine rechteckigen Duckboard-Bretter auf leeren Slot-Böden');
    assert.ok((fortCheck.craterMesh || 0) >= 3, 'Modellierte Krater-Meshes (Trichter + Erdrand) müssen vorhanden sein');
    assert.ok((fortCheck.trenchChannel || 0) >= 10, 'Modellierte Graben- & Verbindungsgraben-Kanäle müssen vorhanden sein');
    assert.strictEqual(fortCheck.supportPitRing || 0, 0, 'Keine Erd-Ringgruben mehr auf Support-Slots');
    assert.strictEqual(fortCheck.supportCamoFrame || 0, 18, 'Alle 18 Support-Slots brauchen einen flachen Holzrahmen');
    assert.strictEqual(fortCheck.supportCamoNet || 0, 0, 'Keine flachen Tarnnetze mehr');
    assert.strictEqual(fortCheck.supportTentCanvas || 0, 7, '7 Feldzelte');
    assert.strictEqual(fortCheck.supportTarpCanvas || 0, 5, '5 offene Planenunterstände');
    assert.strictEqual(fortCheck.supportCamoScrim || 0, 4, '4 Unterstände mit spärlicher Tarnung');
    assert.strictEqual(fortCheck.supportTentPoles || 0, 12, 'Pfosten und Heringe für alle Unterstände');
    assert.strictEqual(fortCheck.supportTentGuys || 0, 12, 'Abspannleinen für alle Unterstände');
    {
      const camo = await page.evaluate(() => {
        function inspect() {
          const out = { total: 0, errors: [], visibleFrames: 0, visibleNets: 0 };
          const scene = window.DCTable3D.getScene();
          scene.updateMatrixWorld(true);
          const cards = [];
          scene.traverse(o => { if (o.userData && o.userData.kind === 'card' && o.userData.section === 'support') cards.push(o); });
          scene.traverse(o => {
            if (o.name === 'supportCamoPosition') {
              out.total++;
              const parts = o.userData.slotKey.split(':');
              const dom = document.querySelectorAll('#' + parts[0] + '-support .slot')[Number(parts[2])];
              const occupied = !!(dom && dom.classList.contains('filled') && dom.getAttribute('data-uid'));
              let maxAbove = -Infinity;
              o.traverse(m => {
                if (!m.isMesh) return;
                if (m.name !== 'supportCamoFrame') out.errors.push(o.userData.slotKey + ':unexpected:' + m.name);
                if (m.name === 'supportCamoFrame') {
                  if (m.visible === occupied) out.errors.push(o.userData.slotKey + ':visibility');
                  if (m.visible) out.visibleFrames++;
                }
                const pos = m.geometry.attributes.position;
                const idx = m.geometry.index;
                const tris = idx ? idx.count / 3 : pos.count / 3;
                for (let i = 0; i < pos.count; i++) {
                  maxAbove = Math.max(maxAbove, pos.getY(i));
                  if (!Number.isFinite(pos.getX(i)) || !Number.isFinite(pos.getY(i)) || !Number.isFinite(pos.getZ(i)) ||
                      Math.abs(pos.getX(i)) > 0.46 || Math.abs(pos.getZ(i)) > 0.64) {
                    if (out.errors.indexOf(o.userData.slotKey + ':outside') < 0) out.errors.push(o.userData.slotKey + ':outside');
                  }
                }
                // Das Innere des Holzrahmens bleibt frei.
                for (let t = 0; t < tris; t++) {
                  let cx = 0, cz = 0;
                  for (let k = 0; k < 3; k++) {
                    const v = idx ? idx.getX(t * 3 + k) : t * 3 + k;
                    cx += pos.getX(v) / 3; cz += pos.getZ(v) / 3;
                  }
                  if (Math.abs(cx) < 0.40 && Math.abs(cz) < 0.58) { out.errors.push(o.userData.slotKey + ':interior'); break; }
                }
              });
              if (!(maxAbove < 0.020)) out.errors.push(o.userData.slotKey + ':height ' + maxAbove);
              cards.forEach(c => {
                if (Math.abs(c.position.x - o.position.x) < 0.01 && Math.abs(c.position.z - o.position.z) < 0.01) {
                  if (!occupied) out.errors.push(o.userData.slotKey + ':card');
                }
              });
            }
          });
          scene.traverse(o => {
            if (o.name !== 'supportCamoScenery') return;
            o.traverse(m => {
              if (!m.isMesh || (m.name !== 'supportTentCanvas' && m.name !== 'supportTarpCanvas' && m.name !== 'supportCamoScrim')) return;
              const g = m.geometry, bs = g.boundingSphere;
              let finite = true;
              for (const key of ['position', 'normal']) {
                const a = g.attributes[key];
                if (!a) { finite = false; continue; }
                for (let i = 0; i < a.array.length; i++) if (!Number.isFinite(a.array[i])) { finite = false; break; }
              }
              if (!finite || !bs || !Number.isFinite(bs.radius) || bs.radius <= 0) out.errors.push(o.userData.slotKey + ':' + m.name + ':bounds');
              const d = m.customDepthMaterial;
              const canvas = m.name === 'supportTentCanvas' || m.name === 'supportTarpCanvas';
              const shadowOK = canvas
                ? !!(d && !d.map && !d.alphaMap && d.alphaTest === 0)
                : !!(d && d.map && d.map === m.material.map && d.alphaTest === m.material.alphaTest);
              if (!shadowOK) out.errors.push(o.userData.slotKey + ':' + m.name + ':depth');
              if (!m.visible || !o.visible) out.errors.push(o.userData.slotKey + ':' + m.name + ':scenery-hidden');
              if (canvas) {
                if (m.visible) out.visibleNets++;
                if (!m.material.map || m.material.transparent) out.errors.push(o.userData.slotKey + ':alpha');
              }
            });
          });
          out.footprints = window.inspectSceneryFootprints();
          return out;
        }
        const before = inspect();
        const el = document.querySelectorAll('#my-support .slot')[2];
        const savedClass = el.className, savedUid = el.getAttribute('data-uid'), savedHtml = el.innerHTML;
        el.classList.add('filled');
        el.setAttribute('data-uid', 't_camo_toggle');
        el.innerHTML = '<div class="unit-name">Tarnnetz-Test</div><div class="unit-stats">2 AP · A4/V5</div>';
        window.DCTable3D.syncBoard();
        const during = inspect();
        window.DCTable3D.setTerrainConfig(window.DCTable3D.getTerrainConfig());
        const rebuilt = inspect();
        el.className = savedClass;
        if (savedUid == null) el.removeAttribute('data-uid'); else el.setAttribute('data-uid', savedUid);
        el.innerHTML = savedHtml;
        window.DCTable3D.syncBoard();
        const after = inspect();
        return { before, during, rebuilt, after };
      });
      console.log('SUPPORT_CAMO:', JSON.stringify(camo));
      [camo.before, camo.during, camo.rebuilt, camo.after].forEach(function (c) {
        assert.strictEqual(c.total, 18, '18 Support-Stellungen erwartet');
        assert.deepStrictEqual(c.errors, [], 'Support-Rahmen: Belegung, Höhe und freies Inneres');
        assert.strictEqual(c.visibleNets, 12, '12 sichtbare Zelt- und Planenstoffe');
        assertScenery(c.footprints);
      });
      assert.strictEqual(camo.during.visibleFrames, camo.before.visibleFrames - 1, 'Belegter Support-Slot blendet den Holzrahmen aus');
      assert.strictEqual(camo.rebuilt.visibleFrames, camo.during.visibleFrames, 'Rahmen-Status bleibt nach Neuaufbau erhalten');
      assert.strictEqual(camo.after.visibleFrames, camo.before.visibleFrames, 'Nach Entfernen der Karte erscheint der Holzrahmen wieder');
    }
    assert.ok((fortCheck.fieldBase || 0) >= 10, 'Feldtisch-/Kisten-Basen für Deck/Friedhof/Doktrinen müssen vorhanden sein');
    assert.ok((fortCheck.sandbag || 0) >= 500, 'Viele klein skalierte, gestaffelte Sandsäcke (Front & Support) müssen vorhanden sein');
    assert.ok(((fortCheck.masonryStone || 0) + (fortCheck.masonryBrick || 0)) >= 400, 'Häuser, Ruinen & Steinmauern müssen aus einzelnen Mauerwerk-Blöcken bestehen');
    assert.ok((fortCheck.revetment || 0) >= 60, 'Graben-Verplankungen/Stellungen müssen vorhanden sein');
    assert.ok((fortCheck.duckboard || 0) >= 20, 'Graben-Laufstege müssen vorhanden sein');
    assert.ok((fortCheck.barbedWire || 0) >= 10, 'Stacheldraht-Hindernisse müssen vorhanden sein');
    assert.ok((fortCheck.ammoCrate || 0) >= 4, 'Munitionskisten müssen vorhanden sein');
  }

  // Maßstab- & Deterministische Zerstörungs-Prüfung (inkl. Persistenz über Re-Render + 0 Okklusion mit Trümmern)
  const destTest = await page.evaluate(({ townCfg, poses }) => {
    const scale = window.DCTable3D.getScaleInfo ? window.DCTable3D.getScaleInfo() : null;
    const veg = window.DCTable3D.getVegetationStats ? window.DCTable3D.getVegetationStats() : null;
    window.DCTable3D.setQuality('high');
    window.DCTable3D.setTerrainConfig(townCfg);
    window.DCTable3D.syncBoard();
    const beforeState = window.DCTable3D.getDestructionState();
    // Zwei gezielte Treffer: Haus/Mauer in der Stadt + Sandsack-Brüstung am Frontgraben
    const hit1a = window.DCTable3D.applyDestructionHit(-1.05, 0.58, 0.42, 7771, { instantSettle: true });
    const hit2a = window.DCTable3D.applyDestructionHit(-0.45, 1.04, 0.36, 7772, { instantSettle: true });
    const afterA = window.DCTable3D.getDestructionState();

    // Persistenz über Re-Render (Qualitätswechsel medium -> high)
    window.DCTable3D.setQuality('medium');
    window.DCTable3D.setQuality('high');
    const afterRerender = window.DCTable3D.getDestructionState();

    // Okklusions- & Pad-Check MIT liegenden Trümmern
    const postOcc = window.DCTable3D.verifyCardClearance(poses);

    // Zweiter Durchlauf mit identischem Seed & Treffern -> bit-identische LAN-Deterministik!
    window.DCTable3D.setTerrainConfig(townCfg);
    window.DCTable3D.syncBoard();
    const hit1b = window.DCTable3D.applyDestructionHit(-1.05, 0.58, 0.42, 7771, { instantSettle: true });
    const hit2b = window.DCTable3D.applyDestructionHit(-0.45, 1.04, 0.36, 7772, { instantSettle: true });

    return {
      scale,
      veg,
      beforeTotal: beforeState.totalDestructibles,
      hit1a, hit2a, hit1b, hit2b,
      afterA: { hitCount: afterA.hitCount, removedCount: afterA.removedCount, rubbleCount: afterA.rubbleCount },
      afterRerender: { hitCount: afterRerender.hitCount, removedCount: afterRerender.removedCount, rubbleCount: afterRerender.rubbleCount },
      postOccViolations: postOcc.violations.length,
      postPadViolations: postOcc.padViolations.length
    };
  }, { townCfg: scenarios[1].cfg, poses });

  console.log('SCALE_INFO:', JSON.stringify(destTest.scale));
  console.log('VEG_STATS:', JSON.stringify(destTest.veg));
  console.log('DESTRUCTION:', JSON.stringify({
    beforeTotal: destTest.beforeTotal,
    hit1Removed: destTest.hit1a.removedCount,
    hit2Removed: destTest.hit2a.removedCount,
    afterRerender: destTest.afterRerender,
    postOccViolations: destTest.postOccViolations,
    postPadViolations: destTest.postPadViolations
  }));

  assert.ok(destTest.scale && destTest.scale.metresPerUnit === 18, 'Weltmaßstab muss 18 m/Einheit sein');
  assert.ok(destTest.scale.sandbagLengthU > 0.03 && destTest.scale.sandbagLengthU < 0.08, 'Sandsack-Länge muss im Haus-Maßstab klein sein (< 0.08 u)');
  assert.ok(destTest.scale.sandbagLengthU < destTest.scale.houseStoreyU * 0.5, 'Sandsack muss deutlich kleiner als ein halbes Hausgeschoss sein');
  assert.ok(destTest.hit1a.removedCount >= 8, 'Treffer am Gebäude muss eine Gruppe einzelner Steine herausbrechen');
  assert.ok(destTest.hit2a.removedCount >= 4, 'Treffer an der Brüstung muss Sandsäcke herausbrechen');
  assert.strictEqual(destTest.afterRerender.hitCount, destTest.afterA.hitCount, 'Zerstörung muss nach Re-Render erhalten bleiben');
  assert.strictEqual(destTest.afterRerender.removedCount, destTest.afterA.removedCount, 'Anzahl zerstörter Blöcke muss nach Re-Render identisch sein');
  assert.deepStrictEqual(destTest.hit1a.removedIds, destTest.hit1b.removedIds, 'LAN-Deterministik: identischer Treffer muss exakt dieselben Blöcke entfernen');
  assert.deepStrictEqual(destTest.hit1a.rubble, destTest.hit1b.rubble, 'LAN-Deterministik: identischer Treffer muss exakt dieselben Trümmer-Ruhelagen erzeugen');
  assert.deepStrictEqual(destTest.hit2a.removedIds, destTest.hit2b.removedIds, 'LAN-Deterministik: Sandsack-Treffer muss exakt dieselben Säcke entfernen');
  assert.strictEqual(destTest.postOccViolations, 0, 'Auch mit liegenden Trümmern: 0 Karten-Okklusionen');
  assert.strictEqual(destTest.postPadViolations, 0, 'Auch mit liegenden Trümmern: 0 Pad-Verletzungen');
  assert.ok(destTest.veg && destTest.veg.heroTrees >= 20, 'Mindestens 20 Hero-Bäume erwartet');
  assert.ok(destTest.veg.bgTrees >= 100, 'Mindestens 100 Hintergrundbäume erwartet');
  assert.ok(destTest.veg.hedgeBushes >= 80, 'Mindestens 80 Bocage-Heckenbüsche erwartet');
  assert.ok(destTest.veg.grassTufts >= 5000, 'Mindestens 5000 Grasbüschel erwartet');
  assert.ok(destTest.veg.weedClumps >= 200, 'Mindestens 200 Wildgras-/Unkrautbüschel erwartet');
  assert.ok(destTest.veg.maxTreeH >= 0.45 && destTest.veg.maxTreeH <= 1.50, 'Baumhöhe muss im 18 m/u-Maßstab realistisch sein (8–27 m)');

  const blastTest = await page.evaluate((poses) => {
    const T = window.DCTable3D;
    function sample(label) {
      const dbg = T.getSupportClothDebug();
      const occ = T.verifyCardClearance(poses);
      let maxY = -Infinity, minY = Infinity, nan = false, maxLift = 0, maxDev = 0;
      dbg.forEach(d => {
        if (!d.active || !d.visible) return;
        if (d.nan) nan = true;
        maxY = Math.max(maxY, d.maxY);
        minY = Math.min(minY, d.minY);
        maxLift = Math.max(maxLift, d.lift || 0);
        maxDev = Math.max(maxDev, d.dev || 0);
      });
      T.getScene().traverse(m => {
        if ((m.name !== 'supportTentCanvas' && m.name !== 'supportTarpCanvas' && m.name !== 'supportCamoScrim') || !m.visible) return;
        const g = m.geometry, a = g.attributes.position.array;
        const bs = g.boundingSphere;
        if (!bs || !Number.isFinite(bs.radius)) nan = true;
        for (let i = 0; i < a.length; i += 3) {
          if (!Number.isFinite(a[i]) || !Number.isFinite(a[i + 1]) || !Number.isFinite(a[i + 2])) { nan = true; break; }
          if (a[i + 1] >= 0.170 || a[i + 1] < 0) nan = true;
          if (Math.abs(a[i]) > 0.18 || Math.abs(a[i + 2]) > 0.18) nan = true;
        }
      });
      return { label, nan, maxY, minY, maxLift, maxDev, occ: occ.violations.length, pad: occ.padViolations.length,
        scenery: window.inspectSceneryFootprints(),
        near: dbg.filter(d => d.visible && d.z > 0).map(d => [d.key, +d.maxY.toFixed(4), +(d.lift||0).toFixed(4), +(d.dev||0).toFixed(4)]) };
    }
    T.stepSupportClothFrames(1);
    if (T.setSupportWind) T.setSupportWind('calm');
    T.stepSupportClothFrames(90);
    const calm = sample('calm');
    if (T.setSupportWind) T.setSupportWind('strong');
    T.stepSupportClothFrames(90);
    const strong = sample('strong');
    if (T.setSupportWind) T.setSupportWind(1);
    const el = document.querySelectorAll('#my-support .slot')[1];
    const savedClass = el.className, savedUid = el.getAttribute('data-uid'), savedHtml = el.innerHTML;
    el.classList.add('filled');
    el.setAttribute('data-uid', 't_camo_blast');
    el.innerHTML = '<div class="unit-name">Blast</div>';
    T.syncBoard();
    const before = sample('before');
    T.applyDestructionHit(-1.8, 4.30, 0.42, 4242);
    const frames = [];
    let done = 0;
    [6, 18, 24, 40, 66, 90].forEach(f => {
      T.stepSupportClothFrames(f - done); done = f;
      frames.push(sample('f' + f));
    });
    T.stepSupportClothFrames(300);
    const settled = sample('settled');
    let occSlotHidden = false;
    T.getScene().traverse(o => {
      if (o.name === 'supportCamoPosition' && o.userData.slotKey === 'my:support:1') {
        occSlotHidden = o.children.length === 1 && o.children[0].name === 'supportCamoFrame' && !o.children[0].visible;
      }
    });
    el.className = savedClass;
    if (savedUid == null) el.removeAttribute('data-uid'); else el.setAttribute('data-uid', savedUid);
    el.innerHTML = savedHtml;
    T.syncBoard();
    return { calm, strong, before, frames, settled, occupiedHidden: occSlotHidden };
  }, poses);
  console.log('CLOTH_BLAST:', JSON.stringify({
    calmDev: blastTest.calm.maxDev, strongDev: blastTest.strong.maxDev,
    peakLift: Math.max.apply(null, blastTest.frames.map(f => f.maxLift)),
    settledDev: blastTest.settled.maxDev,
    occupiedHidden: blastTest.occupiedHidden,
    samples: [blastTest.before].concat(blastTest.frames, [blastTest.settled]).map(s => ({ l: s.label, maxY: +s.maxY.toFixed(4), minY: +s.minY.toFixed(4), lift: +s.maxLift.toFixed(4), dev: +s.maxDev.toFixed(4), nan: s.nan, occ: s.occ, pad: s.pad }))
  }));
  assert.ok(blastTest.strong.maxDev > blastTest.calm.maxDev, 'Starker Wind muss die Zeltplane stärker bewegen als ruhiger Wind');
  assert.ok(blastTest.strong.maxDev > 0.00005 && blastTest.strong.maxDev < 0.006, 'Wind erzeugt nur leichte Wellen auf der festen Zeltplane');
  assert.ok(Math.max.apply(null, blastTest.frames.map(f => f.maxLift)) > 0.006, 'Druckwelle muss die Zeltplanen sichtbar ausbeulen');
  [blastTest.calm, blastTest.strong, blastTest.before].concat(blastTest.frames, [blastTest.settled]).forEach(s => {
    assert.ok(!s.nan, 'Tarnnetz-Physik ohne NaN (' + s.label + ')');
    assert.ok(s.maxY < 0.170, 'Zelte und Planen bleiben niedrig (' + s.label + ' ' + s.maxY + ')');
    assert.ok(s.minY > -0.002, 'Tarnnetz nicht unter dem Boden (' + s.label + ')');
    assert.strictEqual(s.occ, 0, 'Keine Okklusion während Wind/Druckwelle (' + s.label + ')');
    assert.strictEqual(s.pad, 0, 'Keine Pad-Verletzung während Wind/Druckwelle (' + s.label + ')');
    assertScenery(s.scenery);
  });
  assert.ok(blastTest.settled.maxDev < 0.004, 'Zeltplanen beruhigen sich nach der Druckwelle');
  assert.ok(blastTest.occupiedHidden, 'Belegter Support-Slot blendet während der Druckwelle nur seinen Holzrahmen aus');

  assert.deepStrictEqual(unexpectedConsoleErrors, [], 'Keine Konsolenfehler außer bekannter Audio-404');
  console.log('CONSOLE_ERRORS:', JSON.stringify(unexpectedConsoleErrors));
  console.log('test_table_3d_occlusion: OK (' + totalRays + ' Raycasts, 0 Okklusionen, 0 Pad-Verletzungen)');
  } finally {
    await browser.close();
    srv.close();
  }
}

run().catch((err) => { console.error(err); process.exit(1); });
