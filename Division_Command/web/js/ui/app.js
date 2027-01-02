/**
 * UI von Division Command.
 *
 * Diese Datei zeichnet den Tisch, nimmt Klicks entgegen und schickt
 * Aktionen an die Engine. Sie enthält keine Spielregeln.
 *
 * Ablauf kurz:
 * 1. startGame erzeugt eine Engine und eine Partie.
 * 2. render malt Front, Support, Hand, Doktrinen, Protokoll.
 * 3. dispatch gibt einen Zug an engine.dispatch und malt neu.
 * 4. Offene Wahlen (Ziel, Münze, Stellung) laufen über Overlay-Dialoge.
 * 5. Die Rundenübersicht erzählt den gegnerischen Zug nacheinander.
 */
(function () {
  'use strict';
  /* Erstes Element zur CSS-Auswahl. */
    function $(s) { return document.querySelector(s); }
  /* Fehler ins Lobby- oder Hinweis-Feld schreiben. */
    function showErr(msg) {
    var h = document.getElementById('hint');
    if (h) h.textContent = msg;
    var el = document.getElementById('boot-error');
    // Immer auch Lobby-Fehlerzeile setzen — sonst verschwindet der Startfehler hinter dem Titel.
    if (el) el.textContent = msg;
    console.error(msg);
  }
  /* Text für innerHTML unschädlich machen. */
    function escapeHtml(s) { // HTML-Sonderzeichen escapen
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c];
    });
  }
  /* Mögliche Bildpfade zu einer Kartendatei, eingebettet zuerst. */
    function imgCandidates(filename) { // Fallback-Pfade für das Artwork
    if (!filename) return [];
    var list = [];
    var key = String(filename);
    var stem = key.replace(/\.png$/i, '').replace(/\.jpg$/i, '');
    if (/^f\d{2}-/.test(stem)) { // Kit-Porträt: nicht in assets/cards suchen
      if (window.DCPortrait) { var u = DCPortrait.src(stem, 'Lt') || DCPortrait.src(stem.replace(/-(lt|olt|hptm|maj|obstlt|obst|gen|y|m|s)$/,''), 'Lt'); return u ? [u] : []; }
      return [];
    }
    if (window.DC_IMAGES) {
      if (window.DC_IMAGES[key]) list.push(window.DC_IMAGES[key]);
      if (window.DC_IMAGES[stem + '.png']) list.push(window.DC_IMAGES[stem + '.png']);
    }
    // Exakt vorhandene Datei aus dem Bildermanifest; keine spekulativen Endungs-/Ordner-Probes mehr.
    var exact = window.dcCardFile ? window.dcCardFile(key) : '';
    if (exact) list.push('assets/cards/' + exact.split('/').map(encodeURIComponent).join('/'));
    else if (!list.length && window.dcCardSrc) window.dcCardSrc(key); // meldet echte Lücke einmalig
    return list;
  }
  window.DC_IMG_OK = window.DC_IMG_OK || {};
  /**
   * Dateiname der Kartenvorder- bzw. Rückseite.
   * @param {object} def
   * @returns {string}
   */
  function backFile(def) {
    var typ = def && (def.typ || def.type || '');
    return typ === 'Doktrin' ? 'thumbs/rueckseite-rot.png' : 'thumbs/rueckseite-schwarz.png';
  }
  /**
   * t315: Kleinbild (Laufband/Rundenübersicht/Flug) aus dem neuen Render (faces-v2-thumb), sonst Altbild.
   * @param {object} def
   * @param {object} [ev]
   * @returns {string}
   */
  function smallFace(def, ev) {
    var d = def;
    if (!d && ev && ev.cardId && typeof engine !== 'undefined' && engine && engine.byId) d = engine.byId[ev.cardId];
    if (d && window.dcCardThumb) { var t = window.dcCardThumb(d); if (t) return t; }
    return (ev && ev.image) || (d && d.image) || '';
  }
  /**
   * Bild-URL relativ zum Karten-Assetordner.
   * @param {string} filename
   * @returns {string}
   */
  function imgSrc(filename) {
    if (!filename) return '';
    if (window.DC_IMG_OK[filename]) return window.DC_IMG_OK[filename];
    var list = imgCandidates(filename);
    return list[0] || '';
  }
  window.dcImgErr = function (el) {
    if (!el || el.dataset.dead === '1') return;
    var raw = el.getAttribute('data-file') || '';
    if (window.DC_IMG_OK[raw]) {
      el.src = window.DC_IMG_OK[raw];
      return;
    }
    var list = imgCandidates(raw);
    var i = Number(el.getAttribute('data-i') || 0) + 1;
    if (i < list.length) {
      el.setAttribute('data-i', String(i));
      el.src = list[i];
    } else {
      el.dataset.dead = '1';
      var rawFb = el.getAttribute('data-file') || '';
      var dok = /doktrin/i.test(rawFb) || (el.closest && el.closest('.doctrine-card, .doc-window'));
      var fb = imgSrc(backFile(dok ? { typ: 'Doktrin' } : null));
      if (fb && el.src.indexOf('rueckseite') < 0) el.src = fb;
    }
  };
  window.dcImgOk = function (el) {
    if (el && el.getAttribute('data-full') === '1') return;
    var raw = el.getAttribute('data-file') || '';
    if (raw && el.src && el.src.indexOf('data:') === 0) window.DC_IMG_OK[raw] = el.src;
  };
  /**
   * Lädt Kartenmotive vor, optional nur für die gegebenen IDs.
   * @param {string[]} [onlyIds]
   */
  function preloadCardArt(onlyIds) {
    var files = {}; files[backFile(null)] = 1; files[backFile({ typ: 'Doktrin' })] = 1;
    var cat = window.DC_CATALOG && DC_CATALOG.cards || [];
    var want = null;
    if (onlyIds && onlyIds.length) {
      want = {};
      onlyIds.forEach(function (id) { want[id] = 1; });
    }
    cat.forEach(function (c) {
      if (want && !want[c.id]) return;
      var face = window.dcCardImage ? dcCardImage(c) : c.image;
      if (face) files[face] = 1;
    });
    Object.keys(files).forEach(function (file) {
      imgCandidates(file).forEach(function (src) {
        var im = new Image();
        im.onload = function () { window.DC_IMG_OK[file] = src; };
        im.src = src;
      });
    });
  }
  /**
   * Volle Motiv-URL (Inspect/Zoom).
   * @param {string} filename
   * @returns {string}
   */
  function imgSrcFull(filename) {
    if (!filename) return '';
    function enc(p) {
      return p.split('/').map(function (x, i, a) {
        return i === a.length - 1 ? encodeURIComponent(x) : x;
      }).join('/');
    }
    var exact = window.dcCardFile ? window.dcCardFile(filename) : filename;
    return exact ? enc('assets/cards/' + exact) : '';
  }
  /**
   * HTML für das Kartenmotiv, inkl. verdeckter Lage.
   * @param {object} def
   * @param {boolean} facedown
   * @param {string} [cls]
   * @param {boolean} [full]
   * @returns {string}
   */
  function artTag(def, facedown, cls, full) {
    if (!facedown && window.DCCardPh && DCCardPh.is(def)) return DCCardPh.html(def, cls);
    var file = facedown ? backFile(def) : (window.dcCardImage ? dcCardImage(def) : (def && def.image));
    var src = full ? (imgSrcFull(file) || imgSrc(file)) : imgSrc(file);
    if (!src) return '<span class="' + (cls || 'art') + ' art-missing" role="img" aria-label="Bild fehlt"></span>';
    var err = full
      ? ('this.onerror=null;this.src="' + String(imgSrc(file) || '').replace(/"/g, '') + '";')
      : 'window.dcImgErr(this)';
    return '<img draggable="false" class="' + (cls || 'art') + '" alt="" src="' + src +
      '" data-file="' + String(file || '') + '" data-i="0" data-full="' + (full ? '1' : '0') +
      '" onload="window.dcImgOk(this)" onerror="' + err + '">';
  }

  /* 2,5D-Tisch: vollständige Kartenvorderseite im Slot (CSS blendet sie nur dort ein; flach bleibt das Motiv).
     Verdeckte Karten zeigen nur die Rückseite. Wörter stehen als eigene Zeile, wenn die Karte sie nicht aufgedruckt hat. */
  function slotFace(def, hidden) {
    var ph = !hidden && window.DCCardPh && DCCardPh.is(def);
    var kw = (!hidden && !ph && window.DCKw && def && (def.keywords || []).length) ? '<div class="slot-kw">' + DCKw.strip(def) + '</div>' : '';
    if (hidden) return '<div class="slot-face back"><div class="slot-card"><div class="table-hidden">Verdeckt</div></div></div>'; // kein Bild, keine Info
    return '<div class="slot-face"><div class="slot-card">' + artTag(def, false, 'slot-face-img', false) + '</div></div>' + kw;
  }
  /**
   * Motivwrapper für eine Einheit am Tisch.
   * @param {object} def
   * @param {boolean} hidden
   * @returns {string}
   */
  function tableArt(def, hidden) {
    return window.DCTableArt ? DCTableArt.html(def, hidden) : '<div class="table-motif art-unavailable">Motiv nicht verfügbar</div>';
  }
  /* Zeichen der Niemandsland-Token ohne Motiv (24×24, Strichzeichnung). */
  var NML_ICONS = {
    stacheldraht: 'M2 12h20M5 9l4 6M9 9l-4 6M15 9l4 6M19 9l-4 6',
    panzersperre: 'M5 20L12 4l7 16M3 20h18M8 13l8 7M16 13l-8 7',
    krater: 'M2 15c3 0 3-5 6-5 2 0 2 6 4 6s2-6 4-6c3 0 3 5 6 5M9 6l1 2M15 6l-1 2M12 4v3',
    nebel: 'M4 8h13M7 12h13M3 16h12',
    giftgas: 'M12 3a9 9 0 1 0 .01 0M12 9a3 3 0 1 0 .01 0M12 3v6M4.5 16.5l5-3M19.5 16.5l-5-3',
    leuchtmunition: 'M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.5 3.5M15.500 15.500L19 19M19 5l-3.500 3.500M8.500 15.500L5 19M12 10a2 2 0 1 0 .01 0',
    minenfeld: 'M12 7a6 6 0 1 0 .01 0M12 2v5M12 19v3M2 13h4M18 13h4'
  };
  function nmlGlyph(type) {
    return '<svg class="nml-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="' + (NML_ICONS[type] || NML_ICONS.minenfeld) + '"/></svg>';
  }
  /** Bildmarke eines Niemandsland-Tokens (Definition mit image); ohne Bild die Strichzeichnung. */
  function nmlIcon(def, type) {
    if (!def || !def.image) return nmlGlyph(type);
    return '<img class="nml-token" draggable="false" alt="' + escapeHtml(def.name || '') + '" src="assets/cards/' + escapeHtml(def.image) + '">';
  }
  /** Anzeige eines Niemandsland-Tokens: Name, Zähler (2× Ladungen, 2Z Züge) und Tooltip. */
  function nmlTokenView(tok, meId) {
    var f = tok.flags || {};
    var hidden = !!(tok.facedown && f.by !== meId);
    var d = {};
    try { d = engine.defOf(tok) || {}; } catch (e) { d = { name: f.type || 'Token' }; }
    var art = f.decoy && !hidden && engine.byId.dc_tok_scheinmine || d; // Attrappe: eigene Marke nur für den, der sie sehen darf
    var name = hidden ? 'Verdeckter Token' : (f.decoy ? 'Scheinmine' : d.name);
    var badge = hidden ? '' : (f.turns != null ? f.turns + 'Z' : (f.charges != null && !f.decoy ? f.charges + '×' : ''));
    var text = hidden ? '' : (f.decoy ? 'Attrappe: Sie löst nichts aus.' : (d.text || ''));
    if (tok.facedown && !hidden) name += ' (verdeckt)';
    return { type: hidden ? '' : String(f.type || ''), def: d, art: art, hidden: hidden, name: name, badge: badge, title: name + (badge ? ' · ' + badge : '') + (text ? ' – ' + text : '') };
  }
  function nmlBadge(v) { return v.badge ? '<span class="nml-badge">' + escapeHtml(v.badge) + '</span>' : ''; }
  /** Ein Niemandsland-Feld: Boden-Token als Basis, Luft-Token halbtransparent darüber. */
  function nmlSlotHtml(cell, meId, ownerId, section, row) {
    var g = cell && cell.ground, a = cell && cell.air;
    if (!g && !a) return '<div class="slot empty"></div>';
    var gv = g ? nmlTokenView(g, meId) : null;
    var av = a ? nmlTokenView(a, meId) : null;
    var base = '';
    if (gv) {
      if (gv.hidden) base = tableArt(gv.def, true);
      else base = '<div class="nml-tile">' + nmlIcon(gv.art, gv.type) + '</div>';
      base = '<div class="nml-ground nml-' + (gv.type || 'hidden') + '">' + base + nmlBadge(gv) + '</div>';
    }
    var over = av ? '<div class="nml-air nml-' + av.type + '">' + nmlIcon(av.art, av.type) + nmlBadge(av) + '</div>' : '';
    var names = [gv, av].filter(Boolean);
    /* v0.738: Token im Niemandsland anklicken → Detailansicht (Werte, Effekte, Beziehungen). */
    var label = names.map(function (v) { return v.name; }).join(' · ');
    return '<div class="slot filled nml-cell' + (gv && gv.hidden && !av ? ' facedown' : '') + '" data-uid="' + (g || a).uid + '"' +
      ' data-nml-owner="' + ownerId + '" data-section="' + (section || '') + '" data-row="' + (row == null ? '' : row) + '"' +
      ' role="button" tabindex="0" aria-label="' + escapeHtml(label + ' – Details anzeigen') + '" title="' +
      escapeHtml(names.map(function (v) { return v.title; }).join(' | ') + ' (Klick: Details)') + '">' + base + over +
      '<div class="unit-name">' + escapeHtml(names.map(function (v) { return v.name; }).join(' · ')) + '</div></div>';
  }
  /* v0.738: Detailansicht eines Niemandsland-Tokens (Werte, Effekte, Beziehungen). */
  var nmlInspectBound = false;
  var SEC_NAMES = { L: 'Links (L)', C: 'Mitte (C)', R: 'Rechts (R)' };
  function nmlTokenKey(tok, hidden) {
    var f = tok.flags || {};
    if (hidden) return '';
    if (f.decoy) return 'scheinmine';
    return String(f.type || '');
  }
  function nmlTokenArtSrc(tok, key) {
    if (key === 'scheinmine' && engine.byId.dc_tok_scheinmine && engine.byId.dc_tok_scheinmine.image) return 'assets/cards/' + engine.byId.dc_tok_scheinmine.image;
    if (tok.image && key === 'nebel') {
      var im = String(tok.image);
      return im.indexOf('/') >= 0 ? 'assets/cards/' + im : 'assets/cards/' + im;
    }
    var d = engine.byId['dc_tok_' + key];
    return d && d.image ? 'assets/cards/' + d.image : '';
  }
  function nmlInspectEntry(tok, layer, viewer, ownerId, section, row) {
    var f = tok.flags || {};
    var hidden = !!(tok.facedown && f.by !== viewer);
    var key = nmlTokenKey(tok, hidden);
    var meta = (window.DC_TOKEN_INSPECT || {})[key] || null;
    var ownerP = engine.player(ownerId);
    var unit = ownerP && ownerP.front[section] ? ownerP.front[section][row] : null;
    var unitName = !unit ? 'leeres Feld' : (unit.facedown && ownerId !== viewer ? 'verdeckte Einheit' : ((engine.defOf(unit) || {}).name || 'Einheit'));
    var sideTxt = ownerId === viewer ? 'Eigenes Niemandsland' : 'Gegnerisches Niemandsland';
    var where = sideTxt + ' · Abschnitt ' + (SEC_NAMES[section] || section) + ', Feld ' + (Number(row) + 1) + ' · vor ' + unitName;
    var layerTxt = layer === 'air' ? 'Luft' : 'Boden';
    if (hidden) {
      return {
        uid: tok.uid, hidden: true, name: 'Verdeckter Token', art: '', layer: layerTxt, where: where,
        side: 'Unbekannt (verdeckt gelegt)',
        values: [['Lage', 'Verdeckt'], ['Schicht', layerTxt]],
        effects: ['Dieses Hindernis wurde verdeckt gelegt. Art und Werte bleiben verborgen, bis es aufgedeckt oder ausgelöst wird (z. B. durch einen direkten Bodenangriff).'],
        relations: ['Verdeckte Boden-Hindernisse sind entweder ein Minenfeld oder eine Scheinmine.']
      };
    }
    var def = engine.byId['dc_tok_' + key] || {};
    var by = f.by;
    var byTxt = by == null ? 'Unbekannt' : (by === viewer ? 'Von dir gelegt' : 'Vom Gegner gelegt');
    var side = (by == null ? '' : (by === viewer ? 'Eigener Token' : 'Gegnerischer Token'));
    var values = [];
    values.push(['Schicht', layerTxt]);
    values.push(['Lage', tok.facedown ? 'Verdeckt (für dich sichtbar)' : 'Offen']);
    if (f.charges != null && !f.decoy) {
      var base = (def.nml && def.nml.charges != null) ? def.nml.charges : null;
      values.push(['Ladungen', f.charges + (base != null ? ' von ' + base : '')]);
    }
    if (f.turns != null) {
      var bt = (def.nml && def.nml.turns != null) ? def.nml.turns : null;
      values.push(['Restliche Züge', f.turns + (bt != null && bt !== f.turns ? ' von ' + bt : (bt != null ? ' von ' + bt : '')) + ' (Züge des Feldbesitzers)']);
    }
    if (key === 'minenfeld') {
      var bonus = 0;
      try { bonus = engine._fortValueBonus ? engine._fortValueBonus(ownerP) : 0; } catch (eB) { bonus = 0; }
      var dmg = 3 + bonus;
      try { var fx = (def.effects || []).find(function (x) { return x.code === 'MINE_TOKEN'; }); if (fx && fx.param && fx.param.dmg != null) dmg = Number(fx.param.dmg) + bonus; } catch (eD) { /* Grundwert 3 */ }
      values.push(['Schaden am Angreifer', dmg + (bonus ? ' (3 + ' + bonus + ' Bollwerk)' : '')]);
    }
    if (key === 'panzersperre') { values.push(['Fahrzeuge hindurch', '+1 AP, −2 ATK']); values.push(['Deckung', 'ja']); }
    if (key === 'krater') { values.push(['Deckung', f.grantsCover ? 'ja' : 'nein']); values.push(['Infanterie gegen Steilfeuer', '+1 DEF']); }
    if (key === 'stacheldraht') { values.push(['Infanterie hindurch', '+1 AP']); }
    if (key === 'giftgas') { values.push(['Wirkung je Zugbeginn', '1 Schaden (nicht verhinderbar), −1 ATK']); }
    if (key === 'leuchtmunition') { values.push(['Eigenes Steilfeuer', '+1 Schaden']); }
    if (f.charges == null && f.turns == null && !f.decoy) values.push(['Dauer', 'Bis zum Räumen oder Ersetzen']);
    if (f.decoy) values.push(['Wirkung', 'Keine (Attrappe)']);
    var src = f.srcCard;
    if (src && f.by === viewer) {
      var sd = null; try { sd = engine.defOf(src); } catch (eS) { sd = null; }
      if (sd && sd.name) values.push(['Gelegt mit', sd.name]);
    }
    var other = null;
    try {
      var cell = ownerP.nml[section][row];
      var o = layer === 'air' ? cell.ground : cell.air;
      if (o) {
        var oh = !!(o.facedown && o.flags && o.flags.by !== viewer);
        other = oh ? 'Verdeckter Token' : (o.flags && o.flags.decoy ? 'Scheinmine' : ((engine.defOf(o) || {}).name || 'Token'));
      }
    } catch (eO) { other = null; }
    if (other) values.push([layer === 'air' ? 'Boden darunter' : 'Luft darüber', other]);
    return {
      uid: tok.uid, hidden: false, name: def.name || key, art: nmlTokenArtSrc(tok, key), layer: layerTxt, where: where,
      side: side + (side ? ' · ' : '') + byTxt, text: def.text || '',
      values: values,
      effects: (meta && meta.effects) || [def.text || ''],
      relations: (meta && meta.relations) || []
    };
  }
  function nmlInspectEntries(ownerId, section, row) {
    var viewer = mode === 'hotseat' ? engine.state.active : you;
    var p = engine.player(ownerId);
    var cell = p && p.nml && p.nml[section] ? p.nml[section][row] : null;
    if (!cell) return [];
    var out = [];
    if (cell.ground) out.push(nmlInspectEntry(cell.ground, 'ground', viewer, ownerId, section, row));
    if (cell.air) out.push(nmlInspectEntry(cell.air, 'air', viewer, ownerId, section, row));
    return out;
  }
  function nmlEntryHtml(e) {
    var art = e.art ? '<img class="nml-inspect-art" draggable="false" alt="" src="' + escapeHtml(e.art) + '">' : '<div class="nml-inspect-art nml-inspect-hidden" aria-hidden="true">?</div>';
    return '<section class="nml-inspect-token" data-token-uid="' + escapeHtml(String(e.uid)) + '">' +
      '<div class="nml-inspect-head">' + art + '<div><h3>' + escapeHtml(e.name) + '</h3>' +
      '<div class="tiny nml-inspect-side">' + escapeHtml('Token · ' + e.layer + (e.side ? ' · ' + e.side : '')) + '</div>' +
      '<div class="tiny nml-inspect-where">' + escapeHtml(e.where) + '</div></div></div>' +
      (e.text ? '<p class="nml-inspect-text">' + escapeHtml(e.text) + '</p>' : '') +
      '<h4>Werte</h4><dl class="nml-inspect-values">' + e.values.map(function (v) { return '<dt>' + escapeHtml(v[0]) + '</dt><dd>' + escapeHtml(String(v[1])) + '</dd>'; }).join('') + '</dl>' +
      '<h4>Effekte</h4><ul class="nml-inspect-effects">' + e.effects.map(function (x) { return '<li>' + escapeHtml(x) + '</li>'; }).join('') + '</ul>' +
      '<h4>Beziehungen</h4><ul class="nml-inspect-relations">' + (e.relations.length ? e.relations.map(function (x) { return '<li>' + escapeHtml(x) + '</li>'; }).join('') : '<li>Keine besonderen Beziehungen.</li>') + '</ul>' +
      '</section>';
  }
  function openNmlInspect(ownerId, section, row) {
    if (!engine || !engine.state) return false;
    var entries = nmlInspectEntries(ownerId, section, row);
    if (!entries.length) return false;
    var key = 'nml:' + ownerId + ':' + section + ':' + row;
    var box = document.getElementById('inspect');
    /* Kein Umschalten bei erneutem Klick: Enter/Leertaste auf dem Feld erzeugt zusätzlich einen Klick, der die Ansicht sonst sofort wieder schließen würde. */
    if (!box) {
      box = document.createElement('div');
      box.id = 'inspect';
      box.className = 'overlay';
      document.body.appendChild(box);
    }
    box.innerHTML = '<div class="inspect-modal nml-inspect" role="dialog" aria-modal="true" aria-label="Niemandsland-Token">' +
      '<div class="info nml-inspect-body"><div class="tiny nml-inspect-kicker">Niemandsland</div>' + entries.map(nmlEntryHtml).join('') + '</div>' +
      '<div class="acts"><button type="button" class="primary" data-act="close">Schließen</button></div></div>';
    box.style.display = 'flex';
    box.classList.remove('over-dialog');
    box.setAttribute('data-uid', key);
    box.onclick = function (ev) { if (ev.target === box) hideInspect(); };
    box.querySelectorAll('[data-act]').forEach(function (btn) {
      btn.onclick = function (ev) { ev.stopPropagation(); hideInspect(); };
    });
    /* Kein Autofokus auf „Schließen“: Sonst würde das Loslassen von Enter/Leertaste den Knopf auslösen und die Ansicht sofort wieder schließen. */
    if (document.activeElement && document.activeElement.blur && document.activeElement !== document.body) { try { document.activeElement.blur(); } catch (eF) { /* optional */ } }
    return true;
  }
  function bindNmlInspect() {
    if (nmlInspectBound) return;
    nmlInspectBound = true;
    function cellOf(t) { return t && t.closest ? t.closest('#my-nml .slot.nml-cell, #enemy-nml .slot.nml-cell') : null; }
    function openCell(cell) {
      var owner = Number(cell.getAttribute('data-nml-owner'));
      var sec = cell.getAttribute('data-section');
      var row = Number(cell.getAttribute('data-row'));
      if (!isFinite(owner) || !sec) return false;
      hideHover();
      return openNmlInspect(owner, sec, row);
    }
    document.addEventListener('click', function (ev) {
      var cell = cellOf(ev.target);
      if (!cell || document.body.classList.contains('dc-dragging')) return;
      if (openCell(cell)) { ev.preventDefault(); ev.stopPropagation(); }
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ' && ev.key !== 'Spacebar') return;
      var cell = cellOf(ev.target);
      if (!cell || ev.target !== cell) return;
      if (openCell(cell)) { ev.preventDefault(); ev.stopPropagation(); }
    });
  }

  /**
   * HTML der Ausrüstung am Träger; leer, wenn der Feind verdeckt liegt.
   * @param {object} inst
   * @param {boolean} hidden
   * @returns {string}
   */
  function tableAttachments(inst, hidden) {
    if (hidden || !(inst.attachments || []).length) return '';
    return '<div class="table-equipment" aria-label="Angelegte Ausrüstung">' + inst.attachments.map(function (eq) {
      var def = engine.defOf(eq);
      return '<button type="button" class="equipment-tile" data-equipment="' + escapeHtml(eq.uid) + '" title="' + escapeHtml(def.name) + '">' +
        tableArt(def, false) + '<span class="equipment-name">' + escapeHtml(def.name) + '</span></button>';
    }).join('') + '</div>';
  }
  /**
   * Ruft eine Audio-Methode isoliert auf (Fehler dürfen die UI nicht reißen).
   * @param {string} method
   */
  // Audio is optional presentation: never let it interrupt an action or mutate engine data.
  var soundAttackerDefs = {}; // v0.754: Angreifer-Kartendaten je uid (Zielwahl nach dem Angriff)
  function audioCall(method) {
    try {
      var audio = window.DCAudio;
      if (!audio || typeof audio[method] !== 'function') return;
      var args = Array.prototype.slice.call(arguments, 1).map(function (arg) {
        return arg && typeof arg === 'object' ? JSON.parse(JSON.stringify(arg)) : arg;
      });
      var result = audio[method].apply(audio, args);
      if (result && typeof result.then === 'function') Promise.resolve(result).catch(function () {});
      return result;
    } catch (audioError) { /* audio must never prevent rules, pending choices or render */ }
  }
  function fxCall(method) {
    try {
      var fx = window.DCCombatFx;
      if (!fx || typeof fx[method] !== 'function') return;
      var args = Array.prototype.slice.call(arguments, 1);
      return fx[method].apply(fx, args);
    } catch (fxError) { /* visual FX must never prevent rules, input, pending choices or render */ }
  }
  var matchSetup = null;
  var endHandledKey = null;
  /**
   * True, wenn die Partie vorbei ist.
   * @param {object} st
   * @returns {boolean}
   */
  function isTerminal(st) { return !!st && (st.winner != null || st.phase === 'gameover'); }
  /**
   * Räumt partiebezogene UI (Timer, Highlights, Endbild) auf. Kein Engine-Zugriff.
   */
  function clearMatchPresentation() {
    if (window.DCEndScreen) DCEndScreen.reset();
    audioCall('stopSfx');
    fxCall('clear');
    audioCall('stopTable');
    eventQueue = []; seenEvents = 0; seenEventN = 0; eventPlaying = false; eventFlying = false;
    armedPlay = null; placing = false; suppressHandClick = false;
    window.dcSuppressClick = false; window._dcLastVpSum = 0;
    botQueued = false; botFail = {}; botSteps = 0; botMark = '';
    botTok += 1; if (botReact && botReact.timer) window.clearInterval(botReact.timer); botReact = null; botReactSkipTurn = ''; botLastText = ''; botReactDue = false; // t291
    var btk = document.getElementById('bot-ticker'); if (btk) btk.classList.add('off');
    document.body.classList.remove('dc-armed', 'dc-dragging');
    hideDragGhost();
    document.querySelectorAll('[data-uid]').forEach(function (el) { clearTimeout(el._dcActTimer); });
    var ov = document.getElementById('overlay');
    if (ov) { ov.innerHTML = ''; ov.style.display = 'none'; }
  }
  /** t365: Bot-Einstellung vor einer Roguelite-Partie (wird beim Verlassen wiederhergestellt). */
  var rlBotBackup = null;
  /**
   * Verlässt die Partie in die Lobby oder bleibt im Endbild.
   * @param {boolean} [toLobby]
   */
  function leaveMatch(toLobby) {
    if (rlBotBackup && window.DCBot && DCBot.applyCfg) { DCBot.applyCfg(rlBotBackup); rlBotBackup = null; }
    var ended = engine && isTerminal(engine.state);
    if (!ended) { try { if (window.DCPlayLogger && DCPlayLogger.abort) DCPlayLogger.abort('menue'); } catch (e) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', e); } }
    if (window.DCNet && DCNet.disconnect) DCNet.disconnect();
    clearMatchPresentation();
    fxCall('unmount');
    if (window.DCTable3D && DCTable3D.teardown) { try { DCTable3D.teardown(); } catch (e3d) {} }
    engine = null; matchSetup = null; endHandledKey = null; tableBound = false;
    window.dcTimerHold = true;
    if (window.dcShowTitle) window.dcShowTitle();
    else {
      if (window.dcUnmountMatch) window.dcUnmountMatch();
      if (window.dcSetTable) window.dcSetTable(false);
      var tr = document.getElementById('title-root'); if (tr) tr.style.display = 'flex';
    }
    var target = document.getElementById(toLobby ? 'go-lan' : 'go-single');
    if (toLobby && target) target.click();
    else { var menu = document.getElementById('go-single'); if (menu) menu.focus(); }
  }
  /**
   * Zeigt den Endbildschirm aus dem Engine-Stand.
   * @param {object} st
   */
  function showMatchEnd(st) {
    if (!isTerminal(st)) return;
    window.dcTimerHold = true;
    if (mode === 'tutorial') { // t275: das Tutorial zeigt seinen eigenen Siegmoment, kein Endbild
      if (scripted && scripted.onEnd) { try { scripted.onEnd(st); } catch (eEnd) { console.warn('[tutorial]', eEnd); } }
      return;
    }
    eventQueue = []; eventPlaying = false; eventFlying = false; armedPlay = null;
    botTok += 1; botQueued = false; if (botReact && botReact.timer) window.clearInterval(botReact.timer); botReact = null; // t291: Spielende mitten im Bot-Zug
    document.querySelectorAll('[data-uid]').forEach(function (el) { clearTimeout(el._dcActTimer); });
    var ov = document.getElementById('overlay'); if (ov) { ov.innerHTML = ''; ov.style.display = 'none'; }
    var key = String(st.seed) + ':' + String(st.winner) + ':' + String(st.endReason);
    if (endHandledKey !== key) {
      endHandledKey = key;
      // t365: Roguelite – Ergebnis einmal je Partie an den Lauf melden (Niederlage/Remis beendet den Lauf).
      if (matchSetup && matchSetup.roguelite && window.DCCampaignUI && DCCampaignUI.matchEnded) {
        try { DCCampaignUI.matchEnded(st.winner === you, st); } catch (eRl) { console.warn('[roguelite]', eRl); }
      }
      audioCall('stopSfx');
      fxCall('clear');
      var neutral = /bot.*bot|simulation|spectator/i.test((mode || '') + ' ' + (st.mode || '')) || st.botVsBot || mode === 'hotseat'; // t284: Hotseat ohne Sieg/Niederlage-Klang aus Sicht von Sitz 0
      if (!neutral && st.winner != null) audioCall('notifyGameEnd', st.winner === you);
      try {
        if (window.DCPlayLogger && DCPlayLogger.finish) {
          var current = DCPlayLogger.getCurrent && DCPlayLogger.getCurrent();
          // recordAction may have already finalized this exact game.
          if (!current || !current.end) DCPlayLogger.finish('completed', st.winner, st.endReason);
        }
      } catch (e) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', e); }
    }
    // v0.742: Auszeichnungen – Ergebnis einmal je Partie verbuchen
    var awFresh = [];
    try { if (window.DCAwards) awFresh = DCAwards.endMatch(st) || []; } catch (eAw) { console.warn('[auszeichnungen]', eAw); }
    var isRl = !!(matchSetup && matchSetup.roguelite);
    if (window.DCEndScreen) DCEndScreen.show(st, {
      mode: mode, you: you, lan: /^(lan|host|join)$/.test(mode),
      againLabel: isRl ? 'Weiter zum Feldzug' : null,
      reportCount: (window.DCIngameReport && DCIngameReport.list) ? DCIngameReport.list().length : 0,
      onAgain: function () {
        if (isRl) { leaveMatch(false); if (window.DCCampaignUI) DCCampaignUI.open(); return; }
        if (/^(lan|host|join)$/.test(mode)) { leaveMatch(true); return; }
        if (!matchSetup) return;
        var savedSetup = JSON.parse(JSON.stringify(matchSetup));
        clearMatchPresentation(); endHandledKey = null;
        startGame({ rematchSetup: savedSetup });
      },
      onMenu: function () { leaveMatch(false); }
    });
    try { if (window.DCAwards && awFresh.length) DCAwards.showEndNotice(awFresh); } catch (eAw2) { /* Hinweis ist optional */ }
  }
  var CATALOG = window.DC_CATALOG;
  function dcPortraitSrc(id, rank) {
    if (window.DCPortrait) return DCPortrait.src(id, rank);
    return 'assets/portraits/Vael/male/01.png?v=13';
  }
  function dcActiveUser() {
    try {
      var list = JSON.parse(localStorage.getItem('dc_users') || '[]');
      var id = localStorage.getItem('dc_user_active');
      return list.filter(function (u) { return u.id === id; })[0] || list[0] || null;
    } catch (e) { return null; }
  }
  var engine = null;
  var you = 0;
  var mode = 'hotseat';
  /** t275: Haken der geskripteten Partie (Tutorial): `{botStep, onEnd, delayMs}` oder null. */
  var scripted = null;
  var previewUid = null;

  /* Feste Knöpfe der Seite einmal verdrahten. */
  
  function bindLogWin() {
    var win = document.getElementById('log-win');
    var bar = document.getElementById('log-drag');
    var btn = document.getElementById('btn-log');
    if (!win) return;
    /* t350: auf dem Handy startet das Protokoll als Blatt über der Befehlsleiste ausgeblendet (Standard aus). */
    var logPref = localStorage.getItem('dc_log');
    var phoneLog = window.matchMedia && window.matchMedia('(max-width: 820px), (max-width: 940px) and (max-height: 500px)').matches;
    if (logPref === '0' || (logPref === null && phoneLog)) win.classList.add('off');
    if (btn) btn.onclick = function () {
      win.classList.toggle('off');
      localStorage.setItem('dc_log', win.classList.contains('off') ? '0' : '1');
    };
    if (!bar) return;
    var drag = null;
    bar.onmousedown = function (ev) {
      if (win.classList.contains('docked')) return; // t279: angedockt in der Befehlsspalte, nicht verschiebbar
      drag = { x: ev.clientX - win.offsetLeft, y: ev.clientY - win.offsetTop };
      ev.preventDefault();
    };
    window.addEventListener('mousemove', function (ev) {
      if (!drag) return;
      win.style.left = Math.max(0, ev.clientX - drag.x) + 'px';
      win.style.top = Math.max(0, ev.clientY - drag.y) + 'px';
      win.style.right = 'auto';
      win.style.bottom = 'auto';
    });
    window.addEventListener('mouseup', function () { drag = null; });
  }
  var tableBound = false;
  function bindTableControls() {
    if (tableBound) return;
    if (!document.getElementById('btn-end')) return;
    tableBound = true;
    function bind(id, fn) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('click', fn);
    }
    bindLogWin();
    bind('btn-playtest', function () { if (window.DCPlayPanel) DCPlayPanel.show(); });
    // v0.746: Report-Knopf – jederzeit während der Partie einen Fehlerbericht erfassen.
    if (window.DCIngameReport && DCIngameReport.bindButton) DCIngameReport.bindButton(function () { return engine; });
    bind('btn-end', endTurn);
    // t283: Mulligan (RULES §23.4) – neue Starthand für 1 AP, nur im ersten eigenen Zug vor jeder anderen Aktion.
    bind('btn-mulligan', function () { dispatch({ type: 'MULLIGAN', player: activePlayer() }); });
    bind('btn-peace', function () { dispatch({ type: 'PROPOSE_PEACE', player: activePlayer() }); });
    bind('btn-accept', function () { dispatch({ type: 'ACCEPT_PEACE', player: activePlayer() }); });
    bind('btn-concede', function () {
      try { dispatch({ type: 'CONCEDE', player: activePlayer() }); } catch (e) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', e); }
      if (window.DCNet && DCNet.notifyLeave) DCNet.notifyLeave('hat aufgegeben');
    });
    bind('btn-menu', function () { leaveMatch(false); });
    bind('btn-opts', function () {
      var box = document.getElementById('ingame-opts');
      if (!box) return;
      box.style.display = box.style.display === 'flex' ? 'none' : 'flex';
    });
  }
  /**
   * Verdrahtet Menü- und Lobby-Buttons (Start, LAN, Sammlung).
   */
  function bindChrome() {
    bindInspectGestures();
    preloadCardArt();
    audioCall('preload');
    function bind(id, fn) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('click', fn);
    }
    // t256: „Gefecht beginnen“ startet über index.html (onclick → dcStart). Ein zweiter
    // Listener hier startete jede Partie doppelt (zwei Engines, zwei Countdowns).
    bind('go', startGame);
    bind('go-playtest', function () { if (window.DCPlayPanel) DCPlayPanel.show(); });
    bindTableControls();
    bind('btn-opts', function () {
      var box = document.getElementById('ingame-opts');
      if (!box) return;
      box.style.display = box.style.display === 'flex' ? 'none' : 'flex';
      if (box.style.display === 'flex') syncBotSeqSelects(); // t291
      if (box.style.display === 'flex' && window.DCBot) {
        var c = DCBot.cfg || DCBot.defaults;
        var set = function (id, val) { var n = document.getElementById(id); if (n) n.value = val; };
        var lab = function (id, val) { var n = document.getElementById(id); if (n) n.textContent = val; };
        var chk = function (id, val) { var n = document.getElementById(id); if (n) n.checked = Number(val) !== 0; };
        set('ig-bot-agg', c.aggression || 45); lab('ig-v-agg', c.aggression || 45);
        set('ig-bot-play', c.playChance); lab('ig-v-play', c.playChance);
        set('ig-bot-instant', c.instantChance); lab('ig-v-instant', c.instantChance);
        set('ig-bot-delay', c.delayMs); lab('ig-v-delay', c.delayMs);
        chk('ig-bot-unit', c.allowUnit == null ? 1 : c.allowUnit);
        chk('ig-bot-sup', c.allowSupport == null ? 1 : c.allowSupport);
        chk('ig-bot-eq', c.allowEquip == null ? 1 : c.allowEquip);
        chk('ig-bot-inst', c.allowInstant == null ? 1 : c.allowInstant);
        chk('ig-bot-atk', c.allowAttack == null ? 1 : c.allowAttack);
        chk('ig-bot-hold', c.holdAp == null ? 1 : c.holdAp);
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && inspectOverDialog()) { hideInspect(); e.preventDefault(); return; } // t368: nur die Ansicht schließen, Auswahl bleibt
      if (e.key === 'Escape') {
        hideInstantBar();
        hideInspect(); // große Karte schließen
        hideHover();
        if (engine && engine.state && engine.state.pending) { // offene Wahl des Spielers
          var ov = document.getElementById('overlay');
          if (ov) ov.style.display = 'none';
          dispatch({ type: 'CANCEL_PENDING', player: engine.state.pending.player }); // eine Aktion durch die Regeln jagen
        }
      }
    });
  }

  /* Neue Partie: Zufall, Decks, Namen, Tisch zeigen. */
    function installPlayLogger(eng, modeName, youPid) {
    rejectLog = [];
    if (!window.DCPlayLogger || !eng || eng._playLogHooked) return;
    try {
      DCPlayLogger.beginMatch({ engine: eng, mode: modeName, you: youPid });
    } catch (eBeg) { console.warn('[playtest] begin', eBeg); }
    // v0.746: In-Game-Reports der neuen Partie beginnen leer.
    try { if (window.DCIngameReport) DCIngameReport.beginMatch(eng, { mode: modeName, you: youPid, logged: true }); } catch (eRep) { /* optional */ }
    var rawDispatch = eng.dispatch.bind(eng);
    eng.dispatch = function (action) {
      if (isTerminal(eng.state)) return { ok: false, error: 'Spiel ist vorbei' };
      var pid = action && action.player != null ? action.player : (eng.state && eng.state.active);
      var isBot = modeName === 'bot' && pid === 1;
      var suggestion = null;
      if (!isBot && window.DCPlayLogger && DCPlayLogger.botSuggest && modeName !== 'lan' && modeName !== 'host' && modeName !== 'join') {
        try { suggestion = DCPlayLogger.botSuggest(eng, pid); } catch (eSug) { suggestion = null; }
      }
      var res;
      var meta = null; // t368: Kartennamen, Phase, Zeitpunkt, Hand (nur Mensch) vor der Aktion festhalten
      try {
        meta = DCPlayLogger.actionContext ? DCPlayLogger.actionContext(eng, action) : null;
        if (meta && meta.ctx && isBot) delete meta.ctx.hand;
      } catch (eMeta) { meta = null; }
      var extraRec = meta ? { card: meta.card, targetCard: meta.targetCard, ctx: meta.ctx } : {};
      try { res = rawDispatch(action); }
      catch (err) {
        try {
          DCPlayLogger.recordAction({
            engine: eng, action: action,
            result: { ok: false, error: String(err && err.message ? err.message : err) },
            actor: isBot ? 'bot' : 'human',
            botSuggestion: suggestion,
            card: extraRec.card, targetCard: extraRec.targetCard, ctx: extraRec.ctx
          });
        } catch (eRec) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', eRec); }
        throw err;
      }
      try {
        DCPlayLogger.recordAction({
          engine: eng, action: action, result: res || { ok: true },
          actor: isBot ? 'bot' : 'human',
          botSuggestion: isBot ? null : suggestion,
          card: extraRec.card, targetCard: extraRec.targetCard, ctx: extraRec.ctx
        });
      } catch (eRec2) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', eRec2); }
      return res;
    };
    eng._playLogHooked = true;
  }

    /**
     * Startet eine neue Partie: Engine anlegen, `createMatch`, ersten Stand zeichnen.
     * Keine Regeln in dieser Funktion — nur Aufbau und `render`.
     * @param {object} [request] Rematch-Setup, Modus, Decks, Namen
     */
    function startGame(request) {
    var replay = request && request.rematchSetup;
    try { // Fehler auffangen
      if (!window.DC_CATALOG || !window.DCEngine) {
        showErr('Engine oder Katalog nicht geladen.');
        return;
      }
      if (window.dcMountMatch) window.dcMountMatch();
      bindTableControls();
      var modeEl = $('#mode');
      if (mode !== 'lan' && mode !== 'host' && mode !== 'join') {
        mode = (modeEl && modeEl.value) || 'hotseat';
      }
      if (mode === 'bot-schloter') {
        if (window.DCBot) DCBot.applyCfg({ model: 'schloter' });
        mode = 'bot';
      } else if (mode === 'bot') {
        if (window.DCBot) DCBot.applyCfg({ model: 'test' });
      }
      if (replay) {
        mode = replay.mode;
        if (replay.botCfg && window.DCBot && DCBot.applyCfg) DCBot.applyCfg(replay.botCfg);
      }
      // t365: Roguelite-Knoten (DCRoguelite.encounterFor): Bot-Stärke und Regel-Modifikatoren pro Knoten.
      var rl = (request && request.roguelite) || null;
      if (rl) {
        mode = 'bot';
        if (window.DCBot && DCBot.applyCfg) {
          if (!rlBotBackup) rlBotBackup = JSON.parse(JSON.stringify(DCBot.cfg || {}));
          var keepDelay = DCBot.cfg && DCBot.cfg.delayMs;
          if (DCBot.useDefaults) DCBot.useDefaults();
          DCBot.applyCfg(rl.botCfg || {});
          if (keepDelay != null) DCBot.applyCfg({ delayMs: keepDelay });
        }
      }
      var previousSeed = engine && engine.state && engine.state.seed;
      var seed = Date.now() >>> 0;
      if (window.crypto && crypto.getRandomValues) {
        var buf = new Uint32Array(1);
        crypto.getRandomValues(buf);
        seed = buf[0] || seed;
      }
      if (seed === previousSeed) seed = (seed + 1) >>> 0;
      var rand = DCEngine.rng(seed);
      var docs = CATALOG.cards.filter(function (c) { return c.typ === 'Doktrin'; }).map(function (c) { return c.id; });
      function takeDocs(pool, n, rnd) {
        var bag = pool.slice();
        var out = [];
        var i;
        if (!pool.length) return out;
        for (i = 0; i < n; i++) {
          if (!bag.length) bag = pool.slice();
          var j = Math.floor(rnd() * bag.length);
          out.push(bag.splice(j, 1)[0]);
        }
        return out;
      }
      window.dcMusicSeed = seed;
      engine = new DCEngine.Engine(CATALOG, rl && rl.rules ? { seed: seed, rules: rl.rules } : { seed: seed });
      var n0 = (($('#player-name') && $('#player-name').value) || 'Spieler').trim().slice(0, 24);
      var n1el = $('#opponent-name');
      var n1 = (n1el && n1el.value.trim()) || (mode === 'bot' ? ((window.DCBot && DCBot.cfg && DCBot.cfg.model === 'schloter') ? 'Schloter' : 'Test') : 'Gegner');
      n1 = n1.slice(0, 24);
      // t283: Zufallsdecks in voller Größe (RULES §24: 60 + 2), nicht mehr 40.
      var deckSize = Number((CATALOG.rules && CATALOG.rules.deck_size) || 60);
      var deck0 = DCEngine.buildTestDeck(CATALOG, rand, null, deckSize);
      var deck1 = DCEngine.buildTestDeck(CATALOG, rand, null, deckSize);
      var badDecks = [];
      var doctrine0 = takeDocs(docs, 2, rand);
      var doctrine1 = takeDocs(docs, 2, rand);
      if (!replay && !rl && window.DCLib && DCLib.selectedDeck) {
        var mine = DCLib.selectedDeck(mode === 'lan' ? 'deck-pick-lan' : 'deck-pick-single');
        if (mine) {
          var built = DCLib.expand(mine);
          if (window.DC_checkDeckForMatch) {
            var chk0 = DC_checkDeckForMatch(built, mine.doctrines || []);
            if (!chk0.ok) badDecks.push((mine.name || 'Eigenes Deck') + ': ' + chk0.notices.join(' · '));
          }
          if (built.length) deck0 = built;
          if (mine.doctrines && mine.doctrines.length) doctrine0 = mine.doctrines.slice(0, 2);
        }
        if (mode === "bot") {
          var botd = DCLib.selectedDeck("deck-pick-bot");
          if (botd) {
            var bbuilt = DCLib.expand(botd);
            if (window.DC_checkDeckForMatch) {
              var chk1 = DC_checkDeckForMatch(bbuilt, botd.doctrines || []);
              if (!chk1.ok) badDecks.push((botd.name || 'Bot-Deck') + ': ' + chk1.notices.join(' · '));
            }
            if (bbuilt.length) deck1 = bbuilt;
            if (botd.doctrines && botd.doctrines.length) doctrine1 = botd.doctrines.slice(0, 2);
          }
        }
      }
      // t283: Ungültige Decks (nicht 60 + 2 oder Kopienlimit verletzt) starten keine Partie mehr.
      if (badDecks.length) {
        var badMsg = 'Partie nicht gestartet – Deck ungültig (60 Karten + 2 Doktrinen, Kopienlimits):\n' + badDecks.join('\n');
        showErr(badMsg.replace(/\n/g, ' '));
        if (window.dcUnmountMatch) window.dcUnmountMatch();
        if (window.alert) { try { window.alert(badMsg); } catch (eBad) { console.warn('alert', eBad); } }
        return;
      }
      if (!replay && !rl && window.DC_validateDeck) {
        var v0 = DC_validateDeck(deck0, doctrine0);
        var v1 = DC_validateDeck(deck1, doctrine1);
        deck0 = v0.fixedIds; doctrine0 = v0.doctrineIds;
        deck1 = v1.fixedIds; doctrine1 = v1.doctrineIds;
        var warn = [].concat(v0.notices || [], v1.notices || []);
        if (warn.length && window.alert) {
          try { window.alert('Deckregel — überzählige Kopien entfernt:\n' + warn.join('\n')); } catch (eW) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', eW); }
        }
      }
      if (replay) {
        n0 = replay.name0; n1 = replay.name1;
        deck0 = replay.deck0.slice(); deck1 = replay.deck1.slice();
        doctrine0 = replay.doctrine0.slice(); doctrine1 = replay.doctrine1.slice();
      }
      if (rl) {
        n1 = String(rl.enemyName || 'Gegner').slice(0, 24);
        deck0 = rl.deck0.slice(); deck1 = rl.deck1.slice();
        doctrine0 = rl.doctrine0.slice(); doctrine1 = rl.doctrine1.slice();
        // Deckgröße nach Modus: Roguelite 15–60 + 1–2 Doktrinen; Gefecht bleibt 60 + 2.
        var rlChk = window.DC_checkDeckForMatch ? DC_checkDeckForMatch(deck0, doctrine0, CATALOG, 'roguelite') : { ok: true, notices: [] };
        if (!rlChk.ok) {
          showErr('Roguelite-Deck ungültig: ' + rlChk.notices.join(' · '));
          if (rlBotBackup && window.DCBot) { DCBot.applyCfg(rlBotBackup); rlBotBackup = null; }
          if (window.dcUnmountMatch) window.dcUnmountMatch();
          return;
        }
      }
      matchSetup = JSON.parse(JSON.stringify({ mode: mode, name0: n0, name1: n1,
        deck0: deck0, deck1: deck1, doctrine0: doctrine0, doctrine1: doctrine1,
        botCfg: window.DCBot && DCBot.cfg || null, rules: rl && rl.rules || null,
        roguelite: rl ? { node: rl.node, type: rl.type } : null }));
      endHandledKey = null;
      var used = deck0.concat(deck1).concat(doctrine0).concat(doctrine1);
      if (window.DCEmbed && DCEmbed.forCardIds) DCEmbed.forCardIds(used, CATALOG);
      preloadCardArt(used);
      engine.createMatch({
        seed: seed,
        mode: mode,
        name0: n0,
        name1: n1,
        deck0: deck0,
        deck1: deck1,
        doctrine0: doctrine0,
        doctrine1: doctrine1
      });
      var au = dcActiveUser();
      if (engine.state && engine.state.players && engine.state.players[0]) {
        engine.state.players[0].portrait = (au && window.DCPortrait) ? DCPortrait.kitId(DCPortrait.kitFromUser(au)) : ((au && au.portrait) || 'f01-kampf-none');
        // t370: im Feldzug zeigt das Porträt den Kampagnen-Rang der Nation
        engine.state.players[0].rank = (rl && rl.rank) || (au && window.DCCampaign ? DCCampaign.userRankId(localStorage, au.id) : '') || (au && au.rank) || 'Fhr';
        engine.state.players[0].callsign = (au && au.callsign) || '';
        engine.state.players[0].facing = (au && au.facing) || 'left';
        engine.state.players[0].face = (au && au.face) || '';
      }
      if (engine.state && engine.state.players && engine.state.players[1]) {
        var foeFace = 1 + Math.floor((seed % 23) + 1);
        if (foeFace === 1) foeFace = 12;
        engine.state.players[1].portrait = 'lt-' + (foeFace<10?'0':'')+foeFace;
        // t349: Botgegner bekommt eine fertige Ölkette (Nation/Person/Uniform/Mütze aus dem Seed).
        if (window.DCPortrait && DCPortrait.botKitId) {
          engine.state.players[1].portrait = DCPortrait.botKitId(seed);
          if (!engine.state.players[1].rank) engine.state.players[1].rank = DCPortrait.botRank(seed);
        }
      }
      you = 0;
      seenEvents = 0; seenEventN = 0;
      eventQueue = [];
      eventPlaying = false; eventFlying = false;
      var ov = $('#overlay');
      if (ov) ov.style.display = 'none';
      document.title = (window.DC_BUILD_LABEL || 'Division Command 0.754 Alpha');
      window.dcTimerHold = true;
      render();
      // t256: Münzwurf erst nach dem Einblend-Countdown zeigen. Vorher lag er unter dem
      // Schleier und wurde vom Countdown überschrieben; „Los“ war nie klickbar, und ein
      // startender Bot bekam nie maybeBot() → Partie hing, Karten ließen sich nicht legen.
      if (window.dcKickoff) window.dcKickoff(afterKickoff);
      else {
        if (window.dcSetTable) window.dcSetTable(true);
        var tr = document.getElementById('title-root');
        if (tr) tr.style.display = 'none';
        afterKickoff();
      }
      try { installPlayLogger(engine, mode, you); } catch (ePl) { console.warn('[playtest]', ePl); }
      // v0.742: Auszeichnungen – Gefecht für die Offiziersakte verfolgen
      try {
        if (window.DCAwards) DCAwards.beginMatch(engine, { mode: mode, you: you, difficulty: window.DCBot && DCBot.cfg && DCBot.cfg.difficulty,
          deck: deck0, doctrines: doctrine0, campaign: !!rl });
      } catch (eAw) { console.warn('[auszeichnungen]', eAw); }
    } catch (err) { // Fehler behandeln
      showErr(String(err && err.message ? err.message : err));
    }
  }

  /* Wer darf gerade befehlen: Hotseat = aktiver, sonst „you“. */
    function activePlayer() {
    if (!engine) return 0;
    if (engine.state && engine.state.pending && typeof engine.state.pending.player === 'number') {
      if (mode === 'hotseat') return engine.state.pending.player;
    }
    if (mode === 'hotseat') return engine.state.active;
    return you;
  }
  /**
   * Sendet `END_TURN` für den aktiven lokalen Spieler an die Engine und zeichnet neu.
   */
  function endTurn() {
    if (!engine || !engine.state) return;
    armedPlay = null;
    document.body.classList.remove('dc-armed', 'dc-dragging');
    hideDragGhost();
    document.querySelectorAll('[data-uid]').forEach(function (el) { clearTimeout(el._dcActTimer); });
    if (typeof clearDropMarks === 'function') clearDropMarks();
    var pend = engine.state.pending;
    var who = activePlayer();
    if (pend && pend.player === who && (pend.kind === 'deploy' || pend.kind === 'equip')) {
      dispatch({ type: 'CANCEL_PENDING', player: pend.player });
    }
    dispatch({ type: 'END_TURN', player: activePlayer() });
  }

  /* Zug an die Engine, danach zeichnen, Bot anstoßen. */
    function dispatch(action) { // eine Aktion durch die Regeln jagen
    if (!engine) {
      showErr('Zuerst „Partie starten“ klicken.');
      var ov = $('#overlay');
      if (ov) ov.style.display = 'flex';
      return;
    }
    if (isTerminal(engine.state)) { showMatchEnd(engine.state); return { ok: false, error: 'Spiel ist vorbei' }; }
    var soundDef = null;
    try {
      var soundLoc = action.uid && engine.findInst(action.uid);
      var originalDef = soundLoc ? engine.defOf(soundLoc.inst) : (action.cardId && engine.byId[action.cardId]);
      if (originalDef) soundDef = JSON.parse(JSON.stringify(originalDef));
    } catch (audioLookupError) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', audioLookupError); }
    var res;
    var rejName = '';
    // v0.754: offene Wahl vor der Aktion merken (Zielwahl eines Angriffs erkennen).
    var pendBefore = null;
    if (action && action.type === 'ATTACK' && action.uid && soundDef) soundAttackerDefs[action.uid] = soundDef;
    try { pendBefore = engine.state && engine.state.pending ? { kind: engine.state.pending.kind, attacker: engine.state.pending.attacker || engine.state.pending.uid } : null; } catch (ePb) { pendBefore = null; }
    try { if (action && action.type === 'PLAY' && action.uid) rejName = handCardName(action.player, action.uid); } catch (eNm) { rejName = ''; }
    try { res = engine.dispatch(action); }
    catch (err) { showErr(String(err.message || err)); return; }
    if (res && res.sent) {
      var hw = document.getElementById('hint');
      if (hw) hw.textContent = 'Warte auf den Host …';
      try {
        if (window.DCPlayLogger && engine && engine._playLogHooked) {
          /* already logged via hook */
        } else if (window.DCPlayLogger && engine) {
          DCPlayLogger.recordAction({
            engine: engine, action: action, result: res, actor: 'human', botSuggestion: null
          });
        }
      } catch (eSent) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', eSent); }
      return res;
    }
    if (!res.ok) {
      var explained = false;
      if (res.code === 'SCHUTZWALL_EMPTY' || res.code === 'SCHUTZWALL_WAIT' || res.code === 'HEAL_USED' || res.code === 'HEAL_NONE' || res.code === 'UEBER_USED' || res.code === 'UEBER_NONE' || res.code === 'SUMMON_SICK' || res.code === 'EXHAUSTED') {
        explained = true;
        var ov2 = document.getElementById('overlay');
        ov2.innerHTML = '<div class="modal"><h2>Schutzwall</h2><p>' + escapeHtml(res.error) +
          '</p><button type="button" id="blk-ok">Verstanden</button></div>';
        ov2.style.display = 'flex';
        document.getElementById('blk-ok').onclick = function () { ov2.style.display = 'none'; };
      }
      if (res.code === 'BLITZ_LOCK') {
        explained = true;
        var ov = document.getElementById('overlay');
        ov.innerHTML = '<div class="modal"><h2>Blitzkrieg</h2><p>' + escapeHtml(res.error) +
          '</p><button type="button" id="blk-ok">Verstanden</button></div>';
        ov.style.display = 'flex';
        document.getElementById('blk-ok').onclick = function () { ov.style.display = 'none'; };
      }
      if (!explained && !engine.state.pending) {
        var stuck = document.getElementById('overlay');
        if (stuck) stuck.style.display = 'none';
      }
      render();
      var bad = $('#hint');
      if (bad) bad.textContent = res.error || 'Ungültig';
      reportEngineReject(action, res, rejName);
      return res;
    }
    try { render(); }
    catch (err) {
      var hint = document.getElementById('hint');
      if (hint) hint.textContent = 'Anzeige: ' + (err && err.message ? err.message : err);
    }
    if (isTerminal(engine.state)) { showMatchEnd(engine.state); return res; }
    if (!engine.state.pending) closePendingUi();
    if (res.coinWinner || res.code === 'COIN_WINNER') {
      var ovw = document.getElementById('overlay');
      var face = res.face === 'zahl' ? 'Zahl' : 'Kopf';
      var body = res.face && engine && engine.state && engine.state.active != null
        ? (escapeHtml(face) + ' — es beginnt <strong>' + escapeHtml(res.coinWinner || '') + '</strong>')
        : ('Gewinner: <strong>' + escapeHtml(res.coinWinner || '') + '</strong>');
      ovw.innerHTML = '<div class="modal"><h2>Münzwurf</h2><p>' + body +
        '</p><button type="button" id="cw-ok">Weiter</button></div>';
      ovw.style.display = 'flex';
      document.getElementById('cw-ok').onclick = function () { ovw.style.display = 'none'; };
    }
    if (res && res.ok) {
      var cdef = soundDef;
      if (action.type === 'PLAY') audioCall('playForCard', 'deploy', cdef);
      else if (action.type === 'ATTACK') {
        // v0.754: Angriff angeklickt = Ladegeräusch. Feuer + Einschlag erst, wenn das Ziel feststeht
        // (Zielwahl) bzw. sofort, wenn der Angriff ohne Zielwahl direkt ausgeführt wird (ein Ziel, Zug auf Ziel).
        audioCall('playUnitCue', 'load', cdef);
        // v0.754: Abschuss und Antwort erklingen bei der Kampfauflösung (Ereignis 'combat-sfx'), für beide Seiten.
      }
      else if (action.type === 'CHOOSE_TARGET' && pendBefore && pendBefore.kind === 'attack-target') {
        // v0.754: gültiges Angriffsziel gewählt = Feuer + Einschlag (einmal; der bisherige Klang beim Angriff entfällt hier).
        var atkDef = cdef;
        try {
          var atkLoc = pendBefore.attacker && engine.findInst(pendBefore.attacker);
          if (atkLoc) atkDef = engine.defOf(atkLoc.inst);
          else if (pendBefore.attacker && soundAttackerDefs[pendBefore.attacker]) atkDef = soundAttackerDefs[pendBefore.attacker];
        } catch (eAtk) { atkDef = cdef; }
        // v0.754: Feuer folgt bei der Kampfauflösung (combat-sfx).
      }
      else if (action.type === 'END_TURN') audioCall('playSfx', 'turn');
      else if (action.type === 'REVEAL_UNIT') audioCall('playSfx', 'reveal');
      else if (action.type === 'DOK_SHIFT') audioCall('playSfx', 'doktrin-shift');
      else if (action.type === 'COIN_FLIP') audioCall('playSfx', 'coin');
      else if (action.type === 'RESOLVE_PENDING' && action.confirm) audioCall('playSfx', 'ui-click', { prio: 3 });
      else audioCall('playSfx', 'ui-click');
      // VP / Trophäe nachziehen
      try {
        if (engine && engine.state && engine.state.players) {
          var vpNow = (engine.state.players[0].vp || 0) + (engine.state.players[1].vp || 0);
          if (window._dcLastVpSum == null) window._dcLastVpSum = vpNow;
          if (vpNow > window._dcLastVpSum) {
            audioCall('playSfx', 'trophy', { prio: 1, duck: 0.5, duckMs: 1000 });
            window._dcLastVpSum = vpNow;
          }
        }
      } catch (eVp) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', eVp); }
    }
    if (res.coinWinner || res.code === 'COIN_WINNER') {
      try { audioCall('playSfx', 'coin'); } catch (eC) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', eC); }
    }
    if (action.type === 'END_TURN') {
      eventQueue = [];
      markEventsSeen();
      if (mode === 'tutorial') { maybeBot(); return res; } // t275: kein Bestätigungsdialog im Tutorial
      // t291: Gegen den Bot keine Übergabe-Abfrage (nur Hotseat/LAN): der Bot-Zug beginnt sichtbar sofort.
      if (mode === 'bot') { maybeBot(); return res; }
      showEndTurnGate();
      return res;
    }
    presentNewEvents();
    if (res.need === 'slot') {
      showDeploySlots();
    } else if (res.need === 'target' || res.need === 'coin' || res.need === 'sam' || res.need === 'geist' || res.need === 'react' || res.need === 'peek' || res.need === 'comm' || res.need === 'spy' || res.need === 'brumm') {
      if (!eventPlaying) showPending();
    }
    maybeBot();
    return res;
  }

  /* t291: Sequenzierter Bot-Zug. Der Bot plant genau EINE Aktion auf dem aktuellen Stand
     (DCBotSeq.nextAction), die Oberfläche zeigt sie sofort (Laufband, Hervorhebung, Protokoll),
     danach folgt eine variierende Denkpause. Nach jeder Hauptaktion: Kann der Mensch jetzt einen
     Soforteinsatz aus seiner AP-Reserve spielen, hält der Bot an (Reaktionsfenster).
     Doku: docs/technik/BOT_SEQUENZ_T291.md. */
    var botQueued = false;
    /** t291: Generation des geplanten Bot-Schritts; ein neuer Plan oder Partiewechsel entwertet ältere Timer. */
    var botTok = 0;
    /** t291: Offenes Reaktionsfenster `{key, opts, timer, left}` oder null; solange offen, wartet der Bot. */
    var botReact = null;
    /** t291: Zug-Schlüssel, in dem der Spieler „In diesem Zug nicht mehr anhalten“ gewählt hat. */
    var botReactSkipTurn = '';
    /** t291: Seit der letzten Prüfung hat der Bot eine Hauptaktion ausgeführt (Reaktionsprüfung fällig). */
    var botReactDue = false;
    /** t291: Kurztext der letzten Bot-Aktion (für das Reaktionsfenster). */
    var botLastText = '';
    /**
     * t291: Bot-Einstellungen (Tempo, Reaktionsfenster) aus localStorage.
     * @returns {{tempo: string, react: string}}
     */
    function botSettings() {
      var ls = null;
      try { ls = window.localStorage; } catch (eLs) { ls = null; }
      return window.DCBotSeq ? DCBotSeq.readSettings(ls) : { tempo: 'normal', react: 'stop', diff: 'veteran' };
    }
    /**
     * t291: Denkpause vor dem nächsten Bot-Schritt.
     * @param {'act'|'follow'|'start'} kind Hauptaktion, Folgewahl derselben Aktion oder Zugbeginn
     * @returns {number} ms
     */
    function botPause(kind) {
      var cfgDelay = (window.DCBot && DCBot.cfg && DCBot.cfg.delayMs) || 350;
      if (!window.DCBotSeq) return cfgDelay;
      var st = engine && engine.state;
      var seed = st ? (Number(st.turn || 0) * 131 + botSteps * 17 + (st.events ? st.events.length : 0)) : botSteps;
      if (kind === 'follow') return Math.min(cfgDelay, DCBotSeq.thinkDelay(botSettings().tempo, seed, 'follow'));
      return DCBotSeq.thinkDelay(botSettings().tempo, seed, kind);
    }
    /**
     * t291: Plant genau einen Bot-Schritt. Ohne `force` bleibt ein bereits geplanter Schritt
     * bestehen (render() und dispatch() rufen maybeBot oft auf; die Denkpause wird so nicht verkürzt).
     * @param {number} ms Verzögerung
     * @param {boolean} [force] bestehenden Plan ersetzen
     */
    function scheduleBot(ms, force) {
      if (botQueued && !force) return;
      botQueued = true;
      var tok = ++botTok;
      var queuedEngine = engine;
      window.setTimeout(function () {
        if (tok !== botTok || engine !== queuedEngine) return;
        botQueued = false;
        botTick();
      }, ms);
    }
    /**
     * t291: Grund, den nächsten Bot-Schritt kurz zurückzuhalten (oder ''): laufende Meldung,
     * Spieler zieht/wählt gerade einen Soforteinsatz, Optionen oder Kartenansicht offen, Tab im Hintergrund.
     * @returns {string}
     */
    function botHoldReason() {
      // Meldungen nur im eigenen Bot-Zug abwarten. Muss der Bot im Zug des Menschen antworten
      // (Feindkontakt, SAM …), antwortet er wie vor t291 sofort; sonst warten Meldung und Bot aufeinander.
      if ((eventPlaying || eventQueue.length) && engine && engine.state.active === 1) return 'meldung';
      if (document.body && document.body.classList.contains('dc-dragging')) return 'ziehen';
      if (armedPlay && engine) {
        try {
          var ac = engine.player(armedPlay.who).hand.find(function (c) { return c.uid === armedPlay.uid; });
          if (ac && engine.defOf(ac).typ === 'Soforteinsatz') return 'gewaehlt';
        } catch (eArm) { /* Karte weg: kein Halt */ }
      }
      var ig = document.getElementById('ingame-opts');
      if (ig && ig.style.display === 'flex') return 'optionen';
      var ins = document.getElementById('inspect');
      if (ins && ins.style.display === 'flex') return 'karte';
      if (document.visibilityState === 'hidden') return 'hintergrund';
      return '';
    }
    /* Wenn der Bot am Zug ist, seinen Schritt planen. */
    function maybeBot() {
    if (!engine || isTerminal(engine.state)) return;
    if (mode !== 'bot' && mode !== 'tutorial') return;
    if (window.dcTimerHold) {
      var waitingEngine = engine;
      window.setTimeout(function () { if (engine === waitingEngine) maybeBot(); }, 500);
      return;
    }
    var botTurn = engine.state.active === 1 || (engine.state.pending && engine.state.pending.player === 1);
    if (!botTurn) return;
    // t256: Solange der Münzwurf offen ist, wartet der Bot; „Los“ ruft maybeBot() erneut.
    if (coinDialogOpen()) return;
    if (botQueued) return;
    var delay;
    if (mode === 'tutorial') delay = (scripted && scripted.delayMs) || (window.DCBot && DCBot.cfg && DCBot.cfg.delayMs) || 350;
    else if (engine.state.pending && engine.state.pending.player === 1) delay = botPause('follow');
    else delay = botPause((engine.state.turn + ':' + engine.state.active) === botMark ? 'act' : 'start');
    scheduleBot(delay);
  }

  /* Einen Bot-Zug ausführen und bei Bedarf den nächsten. */
    var botFail = {};
    var botMark = '';
    var botSteps = 0;
    function botActKey(act) {
      if (window.DCBot && DCBot.actKey) return DCBot.actKey(act);
      return (act && act.type) + '|' + (act && (act.uid || act.target || ''));
    }
    function botSay(msg) {
      var hint = document.getElementById('hint');
      if (hint) hint.textContent = msg;
    }
    function botForceEnd() {
      try { engine.dispatch({ type: 'CANCEL_PENDING', player: 1 }); } catch (e) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', e); }
      if (engine.state.pending && engine.state.pending.player === 1) engine.state.pending = null;
      var res = null;
      try { res = engine.dispatch({ type: 'END_TURN', player: 1 }); } catch (e2) { res = { ok: false }; }
      render();
      presentBotStep({ type: 'END_TURN', player: 1 }, null);
      if (!res || res.ok !== false) botSay('Gegner beendet den Zug.');
      return res;
    }
    /**
     * t291: Ein Bot-Schritt: genau eine Aktion planen, anwenden, sofort zeigen, dann Denkpause
     * oder Reaktionsfenster. Neuplanung jedes Mal auf dem aktuellen Stand.
     */
    function botTick() {
    if (!engine || isTerminal(engine.state)) return;
    if (mode !== 'bot' && mode !== 'tutorial') return;
    if (window.dcTimerHold) { scheduleBot(400, true); return; }
    var pend0 = engine.state.pending;
    if (pend0 && pend0.player !== 1) {
      render();
      try { if (!eventPlaying) showPending(); } catch (e) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', e); }
      return;
    }
    if (mode === 'tutorial') { scriptedTick(); return; }
    if (botReact) { healBotReact(); return; }
    var hold = botHoldReason();
    if (hold) { scheduleBot(hold === 'hintergrund' ? 600 : 300, true); return; }
    var mark = engine.state.turn + ':' + engine.state.active;
    if (botMark !== mark) { botMark = mark; botFail = {}; botSteps = 0; botReactDue = false; }
    botSteps += 1;
    // t254: Folgewahlen (Ziel, Stellung, Massen-/Gassen-Folgen) zählen mit; 60 Schritte statt 18.
    if (botSteps > 60) { botForceEnd(); return; }
    var pid = pend0 ? pend0.player : engine.state.active;
    if (pid !== 1) return;
    var act;
    if (window.DCBotSeq) act = DCBotSeq.nextAction(engine, 1, DCBot, botFail);
    else {
      act = { type: 'END_TURN', player: 1 };
      try { act = (DCBot.step(engine, 1, botFail) || act); } catch (err0) { act = { type: 'END_TURN', player: 1 }; }
      act.player = 1;
    }
    var res = null;
    try {
      res = engine.dispatch(act);
    } catch (err) {
      res = { ok: false, error: String(err && err.message || err) };
    }
    if (res && res.ok === false) {
      botFail[botActKey(act)] = 1;
      botSay(res.error || 'Gegner setzt aus.');
    }
    var preRects = lastRects;
    render();
    if (isTerminal(engine.state)) { closeBotReact(); return; }
    presentBotStep(act, res, preRects);
    // t254: Eine neue eigene Folgewahl löst der nächste botTick mit DCBot.step (bewertet) statt mit der ersten Option.
    var pend = engine.state.pending;
    if (pend && pend.player !== 1) {
      // Regel-Reaktionsfenster der Engine (Feindkontakt, SAM, Geist, tac-*) für den Menschen: Bot wartet.
      botReactDue = false;
      try { if (!eventPlaying) showPending(); } catch (e) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', e); }
      return;
    }
    closeStaleWaitOverlay();
    if (act.type === 'END_TURN' && engine.state.active !== 1 && !(engine.state.pending && engine.state.pending.player === 1)) {
      botSay('Gegner beendet den Zug.');
      return;
    }
    if (engine.state.active === 1 || (engine.state.pending && engine.state.pending.player === 1)) {
      if (res && res.ok !== false && window.DCBotSeq && DCBotSeq.isMainAction(act)) botReactDue = true;
      if (engine.state.pending && engine.state.pending.player === 1) { scheduleBot(botPause('follow'), true); return; }
      // Reaktionsfenster erst, wenn die Hauptaktion samt Folgewahlen (Stellung, Ziel) abgeschlossen ist.
      if (botReactDue) {
        var ovBusy = document.getElementById('overlay');
        var otherModal = !!(ovBusy && ovBusy.style.display !== 'none' && ovBusy.innerHTML.trim() && !ovBusy.querySelector('.bot-react'));
        if (eventPlaying || otherModal) { scheduleBot(250, true); return; }
        botReactDue = false;
        if (offerBotReaction()) return;
      }
      scheduleBot(botPause('act'), true);
    }
  }

  /**
   * t291: Laufband für Bot-Aktionen (nicht blockierend, ohne Knöpfe). Wird bei Bedarf angelegt.
   * @returns {HTMLElement|null}
   */
  function botTicker() {
    var el = document.getElementById('bot-ticker');
    if (el || !document.body) return el;
    el = document.createElement('div');
    el.id = 'bot-ticker';
    el.className = 'bot-ticker off';
    el.setAttribute('aria-live', 'polite');
    el.innerHTML = '<img class="bt-art" alt=""><div class="bt-body"><div class="bt-title"></div><div class="bt-lines"></div></div>';
    document.body.appendChild(el);
    return el;
  }
  var botTickerTimer = 0;
  /**
   * t291: Zeigt die Ereignisse eines Bot-Schritts sofort: Laufband (Karte + Text), Hervorhebung der
   * beteiligten Karten auf dem Tisch, Flug zerstörter Karten in den Ablagestapel, Klänge.
   * Markiert die Ereignisse als gesehen; der Zugbeginn des Menschen muss nichts mehr nachholen.
   * @param {object} act ausgeführte Bot-Aktion
   * @param {object|null} res Ergebnis von dispatch
   * @param {Object<string, DOMRect>} [preRects] Kartenpositionen vor der Aktion
   */
  function presentBotStep(act, res, preRects) {
    var fresh = takeFreshEvents();
    eventSfx(fresh);
    var shown = fresh.filter(function (ev) { return isLiveEvent(ev) && ev.kind !== 'select' && (ev.text || ev.name); });
    var el = botTicker();
    if (el && shown.length) {
      var lead = shown.filter(function (ev) { return ev.kind !== 'draw'; })[0] || shown[0];
      var def = lead.cardId && engine.byId ? engine.byId[lead.cardId] : null;
      var file = recapHidden(lead) ? backFile(null) : (smallFace(def, lead) || backFile(def));
      var img = el.querySelector('.bt-art');
      if (img) {
        img.onerror = function () { if (window.dcImgErr) window.dcImgErr(img); };
        img.setAttribute('data-file', file);
        img.src = imgSrc(file);
      }
      var titles = { attack: 'greift an', destroy: 'Kampfhandlung', instant: 'Soforteinsatz', spell: 'Soforteinsatz', deploy: 'spielt aus', equip: 'rüstet aus', support: 'Support', vp: 'Siegpunkt', draw: 'zieht', coin: 'Münze' };
      var foe = engine.state.players[1];
      el.querySelector('.bt-title').textContent = ((foe && foe.name) || 'Gegner') + ' · ' + (titles[lead.kind] || 'handelt');
      el.querySelector('.bt-lines').innerHTML = shown.slice(-4).map(function (ev) { return '<div>' + escapeHtml(ev.text || ev.name) + '</div>'; }).join('');
      botLastText = (lead.text || lead.name || '');
      el.classList.remove('off');
      el.classList.remove('bt-pop'); void el.offsetWidth; el.classList.add('bt-pop');
    }
    window.clearTimeout(botTickerTimer);
    if (el && act && act.type === 'END_TURN') botTickerTimer = window.setTimeout(function () { el.classList.add('off'); }, 2600);
    // Beteiligte Karten hervorheben (Angreifer/ausgespielte Karte und Ziel).
    [[act && act.uid, 'bot-hl'], [act && act.target, 'bot-hl-target']].forEach(function (pair) {
      if (!pair[0] || typeof pair[0] !== 'string') return;
      document.querySelectorAll('[data-uid="' + pair[0].replace(/"/g, '') + '"]').forEach(function (n) {
        if (n.closest && n.closest('#hand')) return;
        n.classList.remove(pair[1]); void n.offsetWidth; n.classList.add(pair[1]);
        window.setTimeout(function () { n.classList.remove(pair[1]); }, 1700);
      });
    });
    // Zerstörte Karten fliegen in den Ablagestapel (nicht blockierend).
    var viewer = you;
    fresh.forEach(function (ev) {
      if (ev.kind !== 'destroy') return;
      var owner = (ev.owner != null ? ev.owner : ev.actor);
      var mine = owner === viewer;
      var from = (ev.uid && preRects && preRects[ev.uid]) || pileRect(mine ? 'my-front' : 'enemy-front');
      flyCard(from, pileRect(mine ? 'pile-my-grave' : 'pile-enemy-grave'), imgSrc(smallFace(null, ev) || backFile(null)), false, null);
    });
  }

  /**
   * t291: Nach einer Bot-Hauptaktion: Hat der Mensch eine regelkonforme Reaktion
   * (Soforteinsatz aus der AP-Reserve), öffnet sich das Reaktionsfenster und der Bot wartet.
   * @returns {boolean} true, wenn das Fenster offen ist (Bot pausiert)
   */
  function offerBotReaction() {
    if (!window.DCBotSeq || mode !== 'bot') return false;
    var s = botSettings();
    if (s.react === 'off') return false;
    var turnKey = engine.state.turn + ':' + engine.state.active;
    if (botReactSkipTurn === turnKey) return false;
    var opts = DCBotSeq.reactionOptions(engine, you);
    if (!opts.length) return false;
    showBotReact(opts, s.react, turnKey);
    return true;
  }
  /**
   * t291: Reaktionsfenster („Reagieren“ / „Weiter“) im Overlay zeichnen.
   * @param {Array<{uid:string, cardId:string, name:string, cost:number}>} opts spielbare Soforteinsätze
   * @param {string} reactMode 'stop' oder 'brief'
   * @param {string} turnKey Zug-Schlüssel
   */
  function showBotReact(opts, reactMode, turnKey) {
    var ov = document.getElementById('overlay');
    if (!ov) return;
    if (botReact && botReact.timer) window.clearInterval(botReact.timer);
    botReact = { key: turnKey, opts: opts, timer: 0, left: 0, mode: reactMode };
    var me = engine.player(you);
    var btns = opts.map(function (o) {
      var card = me.hand.find(function (c) { return c.uid === o.uid; });
      var def = card ? engine.defOf(card) : (engine.byId && engine.byId[o.cardId]) || { image: 'rueckseite.jpg' };
      return '<button type="button" class="pick-card" data-botreact="' + escapeHtml(o.uid) + '" title="' + escapeHtml(o.name + ' · ' + o.cost + ' AP') + '">' +
        artTag(def, false) + '<span class="br-cap">' + escapeHtml(o.name) + ' · ' + o.cost + ' AP</span>' +
        '<span class="pick-zoom" role="button" aria-label="Karte vergrößern" title="Vergrößern (auch Rechtsklick oder lange drücken)" data-zoom-uid="' + escapeHtml(o.uid) + '">🔍</span></button>';
    }).join('');
    ov.innerHTML = '<div class="modal bot-react" role="dialog" aria-labelledby="bot-react-h">' +
      '<h2 id="bot-react-h">Reaktionsfenster</h2>' +
      (botLastText ? '<p class="br-what">Gegner: <strong>' + escapeHtml(botLastText) + '</strong></p>' : '') +
      '<p class="tiny">Du hast <strong>' + escapeHtml(String(me.ap)) + ' AP</strong> Reserve. Soforteinsatz jetzt spielen oder weitergeben. Die Reserve verfällt zu Beginn deines Zuges.</p>' +
      '<div class="pick-row">' + btns + '</div>' +
      '<div class="acts"><button type="button" class="primary" id="botseq-react-pass">Weiter</button> ' +
      '<button type="button" id="botseq-react-skip">In diesem Zug nicht mehr anhalten</button></div>' +
      (reactMode === 'brief' ? '<p class="tiny br-count" id="botseq-react-count"></p>' : '') +
      '</div>';
    ov.style.display = 'flex';
    bindDialogZoom(ov, function (b) { return b.getAttribute('data-botreact'); });
    ov.querySelectorAll('[data-botreact]').forEach(function (b) {
      b.onclick = function (ev) {
        if (ev && b._dcZoomGuard && b._dcZoomGuard(ev)) return;
        var uid = b.getAttribute('data-botreact');
        closeBotReact();
        var r = dispatch({ type: 'PLAY', player: you, uid: uid });
        if (!r || r.ok === false) scheduleBot(botPause('act'), true);
      };
    });
    document.getElementById('botseq-react-pass').onclick = function () { closeBotReact(); scheduleBot(botPause('act'), true); };
    document.getElementById('botseq-react-skip').onclick = function () { botReactSkipTurn = turnKey; closeBotReact(); scheduleBot(botPause('act'), true); };
    if (reactMode === 'brief' && window.DCBotSeq) {
      botReact.left = Math.round(DCBotSeq.BRIEF_MS / 1000);
      var cnt = document.getElementById('botseq-react-count');
      var paint = function () { if (cnt) cnt.textContent = 'Läuft in ' + botReact.left + ' s weiter.'; };
      paint();
      var mine = botReact;
      botReact.timer = window.setInterval(function () {
        if (botReact !== mine) { window.clearInterval(mine.timer); return; }
        mine.left -= 1;
        if (mine.left <= 0) { closeBotReact(); scheduleBot(botPause('act'), true); return; }
        paint();
      }, 1000);
    }
  }
  /** t291: Reaktionsfenster schließen (ohne den Bot anzustoßen). */
  function closeBotReact() {
    if (botReact && botReact.timer) window.clearInterval(botReact.timer);
    botReact = null;
    var ov = document.getElementById('overlay');
    if (ov && ov.querySelector('.bot-react')) { ov.innerHTML = ''; ov.style.display = 'none'; }
  }
  /**
   * t291: Selbstheilung: Ist das Reaktionsfenster nicht mehr sichtbar (von anderem Dialog ersetzt)
   * oder keine Reaktion mehr möglich, wird es neu gezeigt bzw. der Bot fortgesetzt.
   */
  function healBotReact() {
    if (!botReact || !engine) return;
    var ov = document.getElementById('overlay');
    var visible = !!(ov && ov.style.display !== 'none' && ov.querySelector('.bot-react'));
    if (visible) return;
    var opts = window.DCBotSeq ? DCBotSeq.reactionOptions(engine, you) : [];
    var key = botReact.key, m = botReact.mode;
    if (!opts.length || engine.state.active !== 1) {
      closeBotReact();
      if (engine.state.active === 1) scheduleBot(botPause('act'), true);
      return;
    }
    if (ov && ov.style.display !== 'none' && ov.innerHTML.trim()) return; // anderer Dialog: später erneut
    showBotReact(opts, m, key);
  }


  /**
   * t275: Ein Schritt des geskripteten Gegners (Tutorial). `scripted.botStep` liefert die
   * nächste Aktion oder null (warten, bis das Tutorial weiterschaltet; dann neu prüfen).
   */
  function scriptedTick() {
    if (!engine || !scripted || isTerminal(engine.state)) return;
    var pid = engine.state.pending ? engine.state.pending.player : engine.state.active;
    if (pid !== 1) return;
    var act = null;
    try { act = scripted.botStep(engine); } catch (eStep) { act = null; }
    var tickEngine = engine;
    var delay = scripted.delayMs || 900;
    if (!act) {
      window.setTimeout(function () { if (engine === tickEngine) maybeBot(); }, 400);
      return;
    }
    var res;
    try { res = engine.dispatch(act); } catch (err) { res = { ok: false, error: String(err && err.message || err) }; }
    if (res && res.ok && act.type === 'PLAY') audioCall('playForCard', 'deploy', engine.byId[(engine.findInst(act.uid) || { inst: {} }).inst.cardId]);
    // v0.754: Abschuss und Antwort des Tutorial-Gegners kommen aus dem Kampf-Ereignis (combat-sfx).
    else if (res && res.ok && act.type === 'END_TURN') audioCall('playSfx', 'turn');
    if (isTerminal(engine.state)) { render(); showMatchEnd(engine.state); return; }
    var pend = engine.state.pending;
    render();
    if (pend && pend.player !== 1) {
      try { if (!eventPlaying) showPending(); } catch (e) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', e); }
      presentNewEvents();
      return;
    }
    closeStaleWaitOverlay();
    presentNewEvents();
    if (engine.state.active === 1 || (engine.state.pending && engine.state.pending.player === 1)) {
      window.setTimeout(function () { if (engine === tickEngine) botTick(); }, delay);
    }
  }

  /**
   * Prüft, ob der Eröffnungsmünzwurf gerade sichtbar auf „Los“ wartet.
   * @returns {boolean}
   */
  function coinDialogOpen() {
    var ov = document.getElementById('overlay');
    return !!(ov && ov.style.display !== 'none' && ov.querySelector('#coin-start-ok'));
  }
  /**
   * Läuft nach dem Einblend-Countdown (oder sofort ohne Kickoff): zeigt den
   * Eröffnungsmünzwurf; ist keiner offen, darf ein startender Bot sofort ziehen.
   * Verhindert, dass der Bot-Zug 1 ohne Auslöser hängen bleibt (t256).
   */
  function afterKickoff() {
    if (!engine || !engine.state) return;
    var sc = engine.state.startCoin;
    if (sc && !sc._shown) { showOpeningCoin(); return; }
    if (!coinDialogOpen()) maybeBot();
  }

  /**
   * Zeigt den Eröffnungsmünzwurf und schickt die Wahl an die Engine.
   */
  function showOpeningCoin() {
    if (!engine || !engine.state || !engine.state.startCoin) return;
    var sc = engine.state.startCoin;
    if (sc._shown) return;
    sc._shown = true;
    var winner = engine.state.players[sc.winner];
    var name = (winner && winner.name) || ('Spieler ' + (sc.winner + 1));
    var face = sc.face === 'zahl' ? 'Zahl' : 'Kopf';
    var ov = document.getElementById('overlay');
    if (!ov) return;
    var starterAp = (sc.starterApFirst != null) ? sc.starterApFirst
      : (engine.state.starterFirstTurnAp != null ? engine.state.starterFirstTurnAp : 5);
    ov.innerHTML = '<div class="modal coin-toss-modal"><h2>Münzwurf</h2>' +
      '<div class="coin-toss-anim" aria-hidden="true">🪙</div>' +
      '<p class="coin-toss-msg">Münzwurf: <strong>' + escapeHtml(name) + '</strong> beginnt' +
      (sc.forced ? '' : ' <span class="tiny">(' + face + ')</span>') +
      '.</p>' +
      '<p class="coin-toss-ap tiny">Startspieler: <strong>' + starterAp + ' AP</strong> im ersten Zug, zieht in Zug 1 keine Karte. Der Gegner zieht zu Beginn seines ersten Zuges 1 Karte.</p>' +
      '<button type="button" class="primary" id="coin-start-ok">Los</button></div>';
    ov.style.display = 'flex';
    var btn = document.getElementById('coin-start-ok');
    if (btn) btn.onclick = function () { ov.style.display = 'none'; if (typeof maybeBot === 'function') maybeBot(); };
  }

  /* Dialog für Stellung, Ziel, Mehrfachwahl oder Münze. */
    function closePendingUi() {
      var ov = document.getElementById('overlay');
      if (!ov) return;
      if (ov.querySelector('.recap-modal')) return;
      ov.style.display = 'none';
      clearTargetHighlights();
    }
    /**
     * t259: Prüft, ob der Warte-Dialog „Der Gegner prüft Reaktionen“ noch berechtigt ist,
     * d. h. ob noch eine Wahl des Gegners (Feindkontakt, SAM, Geist, tac-*) offen ist.
     * @returns {boolean} true, solange der Gegner tatsächlich noch wählt
     */
    function foeWaitPending() {
      var pend = engine && engine.state && engine.state.pending;
      if (!pend || mode === 'hotseat' || isTerminal(engine.state)) return false;
      if (pend.player === activePlayer()) return false;
      return pend.kind === 'react-window' || pend.kind === 'sam' || pend.kind === 'geist-window' || /^tac-/.test(pend.kind);
    }
    /**
     * t259: Schließt einen verwaisten Warte-Dialog. Ursache des Hängers aus ui-play (t258):
     * Der Bot erledigte seine Wahl, ohne dass eine Live-Meldung folgte (z. B. Absetzen
     * verworfen, „Angriff fällt aus“). Danach rief niemand das Overlay zurück; der Dialog lag
     * über dem Tisch, der eigene Zug ließ sich nicht mehr bedienen.
     * Zeigt anschließend eine eigene offene Wahl an, falls vorhanden.
     * @returns {boolean} true, wenn ein Warte-Dialog geschlossen wurde
     */
    function closeStaleWaitOverlay() {
      var ov = document.getElementById('overlay');
      if (!ov || ov.style.display === 'none' || !ov.querySelector('.wait-react')) return false;
      if (foeWaitPending()) return false;
      ov.style.display = 'none';
      ov.innerHTML = '';
      clearTargetHighlights();
      var pend = engine && engine.state && engine.state.pending;
      if (pend && pend.player === activePlayer() && !eventPlaying) { try { showPending(); } catch (e) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', e); } }
      return true;
    }
    /**
     * t259: Eigene Dialog-Wahlen (Feindkontakt, SAM, Geist), die nur im Overlay bedient werden.
     * Brett-Wahlen (Stellung, Ziel) zeigen bewusst kein Overlay und zählen nicht.
     * @type {string[]}
     */
    var OWN_DIALOG_KINDS = ['react-window', 'sam', 'geist-window'];
    /**
     * t259: Stellt einen verlorenen eigenen Wahl-Dialog wieder her und räumt einen verwaisten
     * Warte-Dialog. Browser-Test (Seed 77): Ein Feindkontakt-Fenster des Menschen war offen,
     * das Overlay aber zu; render() kehrte bei unverändertem Brett vor showPending() zurück,
     * also kam der Dialog nie wieder. Läuft in render() (auch ohne DOM-Änderung) und jede
     * Sekunde über den Zugtimer.
     * @param {boolean} [fromTimer] true nur aus dem Sekundentakt; zählt dann auch die Meldungs-Wache
     * @returns {boolean} true, wenn etwas repariert wurde
     */
    function guardPendingUi(fromTimer) {
      if (!engine || !engine.state || isTerminal(engine.state)) return false;
      if (closeStaleWaitOverlay()) return true;
      if (fromTimer && guardEventPump()) return true;
      var pend = engine.state.pending;
      if (!pend || eventPlaying || pend.player !== activePlayer()) return false;
      if (OWN_DIALOG_KINDS.indexOf(pend.kind) < 0) return false;
      var ov = document.getElementById('overlay');
      if (!ov) return false;
      var open = ov.style.display !== 'none' && ov.innerHTML.trim();
      if (open && !ov.querySelector('.wait-react')) return false;
      try { showPending(); } catch (e) { return false; }
      return true;
    }
    var pumpStuckTicks = 0;
    var recapStillTicks = 0;
    var pumpLastSig = '';
    /**
     * t259: Meldungs-Warteschlange darf nicht ohne sichtbare Meldung „beschäftigt“ bleiben.
     * Browser-Test (Seed 259): eventPlaying blieb gesetzt, das Overlay war zu, der eigene Zug
     * startete nie. Wird jede Sekunde (Zugtimer) geprüft: Liegt eine Warteschlange ohne Lauf
     * vor, wird sie sofort abgespielt; ist „beschäftigt“ 8 s lang ohne sichtbares Overlay
     * (Flug-Animationen dauern deutlich kürzer), wird der Lauf freigegeben und neu gepumpt.
     * @returns {boolean} true, wenn eingegriffen wurde
     */
    function guardEventPump() {
      var ov = document.getElementById('overlay');
      var visible = !!(ov && ov.style.display !== 'none' && ov.innerHTML.trim());
      if (!eventPlaying && eventQueue.length && !visible) { pumpStuckTicks = 0; pumpEvents(); return true; }
      if (eventPlaying && !visible && !eventFlying) {
        pumpStuckTicks += 1;
        if (pumpStuckTicks >= 8) {
          pumpStuckTicks = 0;
          eventPlaying = false;
          pumpEvents();
          if (!eventPlaying) maybeBot();
          return true;
        }
        return false;
      }
      // t259: Sichtbare Meldung, die sich 15 s lang nicht verändert (Tippen ruht sonst höchstens
      // ~3 s), gilt als hängend: Overlay schließen, Pumpe freigeben (ui-play Seed 259, Spiel 5:
      // „Ausspielen“ ohne Text, 180 s beschäftigt).
      if (eventPlaying && visible && !eventFlying && ov.querySelector('.recap-stage')) {
        var sig = ov.textContent.length + '|' + ov.innerHTML.length;
        if (sig === pumpLastSig) recapStillTicks += 1; else { recapStillTicks = 0; pumpLastSig = sig; }
        if (recapStillTicks >= 15) {
          recapStillTicks = 0; pumpLastSig = '';
          if (recapCancelPrev) { try { recapCancelPrev(); } catch (eRc) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', eRc); } recapCancelPrev = null; }
          ov.style.display = 'none'; ov.innerHTML = '';
          eventPlaying = false;
          pumpEvents();
          if (!eventPlaying) { try { guardPendingUi(false); } catch (eG) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', eG); } maybeBot(); }
          return true;
        }
        pumpStuckTicks = 0;
        return false;
      }
      recapStillTicks = 0; pumpLastSig = '';
      pumpStuckTicks = 0;
      return false;
    }
    var waitWatchdogArmed = false;
    var waitWatchdogSince = 0;
    /**
     * t259: Wächter für den Warte-Dialog. Prüft jede Sekunde: Ist keine Gegner-Wahl mehr offen,
     * schließt er den Dialog; wartet der Bot zu lange (>4 s) auf seine Wahl, stößt er maybeBot()
     * erneut an. So kann der Dialog die Partie nie dauerhaft blockieren.
     */
    function armWaitWatchdog() {
      if (waitWatchdogArmed) return;
      waitWatchdogArmed = true;
      waitWatchdogSince = Date.now();
      var watchedEngine = engine;
      function tick() {
        waitWatchdogArmed = false;
        if (engine !== watchedEngine || !engine) return;
        var ov = document.getElementById('overlay');
        if (!ov || ov.style.display === 'none' || !ov.querySelector('.wait-react')) return;
        if (closeStaleWaitOverlay()) return;
        var waited = Date.now() - waitWatchdogSince;
        if ((mode === 'bot' || mode === 'tutorial') && waited > 4000 && !eventPlaying) {
          // Ein verlorener Bot-Timer (botQueued ohne Lauf) wird nach 8 s freigegeben.
          if (botQueued && waited > 8000) botQueued = false;
          if (!botQueued) { maybeBot(); waitWatchdogSince = Date.now(); }
        }
        waitWatchdogArmed = true;
        window.setTimeout(tick, 1000);
      }
      window.setTimeout(tick, 1000);
    }
    function showPending() {
    var pend = engine.state.pending;
    if (!pend) { closePendingUi(); clearTargetHighlights(); return; }
    highlightPendingTargets();
    var meta = (window.DCEngine && DCEngine.pendingMeta) ? DCEngine.pendingMeta(pend.kind) : { title: 'Auswahl', pick: 'card', needs: true };
    var viewer = activePlayer();
    if (meta.needs && !(pend.choices || []).length && meta.pick !== 'coin' && meta.pick !== 'confirm') {
      var ovz = $('#overlay');
      ovz.innerHTML = '<div class="modal"><h2>' + escapeHtml(pend.prompt || meta.title) +
        '</h2><p>Keine gültigen Ziele.</p><button type="button" class="primary" id="pend-empty-ok">Zurück</button></div>';
      ovz.style.display = 'flex';
      document.getElementById('pend-empty-ok').onclick = function () {
        ovz.style.display = 'none';
        dispatch({ type: 'CANCEL_PENDING', player: pend.player });
      };
      return;
    }
    if (pend.player !== viewer) {
      if (mode !== 'hotseat' && (pend.kind === 'react-window' || pend.kind === 'sam' || pend.kind === 'geist-window' || /^tac-/.test(pend.kind))) {
        var ovw = $('#overlay');
        // t259: Markerklasse, damit closeStaleWaitOverlay() den Dialog sicher wiederfindet.
        if (!eventPlaying) { // t259: nie über eine laufende Meldung legen
          ovw.innerHTML = '<div class="modal wait-react"><h2>Warte auf Meldungen...</h2><p>Der Gegner prüft Reaktionen.</p></div>';
          ovw.style.display = 'flex';
          armWaitWatchdog();
        }
      }
      return;
    }
    if (pend.kind === 'hand-peek') {
      var ov = $('#overlay');
      var html = '<div class="modal"><h2>Zwei Handkarten wählen</h2><div class="pick-row">';
      (pend.choices || []).forEach(function (c) {
        var on = (pend.selected || []).indexOf(c.target) >= 0;
        html += '<button type="button" class="pick-card' + (on ? ' on' : '') + '" data-id="' + c.target + '">' +
          artTag({ image: 'rueckseite.jpg' }, true) + '</button>';
      });
      html += '</div></div>';
      ov.innerHTML = html;
      ov.style.display = 'flex';
      ov.querySelectorAll('.pick-card').forEach(function (b) {
        b.onclick = function () {
          dispatch({ type: 'CHOOSE_TARGET', player: pend.player, target: b.getAttribute('data-id') });
        };
      });
      return;
    }
    if (pend.kind === 'hand-show') {
      var ov = $('#overlay');
      ov.innerHTML = '<div class="modal"><h2>Glubscher</h2><p>' + escapeHtml((pend.names || []).join(', ')) +
        '</p><button type="button" class="primary" id="hp-ok">Verstanden</button></div>';
      ov.style.display = 'flex';
      document.getElementById('hp-ok').onclick = function () { ov.style.display = 'none'; dispatch({ type: 'CANCEL_PENDING', player: pend.player }); };
      return;
    }
    if (pend.kind === 'hero-jump') {
      var ov = $('#overlay');
      ov.innerHTML = '<div class="modal"><h2>Gegenstoß</h2><p>Helden der zweiten Kompanie kostenlos in die Bresche?</p>' +
        '<button type="button" class="primary" id="hj-y">Hinein</button> ' +
        '<button type="button" id="hj-n">Nicht</button></div>';
      ov.style.display = 'flex';
      document.getElementById('hj-y').onclick = function () { ov.style.display = 'none'; dispatch({ type: 'CHOOSE_TARGET', player: pend.player, target: pend.uid }); };
      document.getElementById('hj-n').onclick = function () { ov.style.display = 'none'; dispatch({ type: 'CANCEL_PENDING', player: pend.player }); };
      return;
    }
    if (pend.kind === 'brumm-pick') {
      var ov = $('#overlay');
      ov.innerHTML = '<div class="modal"><h2>Brummbär</h2>' +
        '<button type="button" class="primary" id="bj">Funkfeuer (1 AP)</button> ' +
        '<button type="button" class="primary" id="bh">Fehlfunktion (3 AP)</button> ' +
        '<button type="button" id="bx">Abbrechen</button></div>';
      ov.style.display = 'flex';
      document.getElementById('bj').onclick = function () { ov.style.display = 'none'; dispatch({ type: 'BRUMM_JAM', player: pend.player }); };
      document.getElementById('bh').onclick = function () { ov.style.display = 'none'; dispatch({ type: 'BRUMM_HIJACK', player: pend.player }); };
      document.getElementById('bx').onclick = function () { ov.style.display = 'none'; dispatch({ type: 'CANCEL_PENDING', player: pend.player }); };
      return;
    }
    if (pend.kind === 'spy-top') {
      var ov = $('#overlay');
      ov.innerHTML = '<div class="modal"><h2>Spionagenetzwerk</h2><p>Oberste Feindkarte: ' + escapeHtml(pend.name || '') +
        '</p><button type="button" class="primary" id="spy-k">Liegen lassen</button> ' +
        '<button type="button" class="primary" id="spy-b">Unters Deck</button></div>';
      ov.style.display = 'flex';
      document.getElementById('spy-k').onclick = function () { ov.style.display = 'none'; dispatch({ type: 'SPY_KEEP', player: pend.player }); };
      document.getElementById('spy-b').onclick = function () { ov.style.display = 'none'; dispatch({ type: 'SPY_BOTTOM', player: pend.player }); };
      return;
    }
    if (pend.kind === 'comm-pick') {
      var ov = $('#overlay');
      ov.innerHTML = '<div class="modal"><h2>Kommunikationszentrum</h2><p>Eine Fähigkeit (dann erschöpft).</p>' +
        '<button type="button" class="primary" id="cc-coord">Koordination (1 AP)</button> ' +
        '<button type="button" class="primary" id="cc-scout">Aufklärung (2 AP)</button> ' +
        '<button type="button" id="cc-x">Abbrechen</button></div>';
      ov.style.display = 'flex';
      document.getElementById('cc-coord').onclick = function () { ov.style.display = 'none'; dispatch({ type: 'COMM_COORD', player: pend.player }); };
      document.getElementById('cc-scout').onclick = function () { ov.style.display = 'none'; dispatch({ type: 'COMM_SCOUT', player: pend.player }); };
      document.getElementById('cc-x').onclick = function () { ov.style.display = 'none'; dispatch({ type: 'CANCEL_PENDING', player: pend.player }); };
      return;
    }
    if (pend.kind === 'sat-peek') {
      var ov = $('#overlay');
      ov.innerHTML = '<div class="modal"><h2>Satellitenbild</h2><p>Aufgedeckt: ' +
        escapeHtml((pend.names || []).join(', ') || '—') +
        '</p><button type="button" class="primary" id="peek-ok">Bestätigen (wieder verdeckt)</button></div>';
      ov.style.display = 'flex';
      document.getElementById('peek-ok').onclick = function () {
        ov.style.display = 'none';
        dispatch({ type: 'PEEK_DONE', player: pend.player });
      };
      return;
    }
    if (pend.kind === 'react-window') {
      var ov = $('#overlay');
      var btns = '<div class="pick-row">' + (pend.choices || []).map(function (c) {
        var loc = engine.findInst(c.target);
        var card = loc ? loc.inst : null;
        if (!card) {
          var pl = engine.player(pend.player);
          card = (pl.hand || []).concat(pl.support || []).find(function (x) { return x && x.uid === c.target; });
        }
        var def = card ? engine.defOf(card) : { image: 'rueckseite.jpg' };
        var hide = !card || card.facedown || /verdeckt/i.test(c.label || '');
        var rOwner = loc ? loc.player.id : pend.player;
        return '<button type="button" class="pick-card" data-react="' + c.target + '"' + pickTitleAttr(card, def, hide, rOwner, viewer) + '>' + artTag(def, hide) + pickExtras(card, def, hide, c.target, rOwner, viewer, loc) + '</button>';
      }).join('') + '</div>';
      ov.innerHTML = '<div class="modal"><h2>Meldung</h2><p>' + escapeHtml(pend.prompt || 'Der Gegner hat eine Aktion deklariert.') +
        '</p><p>Du kannst reagieren oder bestätigen und weitergeben.</p>' +
        btns + ' <button type="button" id="react-pass">Bestätigen und weitergeben</button></div>';
      ov.style.display = 'flex';
      /* t368: Angreifer und Ziel der Meldung mit Werten und Zoom */
      var rwH2 = ov.querySelector('.modal h2');
      var rwBits = [];
      [['Angreifer', pend.attackerUid], ['Ziel', pend.targetUid]].forEach(function (pr) {
        var li = pr[1] ? lookupCard(pr[1]) : null;
        if (!li || !li.card) return;
        var ld = engine.defOf(li.card);
        var hid = !!(li.card.facedown && li.owner !== viewer);
        rwBits.push(pr[0] + ': ' + (hid ? '<span>Verdeckte Karte</span>' : '<button type="button" class="pick-src-btn" data-zoom-uid="' + escapeHtml(li.card.uid) + '">🔍 <strong>' + escapeHtml(ld.name) + '</strong> ' + statCaption(li.card, ld) + '</button>'));
      });
      if (rwH2 && rwBits.length) rwH2.insertAdjacentHTML('afterend', '<p class="pick-src">' + rwBits.join(' → ') + '</p>');
      bindDialogZoom(ov, function (b) { return b.getAttribute('data-react'); });
      ov.querySelectorAll('[data-react]').forEach(function (b) {
        b.onclick = function (ev) {
          if (ev && b._dcZoomGuard && b._dcZoomGuard(ev)) return;
          ov.style.display = 'none';
          dispatch({ type: 'PLAY', player: pend.player, uid: b.getAttribute('data-react') });
        };
      });
      document.getElementById('react-pass').onclick = function () {
        ov.style.display = 'none';
        dispatch({ type: 'REACT_PASS', player: pend.player });
      };
      return;
    }
    if (pend.kind === 'mob-play') {
      var ov = $('#overlay');
      ov.innerHTML = '<div class="modal"><h2>Mobilisierung</h2><p>Eine gefundene Infanterie sofort ohne AP ausspielen?</p>' +
        '<button type="button" id="mob-skip">Auf der Hand lassen</button></div>';
      ov.style.display = 'flex';
      document.getElementById('mob-skip').onclick = function () {
        ov.style.display = 'none';
        dispatch({ type: 'CANCEL_PENDING', player: pend.player });
      };
    }
    if (pend.kind === 'geist-window') {
      var ov = $('#overlay');
      ov.innerHTML = '<div class="modal"><h2>Vorausschauender Gegenstoß</h2><p>' + escapeHtml(pend.prompt || 'Angriff') +
        '</p><p>Eine eigene Einheit sofort angreifen lassen?</p>' +
        '<button type="button" class="primary" id="gv-yes">Vorsprung nutzen</button> ' +
        '<button type="button" id="gv-no">Angriff durchlassen</button></div>';
      ov.style.display = 'flex';
      document.getElementById('gv-yes').onclick = function () {
        ov.style.display = 'none';
        var hand = engine.player(pend.player).hand;
        var card = hand.find(function (c) { return (engine.defOf(c).effects || []).some(function (e) { return e.code === 'GHOST_STRIKE'; }); });
        if (card) dispatch({ type: 'PLAY', player: pend.player, uid: card.uid });
        else dispatch({ type: 'GEIST_PASS', player: pend.player });
      };
      document.getElementById('gv-no').onclick = function () {
        ov.style.display = 'none';
        dispatch({ type: 'GEIST_PASS', player: pend.player });
      };
      return;
    }
    if (pend.kind === 'sam') {
      var ov = $('#overlay');
      ov.innerHTML = '<div class="modal"><h2>Luftangriff</h2><p>' + escapeHtml(pend.prompt || 'Feindlicher Luftangriff') +
        '</p><p>Boden-Luft-Rakete einsetzen und den Schaden dieser Quelle verhindern?</p>' +
        '<button type="button" class="primary" id="sam-yes">Rakete abfeuern</button> ' +
        '<button type="button" id="sam-no">Schaden hinnehmen</button></div>';
      ov.style.display = 'flex';
      document.getElementById('sam-yes').onclick = function () {
        ov.style.display = 'none';
        dispatch({ type: 'SAM_BLOCK', player: pend.player });
      };
      document.getElementById('sam-no').onclick = function () {
        ov.style.display = 'none';
        dispatch({ type: 'SAM_PASS', player: pend.player });
      };
      return;
    }
    if (pend.kind === 'coin' || pend.kind === 'angel-coin' || pend.kind === 'resist-coin') {
      var ov = $('#overlay');
      ov.innerHTML = '<div class="modal"><h2>Münzwurf</h2><p>' + escapeHtml(pend.prompt || 'Kopf oder Zahl') + // HTML-Sonderzeichen escapen
        '</p><p class="tiny">Kopf — Effekt tritt ein. Zahl — kein Effekt.</p>' +
        '<button type="button" class="primary" id="btn-coin">Münze werfen</button> ' +
        '<button type="button" id="btn-cancel-pend">Abbrechen</button></div>';
      ov.style.display = 'flex';
      document.getElementById('btn-coin').onclick = function () {
        ov.style.display = 'none';
        dispatch({ type: 'COIN_FLIP', player: pend.player }); // eine Aktion durch die Regeln jagen
      };
      document.getElementById('btn-cancel-pend').onclick = function () {
        ov.style.display = 'none';
        dispatch({ type: 'CANCEL_PENDING', player: pend.player }); // eine Aktion durch die Regeln jagen
      };
      return;
    }
    var title = pend.prompt || meta.title || (pend.kind === 'deploy' ? 'Stellung wählen' : 'Ziel wählen');
    if (pend.needCount && pend.needCount > 1) {
      title += ' (' + (pend.selected || []).length + '/' + pend.needCount + (pend.upto ? ', bis zu' : '') + ')';
    }
    function choiceHtml(c, i) {
      var on = (pend.selected || []).indexOf(c.target) >= 0;
      if (c.section && String(c.target || '').indexOf('sec:') === 0) {
        return '<button type="button" class="pick-section' + (on ? ' on' : '') + '" data-i="' + i + '" data-section="' + c.section + '" data-side="' + (c.side || 'own') + '">' + escapeHtml(c.label || c.section) + '</button>';
      }
      if (pend.kind === 'clear-mine' || pend.kind === 'nml-ability') {
        return '<button type="button" class="pick-nml" data-i="' + i + '">' + escapeHtml(c.label) + '</button>';
      }
      if (c.slot) {
        var lab = (c.label || (c.slot.section + (c.slot.row + 1)));
        return '<button type="button" class="' + (on ? 'picked' : '') + '" data-i="' + i + '">' + escapeHtml(lab) + '</button>';
      }
      var loc = c.target ? engine.findInst(c.target) : null;
      var card = loc ? loc.inst : null;
      var owner = loc ? loc.player.id : null;
      if (!card && c.target) {
        engine.state.players.forEach(function (pl) {
          (pl.hand || []).concat(pl.support || []).concat(pl.grave || []).forEach(function (x) {
            if (x && x.uid === c.target) { card = x; owner = pl.id; }
          });
        });
      }
      var hide = !card || card.facedown || /verdeckt/i.test(c.label || '');
      var def = card ? engine.defOf(card) : { image: 'rueckseite.jpg', name: c.label || '' };
      return '<button type="button" class="pick-card' + (on ? ' on' : '') + '" data-i="' + i + '"' + pickTitleAttr(card, def, hide, owner, viewer) + '>' + artTag(def, hide) + pickExtras(card, def, hide, c.target, owner, viewer, loc) + '</button>';
    }
    function ownerOfChoice(c) {
      if (c.slot) return pend.player;
      var loc = c.target ? engine.findInst(c.target) : null;
      if (loc) return loc.player.id;
      var found = null;
      engine.state.players.forEach(function (pl) {
        (pl.hand || []).concat(pl.support || []).forEach(function (x) {
          if (x && x.uid === c.target) found = pl.id;
        });
      });
      return found;
    }
    var mineBits = [];
    var foeBits = [];
    var otherBits = [];
    (pend.choices || []).forEach(function (c, i) {
      var html = choiceHtml(c, i);
      if (c.slot || (c.section && String(c.target || '').indexOf('sec:') === 0)) { otherBits.push(html); return; }
      var own = ownerOfChoice(c);
      if (own === pend.player) mineBits.push(html);
      else if (own === 0 || own === 1) foeBits.push(html);
      else otherBits.push(html);
    });
    var buttons = '';
    if (foeBits.length) buttons += '<p class="tiny">Gegner</p><div class="pick-row">' + foeBits.join('') + '</div>';
    if (mineBits.length) buttons += '<p class="tiny">Eigene</p><div class="pick-row">' + mineBits.join('') + '</div>';
    if (otherBits.length) buttons += '<div class="pick-row">' + otherBits.join('') + '</div>';
    var extra = '';
    if (((pend.kind === 'instant-target' || pend.kind === 'honors' || pend.kind === 'mass-pick' || pend.kind === 'mob-pick' || pend.kind === 'rations' || pend.kind === 'discard-hand') && pend.upto) || pend.kind === 'mass-pick') extra = '<button type="button" class="primary" id="btn-confirm-tg">Auswahl bestätigen</button> ';
    var ov = $('#overlay');
    ov.innerHTML = '<div class="modal"><h2>' + title + '</h2><p class="tiny">' + (pend.kind === 'instant-section' || pend.kind === 'nml-section' ? 'Abschnitt antippen (auch direkt auf der Front).' : pend.kind === 'nml-ability' ? 'Wirkmittel und Feld wählen. Kosten erst nach der Wahl.' : pend.kind === 'tac-break' ? 'Nachbarfeld wählen oder die kostenlose Reaktion ablehnen. Schaden und Ausrüstung bleiben erhalten.' : /^tac-/.test(pend.kind) ? 'Karte oder Abschnitt antippen. Kosten erst nach der vollständigen gültigen Wahl.' : 'Karte antippen. Goldener Rand = Zeiger. Kleinere Karte = gewählt.') + '</p>' + (pend.hint ? '<p class="nml-warn" role="alert">⚠ ' + escapeHtml(pend.hint) + '</p>' : '') + '<div class="choices pick-row">' + buttons +

      '</div>' + extra + '<button type="button" id="btn-cancel-pend"' + (pend.kind === 'tac-discard' || pend.kind === 'tac-aura-section' ? ' disabled title="Diese Auswahl ist verpflichtend"' : '') + '>Abbrechen</button></div>';
    hideHover();
    if (!inspectOverDialog()) hideInspect(); // große Karte schließen
    ov.style.display = 'flex';
    /* t368: gespielte Karte (Soforteinsatz) ansehen können, bevor man das Ziel wählt */
    var srcCard = pend.card || (pend.srcUid ? ((engine.findInst(pend.srcUid) || {}).inst || null) : null);
    var h2 = ov.querySelector('.modal h2');
    if (srcCard && h2 && srcCard.uid) {
      var sdef = engine.defOf(srcCard);
      var scost = '';
      try { scost = ' · ' + engine.costOf(sdef, engine.player(pend.player)) + ' AP'; } catch (eSc) { scost = ''; }
      h2.insertAdjacentHTML('afterend', '<p class="pick-src"><button type="button" class="pick-src-btn" data-zoom-uid="' + escapeHtml(srcCard.uid) + '">🔍 Gespielt: <strong>' + escapeHtml(sdef.name) + '</strong>' + escapeHtml(scost) + ' – ansehen</button></p>');
    }
    bindDialogZoom(ov, function (b) { var cc = pend.choices && pend.choices[Number(b.getAttribute('data-i'))]; return cc && cc.target; });
    ov.querySelectorAll('.pick-card, .choices button').forEach(function (btn) {
      btn.onmouseenter = function () { btn.classList.add('hovering'); };
      btn.onmouseleave = function () { btn.classList.remove('hovering'); };
      btn.onclick = function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        if (btn._dcZoomGuard && btn._dcZoomGuard(ev)) return;
        var idx = Number(btn.getAttribute('data-i'));
        var c = pend.choices[idx];
        if (!c && btn.getAttribute('data-id')) {
          c = { target: btn.getAttribute('data-id') };
        }
        if (!c) return;
        btn.classList.add('on');
        if (c.slot) dispatch({ type: 'CHOOSE_SLOT', player: pend.player, slot: c.slot });
        else dispatch({ type: 'CHOOSE_TARGET', player: pend.player, target: c.target });
      };
    });
    var cbtn = document.getElementById('btn-cancel-pend');
    if (cbtn) cbtn.onclick = function () {
      ov.style.display = 'none';
      dispatch({ type: 'CANCEL_PENDING', player: pend.player }); // eine Aktion durch die Regeln jagen
    };
    var conf = document.getElementById('btn-confirm-tg');
    if (conf) conf.onclick = function () {
      ov.style.display = 'none';
      dispatch({ type: 'CONFIRM_TARGETS', player: pend.player }); // eine Aktion durch die Regeln jagen
    };
  }

  /* (ungenutzt am Tisch) Schachtel für den alten Hover-Zoom. */
    function hoverBox() {
    var el = document.getElementById('hoverzoom');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'hoverzoom';
    document.body.appendChild(el);
    return el;
  }
  /* Volle Druckkarte zeigen — nur noch Hilfsfunktion. */
    function showHover(def, facedown, inst) { // verdeckte Lage
    if (!def) return;
    var file = facedown ? backFile(def) : (window.dcCardImage ? dcCardImage(def) : (def.image || ''));
    var src = imgSrcFull(file) || imgSrc(file);
    if (!src) return;
    var el = hoverBox();
    el.innerHTML = '<img class="fullcard" alt="' + escapeHtml(def.name || '') + '" src="' + src + // HTML-Sonderzeichen escapen
      '" data-file="' + file + '" data-i="0" onerror="window.dcImgErr && window.dcImgErr(this)">'; // globale Schnittstelle der Seite
    el.classList.add('show');
  }
  /* Hover-Zoom ausblenden. */
    function hideHover() {
    var el = document.getElementById('hoverzoom');
    if (el) el.classList.remove('show');
  }
  /* Hover-Zoom (große Vorschau) an Element hängen. */
    function bindHover(el, getData) {
    if (!el || el.dataset.dcHoverBound === '1') return;
    el.dataset.dcHoverBound = '1';
    el.addEventListener('mouseenter', function () {
      if (dialogOpen() || document.body.classList.contains('dc-dragging')) return;
      var data = getData && getData();
      if (!data || !data.def) return;
      showHover(data.def, !!data.facedown, data.inst);
    });
    el.addEventListener('mouseleave', function () { hideHover(); });
  }
  /* Steht ein Systemdialog über dem Tisch? */
    function dialogOpen() {
    var ov = document.getElementById('overlay');
    var ig = document.getElementById('ingame-opts');
    return (ov && ov.style.display === 'flex') || (ig && ig.style.display === 'flex');
  }

  /* Große Kartenansicht schließen. */
    function hideInspect() { // große Karte schließen
    var el = document.getElementById('inspect');
    if (el) el.style.display = 'none';
  }

  function statTone(now, printed) {
    if (now > printed) return 'up';
    if (now < printed) return 'down';
    return 'base';
  }
  function statLineHtml(expl, full) {
    var aCls = statTone(expl.atk, expl.printedAtk);
    var dCls = statTone(expl.def, expl.printedDef);
    var aLab = 'ATK';
    var dLab = 'DEF';
    return '<span class="stat-chip ' + aCls + '" data-tip="' + escapeHtml(expl.atkWhy.join('\n')) + '">' +
      aLab + ' ' + expl.atk + '</span>' +
      '<span class="stat-chip ' + dCls + '" data-tip="' + escapeHtml(expl.defWhy.join('\n')) + '">' +
      dLab + ' ' + expl.def + '</span>';
  }
  function slotStatHtml(expl) { return statLineHtml(expl, false); }
  function bindStatTips(root) {
    if (!root) return;
    var tip = document.getElementById('stat-tip');
    if (!tip) {
      tip = document.createElement('div');
      tip.id = 'stat-tip';
      document.body.appendChild(tip);
    }
    root.querySelectorAll('.stat-chip').forEach(function (el) {
      el.onmousemove = function (ev) {
        tip.textContent = el.getAttribute('data-tip') || '';
        tip.style.display = 'block';
        tip.style.left = (ev.clientX + 14) + 'px';
        tip.style.top = (ev.clientY + 14) + 'px';
      };
      el.onmouseleave = function () { tip.style.display = 'none'; };
    });
  }

  /* Karte vergrößern; zweiter Klick auf dieselbe schließt. */
  /* Aktionen in der Detailansicht: ausschließlich aus Engine-Regeln (listActions bzw. Probe-Dispatch auf einer
     Zustandskopie). Nur eigene Karten auf dem Feld, nur im eigenen Zug, nie bei offener Wahl oder Spielende. */
  function probeAction(action) {
    try {
      var probe = new DCEngine.Engine(engine.catalog || CATALOG, { seed: 7 });
      probe.state = JSON.parse(JSON.stringify(engine.state));
      probe.state._muteEvents = true;
      probe._uid = engine._uid; probe.log = [];
      var r = probe.dispatch(action);
      return r && r.ok ? { ok: true, need: r.need } : { ok: false, error: (r && r.error) || 'Nicht möglich' };
    } catch (e) { return { ok: false, error: (e && e.message) || 'Nicht möglich' }; }
  }
  function inspectEngineActions(opts, baseButtons) {
    if (!engine || !engine.state || isTerminal(engine.state) || !opts.uid) return null;
    var onlyClose = (baseButtons || []).every(function (b) { return b.id === 'close'; });
    if (!onlyClose) return null; // eigene Spezialdialoge (Support, Doktrin, Neutralisieren) behalten
    var loc = engine.findInst(opts.uid);
    if (!loc || (loc.zone !== 'front' && loc.zone !== 'support')) return null;
    var viewer = mode === 'hotseat' ? engine.state.active : you;
    if (!loc.player || loc.player.id !== viewer) return null; // Gegner: read-only
    var st = engine.state, d = engine.defOf(loc.inst), notes = [], btns = [];
    var myTurn = st.active === viewer && st.phase === 'main';
    var why = !myTurn ? 'Nicht dein Zug' : (st.pending ? 'Erst die offene Auswahl abschließen' : '');
    var acts = why ? [] : (engine.listActions(viewer) || []);
    if (loc.zone === 'front') {
      if (loc.inst.facedown) {
        var rev = acts.find(function (a) { return a.type === 'REVEAL_UNIT' && a.uid === loc.inst.uid; });
        btns.push(rev ? { id: 'dc-reveal', label: 'Aufdecken', primary: true } : { id: 'dc-reveal', label: 'Aufdecken', disabled: true, reason: why || 'Nicht möglich' });
      } else {
        var atk = acts.find(function (a) { return a.type === 'ATTACK' && a.uid === loc.inst.uid; });
        if (atk) btns.push({ id: 'dc-attack', label: 'Angreifen (' + atk.cost + ' AP · ' + atk.targets.length + (atk.targets.length === 1 ? ' Ziel)' : ' Ziele)'), primary: true });
        else {
          var ar = why ? { error: why } : probeAction({ type: 'ATTACK', player: viewer, uid: loc.inst.uid });
          var reason = ar.ok ? 'Kein gültiges Ziel oder zu wenig AP' : ar.error;
          if (!why && ar.ok === false && engine.player(viewer).ap < engine.rules.attack_ap) reason = 'Zu wenig AP';
          btns.push({ id: 'dc-attack', label: 'Angreifen', disabled: true, reason: reason });
          notes.push('Angriff: ' + reason);
        }
      }
    }
    var hasAbilitySource = (d.effects || []).length || (loc.inst.attachments || []).length;
    if (hasAbilitySource && !(loc.zone === 'front' && loc.inst.facedown)) {
      var type = loc.zone === 'support' ? 'ACTIVATE_SUPPORT' : 'USE_ABILITY';
      var pr = why ? { ok: false, error: why } : probeAction({ type: type, player: viewer, uid: loc.inst.uid });
      if (pr.ok) btns.push({ id: 'dc-ability', label: 'Fähigkeit einsetzen', primary: !btns.some(function (b) { return b.primary; }) });
      else if (/Keine aktivierbare Fähigkeit/.test(pr.error || '')) notes.push('Fähigkeit: Passiv (wirkt automatisch)');
      else { btns.push({ id: 'dc-ability', label: 'Fähigkeit einsetzen', disabled: true, reason: pr.error }); notes.push('Fähigkeit: ' + pr.error); }
    }
    else if (!(loc.zone === 'front' && loc.inst.facedown)) notes.push('Fähigkeit: keine aktivierbare');
    if (loc.zone === 'front' && !loc.inst.facedown && engine.kwMoveSlots && d.keywords && d.keywords.indexOf('Stellungswechsel') >= 0) {
      var mv = why ? [] : engine.kwMoveSlots(loc.inst.uid);
      if (mv.length) mv.forEach(function (s) { btns.push({ id: 'dc-move:' + s.section + ':' + s.row, label: 'Stellungswechsel → ' + s.section + (s.row + 1) }); });
      else notes.push('Stellungswechsel: ' + (why || 'kein freies benachbartes Feld derselben Reihe oder schon genutzt'));
    }
    if (why && btns.length) notes.unshift(why);
    if (!btns.length && !notes.length) return null;
    var uid = loc.inst.uid, zoneType = loc.zone;
    return {
      buttons: btns.concat(baseButtons),
      notes: notes,
      onAction: function (id) {
        if (id === 'dc-attack') dispatch({ type: 'ATTACK', player: viewer, uid: uid });
        else if (id === 'dc-reveal') dispatch({ type: 'REVEAL_UNIT', player: viewer, uid: uid });
        else if (String(id).indexOf('dc-move:') === 0) { var mp = String(id).split(':'); dispatch({ type: 'KW_MOVE', player: viewer, uid: uid, slot: { section: mp[1], row: Number(mp[2]) } }); }
        else if (id === 'dc-ability') dispatch({ type: zoneType === 'support' ? 'ACTIVATE_SUPPORT' : 'USE_ABILITY', player: viewer, uid: uid });
      }
    };
  }
    function openInspect(opts) { // Karte vergrößern
    if (dialogOpen() && !opts.overDialog) return; // t368: über einem Auswahldialog ausdrücklich erlaubt
    var box = document.getElementById('inspect');
    if (box && box.style.display === 'flex' && box.getAttribute('data-uid') === String(opts.uid || opts.def && opts.def.id || '')) {

      hideInspect(); // große Karte schließen
      return;
    }
    var def = opts.def;
    var facedown = !!opts.facedown; // verdeckte Lage
    var inst = opts.inst;
    var title = facedown ? 'Verdeckte Karte' : def.name;
    var stats = '';
    var expl = (!facedown && inst && engine && engine.explainStats) ? engine.explainStats(inst) : null;
    if (!facedown && def.atk != null) {
      if (expl) {
        stats = statLineHtml(expl, true);
      } else {
        stats = '<span class="stat-plain">ATK ' + def.atk + ' · DEF ' + def.def + '</span>';
      }
    }
    var cost = '';
    var costNote = '';
    if (engine && def && def.typ !== 'Doktrin' && !facedown) {
      var printed = Number(def.ap || 0);
      var real = engine.costOf(def, engine.player(activePlayer()));
      cost = real + ' AP real';
      if (def.typ === 'Soforteinsatz') {
        if (printed !== real) costNote = 'Gedruckt: ' + printed + ' AP. Rabatte können senken (mind. 0).';
      } else {
        if (printed !== real) costNote = 'Gedruckt: ' + printed + ' AP. Abweichend gilt mindestens 1 AP, plus Doktrinen.';
        else if (printed === 0) costNote = 'Gedruckt 0 AP — abweichend kostet die Karte 1 AP.';
      }
    }
    var buttons = opts.buttons || [{ id: 'close', label: 'Schließen' }];
    var actNotes = [];
    if ((!facedown || (inst && opts.uid)) && !opts.overDialog) {
      var auto = inspectEngineActions(opts, buttons);
      if (auto) { buttons = auto.buttons; actNotes = auto.notes; if (!opts.onAction) opts.onAction = auto.onAction; }
    }
    if (!facedown && inst && engine && engine.tacticalStatus) actNotes=actNotes.concat(engine.tacticalStatus(inst));
    var html = '<div class="inspect-modal">' +
      artTag(def, facedown, 'hero', true) + // Bild-HTML der Karte
      '<div class="info"><h3>' + escapeHtml(title) + '</h3>' + // HTML-Sonderzeichen escapen
      '<div class="tiny">' + escapeHtml(def.typ) + (cost ? ' · ' + cost : '') + (def.elite ? ' · ELITE' : '') + '</div>' +
      (stats ? '<div class="stat-block">' + stats + '</div>' : '') +
      (inst && isDigInProtected(inst) ? '<div class="inspect-dig-in">' + digInShieldSvg(16) + '<span>Eingegraben — nicht angreifbar bis zum nächsten eigenen Zug</span></div>' : '') +
      (!facedown && window.DCKw ? DCKw.html(def, { notes: true }) : '') +
      '<p>' + escapeHtml(facedown ? 'Diese Einheit liegt verdeckt.' : (def.text || '')) + '</p>' +
      (!facedown && window.DCCardPh ? DCCardPh.rulesHtml(def) : '') +
      (function () {
        if (!(engine && engine._trophyActive && engine._trophyActive() && def && def.typ === 'Doktrin')) return '';
        var obj = (window.DC_TROPHY_OBJECTIVES && DC_TROPHY_OBJECTIVES[def.id]) || (engine.trophyObjectiveFor && engine.trophyObjectiveFor(def.id));
        if (!obj) return '';
        var viewer = mode === 'hotseat' ? (engine.state && engine.state.active) : you;
        var prog = engine.trophyProgressFor && engine.trophyProgressFor(viewer, def.id);
        var line = 'Trophy-Ziel (+1 SP, 1×/Partie): ' + (obj.label || '');
        if (prog) line += ' — Fortschritt ' + prog.cur + '/' + prog.need + (prog.done ? ' (erreicht)' : '');
        return '<p class="tiny dok-vp-inspect"><strong>' + escapeHtml(line) + '</strong></p>';
      })() +
      (costNote ? '<p class="tiny">' + escapeHtml(costNote) + '</p>' : '') +
      (def.flavor && !facedown ? '<p class="tiny"><em>' + escapeHtml(def.flavor) + '</em></p>' : '') +
      (actNotes.length ? '<ul class="inspect-act-notes">' + actNotes.map(function (n) { return '<li>' + escapeHtml(n) + '</li>'; }).join('') + '</ul>' : '') +
      '</div><div class="acts">' +
      buttons.map(function (b) {
        return '<button type="button" class="' + (b.primary ? 'primary' : '') + (b.danger ? ' danger' : '') + '" data-act="' + b.id + '"' +
          (b.disabled ? ' disabled aria-disabled="true"' : '') + (b.reason ? ' title="' + escapeHtml(b.reason) + '"' : '') + '>' + escapeHtml(b.label) + '</button>';
        // HTML-Sonderzeichen escapen
      }).join('') +
      '</div></div>';
    var box = document.getElementById('inspect');
    if (!box) {
      box = document.createElement('div');
      box.id = 'inspect';
      box.className = 'overlay';
      document.body.appendChild(box);
    }
    box.innerHTML = html;
    box.style.display = 'flex';
    box.classList.toggle('over-dialog', !!opts.overDialog);
    box.setAttribute('data-uid', String(opts.uid || (def && def.id) || ''));
    box.onclick = function (ev) {
      if (ev.target === box || (ev.target && ev.target.tagName === 'IMG')) hideInspect(); // große Karte schließen
    };
    bindStatTips(box);
    box.querySelectorAll('[data-act]').forEach(function (btn) {
      btn.onclick = function (ev) {
        ev.stopPropagation();
        if (btn.disabled) return;
        var id = btn.getAttribute('data-act');
        hideInspect(); // große Karte schließen
        if (opts.onAction) opts.onAction(id);
      };
    });
  }

  /* Robuste Vergrößerung: Delegation überlebt Re-Render; Rechtsklick+Doppelklick überall. */
  var inspectGesturesBound = false;
  function resolveInspectTarget(el) {
    if (!el || !engine || !engine.state) return null;
    var viewer = mode === 'hotseat' ? engine.state.active : you;
    var me = engine.state.players[viewer];
    var node = el.closest ? el : null;
    if (!node || !node.closest) return null;
    var card = node.closest('#hand .card');
    if (card) {
      var c = me.hand.find(function (x) { return x.uid === card.dataset.uid; });
      if (!c) return null;
      return { def: engine.defOf(c), facedown: false, uid: c.uid, zone: 'hand' };
    }
    var dok = node.closest('#my-doctrine .doctrine-card, #enemy-doctrine .doctrine-card');
    if (dok) {
      var def = CATALOG.cards.find(function (c) { return c.id === dok.dataset.id; });
      if (!def) return null;
      return { def: def, facedown: false, uid: def.id, zone: 'doctrine' };
    }
    var slot = node.closest('#my-front .slot.filled, #my-support .slot.filled, #enemy-front .slot.filled, #enemy-support .slot.filled');
    if (slot) {
      var loc = engine.findInst(slot.dataset.uid);
      if (!loc) return null;
      var hide = !!(loc.inst.facedown && loc.player !== viewer);
      return { def: engine.defOf(loc.inst), inst: loc.inst, facedown: hide, uid: loc.inst.uid, zone: loc.zone || 'board' };
    }
    return null;
  }
  function bindInspectGestures() {
    bindNmlInspect();
    if (inspectGesturesBound) return;
    inspectGesturesBound = true;
    function openFromEvent(ev) {
      if (document.body.classList.contains('dc-dragging')) return false;
      var hit = resolveInspectTarget(ev.target);
      if (!hit || !hit.def) return false;
      ev.preventDefault();
      ev.stopPropagation();
      hideHover();
      try {
        var n = ev.target && ev.target.closest && ev.target.closest('.card, .slot, .doctrine-card');
        if (n && n._dcActTimer) clearTimeout(n._dcActTimer);
      } catch (eClr) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', eClr); }
      /* Act-Menü/Overlay schließen, sonst blockiert dialogOpen den Zoom nach Doppelklick. */
      var ov = document.getElementById('overlay');
      if (ov && ov.style.display === 'flex') { ov.style.display = 'none'; ov.innerHTML = ''; }
      var ig = document.getElementById('ingame-opts');
      if (ig && ig.style.display === 'flex') return false;
      openInspect({
        def: hit.def,
        inst: hit.inst,
        facedown: !!hit.facedown,
        uid: hit.uid,
        zone: hit.zone,
        buttons: [{ id: 'close', label: 'Zurück' }]
      });
      return true;
    }
    document.addEventListener('dblclick', function (ev) { openFromEvent(ev); }, true);
    document.addEventListener('contextmenu', function (ev) {
      var card = ev.target && ev.target.closest && ev.target.closest('#hand .card');
      if (card && ev.shiftKey) {
        /* Shift+Rechtsklick: verdeckt scharfschalten (früher Rechtsklick allein). */
        ev.preventDefault();
        ev.stopPropagation();
        if (!engine || !engine.state) return;
        var viewer = mode === 'hotseat' ? engine.state.active : you;
        var me = engine.state.players[viewer];
        var c = me.hand.find(function (x) { return x.uid === card.dataset.uid; });
        if (!c) return;
        document.querySelectorAll('#hand .card.picked').forEach(function (n) { n.classList.remove('picked'); });
        card.classList.add('picked');
        armHandCard(c.uid, viewer, true);
        return;
      }
      openFromEvent(ev);
    }, true);
  }


  function digInShieldSvg(size) {
    size = size || 22;
    return '<svg class="dig-in-shield-icon" width="' + size + '" height="' + Math.round(size * 1.18) + '" viewBox="0 0 24 28" aria-hidden="true">' +
      '<path d="M12 1.5 L21 5.2 V13.2 C21 19.2 16.8 24.2 12 26.5 C7.2 24.2 3 19.2 3 13.2 V5.2 Z" fill="#2a1c08" stroke="#e2c36a" stroke-width="1.6"/>' +
      '<path d="M12 4.2 L18.2 6.8 V13 C18.2 17.4 15.2 21.1 12 22.8 C8.8 21.1 5.8 17.4 5.8 13 V6.8 Z" fill="#c4aa5a" opacity="0.95"/>' +
      '<path d="M12 7.5 V18.2 M8.2 12.2 H15.8" stroke="#2a1c08" stroke-width="1.7" stroke-linecap="round"/>' +
      '</svg>';
  }
  /**
   * True, wenn die Instanz laut Stand eingegraben ist (nur Anzeige des Schilds).
   * @param {object} inst
   * @returns {boolean}
   */
  function isDigInProtected(inst) {
    if (!inst || !engine || !engine._isDeployProtected) return false;
    try { return !!engine._isDeployProtected(inst); } catch (e) { return false; }
  }
  function clearTargetHighlights() {
    document.querySelectorAll('.slot.legal-target, .slot.section-target, .front-line.section-pick').forEach(function (s) {
      s.classList.remove('legal-target');
      s.classList.remove('section-target');
      s.classList.remove('section-pick');
    });
  }
  /**
   * Markiert im offenen `pending` alle wählbaren Ziele. Kein Regelcode.
   */
  function highlightPendingTargets() {
    clearTargetHighlights();
    var pend = engine && engine.state && engine.state.pending;
    if (!pend || !pend.choices) return;
    var kinds = { 'attack-target': 1, 'instant-target': 1, napalm: 1, 'air-strike': 1, feint: 1, drone: 1, 'instant-section': 1, 'nml-section': 1, 'own-bonus': 1 };
    if (!kinds[pend.kind]) return;
    if (pend.kind === 'instant-section' || pend.kind === 'nml-section') {
      var secOwn = {};
      var secEnemy = {};
      (pend.choices || []).forEach(function (c) {
        if (!c || !c.section) return;
        if (c.side === 'enemy') secEnemy[c.section] = 1;
        else secOwn[c.section] = 1;
      });
      document.querySelectorAll('#my-front .slot').forEach(function (el) {
        var sec = el.getAttribute('data-section');
        if (sec && secOwn[sec]) el.classList.add('legal-target', 'section-target');
      });
      document.querySelectorAll('#enemy-front .slot').forEach(function (el) {
        var sec = el.getAttribute('data-section');
        if (sec && secEnemy[sec]) el.classList.add('legal-target', 'section-target');
      });
      return;
    }
    var allowed = {};
    (pend.choices || []).forEach(function (c) { if (c && c.target) allowed[c.target] = 1; });
    document.querySelectorAll('#enemy-front .slot.filled, #my-front .slot.filled, #enemy-support .slot.filled, #my-support .slot.filled').forEach(function (el) {
      var uid = el.getAttribute("data-uid");
      if (uid && allowed[uid]) el.classList.add("legal-target");
    });
  }

  /**
   * HTML einer Fronteinheit (Werte, Motiv, verdeckt).
   * @param {object} inst
   * @param {boolean} mine
   * @param {string} section
   * @param {number} row
   * @returns {string}
   */
  function unitHtml(inst, mine, section, row) {
    if (!inst) return '<div class="slot empty" data-drop="front" data-section="' + (section || '') + '" data-row="' + (row || 0) + '"></div>';
    try {
      return unitHtmlBody(inst, mine, section, row);
    } catch (err) {
      var d = {};
      try { d = engine.defOf(inst) || {}; } catch (e2) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', e2); }
      return '<div class="slot filled ' + (mine ? 'mine' : 'enemy') + '" data-uid="' + inst.uid + '" data-drop="front" data-section="' + (section || '') + '" data-row="' + (row || 0) + '">' +
        tableArt(d, !!(inst.facedown && !mine)) +
        '<div class="unit-stats">' + escapeHtml(d.name || 'Einheit') + '</div></div>';
    }
  }
  function unitHtmlBody(inst, mine, section, row) {
    var d = engine.defOf(inst);
    var st = engine.currentAtkDef(inst);
    var hide = !!(inst.facedown && !mine);
    var expl = (!hide && engine.explainStats) ? engine.explainStats(inst) : null;
    var locu = engine.findInst(inst.uid);
    var costAp = (d && d.ap != null) ? d.ap : 0;
    try {
      var owner = locu && locu.player;
      if (engine.costOf) costAp = engine.costOf(d, owner || null, null, inst);
    } catch (errCost) { costAp = (d && d.ap) || 0; }
    var stats = hide ? '' : ((expl ? slotStatHtml(expl) : ('ATK ' + st.atk + ' / DEF ' + st.def)) + ' · ' + costAp + ' AP');
    var tokens = '';
    var picked = engine.state.pending && (engine.state.pending.selected || []).indexOf(inst.uid) >= 0; // offene Wahl des Spielers
    var deadact = inst.flags && inst.flags.exhausted || inst.attackUsed;
    var tokHtml = '';
    if (locu && locu.zone === 'front') {
      var tok = engine.nmlGround(locu.player, locu.section, locu.row);
      if (tok) {
        var cls = mine ? 'for-enemy' : 'for-me';
        var hiddenTok = !!(tok.facedown && !mine);
        var tv = nmlTokenView(tok, mine ? locu.player : 1 - locu.player);
        tokHtml = '<div class="token-tri ' + cls + '">' + (hiddenTok ? tableArt(tv.def, true) : nmlIcon(tv.art, tv.type)) + '</div>';
      }
      var air = engine.nmlAir(locu.player, locu.section, locu.row);
      if (air) {
        var av = nmlTokenView(air, mine ? locu.player : 1 - locu.player);
        tokHtml += '<div class="token-air nml-' + av.type + '">' + nmlIcon(av.art, av.type) + '</div>';
      }
    }
    var dig = isDigInProtected(inst);
    var fx = window.DCTableFx ? DCTableFx.unitFx(engine, inst, hide) : { cls: [], badges: [] };
    var pulseKind = (!hide && window.dcFxPulses) ? window.dcFxPulses[inst.uid] : '';
    var digTitle = dig ? ' title="Eingegraben — nicht angreifbar bis zum nächsten eigenen Zug"' : '';
    return '<div class="slot filled ' + (mine ? 'mine' : 'enemy') + (inst.facedown ? ' facedown' : '') + (picked ? ' picked' : '') + (deadact ? ' exhausted' : '') + (dig ? ' dig-in' : '') + (fx.cls.length ? ' ' + fx.cls.join(' ') : '') + '" data-uid="' + inst.uid + '" data-drop="front" data-section="' + (section||'') + '" data-row="' + (row||0) + '"' + digTitle + '>' +
      tokHtml + (window.DCTableFx ? DCTableFx.pulseHtml(pulseKind) : '') +
      (dig ? '<div class="dig-in-shield" aria-label="Eingegraben">' + digInShieldSvg(22) + '</div>' : '') +
      tableArt(d, hide) + slotFace(d, hide) +
      (inst.facedown && mine ? '<div class="unit-hint">verdeckt</div>' : '') +
      (dig ? '<div class="unit-hint">Eingegraben</div>' : '') +
      '<div class="unit-name">' + escapeHtml(hide ? 'Verdeckte Einheit' : ((d && d.name) || 'Einheit')) + '</div>' +
      '<div class="unit-stats">' + stats + '</div>' +
      (window.DCTableFx ? DCTableFx.badgesHtml(fx.badges) : '') +
      (!hide && deadact ? '<span class="table-status">' + (inst.attackUsed ? 'Angriff genutzt' : 'Erschöpft') + '</span>' : '') +
      (!hide && inst.defMax != null && inst.def < inst.defMax ? '<span class="table-status damage">Schaden ' + (inst.defMax - inst.def) + '</span>' : '') +
      tableAttachments(inst, hide) + '</div>'; // HTML-Sonderzeichen escapen
  }

  /* Neun Frontstellungen einer Seite als Linie. */
    function renderFront(p, mine) { // Frontlinie zeichnen
    var order = [['L',0],['L',1],['L',2],['C',0],['C',1],['C',2],['R',0],['R',1],['R',2]];
    var auraSecs = {};
    try {
      ((p.flags && p.flags.sectionAuras) || []).forEach(function (a) {
        if (a && a.untilTurn >= engine.state.turn) auraSecs[a.section] = a;
      });
      if (p.flags && p.flags.keinLoch && p.flags.keinLoch.until === engine.state.turn) {
        auraSecs[p.flags.keinLoch.section] = auraSecs[p.flags.keinLoch.section] || { kind: 'kein_loch' };
      }
    } catch (eA) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', eA); }
    var secFx = {};
    try { if (window.DCTableFx) secFx = DCTableFx.sectionFx(engine, p, mine); } catch (eS) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', eS); }
    var slots = order.map(function (pair) {
      var html = unitHtml(p.front[pair[0]][pair[1]], mine, pair[0], pair[1]);
      var sf = secFx[pair[0]];
      if (auraSecs[pair[0]] || sf) {
        html = html.replace('class="slot ', 'class="slot section-aura ' + (sf ? sf.cls.join(' ') + ' ' : ''));
        if (sf) {
          var secTitle = escapeHtml(sf.titles.join(' · '));
          html = html.replace('<div class="slot', '<div data-sec-fx="' + secTitle + '"' + (html.indexOf(' title="') < 0 ? ' title="' + secTitle + '"' : '') + ' class="slot');
        }
      }
      return html;
    }).join('');
    return '<div class="flank-legend"><span>Linke Flanke</span><span>Zentrum</span><span>Rechte Flanke</span></div>' +
      '<div class="front-line">' + slots + '</div>';
  }

  function cardClass(typ) {
    if (typ === 'Soforteinsatz') return 'sofort';
    if (typ === 'Einheit') return 'unit';
    if (typ === 'Ausrüstung') return 'eq';
    return '';
  }


  var bombLeft = 300;
  var bombKey = '';
  var bombTick = null;

  function bombLimit() {
    var el = document.getElementById('opt-timer');
    var n = el ? Number(el.value) : 300;
    if (!isFinite(n)) n = 300;
    n = Math.round(n / 30) * 30;
    if (n < 30) n = 30;
    if (n > 300) n = 300;
    return n;
  }
  function bombWarnAt(limit) {
    var w = Math.floor(limit / 6);
    if (w > 30) w = 30;
    if (w < 5) w = 5;
    return w;
  }
  function paintBomb() {
    var el = document.getElementById('bomb-clock');
    var box = document.getElementById('bomb-box');
    var lab = document.getElementById('bomb-label');
    if (!el) return;
    var s = Math.max(0, bombLeft);
    var m = Math.floor(s / 60);
    var r = s % 60;
    el.textContent = (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
    if (box) {
      box.classList.toggle('warn', s > 0 && s <= bombWarnAt(bombLimit()));
      box.classList.toggle('dead', s <= 0);
    }
    if (lab && engine && engine.state) {
      lab.textContent = engine.state.players[engine.state.active].name;
    }
  }
  /**
   * t291: Sekundentakt-Wache für den sequenzierten Bot-Zug: verlorenes Reaktionsfenster
   * wiederherstellen; ist der Bot am Zug, aber kein Schritt geplant, neu anstoßen.
   */
  function guardBotSeq() {
    if (mode !== 'bot' || !engine || isTerminal(engine.state) || window.dcTimerHold) return;
    if (botReact) { healBotReact(); return; }
    var st = engine.state;
    var botTurn = st.active === 1 || (st.pending && st.pending.player === 1);
    if (!botTurn || botQueued || eventPlaying || (st.pending && st.pending.player !== 1)) return;
    maybeBot();
  }
  function syncBombTimer() {
    if (!engine || !engine.state) return;
    var key = engine.state.turn + ':' + engine.state.active;
    if (key !== bombKey) {
      bombKey = key;
      bombLeft = bombLimit();
    }
    paintBomb();
    if (!bombTick) {
      bombTick = window.setInterval(function () {
        if (!engine || isTerminal(engine.state)) return;
        try { guardPendingUi(true); } catch (eGuard) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', eGuard); } // t259: Dialoge nie dauerhaft verlieren
        try { guardBotSeq(); } catch (eSeq) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', eSeq); } // t291: Bot-Zug nie verlieren
        if (window.dcTimerHold || mode === 'tutorial') return; // t275: kein Zugtimer im Tutorial
        if (bombLeft > 0) {
          bombLeft -= 1;
          paintBomb();
          if (bombLeft <= 0 && activePlayer() === engine.state.active) {
            dispatch({ type: 'END_TURN', player: activePlayer() });
          }
        }
      }, 1000);
    }
  }
  window.dcArmTimer = function () {
    window.dcTimerHold = false;
    bombKey = '';
    syncBombTimer();
  };

  var recapShown = '';
  var recapTimer = 0;
  /** t259: Abbruch der zuletzt gestarteten Meldung (setzt nur deren cancelled-Flag). */
  var recapCancelPrev = null;
  /* Letzte Runde: Karte links, Text rechts, danach Revue. */
    /**
     * t256: Verdeckte Information in der Meldung nicht zeigen. Gezogene Karten des Gegners
     * und verdeckt gelegte Karten erscheinen mit der Rückseite statt mit dem Kartenbild.
     * @param {object} ev Engine-Ereignis
     * @returns {boolean}
     */
    function recapHidden(ev) {
      if (!ev) return false;
      var viewer = mode === 'hotseat' ? (engine && engine.state ? engine.state.active : 0) : you;
      var owner = ev.owner != null ? ev.owner : ev.actor;
      if (ev.kind === 'draw' && owner !== viewer) return true;
      if ((ev.kind === 'deploy' || ev.kind === 'support') && /verdeckte/.test(ev.text || '') && owner !== viewer) return true;
      return false;
    }
    function showRecap(items, whose, opts) { // Aktion erklären
    var ov = document.getElementById('overlay');
    if (!ov) return;
    // t259: Vorherige Meldung sauber beenden statt nur „ihren“ Timer zu löschen. Vorher teilten
    // sich alle Meldungen einen Timer; eine neue Meldung löschte den Tipp-Timer einer laufenden,
    // deren Promise löste nie auf (Text blieb z. B. bei „Test“ stehen) und die Meldungs-Pumpe
    // blieb bis zur langen Frist „beschäftigt“ (ui-play Seed 259).
    if (recapCancelPrev) { try { recapCancelPrev(); } catch (eRc) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', eRc); } recapCancelPrev = null; }
    window.clearTimeout(recapTimer); // globale Schnittstelle der Seite
    ov.innerHTML =
      '<div class="recap-stage">' +
        '<div class="recap-left"><img id="recap-art" alt=""></div>' +
        '<div class="recap-right">' +
          '<h2>' + escapeHtml((opts && opts.title) || (opts && opts.live ? 'Meldung' : 'Letzte Runde')) + '</h2>' +
          '<p class="tiny" id="recap-whose">' + escapeHtml(whose || '') + '</p>' + // HTML-Sonderzeichen escapen
          '<div class="recap-typed" id="recap-typed"></div>' +
          '<button type="button" class="primary" id="recap-ok" style="display:none">Weiter</button>' +
        '</div>' +
      '</div>';
    hideHover();
    hideInspect(); // große Karte schließen
    ov.style.display = 'flex';
    var art = document.getElementById('recap-art');
    var typed = document.getElementById('recap-typed');
    var ok = document.getElementById('recap-ok');
    var list = (items && items.length) ? items.slice() : [];
    if (!list.length) { if (opts && opts.onDone) opts.onDone(); return; }
    opts = opts || {};
    var live = !!opts.live;
    var cancelled = false;
    var finished = false;
    var myTimers = [];
    recapCancelPrev = function () { cancelled = true; myTimers.forEach(function (t) { window.clearTimeout(t); }); };
    ok.onclick = function () {
      cancelled = true;
      window.clearTimeout(recapTimer); // globale Schnittstelle der Seite
      window.clearTimeout(deadline);
      ov.style.display = 'none';
    };
    /**
     * t256: Live-Meldung genau einmal abschließen (Overlay zu, onDone). Im Browser-Test blieb
     * eine Meldung mitten im Tippen stehen; danach liefen keine Meldungen mehr und der Zug war
     * blockiert. Absicherung: Klick auf die Meldung überspringt, eine Frist beendet sie sicher.
     */
    function finishLive() {
      if (finished) return;
      finished = true;
      cancelled = true;
      window.clearTimeout(deadline);
      if (ov.querySelector('#recap-typed') === typed) ov.style.display = 'none';
      else closeStaleWaitOverlay(); // t259: ersetzter Recap darf keinen Warte-Dialog hinterlassen
      if (opts.onDone) opts.onDone();
    }
    var holdMs = (window.DCTune && window.DCTune.dialogMs) || 2000;
    var deadline = live ? window.setTimeout(finishLive, list.length * (holdMs * 2 + 4000) + 5000) : 0;
    if (live) {
      var stage = ov.querySelector('.recap-stage');
      if (stage) {
        stage.title = 'Klicken: Meldung überspringen';
        stage.onclick = function () { finishLive(); };
      }
    }
    function wait(ms) {
      return new Promise(function (resolve) {
        recapTimer = window.setTimeout(resolve, ms); // später fortsetzen
        myTimers.push(recapTimer);
      });
    }
    function typeLine(text) {
      var line = document.createElement('p');
      line.className = 'recap-line';
      typed.appendChild(line);
      typed.scrollTop = typed.scrollHeight;
      var i = 0;
      // t291: Tippen nach verstrichener Zeit statt je Zeichen ein Timer. Unter Last feuern Timer
      // verspätet (gemessen bis 200 ms); vorher dehnte sich eine Meldung mit 6 Zeilen auf Minuten.
      var hold0 = (window.DCTune && window.DCTune.dialogMs) || 2000;
      var ch0 = Math.max(12, Math.min(70, hold0 / 50));
      var t0 = (window.performance && performance.now) ? performance.now() : Date.now();
      return new Promise(function (resolve) {
        function tick() {
          if (cancelled) return resolve();
          if (i >= text.length) return resolve();
          var now = (window.performance && performance.now) ? performance.now() : Date.now();
          var want = Math.min(text.length, Math.max(i + 1, Math.floor((now - t0) / (ch0 * 0.8)) + 1));
          line.textContent += text.slice(i, want);
          i = want;
          typed.scrollTop = typed.scrollHeight;
          var ch = ch0;
          recapTimer = window.setTimeout(tick, text.charAt(i - 1) === ' ' ? ch * 0.55 : ch);
          if (myTimers.length > 64) myTimers.splice(0, myTimers.length - 8);
          myTimers.push(recapTimer);
        }
        tick();
      });
    }
    async function run() {
      for (var n = 0; n < list.length; n++) {
        if (cancelled) return;
        var ev = list[n];
        var def = ev.cardId && CATALOG.cards.find(function (c) { return c.id === ev.cardId; });
        if (!def && ev.name) def = CATALOG.cards.find(function (c) { return c.name === ev.name; });
        var file = recapHidden(ev) ? backFile(null) : ((def && window.dcCardImage && window.dcCardImage(def)) || smallFace(def, ev) || backFile(def));
        art.classList.remove('show');
        art.onerror = function () { if (window.dcImgErr) window.dcImgErr(art); };
        art.setAttribute('data-file', file);
        art.src = imgSrcFull(file) || imgSrc(file);
        void art.offsetWidth;
        art.classList.add('show');
        var hold = (window.DCTune && window.DCTune.dialogMs) || 2000;
        if (window.DC_REDUCE_MOTION) hold = Math.min(hold, 600);
        await wait(Math.min(700, hold * 0.35));
        await typeLine(ev.text || ev.name || ev.kind || '');
        await wait(hold);
      }
      if (cancelled) return;
      if (live) {
        finishLive();
        return;
      }
      typed.textContent = 'Bereit für deinen Zug.';
      ok.style.display = 'inline-block';
    }
    run();
  }

  var seenEvents = 0;
  var eventQueue = [];
  var eventPlaying = false;
  /** t259: true, solange Karten-Flüge vor einer Meldung laufen (Overlay dann bewusst zu). */
  var eventFlying = false;


  var lastRects = {};
  function rememberRects() {
    lastRects = {};
    document.querySelectorAll('[data-uid]').forEach(function (el) {
      lastRects[el.getAttribute('data-uid')] = el.getBoundingClientRect();
    });
  }
  function pileRect(id) {
    var el = document.getElementById(id);
    return el ? el.getBoundingClientRect() : { left: 40, top: 40, width: 112, height: 156 };
  }
  function flyCard(from, to, src, flip, done) {
    var layer = document.getElementById('fx-layer');
    if (!layer || !from || !to) { if (done) done(); return; }
    var el = document.createElement('div');
    el.className = 'fly' + (flip ? ' flip' : '');
    el.innerHTML = '<img alt="" src="' + src + '">';
    var ms = (window.DCTune && window.DCTune.flyMs != null) ? Number(window.DCTune.flyMs) : 800;
    if (window.DC_REDUCE_MOTION) ms = Math.min(ms, 200);
    el.style.transitionDuration = Math.max(1, ms) + 'ms';
    el.style.transform = 'translate(' + from.left + 'px,' + from.top + 'px)';
    el.style.width = from.width + 'px';
    el.style.height = from.height + 'px';
    layer.appendChild(el);
    if (ms <= 0) {
      el.remove();
      if (done) done();
      return;
    }
    (window.requestAnimationFrame || function (f) { return setTimeout(f, 16); })(function () {
      el.style.transform = 'translate(' + to.left + 'px,' + to.top + 'px) scale(.72)';
    });
    setTimeout(function () { el.style.opacity = '0'; }, Math.max(40, ms * 0.75));
    setTimeout(function () { el.remove(); if (done) done(); }, ms + 80);
  }
  function updatePiles() {
    if (!engine) return;
    var viewer = mode === 'hotseat' ? engine.state.active : you;
    var me = engine.state.players[viewer];
    var foe = engine.state.players[viewer === 0 ? 1 : 0];
    function set(id, n) { var el = document.getElementById(id); if (el) el.textContent = n; }
    set('n-my-deck', me.deck.length);
    set('n-my-grave', me.grave.length);
    set('n-enemy-deck', foe.deck.length);
    set('n-enemy-grave', foe.grave.length);
    function showTop(id, cards) {
      var img = document.querySelector('#' + id + ' img');
      if (!img) return;
      var file, src;
      if (cards && cards.length) {
        var d = engine.defOf(cards[cards.length - 1]);
        file = (window.dcCardImage ? dcCardImage(d) : (d && d.image)) || backFile(null);
        src = imgSrcFull(file) || imgSrc(file);
      } else {
        file = backFile(null);
        src = imgSrc(file);
      }
      if (img.getAttribute('data-file') === file && img.getAttribute('src')) return;
      img.setAttribute('data-file', file);
      img.setAttribute('data-i', '0');
      img.setAttribute('data-full', cards && cards.length ? '1' : '0');
      delete img.dataset.dead;
      img.onerror = function () { window.dcImgErr(img); };
      img.src = src;
    }
    showTop('pile-my-grave', me.grave);
    showTop('pile-enemy-grave', foe.grave);
  }

  function isLiveEvent(ev) {
    if (!ev) return false;
    if (ev.kind === 'reveal' || ev.kind === 'combat-sfx' || ev.kind === 'ability-fx' || ev.kind === 'doctrine-fx') return false;
    return true;
  }
  /** t291: Laufnummer (`ev.n`) des zuletzt gezeigten Engine-Ereignisses. */
  var seenEventN = 0;
  /**
   * t291: Neue Engine-Ereignisse seit dem letzten Aufruf (und als gesehen markieren).
   * Nutzt die Laufnummer `ev.n`; die Ereignisliste ist auf 80 Einträge gekappt, ein reiner
   * Index blieb danach stehen und zeigte keine Meldungen mehr. Ältere Stände ohne `n`: Index.
   * @returns {object[]}
   */
  function takeFreshEvents() {
    if (!engine || !engine.state) return [];
    var all = engine.state.events || [];
    var last = all.length ? all[all.length - 1] : null;
    var fresh;
    if (last && typeof last.n === 'number') {
      if (last.n < seenEventN) seenEventN = 0; // neuer Stand (neue Partie)
      fresh = all.filter(function (ev) { return typeof ev.n === 'number' && ev.n > seenEventN; });
      seenEventN = last.n;
    } else {
      fresh = all.length > seenEvents ? all.slice(seenEvents) : [];
    }
    seenEvents = all.length;
    return fresh;
  }
  /** t291: Alle vorhandenen Ereignisse als gesehen markieren (Zugende, Tutorial-Sprung, Start). */
  function markEventsSeen() {
    var all = (engine && engine.state && engine.state.events) || [];
    seenEvents = all.length;
    var last = all.length ? all[all.length - 1] : null;
    seenEventN = last && typeof last.n === 'number' ? last.n : 0;
  }
  /**
   * Klänge für neue Engine-Ereignisse (fehlende Dateien = still).
   * @param {object[]} fresh
   */

  /* v0.760: Welcher Ort gehoert zu einem Soforteinsatz?
     kind: card | section | stellung | global. ref ist ein Element, eine uid oder ein Bereichsanker (@...). */
  var FX_SECTION_CODES = { BUFF_SECTION: 1, DAMAGE_SECTION: 1, NML_SECTION: 1, KEIN_LOCH: 1, SACRIFICE_INFANTRY_DAMAGE: 1 };
  var FX_OWN_ZONE_CODES = { BUFF_ALL_OWN: 1, LAST_STAND: 1, RATIONS: 1, BRIEFING: 1, FORMATION: 'card' };
  var FX_ENEMY_FRONT_CODES = { MASS_DAMAGE: 1, RADIATION: 1 };
  var FX_ENEMY_SUPPORT_CODES = { CLEAR_ENEMY_SUPPORT: 1 };
  var FX_GLOBAL_CODES = { DRAW: 1, COST_NEXT: 1, LOOK_TOP: 1, DRAW_DISCARD: 1, DRAW_THEN_CHOOSE_DISCARD: 1, DRAW_AP: 1,
    DRAW_AND_PLAY_INFANTRY: 1, MOBILIZE_INF: 1, MASS_DEPLOY: 1, EMPTY_STREETS: 1, PLAY_INF_DISCOUNT: 1, ARMAGEDDON: 1,
    WILL_PEOPLE: 1, RETURN_INFANTRY_FROM_DISCARD: 1 };
  function fxEffectCodes(def) {
    var out = [];
    var eff = def && def.effects;
    if (!Array.isArray(eff)) return out;
    eff.forEach(function (e) {
      if (typeof e === 'string') out.push(e.split(/[({:]/)[0]);
      else if (e && typeof e === 'object') {
        var c = e.code || e.type || e.kind || e.effect;
        if (c) out.push(String(c));
      }
    });
    return out;
  }
  function fxSideKey(ownerMine, ownSide) {
    var mine = ownSide ? ownerMine : !ownerMine;
    return mine ? 'mine' : 'foe';
  }
  function fxSectionOfUid(uid, viewer) {
    try {
      var el = document.querySelector('[data-uid="' + String(uid).replace(/"/g, '') + '"]');
      if (!el) return null;
      var slot = el.closest ? (el.closest('.slot') || el) : el;
      var sec = slot.getAttribute && slot.getAttribute('data-section');
      if (!sec) return null;
      var foe = slot.closest && (slot.closest('#enemy-front') || slot.closest('#enemy-nml'));
      return '@sec:' + (foe ? 'foe' : 'mine') + ':' + sec;
    } catch (e) { return null; }
  }
  function fxInstantAnchor(ev, def, instMine, viewer, fxHidden) {
    var t = ev && ev.targetUid;
    var codes = fxEffectCodes(def);
    var isSection = codes.some(function (c) { return FX_SECTION_CODES[c]; });
    var m = typeof t === 'string' ? /^sec:(own|enemy|any):(L|C|R)$/.exec(t) : null;
    if (m) return { kind: 'section', ref: '@sec:' + fxSideKey(instMine, m[1] !== 'enemy') + ':' + m[2] };
    if (typeof t === 'string' && t && !(fxHidden && fxHidden(t))) {
      if (isSection) {
        var sr = fxSectionOfUid(t, viewer);
        if (sr) return { kind: 'section', ref: sr };
      }
      var loc = engine.findInst ? engine.findInst(t) : null;
      if (loc || document.querySelector('[data-uid="' + t.replace(/"/g, '') + '"]')) return { kind: 'card', ref: t };
    }
    if (codes.some(function (c) { return FX_ENEMY_SUPPORT_CODES[c]; })) return { kind: 'stellung', ref: '@support:' + fxSideKey(instMine, false) };
    if (codes.some(function (c) { return FX_ENEMY_FRONT_CODES[c]; })) return { kind: 'stellung', ref: '@front:' + fxSideKey(instMine, false) };
    if (codes.some(function (c) { return FX_OWN_ZONE_CODES[c] === 1; })) return { kind: 'stellung', ref: '@zone:' + fxSideKey(instMine, true) };
    if (isSection) return { kind: 'section', ref: '@front:' + fxSideKey(instMine, true) };
    if (codes.length && codes.every(function (c) { return FX_GLOBAL_CODES[c]; })) return { kind: 'global', ref: '@global' };
    if (codes.some(function (c) { return FX_GLOBAL_CODES[c]; }) && !t) return { kind: 'global', ref: '@global' };
    var friendly = /\+\s*\d|zieht|heilt|Schutzengel|bleibt/i.test(String((ev && ev.text) || ''));
    return { kind: 'stellung', ref: '@front:' + fxSideKey(instMine, friendly) };
  }

  function eventSfx(fresh) {
    var fxBatchDeaths = {};
    try {
      (fresh || []).forEach(function (e) {
        if (e && e.kind === 'combat-sfx' && e.combat) {
          var cc = e.combat;
          if (cc.deadT && cc.target && cc.target.uid) fxBatchDeaths[cc.target.uid] = true;
          if (cc.deadA && cc.attacker && cc.attacker.uid) fxBatchDeaths[cc.attacker.uid] = true;
        }
      });
    } catch (eBatch) { fxBatchDeaths = {}; }
    fresh.forEach(function (ev) {
      try {
        var def = null;
        if (ev.cardId && engine.byId) def = engine.byId[ev.cardId];
        if (!def && ev.name) def = { name: ev.name, tags: [], typ: '', image: ev.image };
        var viewer = (typeof you === 'number') ? you : 0;
        // v0.754/v0.756: Kampf aufgelöst -> Abschuss nach Waffe, danach Antwort der getroffenen Einheit (Audio + Grafik synchron).
        var fxHidden = function (uid) {
          if (!uid || !engine.findInst) return false;
          var locH = engine.findInst(uid);
          if (locH && locH.inst && locH.player && locH.player.id !== viewer && (locH.inst.facedown || locH.inst.hidden)) return true;
          return false;
        };
        var fxSideOf = function () { return ev.owner != null ? ev.owner : ev.actor; };
        if (ev.kind === 'combat-sfx') {
          if (ev.combat) {
            var cPlan = audioCall('playCombat', ev.combat);
            var fxCombat = ev.combat;
            try {
              if (fxHidden(ev.combat.attacker.uid) || fxHidden(ev.combat.target.uid)) {
                fxCombat = JSON.parse(JSON.stringify(ev.combat));
                ['attacker','target'].forEach(function (side) {
                  if (fxHidden(fxCombat[side].uid)) {
                    fxCombat[side] = { uid: fxCombat[side].uid, tags: ['infanterie'], typ: '', name: '', elite: false };
                    if (cPlan) {
                      cPlan = JSON.parse(JSON.stringify(cPlan));
                      if (side === 'attacker') cPlan.weapon = 'rifle';
                      else if (cPlan.counter) cPlan.counter.weapon = 'rifle';
                    }
                  }
                });
              }
            } catch (eHideFx) {}
            fxCall('playCombatEvent', fxCombat, cPlan);
          }
          return;
        }
        if (ev.kind === 'ability-fx') {
          var abMine = fxSideOf() === viewer;
          var abSrc = ev.uid && !fxHidden(ev.uid) && engine.findInst && engine.findInst(ev.uid) ? ev.uid : (abMine ? '#my-support' : '#enemy-support');
          var abDst = ev.targetUid && !fxHidden(ev.targetUid) && engine.findInst && engine.findInst(ev.targetUid) ? ev.targetUid : abSrc;
          fxCall('playAbility', abSrc, abDst, { color: '#66d9ff', accent: '#f5d27a' });
          return;
        }
        if (ev.kind === 'doctrine-fx') {
          var docMine = fxSideOf() === viewer;
          fxCall('playDoctrine', docMine ? '#my-doctrine' : '#enemy-doctrine', docMine ? '#my-front' : '#enemy-front', { color: '#f4cc6c' });
          return;
        }
        if (ev.kind === 'destroy' && ev.uid) {
          var handled = false;
          try { handled = !!(window.DCAudio && DCAudio.combatDeathHandled && DCAudio.combatDeathHandled(ev.uid)); } catch (eCd) { handled = false; }
          var fxHandled = !!fxCall('combatDeathHandled', ev.uid);
          if (fxBatchDeaths[ev.uid]) { fxHandled = true; delete fxBatchDeaths[ev.uid]; }
          if (!fxHandled) {
            var dCls = (def && fxCall('targetClass', def)) || 'infantry';
            fxCall('playDestroy', ev.uid, dCls);
          }
          if (handled) return; // Zerstörung klang schon als Kampfantwort
        }
        // Mine / Minenfeld
        if (ev.name && /Minenfeld|Mine/i.test(ev.name)) {
          audioCall('playSfx', 'mine', { prio: 1, duck: 0.4, duckMs: 800 });
          return;
        }
        if (ev.kind === 'reveal') {
          audioCall('playSfx', 'reveal', { prio: 2 });
          return;
        }
        if (ev.kind === 'deploy') {
          if (ev.uid) {
            var hidDep = fxSideOf() !== viewer && (!!ev.facedown || /verdeckte/.test(ev.text || '') || fxHidden(ev.uid));
            // Verdeckte gegnerische Karten: neutraler Effekt ohne Einheitenklassen-Leak
            fxCall('playDeploy', ev.uid, hidDep ? 'infantry' : ((def && fxCall('targetClass', def)) || 'infantry'));
          }
          return;
        }
        if (ev.kind === 'support') {
          audioCall('playSfx', 'deploy-unterstuetzung', { prio: 2 });
          if (ev.uid && !(fxSideOf() !== viewer && (ev.facedown || /verdeckte/.test(ev.text || '') || fxHidden(ev.uid)))) fxCall('playDeploy', ev.uid, 'infantry');
          return;
        }
        if (ev.kind === 'equip') {
          if (ev.uid) {
            var eqMine = fxSideOf() === viewer;
            fxCall('playAbility', eqMine ? '#my-support' : '#enemy-support', ev.uid, { color: '#74eb96', accent: '#f5d27a' });
          }
          return;
        }
        if (ev.kind === 'instant') {
          var instMine = fxSideOf() === viewer;
          var instTarget = ev.targetUid && !fxHidden(ev.targetUid) ? ev.targetUid : null;
          var instLoc = instTarget && engine.findInst ? engine.findInst(instTarget) : null;
          var friendlyInstant = (instLoc && instLoc.player && instLoc.player.id === fxSideOf()) ||
            (!instLoc && /\+\s*\d|zieht|heilt|Schutzengel|bleibt/i.test(String(ev.text || '')));
          var ownDoc = instMine ? '#my-doctrine' : '#enemy-doctrine';
          // v0.758: Anker nach tatsaechlichem Ziel (Karte, Frontabschnitt, Stellung, global).
          var anchor = fxInstantAnchor(ev, def, instMine, viewer, fxHidden);
          var anchorRef = anchor.ref;
          if (anchor.kind === 'global') {
            fxCall('playInstant', '@global', { color: friendlyInstant ? '#f4cc6c' : '#ff9c38', accent: '#ffe28a', subtle: true, area: 'global' });
          } else if (friendlyInstant) {
            fxCall('playAbility', ownDoc, anchorRef, { color: '#f4cc6c', accent: '#fff2be', area: anchor.kind });
          } else {
            fxCall('playInstant', anchorRef, { color: '#ff9c38', accent: '#ffe28a', area: anchor.kind });
          }
          return;
        }
        // deploy/equip/instant/attack kommen schon aus dem Action-Hook — hier nur Rest
        if (ev.kind === 'destroy' || ev.kind === 'draw' ||
            ev.kind === 'coin' || ev.kind === 'vp' || ev.kind === 'trophy') {
          audioCall('playEvent', Object.assign({}, ev, { _def: def }));
        }
      } catch (eEv) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', eEv); }
    });
  }
  function presentNewEvents() {
    if (!engine || !engine.state || isTerminal(engine.state)) return;
    var fresh = takeFreshEvents();
    if (fresh.length) {
      eventSfx(fresh);
      eventQueue = eventQueue.concat(fresh.filter(isLiveEvent));
    }
    pumpEvents();
  }
  function showEndTurnGate() {
    var ov = document.getElementById('overlay');
    if (!ov) return;
    eventPlaying = true;
    ov.innerHTML = '<div class="modal"><h2>Zugende</h2><p>Bereit für den nächsten Zug?</p>' +
      '<button type="button" class="primary" id="end-ok">Bestätigen</button></div>';
    ov.style.display = 'flex';
    document.getElementById('end-ok').onclick = function () {
      ov.style.display = 'none';
      eventPlaying = false;
      maybeBot();
    };
  }

  /** t291: Diagnose-Zähler der Meldungs-Pumpe (dcEventDebug). */
  var recapStats = { batches: 0, last: 0, lastN: '' };
  /** t291: Höchstzahl Einträge je Live-Meldung. */
  var RECAP_MAX = 6;
  function pumpEvents() {
    if (!engine || isTerminal(engine.state) || eventPlaying) return;
    if (!eventQueue.length) {
      closeStaleWaitOverlay();
      if (engine && engine.state && engine.state.pending && engine.state.pending.player === activePlayer()) showPending();
      return;
    }
    eventPlaying = true;
    eventFlying = true;
    var eventEngine = engine;
    var batch = eventQueue.splice(0);
    if (!batch.length) { eventPlaying = false; eventFlying = false; return; }
    // t291: Lange Stapel kürzen (das Protokoll enthält alles); nie eine „ewige“ Meldungskette.
    if (batch.length > RECAP_MAX) batch = batch.slice(batch.length - RECAP_MAX);
    recapStats.batches += 1; recapStats.last = batch.length; recapStats.lastN = batch.map(function (e) { return e.n; }).slice(0, 6).join(',');
    var titles = { attack: 'Kampfhandlung', destroy: 'Kampfhandlung', shout: 'Kampfhandlung', coin: 'Münze', spell: 'Einsatz', instant: 'Einsatz', deploy: 'Ausspielen', equip: 'Ausrüstung', support: 'Support', vp: 'Siegpunkt' };
    function flyOne(i, after) {
      if (engine !== eventEngine || !engine || isTerminal(engine.state)) return;
      if (i >= batch.length) { after(); return; }
      var ev = batch[i];
      if (ev.kind !== 'draw' && ev.kind !== 'destroy') { flyOne(i + 1, after); return; }
      var back = imgSrc(backFile(null));
      var face = imgSrc(smallFace(null, ev) || backFile(null));
      var viewer = mode === 'hotseat' ? engine.state.active : you;
      var owner = (ev.owner != null ? ev.owner : ev.actor);
      var mine = owner === viewer;
      if (ev.kind === 'draw') {
        flyCard(pileRect(mine ? 'pile-my-deck' : 'pile-enemy-deck'), pileRect('hand') || pileRect('pile-my-deck'), back, !!mine, function () { flyOne(i + 1, after); });
        return;
      }
      var from = (ev.uid && lastRects[ev.uid]) || pileRect(mine ? 'my-front' : 'enemy-front');
      flyCard(from, pileRect(mine ? 'pile-my-grave' : 'pile-enemy-grave'), face || back, false, function () { flyOne(i + 1, after); });
    }
    flyOne(0, function () {
      eventFlying = false;
      if (engine !== eventEngine || !engine || isTerminal(engine.state)) return;
      showRecap(batch, '', {
        live: true,
        title: titles[batch[0] && batch[0].kind] || 'Handlung',
        onDone: function () {
          eventPlaying = false;
          pumpEvents();
        }
      });
    });
  }


  function showActChooser(loc, d, viewer) {
    var canAtk = !loc.inst.facedown && !loc.inst.attackUsed && !(loc.inst.flags && loc.inst.flags.exhausted);
    var canAb = (d.effects || []).some(function (x) {
      return x.code === 'REVEAL_STRIKE' || x.code === 'VERSCHIEBEN' || x.code === 'AUFKLAERUNG' || x.code === 'FOG_TOKEN' || x.code === 'NML_ABILITY';
    });
    var canRev = !!loc.inst.facedown;
    if (!canAtk && !canAb && !canRev) {
      openInspect({ def: d, inst: loc.inst, facedown: loc.inst.facedown, uid: loc.inst.uid, buttons: [{ id: 'close', label: 'Zurück' }] });
      return;
    }
    var ov = document.getElementById('overlay');
    var html = '<div class="modal card-only"><div class="pick-row">' + artTag(d, loc.inst.facedown) + '</div><div class="acts">';
    if (canAtk) html += '<button type="button" class="primary" id="ac-atk">Angriff</button>';
    if (canAb) html += '<button type="button" id="ac-ab">Fähigkeit</button>';
    if (canRev) html += '<button type="button" id="ac-rev">Aufdecken</button>';
    html += '<button type="button" id="ac-view">Ansehen</button>';
    html += '<button type="button" id="ac-x">Zurück</button></div></div>';
    ov.innerHTML = html;
    ov.style.display = 'flex';
    function go(fn) { ov.style.display = 'none'; fn(); }
    var a = document.getElementById('ac-atk');
    if (a) a.onclick = function () { go(function () { dispatch({ type: 'ATTACK', player: viewer, uid: loc.inst.uid }); }); };
    var b = document.getElementById('ac-ab');
    if (b) b.onclick = function () { go(function () { dispatch({ type: 'USE_ABILITY', player: viewer, uid: loc.inst.uid }); }); };
    var r = document.getElementById('ac-rev');
    if (r) r.onclick = function () { go(function () { dispatch({ type: 'REVEAL_UNIT', player: viewer, uid: loc.inst.uid }); }); };
    var v = document.getElementById('ac-view');
    if (v) v.onclick = function () {
      ov.style.display = 'none';
      openInspect({ def: d, inst: loc.inst, facedown: loc.inst.facedown, uid: loc.inst.uid, buttons: [{ id: 'close', label: 'Zurück' }] });
    };
    document.getElementById('ac-x').onclick = function () { ov.style.display = 'none'; };
  }
  var placing = false;
  /**
   * Kurzer Hinweis in der Statuszeile.
   * @param {string} msg
   */
  function say(msg) {
    var hint = document.getElementById('hint');
    if (hint) hint.textContent = msg;
    // t279: nicht mehr in die Zonen-Beschriftung schreiben – die steht jetzt hochkant in der Randleiste.
  }

  /* ===== t368 (v0.698): Rückmeldung bei Ablehnung, Soforteinsatz-Leiste, Zoom in Auswahldialogen ===== */
  var rejectLog = []; // Ablehnungen der Oberfläche fürs Protokoll (nicht Teil des Spielstands)
  var toastTimer = 0;
  /** Kurze Meldung über dem Tisch (auch über offenen Dialogen). */
  function showToast(msg) {
    var el = document.getElementById('dc-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'dc-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { el.classList.remove('show'); }, 3800);
  }
  /** Protokollfenster: Engine-Log plus Ablehnungen (✋), die nur die Oberfläche kennt. */
  function renderLog() {
    var el = document.getElementById('log');
    if (!el || !engine) return;
    var n = engine.log.length;
    var items = engine.log.map(function (l, i) { return { at: i, msg: l.msg, rej: false }; });
    rejectLog = rejectLog.filter(function (r) { return r.at <= n; });
    rejectLog.forEach(function (r) { items.push({ at: r.at - 0.5, msg: r.msg, rej: true }); });
    items.sort(function (a, b) { return a.at - b.at; });
    el.innerHTML = items.slice(-40).reverse().map(function (l) {
      return '<div' + (l.rej ? ' class="log-reject"' : '') + '>' + escapeHtml(l.msg) + '</div>';
    }).join('');
  }
  function noteReject(msg) {
    showToast(msg);
    rejectLog.push({ at: engine.log.length, msg: '✋ Nicht möglich – ' + msg });
    renderLog();
  }
  function handCardName(viewer, uid) {
    try {
      var c = engine.player(viewer).hand.find(function (x) { return x.uid === uid; });
      return c ? engine.defOf(c).name : '';
    } catch (e) { return ''; }
  }
  /**
   * Die Oberfläche lehnt ein Ausspielen ab, bevor die Engine es sieht: kurze Begründung als Hinweis, Toast,
   * Protokollzeile und Eintrag im Playtest-Log (ui:true).
   */
  function rejectPlay(viewer, uid, reason, extra) {
    extra = extra || {};
    var name = handCardName(viewer, uid);
    var msg = (name ? name + ': ' : '') + reason;
    say(msg);
    noteReject(msg);
    try {
      if (window.DCPlayLogger && DCPlayLogger.recordReject) {
        var act = { type: extra.type || 'PLAY', player: viewer, uid: uid };
        if (extra.target) act.target = extra.target;
        var meta = DCPlayLogger.actionContext ? DCPlayLogger.actionContext(engine, act) : null;
        DCPlayLogger.recordReject({ engine: engine, action: act, reason: reason, code: extra.code, raw: extra.raw, via: extra.via, card: name || (meta && meta.card) || null, targetCard: meta ? meta.targetCard : null, ctx: meta ? meta.ctx : null });
      }
    } catch (eRej) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', eRej); }
  }
  /** Die Engine hat eine Aktion abgelehnt (steht schon im Playtest-Log): Grund als Toast und Protokollzeile. */
  function reportEngineReject(action, res, name) {
    if (!engine || !res || res.ok !== false || !action) return;
    if ((mode === 'bot' || mode === 'tutorial') && action.player !== you) return;
    var raw = String(res.error || 'Nicht möglich');
    var m = /Nicht genug AP \((\d+)\/(\d+)\)/.exec(raw);
    var reason = m ? 'Zu wenig AP (' + m[1] + '/' + m[2] + ')' : raw;
    noteReject((name ? name + ': ' : '') + reason);
  }
  /** Gedruckte und aktuelle Werte als kurze Zeile (z. B. „A3▲ V5“), leer für Karten ohne Werte. */
  function statCaption(card, def) {
    if (!def || def.atk == null) return '';
    var atk = def.atk, dv = def.def, pa = def.atk, pd = def.def;
    try {
      if (card && card.uid && engine.explainStats && engine.findInst(card.uid)) {
        var ex = engine.explainStats(card);
        atk = ex.atk; dv = ex.def; pa = ex.printedAtk; pd = ex.printedDef;
      }
    } catch (eSt) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', eSt); }
    function part(lab, now, printed) {
      var tone = statTone(now, printed);
      return '<span class="pc-' + tone + '">' + lab + now + (tone === 'up' ? '▲' : tone === 'down' ? '▼' : '') + '</span>';
    }
    return part('A', atk, pa) + ' ' + part('V', dv, pd);
  }
  function lookupCard(uid) {
    if (!engine || !engine.state || !uid) return null;
    var loc = engine.findInst(uid);
    if (loc) return { card: loc.inst, owner: loc.player.id };
    var pend = engine.state.pending;
    if (pend && pend.card && pend.card.uid === uid) return { card: pend.card, owner: pend.player };
    var found = null;
    engine.state.players.forEach(function (pl) {
      (pl.hand || []).concat(pl.support || []).concat(pl.grave || []).forEach(function (x) {
        if (x && x.uid === uid) found = { card: x, owner: pl.id };
      });
    });
    return found;
  }
  /** Zoom-Knopf plus Wertezeile für eine Karte im Auswahldialog (HTML-Anhang an die .pick-card). */
  function pickExtras(card, def, hide, uid, owner, viewer, loc) {
    if (!card || !def) return '';
    var name = hide && owner !== viewer ? 'Verdeckte Karte' : def.name;
    var stats = hide && owner !== viewer ? '' : statCaption(card, def);
    var canZoom = !(card.facedown && owner !== viewer);
    var pos = loc && loc.zone === 'front' ? loc.section + (loc.row + 1) : loc && loc.zone === 'support' ? 'Support' : loc && loc.zone === 'equip' ? 'Ausrüstung' : '';
    return (pos ? '<span class="pick-pos">' + escapeHtml(pos) + '</span>' : '') + '<span class="pick-cap"><span class="pick-name">' + escapeHtml(name) + '</span>' + (stats ? '<span class="pick-stats">' + stats + '</span>' : '') + '</span>' +
      (canZoom && uid ? '<span class="pick-zoom" role="button" aria-label="Karte vergrößern" title="Vergrößern (auch Rechtsklick oder lange drücken)" data-zoom-uid="' + escapeHtml(uid) + '">🔍</span>' : '');
  }
  function pickTitleAttr(card, def, hide, owner, viewer) {
    if (!card || !def) return '';
    if (hide && owner !== viewer) return ' title="Verdeckte Karte" aria-label="Verdeckte Karte"';
    var t = def.name;
    try {
      if (def.atk != null && card.uid && engine.findInst(card.uid) && engine.explainStats) {
        var ex = engine.explainStats(card);
        t += ' – ATK ' + ex.atk + (ex.atk !== ex.printedAtk ? ' (gedruckt ' + ex.printedAtk + ')' : '') + ', DEF ' + ex.def + (ex.def !== ex.printedDef ? ' (gedruckt ' + ex.printedDef + ')' : '');
      } else if (def.atk != null) t += ' – ATK ' + def.atk + ', DEF ' + def.def;
    } catch (eT) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', eT); }
    return ' title="' + escapeHtml(t) + '" aria-label="' + escapeHtml(t) + '"';
  }
  function inspectOverDialog() {
    var box = document.getElementById('inspect');
    return !!(box && box.style.display === 'flex' && box.classList.contains('over-dialog'));
  }
  /** Große Kartenansicht über einem offenen Auswahldialog, ohne die Auswahl abzubrechen. */
  function zoomCard(uid) {
    var info = lookupCard(uid);
    if (!info || !info.card) return false;
    var viewerId = activePlayer();
    var hide = !!(info.card.facedown && info.owner !== viewerId);
    if (botReact && botReact.timer) {
      window.clearInterval(botReact.timer);
      botReact.timer = 0;
      var cn = document.getElementById('botseq-react-count');
      if (cn) cn.textContent = 'Countdown angehalten (Ansicht offen).';
    }
    openInspect({ def: engine.defOf(info.card), inst: info.card, facedown: hide, uid: info.card.uid, zone: 'dialog', overDialog: true, buttons: [{ id: 'close', label: 'Zurück zur Auswahl' }] });
    return true;
  }
  /**
   * Zoom für alle Karten eines Auswahldialogs: Lupe, Rechtsklick, lange drücken, Taste V; Auswahl bleibt offen.
   * @param {Element} root Dialog
   * @param {function(Element):string} uidOf liefert die Karten-UID einer .pick-card
   */
  function bindDialogZoom(root, uidOf) {
    root.querySelectorAll('[data-zoom-uid]').forEach(function (z) {
      z.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        zoomCard(z.getAttribute('data-zoom-uid'));
      });
    });
    root.querySelectorAll('.pick-card').forEach(function (btn) {
      var uid = uidOf(btn);
      if (!uid) return;
      var timer = 0;
      btn._dcZoomGuard = function (ev) {
        if (ev.target && ev.target.closest && ev.target.closest('[data-zoom-uid]')) { ev.preventDefault(); ev.stopPropagation(); zoomCard(ev.target.closest('[data-zoom-uid]').getAttribute('data-zoom-uid')); return true; }
        if (btn._dcLong) { btn._dcLong = false; ev.preventDefault(); ev.stopPropagation(); return true; }
        return false;
      };
      btn.addEventListener('contextmenu', function (ev) { ev.preventDefault(); ev.stopPropagation(); zoomCard(uid); });
      btn.addEventListener('pointerdown', function (ev) {
        if (ev.target && ev.target.closest && ev.target.closest('[data-zoom-uid]')) return;
        btn._dcLong = false;
        window.clearTimeout(timer);
        timer = window.setTimeout(function () { btn._dcLong = true; zoomCard(uid); }, 480);
      });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (t) { btn.addEventListener(t, function () { window.clearTimeout(timer); }); });
      btn.addEventListener('keydown', function (ev) { if (ev.key === 'v' || ev.key === 'V') { ev.preventDefault(); zoomCard(uid); } });
    });
  }
  function disarmHand() {
    armedPlay = null;
    document.body.classList.remove('dc-armed');
    clearDropMarks();
    document.querySelectorAll('#hand .card.picked').forEach(function (c) { c.classList.remove('picked'); });
    hideInstantBar();
  }
  function hideInstantBar() {
    var b = document.getElementById('instant-bar');
    if (b) b.style.display = 'none';
  }
  /** Leiste nur sichtbar, solange die Karte ausgewählt ist und noch auf der Hand liegt. */
  function syncInstantBar() {
    var b = document.getElementById('instant-bar');
    if (!b || b.style.display === 'none') return;
    var uid = b.getAttribute('data-uid');
    var ok = !!(engine && armedPlay && armedPlay.uid === uid && engine.player(armedPlay.who).hand.some(function (c) { return c.uid === uid; }));
    if (!ok) hideInstantBar();
  }
  /**
   * Soforteinsatz ausspielen (eigener Zug oder als Reaktion): erst Begründung prüfen, dann PLAY (mit Ziel, wenn eins gewählt wurde).
   * Ohne Ziel öffnet die Engine ihre Zielwahl, die jetzt ebenfalls vergrößerbar ist.
   */
  function playInstantFlow(uid, viewer, targetUid, via) {
    var card = engine.player(viewer).hand.find(function (c) { return c.uid === uid; });
    if (!card) return null;
    var ex = engine.explainPlay ? engine.explainPlay(viewer, uid) : { ok: true };
    if (!ex.ok) { rejectPlay(viewer, uid, ex.reason, { code: ex.code, raw: ex.raw, via: via, target: targetUid }); return ex; }
    var act = { type: 'PLAY', player: viewer, uid: uid };
    if (targetUid) act.target = targetUid;
    var res = dispatch(act);
    var pend = engine.state && engine.state.pending;
    if (res && res.ok && targetUid && pend && pend.player === viewer && /^(instant-target|resist-unit|clear-atk)$/.test(pend.kind)) {
      dispatch({ type: 'CHOOSE_TARGET', player: viewer, target: targetUid });
    }
    return res;
  }
  function showInstantBar(uid, viewer) {
    var me = engine.player(viewer);
    var card = me.hand.find(function (c) { return c.uid === uid; });
    var def = card ? engine.defOf(card) : null;
    if (!def || def.typ !== 'Soforteinsatz') { hideInstantBar(); return; }
    var ex = engine.explainPlay ? engine.explainPlay(viewer, uid) : { ok: true };
    var cost = engine.costOf(def, me, null, card);
    var b = document.getElementById('instant-bar');
    if (!b) { b = document.createElement('div'); b.id = 'instant-bar'; b.setAttribute('role', 'group'); b.setAttribute('aria-label', 'Soforteinsatz'); document.body.appendChild(b); }
    b.setAttribute('data-uid', uid);
    var when = ex.timing === 'reaction' ? 'Reaktion' : 'eigener Zug';
    var state = ex.ok ? (ex.need ? 'Ziel wird danach gewählt' : 'sofort spielbar') : ex.reason;
    b.innerHTML = '<span class="ib-name">' + escapeHtml(def.name) + ' · ' + cost + ' AP · ' + when + '</span>' +
      '<span class="ib-state ' + (ex.ok ? 'ok' : 'no') + '">' + escapeHtml(state) + '</span>' +
      '<button type="button" class="primary" data-ib="play"' + (ex.ok ? '' : ' aria-disabled="true" title="' + escapeHtml(ex.reason || '') + '"') + '>Jetzt spielen</button>' +
      '<button type="button" data-ib="view">Ansehen</button>' +
      '<button type="button" data-ib="cancel">Abbrechen</button>';
    b.style.display = 'flex';
    var hand = document.getElementById('hand');
    if (hand && hand.getBoundingClientRect) {
      var hr = hand.getBoundingClientRect();
      b.style.bottom = Math.max(8, Math.round(window.innerHeight - hr.top + 8)) + 'px';
    }
    b.querySelector('[data-ib="play"]').onclick = function () {
      if (!ex.ok) { rejectPlay(viewer, uid, ex.reason, { code: ex.code, raw: ex.raw, via: 'bar' }); return; }
      disarmHand();
      playInstantFlow(uid, viewer, '', 'bar');
    };
    b.querySelector('[data-ib="view"]').onclick = function () {
      openInspect({ def: def, facedown: false, uid: uid, zone: 'hand', buttons: [{ id: 'close', label: 'Zurück' }] });
    };
    b.querySelector('[data-ib="cancel"]').onclick = function () { disarmHand(); say('Auswahl aufgehoben.'); };
  }

  /**
   * Spielt eine Handkarte auf einen Slot über `dispatch` (nach legaler Markierung).
   * @param {string} uid
   * @param {object} slot
   * @param {number} viewer
   * @param {boolean} [facedown]
   */
  function placeFromHand(uid, slot, viewer, facedown) {
    if (!engine || isTerminal(engine.state) || placing) return;
    placing = true;
    window.setTimeout(function () { placing = false; }, 0);
    var me = engine.player(viewer);
    var card = me.hand.find(function (c) { return c.uid === uid; });
    var hint = document.getElementById('hint');
    if (!card || !slot) {
      if (!slot) rejectPlay(viewer, uid, 'Nicht auf einem Feld losgelassen', { code: 'NO_DROP', via: 'drop' });
      return;
    }
    var def = engine.defOf(card);
    var cost = engine.costOf(def, me, null, card);
    if (me.ap < cost) {
      rejectPlay(viewer, uid, 'Zu wenig AP (' + me.ap + '/' + cost + ') – die Karte bleibt auf der Hand', { code: 'AP', via: 'drop' });
      return;
    }
    var active = engine.state.active === viewer && engine.state.phase === 'main';
    if (def.typ !== 'Soforteinsatz' && !active) {
      rejectPlay(viewer, uid, 'Nur Soforteinsätze sind außerhalb deines Zuges spielbar', { code: 'ONLY_INSTANT', via: 'drop' });
      return;
    }
    var front = slot.closest && slot.closest('#my-front');
    var support = slot.closest && slot.closest('#my-support');
    var enemy = slot.closest && slot.closest('#enemy-front, #enemy-support');
    var open = !slot.getAttribute('data-uid');
    if (def.typ === 'Einheit' && front && open) {
      var nodes = document.querySelectorAll('#my-front .front-line .slot');
      var ix = Array.prototype.indexOf.call(nodes, slot);
      var section = slot.getAttribute('data-section');
      var row = Number(slot.getAttribute('data-row'));
      if (ix >= 0) {
        section = ['L', 'C', 'R'][Math.floor(ix / 3)];
        row = ix % 3;
      }
      if ((section !== 'L' && section !== 'C' && section !== 'R') || !(row >= 0 && row <= 2)) {
        rejectPlay(viewer, uid, 'Einheiten nur auf ein freies Feld der eigenen Front', { code: 'BAD_SLOT', via: 'drop' });
        return;
      }
      dispatch({
        type: 'PLAY',
        player: viewer,
        uid: uid,
        facedown: !!facedown,
        slot: { section: section, row: row }
      });
      stickPlayedUnit(viewer, uid);
      var laid = engine.player(viewer).front[section] && engine.player(viewer).front[section][row] && engine.player(viewer).front[section][row].uid === uid;
      if (!laid) {
        ['L', 'C', 'R'].forEach(function (sec) {
          if (laid) return;
          var line = engine.player(viewer).front[sec] || [];
          line.forEach(function (cell, n) {
            if (cell && cell.uid === uid) { section = sec; row = n; laid = true; }
          });
        });
      }
      if (hint) hint.textContent = laid ? (def.name + ' liegt auf ' + section + (row + 1) + '.') : 'Nicht gelegt. Es wurden keine Punkte abgezogen.';
      say(laid ? (def.name + ' liegt auf ' + section + (row + 1) + '.') : 'Nicht gelegt. Es wurden keine Punkte abgezogen.');
      return;
    }
    if (def.typ === 'Unterstützung' && support && open) {
      dispatch({
        type: 'PLAY',
        player: viewer,
        uid: uid,
        facedown: !!facedown,
        slot: { section: 'support', row: Number(slot.getAttribute('data-row')) }
      });
      return;
    }
    if (def.typ === 'Ausrüstung' && slot.dataset.uid && front) {
      dispatch({ type: 'PLAY', player: viewer, uid: uid });
      if (engine.state.pending && engine.state.pending.kind === 'equip') {
        dispatch({ type: 'CHOOSE_TARGET', player: viewer, target: slot.dataset.uid });
      }
      return;
    }
    if (def.typ === 'Soforteinsatz') {
      var isSec = false;
      try { isSec = !!(engine && engine._isSectionEffect && engine._isSectionEffect(def)); } catch (e1) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', e1); }
      if (isSec) {
        var sec = slot.getAttribute('data-section');
        var side = enemy ? 'enemy' : 'own';
        var exSec = engine.explainPlay ? engine.explainPlay(viewer, uid) : { ok: true };
        if (!exSec.ok) { rejectPlay(viewer, uid, exSec.reason, { code: exSec.code, raw: exSec.raw, via: 'drop' }); return; }
        dispatch({ type: 'PLAY', player: viewer, uid: uid });
        // Sind beide Seiten wählbar (pend.hint), bleibt der Dialog mit Warnhinweis offen.
        if (engine.state.pending && (engine.state.pending.kind === 'instant-section' || engine.state.pending.kind === 'nml-section') && sec && !engine.state.pending.hint) {
          dispatch({ type: 'CHOOSE_TARGET', player: viewer, target: 'sec:' + side + ':' + sec });
        }
        return;
      }
      /* t368: Soforteinsätze gehen auf jedes Feld (eigene Einheit, Gegner, Support) – ohne Ziel öffnet die Engine die Zielwahl. */
      playInstantFlow(uid, viewer, slot.getAttribute('data-uid') || '', 'drop');
      return;
    }
    rejectPlay(viewer, uid, def.typ === 'Einheit' ? 'Einheiten nur auf ein freies Feld der eigenen Front' : def.typ === 'Unterstützung' ? 'Unterstützung nur auf ein freies Support-Feld' : def.typ === 'Ausrüstung' ? 'Ausrüstung nur auf eine eigene Einheit' : 'Dieses Feld nimmt die Karte nicht', { code: 'BAD_SLOT', via: 'drop' });
  }
  function stickPlayedUnit(viewer, uid) {
    var pl = engine.player(viewer);
    if (!pl) return;
    var where = null;
    ['L', 'C', 'R'].forEach(function (sec) {
      (pl.front[sec] || []).forEach(function (cell, n) {
        if (cell && cell.uid === uid) where = { section: sec, row: n, card: cell };
      });
    });
    if (!pl.hand.some(function (c) { return c.uid === uid; })) {
      document.querySelectorAll('#hand .card').forEach(function (el) {
        if (el.getAttribute('data-uid') === uid) el.remove();
      });
    }
    if (!where) return;
    var nodes = document.querySelectorAll('#my-front .front-line .slot');
    var ix = ['L', 'C', 'R'].indexOf(where.section) * 3 + where.row;
    if (nodes[ix]) nodes[ix].outerHTML = unitHtml(where.card, true, where.section, where.row);
    var host = document.getElementById('my-front');
    if (host) host._dcHtml = '';
  }
  window.dcAcceptDrop = function (slot, uid) {
    placeFromHand(uid, slot, window.dcViewer, false);
  };
  window.dcCardZone = function (uid) {
    if (!engine || window.dcViewer == null || !uid) return '';
    var me = engine.player(window.dcViewer);
    if (!me) return '';
    var card = me.hand.find(function (c) { return c.uid === uid; });
    if (!card) return '';
    var def = engine.defOf(card);
    if (!def) return '';
    if (def.typ === 'Einheit') return 'front';
    if (def.typ === 'Unterstützung') return 'support';
    if (def.typ === 'Ausrüstung') return 'equip';
    return '';
  };
  window.dcDragNote = function (uid) {
    if (!engine || window.dcViewer == null || !uid) return '';
    var me = engine.player(window.dcViewer);
    if (!me) return '';
    var card = me.hand.find(function (c) { return c.uid === uid; });
    if (!card) return '';
    var def = engine.defOf(card);
    var cost = engine.costOf(def, me, null, card);
    return def.name + ' kostet ' + cost + ' AP, vorhanden ' + me.ap + (me.ap < cost ? ' — nicht genug' : '');
  };
  function legalSelector(def) {
    if (!def) return '';
    if (def.typ === 'Einheit') return '#my-front .slot.empty';
    if (def.typ === 'Unterstützung') return '#my-support .slot.empty';
    if (def.typ === 'Ausrüstung') return '#my-front .slot.filled';
    if (def.typ === 'Soforteinsatz') {
      try {
        if (engine && engine._isSectionEffect && engine._isSectionEffect(def)) {
          var side = engine._sectionTargetSide(def);
          if (side === 'enemy') return '#enemy-front .slot';
          if (side === 'any') return '#my-front .slot, #enemy-front .slot';
          return '#my-front .slot';
        }
      } catch (eSec) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', eSec); }
      return '#enemy-front .slot.filled, #enemy-support .slot.filled, #my-front .slot.filled';
    }
    return '';
  }
  function clearDropMarks() {
    document.querySelectorAll('.slot.legal, .slot.drop-ok').forEach(function (s) {
      s.classList.remove('legal', 'drop-ok');
    });
  }
  function showDeploySlots() {
    clearDropMarks();
    document.body.classList.add('dc-armed');
    document.querySelectorAll('#my-front .slot.empty').forEach(function (s) { s.classList.add('legal'); });
    var hint = document.getElementById('hint');
    if (hint) hint.textContent = 'Feld antippen. Die Karte verlässt die Hand erst dann.';
  }
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    var tile = ev.target;
    if (!tile || !tile.matches || !tile.matches('.slot[role="button"], .doctrine-card[role="button"]')) return;
    if (!engine || isTerminal(engine.state)) return;
    ev.preventDefault(); tile.click();
  });
  document.addEventListener('click', function (ev) {
    var tile = ev.target && ev.target.closest && ev.target.closest('[data-equipment]');
    if (!tile || !engine || isTerminal(engine.state)) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    var found = null;
    engine.state.players.forEach(function (p) {
      engine.frontList(p).forEach(function (loc) {
        (loc.inst.attachments || []).forEach(function (eq) { if (eq.uid === tile.dataset.equipment) found = eq; });
      });
    });
    if (found) openInspect({ def: engine.defOf(found), inst: found, uid: found.uid, zone: 'equipment', buttons: [{ id: 'close', label: 'Zurück' }] });
  }, true);
  if (!window.dcSlotClick) {
    window.dcSlotClick = true;
    document.addEventListener('click', function (ev) {
      if (suppressHandClick || window.dcSuppressClick) return;
      if (!engine || !engine.state) return;
      var t = ev.target;
      if (!t || !t.closest) return;
      var slot = t.closest('.slot');
      if (!slot) return;
      var pend = engine.state.pending;
      if (pend && (pend.kind === 'deploy' || pend.kind === 'move-dest') && slot.classList.contains('empty') && slot.closest('#my-front')) {
        ev.preventDefault();
        ev.stopPropagation();
        dispatch({
          type: 'CHOOSE_SLOT',
          player: pend.player,
          slot: { section: slot.getAttribute('data-section'), row: Number(slot.getAttribute('data-row')) }
        });
        return;
      }
      if (!armedPlay || !slot.classList.contains('legal')) return;
      ev.preventDefault();
      ev.stopPropagation();
      var a = armedPlay;
      armedPlay = null;
      document.body.classList.remove('dc-armed');
      clearDropMarks();
      document.querySelectorAll('#hand .card.picked').forEach(function (c) { c.classList.remove('picked'); });
      placeFromHand(a.uid, slot, a.who, a.facedown);
    }, true);
  }
  function markLegalSlots(def) {
    var sel = legalSelector(def);
    if (!sel) return;
    document.querySelectorAll(sel).forEach(function (s) { s.classList.add('legal'); });
  }
  function bindBoardDrops(viewer) {
    document.querySelectorAll('#my-front .slot, #my-support .slot, #enemy-front .slot.filled, #enemy-support .slot.filled').forEach(function (slot) {
      slot.ondragover = function (ev) {
        ev.preventDefault();
        if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'move';
        slot.classList.add('drop-ok');
      };
      slot.ondragleave = function () { slot.classList.remove('drop-ok'); };
      slot.ondrop = function (ev) {
        ev.preventDefault();
        slot.classList.remove('drop-ok');
        var raw = ev.dataTransfer ? ev.dataTransfer.getData('text/plain') : '';
        var data;
        try { data = JSON.parse(raw); } catch (e) { return; }
        if (!data || data.from !== 'hand' || !data.uid) return;
        clearDropMarks();
        document.body.classList.remove('dc-dragging');
        placeFromHand(data.uid, slot, viewer, !!data.facedown);
      };
    });
    
    document.querySelectorAll('#my-front .slot, #enemy-front .slot').forEach(function (slot) {
      var prevClick = slot.onclick;
      slot.addEventListener('click', function (ev) {
        var pend = engine.state.pending;
        if (!pend || (pend.kind !== 'instant-section' && pend.kind !== 'nml-section') || pend.player !== viewer) return;
        var sec = slot.getAttribute('data-section');
        if (!sec) return;
        var side = slot.closest('#enemy-front') ? 'enemy' : 'own';
        var tid = 'sec:' + side + ':' + sec;
        var ok = (pend.choices || []).some(function (c) { return c && c.target === tid; });
        if (!ok) return;
        ev.preventDefault();
        ev.stopPropagation();
        dispatch({ type: 'CHOOSE_TARGET', player: viewer, target: tid });
      }, true);
    });
document.querySelectorAll('#my-front .slot.empty, #my-support .slot.empty').forEach(function (slot) {
      slot.onclick = function () {
        if (armedPlay) {
          var a = armedPlay;
          armedPlay = null;
          clearDropMarks();
          placeFromHand(a.uid, slot, a.who, a.facedown);
          return;
        }
        var pend = engine.state.pending;
        if (pend && (pend.kind === 'deploy' || pend.kind === 'move-dest') && pend.player === viewer && slot.closest('#my-front')) {
          dispatch({ type: 'CHOOSE_SLOT', player: viewer, slot: { section: slot.getAttribute('data-section'), row: Number(slot.getAttribute('data-row')) } });
        }
      };
    });
    document.querySelectorAll('#my-front .slot.filled').forEach(function (el) {
      el.draggable = true;
      el.ondragstart = function (ev) {
        ev.dataTransfer.setData('text/plain', JSON.stringify({ from: 'front', uid: el.dataset.uid }));
      };
    });
    document.querySelectorAll('#enemy-front .slot.filled').forEach(function (slot) {
      var prev = slot.ondrop;
      slot.ondragover = function (ev) { ev.preventDefault(); if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'move'; slot.classList.add('drop-ok'); };
      slot.ondrop = function (ev) {
        ev.preventDefault();
        slot.classList.remove('drop-ok');
        var data;
        try { data = JSON.parse(ev.dataTransfer.getData('text/plain')); } catch (e) { return; }
        if (data.from === 'front' && data.uid) {
          dispatch({ type: 'ATTACK', player: viewer, uid: data.uid });
          if (engine.state.pending && engine.state.pending.kind === 'attack-target') {
            dispatch({ type: 'CHOOSE_TARGET', player: viewer, target: slot.dataset.uid });
          }
          return;
        }
        if (data.from === 'hand' && data.uid) {
          clearDropMarks();
          document.body.classList.remove('dc-dragging');
          placeFromHand(data.uid, slot, viewer, !!data.facedown);
          return;
        }
        if (prev) prev(ev);
      };
    });
  }
  var armedPlay = null;
  var suppressHandClick = false;
  function showDragGhost(el, x, y) {
    var ghost = document.getElementById('dc-ghost');
    if (!ghost) {
      ghost = document.createElement('div');
      ghost.id = 'dc-ghost';
      document.body.appendChild(ghost);
    }
    var img = el.querySelector('img');
    ghost.innerHTML = img ? '<img alt="" src="' + img.src + '">' : '';
    ghost.style.display = 'block';
    ghost.style.left = (x + 12) + 'px';
    ghost.style.top = (y + 12) + 'px';
  }
  function moveDragGhost(x, y) {
    var ghost = document.getElementById('dc-ghost');
    if (!ghost) return;
    ghost.style.left = (x + 12) + 'px';
    ghost.style.top = (y + 12) + 'px';
  }
  function hideDragGhost() {
    var ghost = document.getElementById('dc-ghost');
    if (ghost) ghost.style.display = 'none';
  }
  function slotFromPoint3D(x, y) {
    if (!document.body.classList.contains('dc-3d') || !window.DCTable3D || !DCTable3D.slotAt) return undefined;
    try { return DCTable3D.slotAt(x, y) || null; } catch (e) { return null; }
  }
  function slotFromPoint(x, y) {
    var hit3d = slotFromPoint3D(x, y);
    if (hit3d !== undefined) return hit3d;
    var stack = document.elementsFromPoint ? document.elementsFromPoint(x, y) : [];
    var i, n, s;
    for (i = 0; i < stack.length; i++) {
      n = stack[i];
      if (!n || !n.closest) continue;
      if (n.id === 'dc-ghost' || n.closest('#dc-ghost') || n.closest('#hand') || n.closest('.hand-dock')) continue;
      s = n.closest('.slot');
      if (s && s.classList.contains('legal')) return s;
    }
    var slots = document.querySelectorAll('.slot.legal');
    for (i = 0; i < slots.length; i++) {
      var r = slots[i].getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return slots[i];
    }
    return null;
  }
  function zoneSlotAt(rootSel, x, y) {
    var hit3d = slotFromPoint3D(x, y);
    if (hit3d !== undefined) {
      if (!hit3d) return null;
      var host3d = document.querySelector(rootSel);
      return (host3d && host3d.contains(hit3d)) ? hit3d : null;
    }
    var host = document.querySelector(rootSel);
    if (!host) return null;
    var slots = host.querySelectorAll('.slot');
    var best = null;
    var bestD = 1e9;
    var i;
    for (i = 0; i < slots.length; i++) {
      if (slots[i].getAttribute('data-uid')) continue;
      var r = slots[i].getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      var cx = (r.left + r.right) / 2;
      var cy = (r.top + r.bottom) / 2;
      if (x >= r.left - 16 && x <= r.right + 16 && y >= r.top - 36 && y <= r.bottom + 36) return slots[i];
      var d = Math.abs(x - cx) + Math.abs(y - cy);
      if (d < bestD) { bestD = d; best = slots[i]; }
    }
    var line = host.querySelector('.front-line') || host;
    var box = line.getBoundingClientRect();
    if (best && x >= box.left - 8 && x <= box.right + 8 && y >= box.top - 28 && y <= box.bottom + 28 && bestD < 160) return best;
    return null;
  }
  function startHandDrag(ev, el, card, who) {
    if (ev.button != null && ev.button !== 0) return;
    var startX = ev.clientX;
    var startY = ev.clientY;
    var moved = false;
    var hover = null;
    var lastX = startX;
    var lastY = startY;
    try { el.setPointerCapture(ev.pointerId); } catch (err) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', err); }
    function move(e) {
      lastX = e.clientX;
      lastY = e.clientY;
      if (!moved && Math.abs(e.clientX - startX) + Math.abs(e.clientY - startY) < 6) return;
      if (!moved) {
        moved = true;
        armedPlay = null;
        document.body.classList.add('dc-dragging');
        clearDropMarks();
        markLegalSlots(engine.defOf(card));
        showDragGhost(el, e.clientX, e.clientY);
      }
      if (e.cancelable) e.preventDefault();
      moveDragGhost(e.clientX, e.clientY);
      var over = slotFromPoint(e.clientX, e.clientY);
      var defNow = engine.defOf(card);
      if ((!over || !(over.closest && over.closest('#my-front'))) && defNow && defNow.typ === 'Einheit') over = zoneSlotAt('#my-front', e.clientX, e.clientY);
      if (!over && defNow && defNow.typ === 'Unterstützung') over = zoneSlotAt('#my-support', e.clientX, e.clientY);
      hover = over || hover;
      document.querySelectorAll('.slot.drop-ok').forEach(function (s) { s.classList.remove('drop-ok'); });
      if (over) over.classList.add('drop-ok');
    }
    function up(e) {
      window.removeEventListener('pointermove', move, true);
      window.removeEventListener('pointerup', up, true);
      window.removeEventListener('pointercancel', up, true);
      try { el.releasePointerCapture(e.pointerId); } catch (err2) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', err2); }
      hideDragGhost();
      if (!moved) {
        document.body.classList.remove('dc-dragging');
        return;
      }
      suppressHandClick = true;
      window.setTimeout(function () { suppressHandClick = false; }, 400);
      var x = e.clientX || lastX;
      var y = e.clientY || lastY;
      var def = engine.defOf(card);
      var slot = null;
      if (def && def.typ === 'Einheit') slot = zoneSlotAt('#my-front', x, y);
      if (!slot) slot = slotFromPoint(x, y);
      if (!slot && def && def.typ === 'Unterstützung') slot = zoneSlotAt('#my-support', x, y);
      if (!slot && hover && def && def.typ === 'Einheit' && hover.closest && hover.closest('#my-front')) slot = hover;
      if (!slot && hover && def && def.typ === 'Unterstützung' && hover.closest && hover.closest('#my-support')) slot = hover;
      document.body.classList.remove('dc-dragging');
      clearDropMarks();
      if (slot) placeFromHand(card.uid, slot, who, false);
      else {
        var hint = document.getElementById('hint');
        if (hint) hint.textContent = 'Nicht auf der eigenen Front oder im Support losgelassen.';
      }
    }
    window.addEventListener('pointermove', move, true);
    window.addEventListener('pointerup', up, true);
    window.addEventListener('pointercancel', up, true);
  }
  function armHandCard(uid, who, facedown) {
    if (!engine || isTerminal(engine.state)) return;
    var mep = engine.player(who);
    var card = mep.hand.find(function (c) { return c.uid === uid; });
    if (!card) return;
    var def = engine.defOf(card);
    var exArm = engine.explainPlay ? engine.explainPlay(who, uid) : { ok: true };
    if (!exArm.ok && def.typ !== 'Soforteinsatz') { // t368: gleich sagen, warum es jetzt nicht geht
      disarmHand();
      rejectPlay(who, uid, exArm.reason, { code: exArm.code, raw: exArm.raw, via: 'arm' });
      return;
    }
    armedPlay = { uid: uid, who: who, facedown: !!facedown };
    document.body.classList.add('dc-armed');
    clearDropMarks();
    markLegalSlots(def);
    var hint = document.getElementById('hint');
    if (hint) hint.textContent = def.typ === 'Soforteinsatz' ? 'Soforteinsatz: unten „Jetzt spielen“ oder Ziel/Feld antippen.' : 'Ausgewählt. Leuchtendes Feld antippen. Nochmal auf die Karte: abbrechen.';
    if (def.typ === 'Soforteinsatz') showInstantBar(uid, who); else hideInstantBar();
    document.querySelectorAll('.slot.legal').forEach(function (slot) {
      slot.onclick = function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        var a = armedPlay;
        armedPlay = null;
        clearDropMarks();
        if (a) placeFromHand(a.uid, slot, a.who, a.facedown);
      };
    });
  }
  if (!window.dcHandDrop) {
    window.dcHandDrop = true;
    document.addEventListener('dragover', function (ev) {
      if (document.body.classList.contains('dc-dragging')) ev.preventDefault();
    });
    document.addEventListener('drop', function (ev) {
      if (!document.body.classList.contains('dc-dragging')) return;
      var raw = '';
      try { raw = ev.dataTransfer.getData('text/plain') || ''; } catch (e) { return; }
      var data;
      try { data = JSON.parse(raw); } catch (e2) { return; }
      if (!data || data.from !== 'hand' || !data.uid) return;
      ev.preventDefault();
      var slot = ev.target && ev.target.closest ? ev.target.closest('.slot') : null;
      if (!slot || !slot.classList.contains('legal')) {
        var stack = document.elementsFromPoint ? document.elementsFromPoint(ev.clientX, ev.clientY) : [];
        slot = null;
        for (var i = 0; i < stack.length; i++) {
          var n = stack[i];
          if (!n || !n.closest || n.closest('#hand') || n.closest('.hand-dock')) continue;
          var s = n.closest('.slot');
          if (s && s.classList.contains('legal')) { slot = s; break; }
        }
      }
      document.body.classList.remove('dc-dragging');
      if (slot) placeFromHand(data.uid, slot, data.viewer, !!data.facedown);
      else {
        var hint = document.getElementById('hint');
        if (hint) hint.textContent = 'Nicht auf einem leuchtenden Feld losgelassen.';
      }
      clearDropMarks();
    });
  }

  function applyHtml(el, html) {
    if (!el) return false;
    if (el._dcHtml === html) return false;
    el._dcHtml = html;
    el.innerHTML = html;
    return true;
  }
  /**
   * t279: Name der laufenden Partie für die Mitte der Kopfleiste (Modus, ggf. Trophäen-Modus).
   * @returns {string}
   */
  function hudScenarioName() {
    var name = mode === 'tutorial' ? 'Grundausbildung'
      : mode === 'bot' ? 'Gefecht gegen KI'
      : mode === 'hotseat' ? 'Hotseat-Gefecht'
      : 'LAN-Gefecht';
    try { if (engine && engine._trophyActive && engine._trophyActive()) name += ' · Trophäen-Modus'; } catch (e) { /* Regelmodul fehlt */ }
    return name;
  }
  /**
   * t279: kompakte Spielerplakette der Kopfleiste (Name, AP-Punkte, SP-Fortschritt, Hand/Deck).
   * Der Text enthält weiter „N AP“, „SP a/b“ und „Hand n“ (Tests, Tutorial-Spotlight auf #ap0/#ap1).
   * @param {HTMLElement|null} el Plakette (#ap0 / #ap1)
   * @param {object} p Spielerzustand
   * @param {string} note Zusatz zum AP-Wert (Startspieler-Hinweis) oder ''
   * @param {number} vpNeed Siegpunkte zum Sieg
   * @param {number} apTurn AP pro Zug (Anzahl der Punkte)
   * @param {boolean} isViewer Plakette des Betrachters
   * @param {boolean} isActive Spieler ist am Zug
   */
  function hudPlate(el, p, note, vpNeed, apTurn, isViewer, isActive) {
    if (!el || !p) return;
    var ap = Number(p.ap) || 0, vp = Number(p.vp) || 0, need = Math.max(1, Number(vpNeed) || 5);
    var pipN = Math.min(8, Math.max(apTurn || 5, ap));
    var pips = '';
    for (var i = 0; i < pipN; i++) pips += '<i class="pp-pip' + (i < ap ? ' on' : '') + '"></i>';
    var pct = Math.max(0, Math.min(100, Math.round(vp / need * 100)));
    // t374: Befehlspult (eigene Seite) bzw. Stabsplakette (Gegner): große AP-Zahl, Befehlsmarken als Münzen.
    var html = '<span class="pp-row pp-top"><span class="pp-name">' + escapeHtml(p.name) + '</span>' +
      (isActive && !isViewer ? '<span class="pp-turn">am Zug</span>' : '') + '</span>' +
      '<span class="pp-ap" title="Aktionspunkte: ' + ap + escapeHtml(note) + '">' +
      (isActive && isViewer ? '<span class="pp-turn">am Zug</span>' : '') +
      '<span class="pp-lbl" aria-hidden="true">Befehls&shy;marken</span>' +
      '<span class="pp-apval"><b class="pp-apn">' + ap + '</b><span class="pp-apu"> AP</span>' + (note ? '<span class="pp-apnote">' + escapeHtml(note) + '</span>' : '') + '</span>' +
      '<span class="pp-pips" aria-hidden="true">' + pips + '</span></span>' +
      '<span class="pp-sp" title="Siegpunkte: ' + vp + ' von ' + need + '"><span class="pp-bar" aria-hidden="true"><i style="width:' + pct + '%"></i></span><b>SP ' + vp + '/' + need + '</b></span>' +
      '<span class="pp-cnt">Hand ' + p.hand.length + ' · Deck ' + p.deck.length + '</span>';
    if (el.innerHTML !== html) el.innerHTML = html;
    el.classList.toggle('you', !!isViewer);
    el.classList.toggle('active', !!isActive);
    el.classList.toggle('ap-empty', ap === 0);
    el.classList.add('pplate');
  }
  /**
   * t374/t377: Plaketten in die Kopfleiste verlegen – eigene links neben die Siegpunkt-Frontskala (#cmd-me),
   * Gegner rechts daneben (#cmd-foe). Ohne Plätze bleiben sie in der Kopfleiste.
   * @param {number} viewer Sitz des Betrachters
   */
  function placeHudPlates(viewer) {
    var mine = document.getElementById('ap' + viewer), theirs = document.getElementById('ap' + (viewer === 0 ? 1 : 0));
    var cm = document.getElementById('cmd-me'), cf = document.getElementById('cmd-foe');
    if (cm && mine && mine.parentNode !== cm) cm.appendChild(mine);
    if (cf && theirs && theirs.parentNode !== cf) cf.appendChild(theirs);
  }
  /**
   * t374: Siegpunkt-Frontskala in der Kopfleiste: eigene Orden links, Ziel in der Mitte, Gegner rechts.
   * @param {object} me Betrachter
   * @param {object} foe Gegner
   * @param {number} vpNeed Siegpunkte zum Sieg
   */
  function hudSpFront(me, foe, vpNeed) {
    var el = document.getElementById('sp-front');
    if (!el || !me || !foe) return;
    var need = Math.max(1, Number(vpNeed) || 10), slots = Math.min(need, 10);
    function side(p, cls) {
      var v = Number(p.vp) || 0, m = '';
      for (var i = 0; i < slots; i++) m += '<i class="spf-m' + (i < v ? ' on' : '') + '"></i>';
      var lead = v >= need - 1 ? ' near' : '';
      return '<span class="spf-side ' + cls + lead + '"><span class="spf-name">' + escapeHtml(p.name) + '</span>' +
        '<span class="spf-medals" aria-hidden="true">' + m + '</span><b class="spf-val">' + v + '</b></span>';
    }
    el.classList.toggle('sp-two-row', slots > 5);
    var html = side(me, 'me') + '<span class="spf-goal" title="Siegpunkte zum Sieg"><small>Ziel</small><b>' + need + '</b><small>SP</small></span>' + side(foe, 'foe');
    if (el.innerHTML !== html) el.innerHTML = html;
    var t = 'Siegpunkte: ' + me.name + ' ' + (Number(me.vp) || 0) + ', ' + foe.name + ' ' + (Number(foe.vp) || 0) + ' – Sieg bei ' + need;
    if (el.title !== t) el.title = t;
    el.setAttribute('aria-label', t);
  }
  /**
   * Zeigt den Mulligan-Knopf nur, wenn der lokale Spieler ihn jetzt nehmen darf (nicht im Tutorial, nicht für den Bot).
   * @param {number} viewer Sitz des lokalen Spielers
   */
  function syncMulliganButton(viewer) {
    var b = document.getElementById('btn-mulligan');
    if (!b) return;
    var ok = mode !== 'tutorial' && !!engine && typeof engine.canMulligan === 'function' && engine.canMulligan(viewer) &&
      !(mode === 'bot' && viewer !== you);
    b.hidden = !ok;
  }
  /* Gesamten Tisch aus dem Engine-Stand neu aufbauen. */
    /* t350: Auf dem Handy scrollt der Tisch senkrecht; zu Beginn jedes Zuges zur eigenen Seite (Front, Support, Hand) springen. */
    var phoneFocusKey = '';
    function phoneFocusTable(st) {
      try {
        if (!window.matchMedia || !window.matchMedia('(max-width: 820px), (max-width: 940px) and (max-height: 500px)').matches) return;
        var key = st.turn + ':' + st.active;
        if (key === phoneFocusKey) return;
        phoneFocusKey = key;
        window.requestAnimationFrame(function () {
          var tm = document.querySelector('#app .table-main');
          if (tm && tm.scrollHeight > tm.clientHeight) tm.scrollTop = tm.scrollHeight;
        });
      } catch (eP) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', eP); }
    }
    function render() { // Tisch neu zeichnen
    bindInspectGestures();
    if (!engine || !engine.state || !engine.state.players) return;
    // v0.742: LAN-Gast startet ohne startGame – Verfolgung beim ersten Zeichnen beginnen
    try {
      if (window.DCAwards && /^(lan|host|join)$/.test(mode) && !isTerminal(engine.state)) {
        var trk = DCAwards._track();
        if (!trk || trk.engine !== engine || trk.recorded) DCAwards.beginMatch(engine, { mode: mode, you: you });
      }
    } catch (eAwR) { /* optional */ }
    if (!armedPlay && (!engine.state.pending || engine.state.pending.kind !== 'deploy')) document.body.classList.remove('dc-armed');
    var st = engine.state;
    var p0 = st.players[0], p1 = st.players[1];
    var viewer = mode === 'hotseat' ? st.active : you;
    window.dcViewer = viewer;
    var me = st.players[viewer];
    var foe = st.players[viewer === 0 ? 1 : 0];
    $('#turnmeta').textContent = 'Zug ' + st.turn + ' · am Zug: ' + st.players[st.active].name + (st.winner != null ? ' · ENDE: ' + st.endReason : '');
    phoneFocusTable(st);
    syncBombTimer();
    syncMulliganButton(viewer);
    // Startspieler Zug 1: Badge „(Start: N)“ nur, wenn ein AP-Abzug aktiv ist (seit t257 Standard 0 → kein Badge)
    var startAp = st.starterFirstTurnAp;
    var startNote = (startAp != null && startAp < Number((engine.rules && engine.rules.ap_per_turn) || 5)) ? ' (Start: ' + startAp + ')' : '';
    var apNote0 = (st.turn === 1 && st.startCoin && st.startCoin.winner === 0 && st.active === 0) ? startNote : '';
    var apNote1 = (st.turn === 1 && st.startCoin && st.startCoin.winner === 1 && st.active === 1) ? startNote : '';
    var vpNeed = (engine._trophyVpToWin && engine._trophyActive && engine._trophyActive())
      ? engine._trophyVpToWin()
      : (Number((engine.rules && engine.rules.vp_to_win) || 10));
    var apTurn = Number((engine.rules && engine.rules.ap_per_turn) || 5);
    hudPlate($('#ap0'), p0, apNote0, vpNeed, apTurn, viewer === 0, st.active === 0);
    hudPlate($('#ap1'), p1, apNote1, vpNeed, apTurn, viewer === 1, st.active === 1);
    placeHudPlates(viewer);
    hudSpFront(me, foe, vpNeed);
    var scn = document.getElementById('hud-scn');
    if (scn) scn.textContent = hudScenarioName();
    // Handkarten
    /**
     * Zonen-Beschriftung setzen (t279): Besitzer und Zone getrennt, damit der flache Tisch
     * nur die Zone in der linken Randleiste zeigt und die 2.5D-Ansicht weiter „Name — Zone“.
     * @param {string} id Element-ID der Beschriftung
     * @param {string} who Spielername
     * @param {string} zone Zonenname
     * @param {string} [short] Kurzform für schmale Randleisten (z. B. „NML“)
     */
    function setLabel(id, who, zone, short) {
      var el = document.getElementById(id);
      if (!el) return;
      var html = '<span class="rl-who">' + escapeHtml(who) + ' — </span><span class="rl-zone">' + escapeHtml(zone) + '</span>' +
        (short ? '<span class="rl-short">' + escapeHtml(short) + '</span>' : '');
      if (el.innerHTML !== html) el.innerHTML = html;
      el.title = who + ' — ' + zone;
    }
    setLabel('enemy-support-label', foe.name, 'Support'); // Unterstützungszone
    setLabel('enemy-front-label', foe.name, 'Front');
    setLabel('my-front-label', me.name, 'Front');
    setLabel('my-support-label', me.name, 'Support'); // Unterstützungszone
    try { window.dcFxPulses = window.DCTableFx ? DCTableFx.pulses(engine) : {}; } catch (eFx) { window.dcFxPulses = {}; }
    var dirty = applyHtml($('#enemy-front'), renderFront(foe, false));
    function supportHtml(list, mine) { // Unterstützungszone
      var filled = 0;
      for (var i = 0; i < list.length; i++) if (list[i]) filled++;
      var show = Math.max(9, Math.ceil(Math.max(filled, 1) / 9) * 9);
      if (filled === 0) show = 9;
      var html = '';
      for (var j = 0; j < show && j < list.length; j++) {
        var s = list[j];
        if (!s) { html += '<div class="slot empty" data-drop="support" data-row="' + j + '"></div>'; continue; }
        var d = engine.defOf(s);
        var hide = !!(s.facedown && !mine);
        var cap = hide ? '' : ((d.ap != null ? d.ap + ' AP' : ''));
        html += '<div class="slot filled" data-drop="support" data-row="' + j + '" data-uid="' + s.uid + '">' + tableArt(d, hide) + slotFace(d, hide) +
          '<div class="unit-name">' + escapeHtml(hide ? 'Verdeckte Unterstützung' : d.name) + '</div>' +
          (s.facedown && mine ? '<div class="unit-hint">verdeckt — Gegner sieht die Rückseite</div>' : '') +
          (cap ? '<div class="unit-stats">' + cap + '</div>' : '') + '</div>';
        // Bild-HTML der Karte
      }
      return html;
    }
    dirty = applyHtml($('#enemy-support'), supportHtml(foe.support, false)) || dirty;
    dirty = applyHtml($('#my-support'), supportHtml(me.support, true)) || dirty;
    dirty = applyHtml($('#my-front'), renderFront(me, true)) || dirty;
    function nmlHtml(p) {
      var order = [['L',0],['L',1],['L',2],['C',0],['C',1],['C',2],['R',0],['R',1],['R',2]];
      return order.map(function (pr) {
        return nmlSlotHtml(p.nml && p.nml[pr[0]] ? p.nml[pr[0]][pr[1]] : null, me.id, p.id, pr[0], pr[1]);
      }).join('');
    }
    var en = document.getElementById('enemy-nml');
    var mn = document.getElementById('my-nml');
    if (en) { en.classList.add('nml-row'); dirty = applyHtml(en, nmlHtml(foe)) || dirty; }
    if (mn) { mn.classList.add('nml-row', 'mine'); dirty = applyHtml(mn, nmlHtml(me)) || dirty; }
    setLabel('enemy-nml-label', foe.name, 'Niemandsland', 'NML');
    setLabel('my-nml-label', me.name, 'Niemandsland', 'NML');
    function doctrineRow(list, pid) {
      return (list || []).map(function (d) {
        var def = engine.defOf(d);
        var badge = '';
        if (engine._trophyActive && engine._trophyActive()) {
          var prog = engine.trophyProgressFor && engine.trophyProgressFor(pid, def.id);
          if (prog) {
            var cls = prog.done ? ' dok-vp-done' : '';
            badge = '<div class="dok-vp' + cls + '" title="' + escapeHtml(prog.label || '') + '">SP ' + prog.cur + '/' + prog.need + (prog.done ? ' ✓' : '') + '</div>';
          }
        }
        return '<div class="doctrine-card" data-id="' + def.id + '">' + tableArt(def, false) + '<div class="dn">' + escapeHtml(def.name) + '</div>' + badge + '</div>';
      }).join('');
    }
    var ed = document.getElementById('enemy-doctrine');
    var md = document.getElementById('my-doctrine');
    if (ed) ed.innerHTML = doctrineRow(foe.doctrines, foe.id);
    if (md) md.innerHTML = doctrineRow(me.doctrines, me.id);
    var pe = document.getElementById('plate-enemy');
    var pm = document.getElementById('plate-me');
    function plateHtml(p) {
      var faceId = (p && p.face) || String(p && p.portrait || '').slice(0, 3);
      var special = p && p.facing === 'right' && window.DCPortrait && DCPortrait.rightUrl(faceId, p.rank);
      var src = special || (p && p.portrait ? dcPortraitSrc(p.portrait, p.rank) : '');
      // t349: data-dcp-key – das Komposit (Narben/Mütze) wird nachgetragen, sobald es fertig ist.
      var dkey = !special && src && window.DCPortrait && DCPortrait.key ? DCPortrait.key(p.portrait, p.rank) : '';
      var face = src ? '<img class="plate-face' + (p.facing === 'right' && !special ? ' face-right' : '') + '" src="' + src + '"' + (dkey ? ' data-dcp-key="' + dkey + '"' : '') + ' alt="">' : '';
      var call = p && p.callsign ? '<span class="plate-call">»' + escapeHtml(p.callsign) + '«</span>' : '';
      return face + '<span class="plate-name">' + escapeHtml(p.name) + '</span>' + call;
    }
    if (pe) pe.innerHTML = plateHtml(foe);
    if (pm) pm.innerHTML = plateHtml(me);
    dirty = applyHtml($('#hand'), me.hand.map(function (c) { // Handkarten
      var d = engine.defOf(c);
      var cost = engine.costOf(d, me);
      var una = (me.ap < cost) ? ' unaffordable' : '';
      // t283: Handkarten per Tastatur erreichbar (Fokus vergrößert sie in der 2,5D-Ansicht wie Hover).
      return '<div class="card ' + cardClass(d.typ) + una + '" data-uid="' + c.uid + '" tabindex="0" role="button" aria-label="' + escapeHtml(d.name + ', ' + cost + ' AP') + '"' + (me.ap < cost ? ' title="Nicht genug AP (' + me.ap + '/' + cost + ')"' : '') + '>' +
        artTag(d, false) + // Bild-HTML der Karte
        '<div class="body"><div class="unit-name">' + escapeHtml(d.name) + '</div>' + // HTML-Sonderzeichen escapen
        '<div class="unit-stats">' + cost + ' AP' + (d.atk != null ? ' · A' + d.atk + '/V' + d.def : '') + '</div></div></div>';

    }).join('')) || dirty;
    updatePiles();
    syncInstantBar();
    rememberRects();
    if (isTerminal(st)) { showMatchEnd(st); return; }
    document.querySelectorAll('#my-front .slot.filled, #enemy-front .slot.filled, #my-support .slot.filled, #enemy-support .slot.filled, .doctrine-card').forEach(function (tile) {
      tile.tabIndex = 0; tile.setAttribute('role', 'button');
    });
    if (window.DCCamera) { try { DCCamera.afterRender(engine); } catch (eCam) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', eCam); } } // auch ohne DOM-Änderung (Optionen/Baseline)
    fxCall('syncStatuses', engine, you);
    if (!dirty) { guardPendingUi(); return; }
    $('#hand').querySelectorAll('.card').forEach(function (el) { // Handkarten
      bindHover(el, function () {
        var card = me.hand.find(function (c) { return c.uid === el.dataset.uid; }); // Handkarten
        return card ? { def: engine.defOf(card), facedown: false, inst: null } : null; // verdeckte Lage
      });
      el.onkeydown = function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); el.click(); }
      };
      el.onclick = function (ev) {
        if (suppressHandClick || window.dcSuppressClick) {
          ev.preventDefault();
          ev.stopPropagation();
          return;
        }
        ev.stopPropagation();
        var card = me.hand.find(function (c) { return c.uid === el.dataset.uid; });
        if (!card) return;
        if (armedPlay && armedPlay.uid === card.uid && !armedPlay.facedown) {
          armedPlay = null;
          document.body.classList.remove('dc-armed');
          clearDropMarks();
          document.querySelectorAll('#hand .card.picked').forEach(function (c) { c.classList.remove('picked'); });
          hideInstantBar();
          var hint = document.getElementById('hint');
          if (hint) hint.textContent = 'Auswahl aufgehoben.';
          return;
        }
        document.querySelectorAll('#hand .card.picked').forEach(function (c) { c.classList.remove('picked'); });
        el.classList.add('picked');
        try {
          { // optional audio is isolated by audioCall
            audioCall('playForCard', 'select', engine.defOf(card));
          }
        } catch (eSel) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', eSel); }
        armHandCard(card.uid, viewer, false);
      };
      /* Rechtsklick-Zoom: Delegation. Hier nur Shift+Rechtsklick = verdeckt. */
      el.oncontextmenu = function (ev) {
        if (!ev.shiftKey) return;
        ev.preventDefault();
        ev.stopPropagation();
        var cardFd = me.hand.find(function (c) { return c.uid === el.dataset.uid; });
        if (!cardFd) return;
        document.querySelectorAll('#hand .card.picked').forEach(function (c) { c.classList.remove('picked'); });
        el.classList.add('picked');
        armHandCard(cardFd.uid, viewer, true);
      };
      el.draggable = false;
      el.querySelectorAll('img').forEach(function (img) { img.draggable = false; });
      el.ondragstart = function (ev) { ev.preventDefault(); };
    });
    bindBoardDrops(viewer);
    function tryPickPending(uid) {
      var pend = engine.state.pending; // offene Wahl des Spielers
      if (!pend || pend.player !== viewer) return false;
      if (pend.kind === 'instant-target' || pend.kind === 'attack-target' || pend.kind === 'equip' || pend.kind === 'napalm' || pend.kind === 'air-strike' || pend.kind === 'own-bonus') {
        if (pend.choices && pend.choices.length) {
          var ok = pend.choices.some(function (c) { return c && c.target === uid; });
          if (!ok) {
            var loc = engine.findInst(uid);
            if (loc && isDigInProtected(loc.inst)) say('Eingegraben — nicht angreifbar bis zum nächsten eigenen Zug.');
            return true; // consume click, do not attack
          }
        }
        dispatch({ type: 'CHOOSE_TARGET', player: pend.player, target: uid });
        return true;
      }
      return false;
    }
    document.querySelectorAll('#my-front .slot.filled').forEach(function (el) {
      bindHover(el, function () {
        var loc = engine.findInst(el.dataset.uid);
        return loc ? { def: engine.defOf(loc.inst), facedown: loc.inst.facedown, inst: loc.inst } : null; // verdeckte Lage
      });
      /* Zoom: Delegation (Rechtsklick/Doppelklick). Klick: Act-Menü verzögert. */
      el.ondblclick = function () { clearTimeout(el._dcActTimer); };
      el.oncontextmenu = function () { clearTimeout(el._dcActTimer); };
      el.onclick = function () {
        if (tryPickPending(el.dataset.uid)) return;
        var loc = engine.findInst(el.dataset.uid);
        if (!loc) return;
        var d = engine.defOf(loc.inst);
        audioCall('playUnitCue', 'prep', d, loc.inst.uid); // v0.754: Vorbereitung (z. B. Panzer fährt auf)
        clearTimeout(el._dcActTimer);
        el._dcActTimer = setTimeout(function () {
          showActChooser(loc, d, viewer);
        }, 280);
      };
    });
    document.querySelectorAll('#enemy-support .slot.filled').forEach(function (el) {
      el.addEventListener('click', function (ev) {
        var loc = engine.findInst(el.dataset.uid);
        if (!loc) return;
        var d = engine.defOf(loc.inst);
        if (!(d.effects || []).some(function (x) { return x.code === 'NEUTRALIZE'; })) return;
        if (tryPickPending(el.dataset.uid)) return;
        ev.stopPropagation();
        openInspect({
          def: d, inst: loc.inst, zone: 'support', uid: loc.inst.uid,
          buttons: [{ id: 'neut', label: 'Neutralisieren (2 AP)', primary: true }, { id: 'close', label: 'Zurück' }],
          onAction: function (id) {
            if (id === 'neut') dispatch({ type: 'ACTIVATE_SUPPORT', player: viewer, uid: loc.inst.uid });
          }
        });
      }, true);
    });
    document.querySelectorAll('#enemy-front .slot.filled, #enemy-support .slot.filled').forEach(function (el) {
      bindHover(el, function () {
        var loc = engine.findInst(el.dataset.uid);
        return loc ? { def: engine.defOf(loc.inst), facedown: loc.inst.facedown, inst: loc.inst } : null;
      });
      el.onclick = function () {
        if (tryPickPending(el.dataset.uid)) return;
        var loc = engine.findInst(el.dataset.uid);
        if (!loc) return;
        openInspect({
          def: engine.defOf(loc.inst),
          inst: loc.inst,
          facedown: loc.inst.facedown,
          zone: loc.zone,
          buttons: [{ id: 'close', label: 'Zurück' }]
        });
      };
    });
    document.querySelectorAll('#my-support .slot.filled').forEach(function (el) {
      bindHover(el, function () {
        var loc = engine.findInst(el.dataset.uid);
        return loc ? { def: engine.defOf(loc.inst), facedown: false, inst: loc.inst } : null;
      });
      el.ondblclick = function () { clearTimeout(el._dcActTimer); };
      el.oncontextmenu = function () { clearTimeout(el._dcActTimer); };
      el.onclick = function () {
        if (tryPickPending(el.dataset.uid)) return;
        var loc = engine.findInst(el.dataset.uid);
        if (!loc) return;
        var d = engine.defOf(loc.inst);
        audioCall('playUnitCue', 'prep', d, loc.inst.uid); // v0.754: Vorbereitung der Unterstützung
        var locked = engine._supportLocked && engine._supportLocked(viewer);
        var btns = [{ id: 'close', label: 'Zurück' }];
        if ((d.effects || []).length) btns.unshift({ id: 'activate', label: locked ? 'Blockiert' : 'Fähigkeit', primary: !locked });
        clearTimeout(el._dcActTimer);
        el._dcActTimer = setTimeout(function () {
          openInspect({
            def: d,
            inst: loc.inst,
            zone: 'support',
            uid: loc.inst.uid,
            buttons: btns,
            onAction: function (id) {
              if (id !== 'activate') return;
              dispatch({ type: 'ACTIVATE_SUPPORT', player: viewer, uid: loc.inst.uid });
            }
          });
        }, 280);
      };
    });
    document.querySelectorAll('#enemy-doctrine .doctrine-card, #my-doctrine .doctrine-card').forEach(function (el) {
      bindHover(el, function () {
        var def = CATALOG.cards.find(function (c) { return c.id === el.dataset.id; });
        return def ? { def: def, facedown: false, inst: null } : null; // verdeckte Lage
      });
      el.onclick = function () {
        var def = CATALOG.cards.find(function (c) { return c.id === el.dataset.id; });
        if (!def) return;
        var db = [{ id: 'close', label: 'Zurück' }];
        if (def.id === 'dc_dok_bollwerk') db.unshift({ id: 'schutzwall', label: 'Schutzwall (2 AP)', primary: true });
        if (def.id === 'dc_dok_tiefenverteidigung') {
          db.unshift({ id: 'tvinfo', label: 'Blutzoll: nur gegnerische Front' });
        }
        if (def.id === 'dc_dok_sicherer_nachschub') {
          db.unshift({ id: 'ueberschuss', label: 'Überschuss (2 AP, 1× Zug, nur Support)' });
          db.unshift({ id: 'healarm', label: 'Feldreparatur (eigener Zug, 1×)', primary: true });
        }
        if (def.id === 'dc_dok_verlegung') {
          db.unshift({ id: 'verlegung', label: 'Verlegung: 1 Slot seitlich (1 AP, 1× Zug)', primary: true });
        }
        openInspect({
          def: def,
          zone: 'doctrine',
          buttons: db,
          onAction: function (id) {
            if (id === 'schutzwall') {
            var ov = document.getElementById('overlay');
            ov.innerHTML = '<div class="modal"><h2>Abweichung vom Kartentext</h2><p>Schutzwall ist abweichend vom Druck nur <strong>1× pro Runde</strong> erlaubt — das umfasst deinen Zug und den Zug des Gegners.</p><button type="button" class="primary" id="sw-go">Trotzdem einsetzen</button> <button type="button" id="sw-no">Abbrechen</button></div>';
            ov.style.display = 'flex';
            document.getElementById('sw-go').onclick = function () {
              ov.style.display = 'none';
              dispatch({ type: 'SCHUTZWALL', player: viewer });
            };
            document.getElementById('sw-no').onclick = function () { ov.style.display = 'none'; };
            return;
            }
            if (id === 'verlegung') {
              var shifts = (engine.listActions(viewer) || []).filter(function (a) { return a.type === 'DOK_SHIFT'; });
              var ovv = document.getElementById('overlay');
              if (!shifts.length) {
                ovv.innerHTML = '<div class="modal"><h2>Verlegung</h2><p>Kein freier Nachbarslot (oder schon genutzt).</p><button type="button" class="primary" id="vl-ok">Zurück</button></div>';
                ovv.style.display = 'flex';
                document.getElementById('vl-ok').onclick = function () { ovv.style.display = 'none'; };
                return;
              }
              ovv.innerHTML = '<div class="modal"><h2>Verlegung</h2><p>Einheit 1 Slot seitlich schieben (1 AP, 1× pro Zug).</p><div class="choices">' +
                shifts.map(function (a, i) {
                  return '<button type="button" data-i="' + i + '">' + (a.label || a.name) + '</button>';
                }).join('') + '</div><button type="button" id="vl-no">Abbrechen</button></div>';
              ovv.style.display = 'flex';
              ovv.querySelectorAll('[data-i]').forEach(function (b) {
                b.onclick = function () {
                  ovv.style.display = 'none';
                  var act = shifts[Number(b.getAttribute('data-i'))];
                  dispatch({ type: 'DOK_SHIFT', player: viewer, uid: act.uid, slot: act.slot });
                };
              });
              document.getElementById('vl-no').onclick = function () { ovv.style.display = 'none'; };
              return;
            }
            if (id === 'tvinfo') {
              var ovt = document.getElementById('overlay');
              ovt.innerHTML = '<div class="modal"><h2>Tiefenverteidigung</h2><p>Blutzoll zählt <strong>nur zerstörte gegnerische Fronteinheiten</strong>. Jede bringt +1 AP zu Beginn deines nächsten Zuges.</p><p>Beobachterfeuer auf Support kostet 1 AP und erschöpft die Rohrartillerie.</p><button type="button" id="tv-ok">Verstanden</button></div>';
              ovt.style.display = 'flex';
              document.getElementById('tv-ok').onclick = function () { ovt.style.display = 'none'; };
            }
            if (id === 'healarm') {
              var arms = [];
              engine.frontList(engine.player(viewer)).forEach(function (l) {
                var dd = engine.defOf(l.inst);
                if ((dd.tags || []).indexOf('gepanzert') >= 0 || (dd.klasse_tags || []).join(',').indexOf('gepanzert') >= 0 || /gepanzert/i.test(dd.klasse || '')) {
                  arms.push(l);
                }
              });
              if (!arms.length) {
                dispatch({ type: 'HEAL_ARMORED', player: viewer, target: '' });
                return;
              }
              var ovh = document.getElementById('overlay');
              ovh.innerHTML = '<div class="modal"><h2>Feldreparatur</h2><p>Nur im <strong>eigenen Zug</strong>, <strong>1× pro Zug</strong>. Eine eigene gepanzerte Fronteinheit: +1 V.</p><div class="choices">' +
                arms.map(function (l, i) {
                  return '<button type="button" data-i="' + i + '">' + engine.defOf(l.inst).name + '</button>';
                }).join('') + '</div><button type="button" id="hr-no">Abbrechen</button></div>';
              ovh.style.display = 'flex';
              ovh.querySelectorAll('[data-i]').forEach(function (b) {
                b.onclick = function () {
                  ovh.style.display = 'none';
                  dispatch({ type: 'HEAL_ARMORED', player: viewer, target: arms[Number(b.getAttribute('data-i'))].inst.uid });
                };
              });
              document.getElementById('hr-no').onclick = function () { ovh.style.display = 'none'; };
            }
            if (id === 'ueberschuss') {
              var sups = [];
              (engine.player(viewer).support || []).forEach(function (s) { if (s) sups.push(s); });
              var ovu = document.getElementById('overlay');
              if (!sups.length) {
                dispatch({ type: 'UEBERSCHUSS', player: viewer, uid: '' });
                return;
              }
              ovu.innerHTML = '<div class="modal"><h2>Überschuss</h2><p>Nur im <strong>eigenen Zug</strong>, <strong>1× pro Zug</strong>, 2 AP. Nur Karten im <strong>Support</strong>. Deren Fähigkeit ein zweites Mal.</p><div class="choices">' +
                sups.map(function (s, i) {
                  return '<button type="button" data-i="' + i + '">' + engine.defOf(s).name + '</button>';
                }).join('') + '</div><button type="button" id="ue-no">Abbrechen</button></div>';
              ovu.style.display = 'flex';
              ovu.querySelectorAll('[data-i]').forEach(function (b) {
                b.onclick = function () {
                  ovu.style.display = 'none';
                  dispatch({ type: 'UEBERSCHUSS', player: viewer, uid: sups[Number(b.getAttribute('data-i'))].uid });
                };
              });
              document.getElementById('ue-no').onclick = function () { ovu.style.display = 'none'; };
            }
          }
        });
      };
    });
    function bindGrave(id, cards, enemy) {
      var pile = document.getElementById(id);
      if (!pile || pile.dataset.dcGraveBound === '1') return;
      pile.dataset.dcGraveBound = '1';
      pile.style.cursor = 'pointer';
      pile.addEventListener('click', function () {
        if (!engine) return;
        var viewer = mode === 'hotseat' ? engine.state.active : you;
        var me = engine.state.players[viewer];
        var foe = engine.state.players[viewer === 0 ? 1 : 0];
        var list = enemy ? foe.grave : me.grave;
        if (!list || !list.length) return;
        var top = list[list.length - 1];
        var def = engine.defOf(top);
        if (!def) return;
        openInspect({
          def: def,
          facedown: false,
          uid: top.uid || def.id,
          zone: 'grave',
          buttons: [{ id: 'close', label: 'Zurück' }]
        });
      });
    }
    bindGrave('pile-my-grave', null, false);
    bindGrave('pile-enemy-grave', null, true);
    document.querySelectorAll('#hand .card, #my-front .slot.filled, #my-support .slot.filled, #enemy-front .slot.filled, #enemy-support .slot.filled, #my-doctrine .doctrine-card, #enemy-doctrine .doctrine-card').forEach(function (el) {
      if (el.dataset.dcInspectAux === '1') return;
      el.dataset.dcInspectAux = '1';
      el.addEventListener('auxclick', function (ev) {
        if (ev.button !== 1) return;
        ev.preventDefault();
        ev.stopPropagation();
        if (el.classList.contains('card') && el.closest('#hand')) {
          var card = me.hand.find(function (c) { return c.uid === el.dataset.uid; });
          if (!card) return;
          openInspect({ def: engine.defOf(card), facedown: false, uid: card.uid, zone: 'hand', buttons: [{ id: 'close', label: 'Zurück' }] });
          return;
        }
        if (el.classList.contains('doctrine-card')) {
          var def = CATALOG.cards.find(function (c) { return c.id === el.dataset.id; });
          if (def) openInspect({ def: def, zone: 'doctrine', buttons: [{ id: 'close', label: 'Zurück' }] });
          return;
        }
        var loc = engine.findInst(el.dataset.uid);
        if (!loc) return;
        var hide = !!(loc.inst.facedown && loc.player !== viewer);
        openInspect({ def: engine.defOf(loc.inst), inst: loc.inst, facedown: hide, uid: loc.inst.uid, buttons: [{ id: 'close', label: 'Zurück' }] });
      });
    });
    bindStatTips(document.getElementById('app'));
    $('#hint').textContent = st.pending // offene Wahl des Spielers
      ? 'Ziel oder Stellung wählen.'
      : 'Karte ziehen zum Ausspielen. Rechtsklick/Doppelklick: vergrößern. Hover: Vorschau. Shift+Rechtsklick: verdeckt scharf.';
    renderLog(); // t368: Engine-Log plus Ablehnungen der Oberfläche
    if (window.DCTableChat) { try { DCTableChat.refresh(); } catch (eChat) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', eChat); } }
    // t259: Fremde tac-Wahl nicht über eine laufende Meldung legen (ersetzte sonst den Recap,
    // dessen Abschluss das Overlay dann nicht mehr schloss).
    if (st.pending && (st.pending.player === viewer || (/^tac-/.test(st.pending.kind) && !eventPlaying))) {
      showPending();
    } else {
      closeStaleWaitOverlay();
    }
    if ((mode === 'bot' || mode === 'tutorial') && !window.dcTimerHold && (st.active === 1 || (st.pending && st.pending.player === 1))) {
      window.setTimeout(maybeBot, 200);
    }
  }

  window.dcRender = render; // globale Schnittstelle der Seite
  window.dcStart = startGame; // globale Schnittstelle der Seite
  window.dcGetEngine = function () { return engine; };
  window.dcSetState = function (st) { // globale Schnittstelle der Seite
    if (!engine) {
      engine = new DCEngine.Engine(window.DC_CATALOG, { seed: 1 });
    }
    if (engine.state && isTerminal(engine.state) && !isTerminal(st)) clearMatchPresentation();
    engine.state = st;
    // t283: Der LAN-Gast startet keine eigene Partie (kein startGame) – Tisch hier einhängen, sonst fehlt #app.
    if (st && st.players && !document.getElementById('app') && window.dcMountMatch) {
      window.dcMountMatch();
      bindTableControls();
    }
    if (!matchSetup && st && st.players && !isTerminal(st) && !/^(lan|host|join)$/.test(mode)) {
      function initialIds(p) {
        var all = (p.deck || []).concat(p.hand || []).concat(p.grave || []).concat(p.support || []);
        ['L','C','R'].forEach(function (sec) { all = all.concat(p.front[sec] || []); });
        return all.filter(Boolean).map(function (c) { return typeof c === 'string' ? c : c.cardId; });
      }
      matchSetup = { mode: mode, name0: st.players[0].name, name1: st.players[1].name,
        deck0: initialIds(st.players[0]), deck1: initialIds(st.players[1]),
        doctrine0: (st.players[0].doctrines || []).map(function (c) { return typeof c === 'string' ? c : c.cardId; }),
        doctrine1: (st.players[1].doctrines || []).map(function (c) { return typeof c === 'string' ? c : c.cardId; }) };
    }
    try {
      if (window.DCPlayLogger && !engine._playLogHooked) {
        installPlayLogger(engine, mode || 'lan', you);
      }
    } catch (eLanLog) { if (typeof console !== 'undefined' && console.debug) console.debug('[dc] app.js: ignorierter Fehler', eLanLog); }
    if (window.DCEmbed && DCEmbed.forCardIds && st && st.players) {
      var ids = [];
      st.players.forEach(function (p) {
        (p.deck || []).concat(p.hand || []).concat(p.grave || []).concat(p.support || []).concat(p.doctrines || []).forEach(function (c) {
          if (!c) return;
          ids.push(typeof c === 'string' ? c : c.cardId);
        });
        ['L','C','R'].forEach(function (s) {
          (p.front && p.front[s] || []).forEach(function (u) { if (u && u.cardId) ids.push(u.cardId); });
        });
      });
      DCEmbed.forCardIds(ids, window.DC_CATALOG);
    }
    if (st && st.seed) window.dcMusicSeed = st.seed;
    var tr = document.getElementById('title-root');
    var first = tr && !tr.classList.contains('dc-off');
    var ov = document.getElementById('overlay');
    if (ov && ov.querySelector('.recap-modal') === null && ov.querySelector('.inspect-modal') === null) {
      /* keep recap; hide leftover lobby overlay */
    }
    if (window.DCNet && DCNet.hookEngine) DCNet.hookEngine();
    render();
    presentNewEvents();
    if (first && window.dcKickoff) window.dcKickoff(afterKickoff);
    else {
      if (tr) { if (window.dcSetTable) window.dcSetTable(true); tr.style.display = 'none'; }
      if (st && st.startCoin && !st.startCoin._shown) showOpeningCoin();
    }
  };
  window.dcPresentNewEvents = presentNewEvents;
  window.dcDispatch = function (a) { return dispatch(a); };
  /**
   * t256: Läuft gerade eine Meldung/Flug-Animation oder wartet eine in der Warteschlange?
   * Für UI-Tests (Playwright), damit Klicks nicht in eine startende Meldung fallen.
   * @returns {boolean}
   */
  window.dcEventBusy = function () { return !!(eventPlaying || eventQueue.length); };
  /**
   * t259: Diagnose für den Browser-Test: Zustand der Meldungs-Pumpe und des Overlays.
   * @returns {{playing: boolean, queue: number, stuckTicks: number, timer: boolean, overlay: string}}
   */
  window.dcEventDebug = function () {
    var ov = document.getElementById('overlay');
    return { playing: !!eventPlaying, queue: eventQueue.length, stuckTicks: pumpStuckTicks, timer: !!bombTick,
      seenN: seenEventN, evN: engine && engine.state ? engine.state.evN : null, batches: recapStats.batches, lastBatch: recapStats.last, lastBatchN: recapStats.lastN,
      overlay: ov ? (ov.style.display + '|' + ov.className + '|' + ov.innerHTML.slice(0, 120)) : 'none' };
  };
  window.dcSetNames = function (a, b) { // globale Schnittstelle der Seite
    if (!engine || !engine.state) return;
    if (a) engine.state.players[0].name = a;
    if (b) engine.state.players[1].name = b;
  };
  window.dcSetYou = function (id) { you = id; }; // globale Schnittstelle der Seite
  window.dcGetYou = function () { return you; };
  window.dcSetMode = function (m) { mode = m || 'lan'; }; // globale Schnittstelle der Seite
  /**
   * t275: Startet eine vom Aufrufer gebaute, geskriptete Partie (Tutorial) auf dem echten Tisch.
   * Die Engine gehört dem Aufrufer und ist eine eigene Instanz. Kein Münzwurf, kein Zugtimer,
   * kein Playtest-Protokoll, kein Endbild, kein Rematch-Setup.
   * @param {{engine: object, botStep: function(object): (object|null), onEnd: function(object), delayMs?: number}} opts
   * @returns {boolean} true, wenn der Tisch steht
   */
  window.dcStartScripted = function (opts) {
    if (!opts || !opts.engine) return false;
    clearMatchPresentation();
    engine = opts.engine; mode = 'tutorial'; you = 0; scripted = opts;
    try { if (window.DCIngameReport) DCIngameReport.beginMatch(engine, { mode: 'tutorial', you: 0 }); } catch (eRepT) { /* optional */ }
    matchSetup = null; endHandledKey = null;
    if (window.dcMountMatch) window.dcMountMatch();
    bindTableControls();
    markEventsSeen();
    window.dcTimerHold = false;
    if (window.dcSetTable) window.dcSetTable(true);
    var tr = document.getElementById('title-root');
    if (tr) tr.style.display = 'none';
    document.body.classList.add('dc-tutorial');
    render();
    return true;
  };
  /**
   * t275: Beendet die geskriptete Partie und verwirft ihre Engine. Der Aufrufer zeigt danach das Menü.
   */
  window.dcEndScripted = function () {
    if (mode !== 'tutorial') return;
    clearMatchPresentation();
    fxCall('unmount');
    engine = null; scripted = null; mode = 'hotseat'; matchSetup = null; endHandledKey = null; tableBound = false;
    window.dcTimerHold = true;
    document.body.classList.remove('dc-tutorial');
  };
  /**
   * t275: Nach „Zurück“ im Tutorial (Engine-Stand ersetzt): Meldungen verwerfen, Tisch neu zeichnen.
   */
  window.dcScriptedSync = function () {
    if (mode !== 'tutorial' || !engine) return;
    eventQueue = []; eventPlaying = false; eventFlying = false;
    markEventsSeen();
    armedPlay = null; placing = false;
    document.body.classList.remove('dc-armed', 'dc-dragging');
    hideDragGhost();
    var ov = document.getElementById('overlay');
    if (ov) { ov.innerHTML = ''; ov.style.display = 'none'; }
    window.dcTimerHold = false;
    render();
  };
  /** t275: Ist gerade die geskriptete Partie (Tutorial) aktiv? @returns {boolean} */
  window.dcIsScripted = function () { return mode === 'tutorial' && !!scripted; };
  /**
   * t291: Auswahllisten „Bot-Tempo“ und „Reaktionsfenster“ (Optionen und Spiel-Optionen) mit
   * localStorage abgleichen. Delegiert, weil die Spiel-Optionen erst mit dem Tisch entstehen.
   */
  function syncBotSeqSelects() {
    var s = botSettings();
    document.querySelectorAll('select[data-bot-tempo]').forEach(function (el) { if (el.value !== s.tempo) el.value = s.tempo; });
    document.querySelectorAll('select[data-bot-react]').forEach(function (el) { if (el.value !== s.react) el.value = s.react; });
    document.querySelectorAll('select[data-bot-diff]').forEach(function (el) { if (el.value !== s.diff) el.value = s.diff; });
    if (window.DCBot && DCBot.setDifficulty) {
      var stock = document.getElementById('bot-stock');
      if (!stock || stock.checked) DCBot.setDifficulty(s.diff);
      else DCBot.cfg.difficulty = s.diff;
    }
  }
  document.addEventListener('change', function (ev) {
    var el = ev.target;
    if (!el || !el.matches) return;
    var key = el.matches('select[data-bot-tempo]') ? 'dc_bot_tempo' : (el.matches('select[data-bot-react]') ? 'dc_bot_react' : (el.matches('select[data-bot-diff]') ? 'dc_bot_diff' : ''));
    if (!key) return;
    try { localStorage.setItem(key, el.value); } catch (eSet) { /* gesperrter Speicher */ }
    syncBotSeqSelects();
  });
  document.addEventListener('focusin', function (ev) {
    if (ev.target && ev.target.matches && ev.target.matches('select[data-bot-tempo], select[data-bot-react], select[data-bot-diff]')) syncBotSeqSelects();
  });
  window.dcSyncBotSeqSelects = syncBotSeqSelects;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncBotSeqSelects);
  else syncBotSeqSelects();
  /** t291: Test- und Diagnose-Schnittstelle des sequenzierten Bot-Zugs. */
  window.dcBotSeqDebug = function () {
    return { queued: !!botQueued, react: !!botReact, hold: botHoldReason(), steps: botSteps, settings: botSettings(), last: botLastText };
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindChrome);
  else bindChrome();
})();
