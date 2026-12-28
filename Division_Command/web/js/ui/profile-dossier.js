/**
 * v0.748: Profilansicht (Offiziersakte) in zwei Zuständen.
 *  - Charakterwahl: noch kein Offizier angelegt (Erststart #scr-setup) oder ein weiterer Offizier wird angelegt.
 *    Hier stehen alle Porträt-Bausteine (Nation, Person, Uniform, Kopfbedeckung, Narben, Blickrichtung) zur Wahl.
 *  - Charakterbildschirm (festgelegt): Sobald ein Offizier angelegt ist, ist sein Porträt festgelegt. Die Auswahl
 *    aller Bilder ist ausgeblendet und jede Änderung am Porträt wird abgefangen. Stattdessen zeigt die Akte das
 *    gewählte Porträt, Name/Rufname, die Statistiken (Gefechts- & Dienstbilanz) und die ausgestellten Orden und
 *    Spangen. Erst „Charakter löschen“ (mit Bestätigung) oder „Spielstand zurücksetzen“ gibt die Wahl wieder frei.
 * Gespeicherte Offiziere aus dc_users ohne eigenes Merkmal gelten als festgelegt; nur avatarLocked === false
 * (ausdrücklich offen) zeigt die Auswahl. Kein neuer Speicherschlüssel (Tutorial schreibt nichts zusätzlich).
 */
(function (root) {
  'use strict';
  var doc = root.document;
  if (!doc) return;

  var creating = null; // { name: string } während ein weiterer Offizier gewählt wird
  var PICK_IDS = ['user-nations', 'user-faces', 'user-uniforms', 'user-hats', 'user-scars', 'user-ages'];

  function bridge() { return root.DCKitBridge || null; }
  function users() { var b = bridge(); return b ? b.loadUsers() : []; }
  function activeUser() {
    var list = users();
    var id = null;
    try { id = root.localStorage.getItem('dc_user_active'); } catch (e) { id = null; }
    return list.filter(function (u) { return u && u.id === id; })[0] || list[0] || null;
  }
  /** Ein gespeicherter Offizier ist festgelegt, außer er wurde ausdrücklich offen gelassen. */
  function isLocked(u) { return !!u && u.avatarLocked !== false; }
  /** Aktueller Zustand der Benutzerseite: 'wahl' oder 'akte'. */
  function mode() {
    if (creating) return 'wahl';
    var u = activeUser();
    return u && isLocked(u) ? 'akte' : 'wahl';
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------------- Bausteine der Akte ---------------- */
  function ensureParts(scr) {
    var prev = scr.querySelector('.char-preview');
    if (prev && !doc.getElementById('user-dossier-id')) {
      var id = doc.createElement('div');
      id.id = 'user-dossier-id';
      id.className = 'dossier-id';
      prev.insertBefore(id, prev.firstChild);
      var lock = doc.createElement('p');
      lock.id = 'user-portrait-lock';
      lock.className = 'dossier-lock';
      lock.textContent = 'Porträt festgelegt · änderbar erst nach Löschen des Charakters oder der Daten';
      prev.appendChild(lock);
      var del = doc.createElement('button');
      del.type = 'button';
      del.id = 'user-delete';
      del.className = 'dossier-delete danger';
      del.textContent = 'Charakter löschen';
      del.title = 'Diesen Offizier mit Statistik und Auszeichnungen löschen und das Porträt neu wählen';
      del.onclick = openDeleteDialog;
      prev.appendChild(del);
    }
    if (!doc.getElementById('profile-stats')) {
      var st = doc.createElement('section');
      st.id = 'profile-stats';
      st.className = 'profile-stats';
      st.setAttribute('aria-labelledby', 'profile-stats-title');
      scr.appendChild(st);
    }
    if (!doc.getElementById('user-create-head')) {
      var head = doc.createElement('div');
      head.id = 'user-create-head';
      head.className = 'dossier-create-head';
      var fields = scr.querySelector('.char-fields');
      if (fields) fields.parentNode.insertBefore(head, fields);
      var cancel = doc.createElement('button');
      cancel.type = 'button';
      cancel.id = 'user-create-cancel';
      cancel.className = 'dossier-cancel';
      cancel.textContent = 'Auswahl abbrechen';
      cancel.onclick = cancelCreate;
      head.appendChild(cancel);
    }
  }

  function nationLabel(id) {
    try {
      var P = root.DCPortrait;
      var list = P && P.nations ? P.nations() : [];
      for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i].label || id;
    } catch (e) { /* Kennung */ }
    return id || '—';
  }

  function renderIdentity(u) {
    var box = doc.getElementById('user-dossier-id');
    if (!box || !u) return;
    var rank = '';
    try { rank = root.DCPortrait ? root.DCPortrait.rankMeta(u.rank || 'Fhr').title : ''; } catch (e) { rank = ''; }
    var html = '<p class="dossier-kicker">Offiziersakte</p>' +
      '<p class="dossier-name">' + esc(u.name) + '</p>' +
      (u.callsign ? '<p class="dossier-call">»' + esc(u.callsign) + '«</p>' : '') +
      '<p class="dossier-meta">' + esc(rank || 'Fähnrich') + ' · ' + esc(nationLabel((function () { try { return root.DCPortrait ? root.DCPortrait.kitFromUser(u).nation : u.nation; } catch (e) { return u.nation; } })())) + '</p>';
    if (box.innerHTML !== html) box.innerHTML = html;
  }

  function statCell(label, value, key) {
    return '<div class="ps-cell" data-stat="' + key + '"><span class="ps-val">' + esc(value) + '</span><span class="ps-lbl">' + esc(label) + '</span></div>';
  }

  function renderStats() {
    var sec = doc.getElementById('profile-stats');
    if (!sec) return;
    var A = root.DCAwards;
    var s = A ? A.loadStats() : { played: 0, wins: 0, nations: [], doctrines: [] };
    var played = Number(s.played) || 0, wins = Number(s.wins) || 0;
    var losses = Math.max(0, played - wins);
    var quote = played ? Math.round((wins / played) * 100) + ' %' : '—';
    var earned = 0, total = A && A.CATALOG ? A.CATALOG.length : 12;
    if (A && A.CATALOG) A.CATALOG.forEach(function (d) { var a = s.awards && s.awards[d.id]; if (a && a.tier) earned++; });
    var html = '<h2 class="ps-title" id="profile-stats-title">Statistiken · Gefechts- &amp; Dienstbilanz</h2><div class="ps-grid">' +
      statCell('Gespielte Gefechte', played, 'played') +
      statCell('Siege', wins, 'wins') +
      statCell('Niederlagen', losses, 'losses') +
      statCell('Siegquote', quote, 'quote') +
      statCell('10-SP-Siege', Number(s.vpWins) || 0, 'vpWins') +
      statCell('Generalstab-Siege', Number(s.generalstabWins) || 0, 'generalstabWins') +
      statCell('Abgeschlossene Feldzüge', Number(s.campaignWins) || 0, 'campaignWins') +
      statCell('Gespielte Nationen', (s.nations || []).length, 'nations') +
      statCell('Genutzte Doktrinen', (s.doctrines || []).length, 'doctrines') +
      statCell('Niemandsland-Effekte', Number(s.nml) || 0, 'nml') +
      statCell('Flankensiege', Number(s.flank) || 0, 'flank') +
      statCell('Auszeichnungen', earned + ' / ' + total, 'awards') +
      '</div>';
    if (sec.innerHTML !== html) sec.innerHTML = html;
  }

  /* ---------------- Zustand anwenden ---------------- */
  function apply() {
    var scr = doc.getElementById('scr-user');
    var b = bridge();
    if (!scr || !b) return;
    ensureParts(scr);
    var m = mode();
    scr.classList.toggle('dossier-locked', m === 'akte');
    scr.classList.toggle('dossier-create', m === 'wahl');
    scr.setAttribute('data-dossier', m);
    var u = activeUser();
    var title = scr.querySelector('.page-title');
    var save = doc.getElementById('user-save');
    var head = doc.getElementById('user-create-head');
    if (m === 'akte') {
      renderIdentity(u);
      renderStats();
      if (title) title.textContent = 'CHARAKTER';
      if (save) save.textContent = 'Akte speichern';
      // Auswahlflächen leeren, damit kein Porträtbild der Galerie mehr im Charakterbildschirm steht.
      PICK_IDS.forEach(function (id) { var g = doc.getElementById(id); if (g && g.childNodes.length) g.innerHTML = ''; });
    } else {
      if (title) title.textContent = creating ? 'NEUER CHARAKTER' : 'BENUTZER';
      if (save) save.textContent = creating ? 'Charakter festlegen' : 'Akte speichern';
      if (head) {
        var t = head.querySelector('.dossier-create-title');
        if (!t) { t = doc.createElement('p'); t.className = 'dossier-create-title'; head.insertBefore(t, head.firstChild); }
        t.textContent = creating ? ('Charakterwahl für „' + creating.name + '“: Porträt wählen und festlegen.') : 'Charakterwahl: Porträt wählen.';
      }
    }
    var aw = doc.getElementById('aw-section');
    var st = doc.getElementById('profile-stats');
    // renderAkte hängt die Auszeichnungen vor „Neuen Benutzer anlegen“ ein; Statistiken stehen davor.
    if (aw && st && st.nextSibling !== aw) scr.insertBefore(st, aw);
    if (aw && m === 'akte') {
      var h = aw.querySelector('.aw-title');
      if (h && h.textContent !== 'Ausgestellte Auszeichnungen') h.textContent = 'Ausgestellte Auszeichnungen';
    }
  }

  /* ---------------- Weiteren Offizier anlegen: erst Charakterwahl ---------------- */
  function startCreate() {
    var b = bridge();
    var inp = doc.getElementById('user-new');
    if (!b || !inp) return;
    var name = (inp.value || '').trim().slice(0, 24);
    if (!name) { inp.focus(); return; }
    creating = { name: name };
    inp.value = '';
    b.draft.user = b.newKit();
    b.paintKit('user');
    var rn = doc.getElementById('user-rename');
    if (rn) rn.value = name;
    var cs = doc.getElementById('user-callsign');
    if (cs) cs.value = '';
    apply();
    var scr = doc.getElementById('scr-user');
    if (scr) scr.scrollTop = 0;
  }
  function cancelCreate() {
    if (!creating) return;
    creating = null;
    var b = bridge();
    if (b) b.paintUsers();
    apply();
  }
  function confirmCreate() {
    var b = bridge();
    if (!b || !creating) return;
    var rn = doc.getElementById('user-rename');
    var name = ((rn && rn.value) || creating.name || '').trim().slice(0, 24);
    if (!name) { if (rn) rn.focus(); return; }
    var cs = doc.getElementById('user-callsign');
    var callsign = ((cs && cs.value) || '').trim().slice(0, 16);
    var list = b.loadUsers();
    var id = 'u' + Date.now();
    var rec = b.kitFields(b.draft.user, id);
    rec.id = id; rec.name = name; rec.callsign = callsign; rec.avatarLocked = true;
    list.push(rec);
    creating = null;
    b.saveUsers(list, id);
    b.paintUsers();
    apply();
  }

  /* ---------------- Speichern im festgelegten Zustand: nur Name/Rufname ---------------- */
  function saveLocked() {
    var b = bridge();
    if (!b) return;
    var list = b.loadUsers();
    var u = activeUser();
    if (!u) return;
    var rn = doc.getElementById('user-rename');
    var name = ((rn && rn.value) || '').trim().slice(0, 24);
    if (!name) return;
    var cs = doc.getElementById('user-callsign');
    var callsign = ((cs && cs.value) || '').trim().slice(0, 16);
    list.forEach(function (x) { if (x.id === u.id) { x.name = name; x.callsign = callsign; } });
    b.saveUsers(list, u.id);
    b.paintUsers();
    apply();
  }

  /* ---------------- Charakter löschen ---------------- */
  function deleteCharacter(uid) {
    var b = bridge();
    if (!b) return false;
    var list = b.loadUsers();
    var u = uid ? list.filter(function (x) { return x.id === uid; })[0] : activeUser();
    if (!u) return false;
    var rest = list.filter(function (x) { return x.id !== u.id; });
    creating = null;
    if (rest.length) {
      var act = null;
      try { act = root.localStorage.getItem('dc_user_active'); } catch (e) { act = null; }
      var next = rest.filter(function (x) { return x.id === act; })[0] || rest[0];
      b.saveUsers(rest, next.id);
      b.paintUsers();
      apply();
    } else {
      try { root.localStorage.removeItem('dc_users'); root.localStorage.removeItem('dc_user_active'); } catch (e) { /* gesperrt */ }
      b.draft.setup = b.newKit();
      b.paintKit('setup');
      var sn = doc.getElementById('setup-name'); if (sn) sn.value = '';
      var sc = doc.getElementById('setup-callsign'); if (sc) sc.value = '';
      b.show('scr-setup');
    }
    return true;
  }

  function openDeleteDialog() {
    if (doc.getElementById('dc-char-delete')) return;
    var u = activeUser();
    if (!u) return;
    var many = users().length > 1;
    var box = doc.createElement('div');
    box.id = 'dc-char-delete';
    box.className = 'modal-layer dc-char-delete';
    box.style.display = 'flex';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.innerHTML = '<div class="dc-reset-box">' +
      '<p class="dc-reset-kicker">Offiziersakte</p>' +
      '<h3>Charakter löschen?</h3>' +
      '<p>„' + esc(u.name) + '“ wird mit Statistik und Auszeichnungen gelöscht. ' +
      (many ? 'Die anderen Offiziere bleiben erhalten.' : 'Danach beginnt wieder die Charakterwahl mit allen Porträts.') + '</p>' +
      '<p class="dc-reset-small">Dies lässt sich nicht rückgängig machen.</p>' +
      '<div class="dc-reset-row"><button type="button" class="dc-char-cancel primary">Abbrechen</button><button type="button" class="dc-char-go danger">Charakter löschen</button></div>' +
      '</div>';
    doc.body.appendChild(box);
    function close() {
      doc.removeEventListener('keydown', onKey, true);
      if (box.parentNode) box.parentNode.removeChild(box);
    }
    function onKey(ev) { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); close(); } }
    doc.addEventListener('keydown', onKey, true);
    box.addEventListener('click', function (ev) { if (ev.target === box) close(); });
    box.querySelector('.dc-char-cancel').onclick = close;
    box.querySelector('.dc-char-go').onclick = function () { close(); deleteCharacter(u.id); };
    try { box.querySelector('.dc-char-cancel').focus(); } catch (e) { /* alt */ }
  }

  /* ---------------- Verdrahtung ---------------- */
  function wire() {
    var b = bridge();
    if (!b) return;
    var add = doc.getElementById('user-add');
    if (add) add.onclick = startCreate;
    var save = doc.getElementById('user-save');
    if (save) save.onclick = function () {
      if (creating) { confirmCreate(); return; }
      if (mode() === 'akte') { saveLocked(); return; }
      // Offener (nicht festgelegter) Offizier: bisheriges Speichern samt Porträt, danach festlegen.
      var list = b.loadUsers();
      var u = activeUser();
      var rn = doc.getElementById('user-rename');
      var name = ((rn && rn.value) || '').trim().slice(0, 24);
      if (!u || !name) return;
      var cs = doc.getElementById('user-callsign');
      var callsign = ((cs && cs.value) || '').trim().slice(0, 16);
      var fields = b.kitFields(b.draft.user, u.id);
      list.forEach(function (x) {
        if (x.id === u.id) { x.name = name; x.callsign = callsign; Object.keys(fields).forEach(function (k) { x[k] = fields[k]; }); x.avatarLocked = true; }
      });
      b.saveUsers(list, u.id);
      b.paintUsers();
      apply();
    };
    var sel = doc.getElementById('user-active');
    if (sel) sel.onchange = function () {
      creating = null;
      b.saveUsers(b.loadUsers(), this.value);
      b.paintUsers();
      apply();
    };
    // Festgelegt: jede Änderung an den Porträt-Bausteinen abfangen (auch programmatische Klicks).
    var scr = doc.getElementById('scr-user');
    if (scr) {
      ['click', 'change', 'keydown'].forEach(function (type) {
        scr.addEventListener(type, function (ev) {
          if (mode() !== 'akte') return;
          var t = ev.target;
          if (!t || !t.closest) return;
          if (type === 'keydown' && ev.key !== 'Enter' && ev.key !== ' ') return;
          if (t.closest('#user-nations, #user-faces, #user-uniforms, #user-hats, #user-scars, #user-ages, #user-facing, label.face-dir')) {
            ev.preventDefault();
            ev.stopPropagation();
            ev.stopImmediatePropagation();
          }
        }, true);
      });
    }
    // Nach jedem Neuzeichnen der Benutzerseite (paintUsers → DCAwards.renderAkte) den Zustand setzen.
    if (root.DCAwards && root.DCAwards.renderAkte && !root.DCAwards.renderAkte._dossier) {
      var orig = root.DCAwards.renderAkte;
      var wrapped = function () { var r = orig.apply(this, arguments); try { apply(); } catch (e) { console.warn('[dossier]', e); } return r; };
      wrapped._dossier = true;
      root.DCAwards.renderAkte = wrapped;
    }
    if (root.dcShowScreen && !root.dcShowScreen._dossier) {
      var os = root.dcShowScreen;
      var ws = function (id) {
        if (id !== 'scr-user' && creating) { creating = null; }
        var r = os.apply(this, arguments);
        if (id === 'scr-user') { try { apply(); } catch (e) { console.warn('[dossier]', e); } }
        return r;
      };
      ws._dossier = true;
      root.dcShowScreen = ws;
    }
    apply();
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', wire);
  else wire();

  root.DCProfile = {
    mode: mode, isLocked: isLocked, apply: apply, startCreate: startCreate, cancelCreate: cancelCreate,
    confirmCreate: confirmCreate, deleteCharacter: deleteCharacter, openDeleteDialog: openDeleteDialog,
    isCreating: function () { return !!creating; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
