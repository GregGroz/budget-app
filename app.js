/* Interface de l'appli. Les calculs sont dans core.js. Tout est stocké sur le téléphone (localStorage). */
(function () {
  'use strict';
  const C = window.Core;
  const VERSION = '1.0.0';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const eur = (n) => (Math.abs(n) < 0.005 ? 0 : n).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
  const eur0 = (n) => Math.round(Math.abs(n) < 0.5 ? 0 : n).toLocaleString('fr-FR') + ' €';
  const uid = () => 'l_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const today = () => C.todayStr();
  const cur = () => C.ymOf(today());
  const monthName = (n, withYear) => new Date(Math.floor(n / 12), n % 12, 1).toLocaleDateString('fr-FR', withYear ? { month: 'long', year: 'numeric' } : { month: 'long' });
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const mShort = (n) => cap(new Date(Math.floor(n / 12), n % 12, 1).toLocaleDateString('fr-FR', { month: 'short' }).replace('.', ''));
  const dayLabel = (d) => {
    const t = today();
    if (d === t) return "Aujourd'hui";
    if (d === C.addDays(t, -1)) return 'Hier';
    return new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  };
  const PER_TXT = { 0: 'Une fois', 1: 'Chaque mois', 2: 'Tous les 2 mois', 3: 'Tous les 3 mois', 6: 'Tous les 6 mois', 12: 'Tous les ans', 24: 'Tous les 2 ans' };
  const PER_SHORT = { 0: 'Non', 1: 'Chaque mois', 2: '2 mois', 3: '3 mois', 6: '6 mois', 12: '12 mois', 24: '2 ans' };

  /* ---------- Catégories : couleur et icône ---------- */
  const ICONS = {
    'Courses': 'M3 4h2l2.4 11h10.2L20 7H6.2M9 20h.01M17 20h.01',
    'Restaurants': 'M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 0-3 2-3 6h3v12',
    'Transport': 'M5 17h14M5 17v-5l2-5h10l2 5v5M5 17v2M19 17v2M7 12h10',
    'Logement': 'M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6',
    'Santé': 'M12 5v14M5 12h14',
    'Vêtements': 'M8 3L3 6l2 4 3-1v12h8V9l3 1 2-4-5-3a4 4 0 0 1-8 0z',
    'Loisirs': 'M12 3l2.6 5.6 6.1.6-4.6 4.1 1.3 6-5.4-3.1-5.4 3.1 1.3-6L3.3 9.2l6.1-.6z',
    'Vacances': 'M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
    'Cadeaux et fêtes': 'M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8C10 4 6 4 6 7s6 1 6 1zm0 0c2-4 6-4 6-1s-6 1-6 1z',
    'Ébénisterie': 'M14 4l6 6-3 3-6-6zM11 7l-8 8 3 3 8-8',
    'Abonnements': 'M20 11a8 8 0 0 0-15-3M4 4v4h4M4 13a8 8 0 0 0 15 3M20 20v-4h-4',
    'Assurances': 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
    'Frais bancaires': 'M3 6h18v12H3zM3 10h18M7 15h3',
    'Impôts': 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6',
    'Crédit': 'M4 10h16M6 10v8M10 10v8M14 10v8M18 10v8M3 20h18M12 3l9 5H3z',
    'Pro / frais': 'M4 7h16v12H4zM9 7V5h6v2M4 12h16',
    'Autre': 'M12 12h.01M7 12h.01M17 12h.01',
    '_rev': 'M12 4v12M6 10l6 6 6-6M5 20h14'
  };
  const COLORS = {
    'Courses': '#1E8A66', 'Restaurants': '#7357C8', 'Transport': '#3466E0', 'Logement': '#5E6AD2', 'Santé': '#C04A84',
    'Vêtements': '#12878F', 'Loisirs': '#B87A16', 'Vacances': '#D0632B', 'Cadeaux et fêtes': '#C2365B', 'Ébénisterie': '#8A5A2B',
    'Abonnements': '#6E7781', 'Assurances': '#4F7A8C', 'Frais bancaires': '#94761F', 'Impôts': '#A64545', 'Crédit': '#7B4B94',
    'Pro / frais': '#3D7A5A', 'Autre': '#8A939C'
  };
  const isRevCat = (c) => C.CATS_REV.indexOf(c) >= 0;
  const colorOf = (c) => COLORS[c] || (isRevCat(c) ? '#1E6B55' : '#8A939C');
  const iconOf = (c) => ICONS[c] || (isRevCat(c) ? ICONS._rev : ICONS.Autre);
  const svg = (d, size) => '<svg aria-hidden="true" viewBox="0 0 24 24"' + (size ? ' style="width:' + size + 'px;height:' + size + 'px"' : '') + '><path d="' + d + '"/></svg>';
  const catIcon = (c) => '<span class="ico" style="background:' + colorOf(c) + '22;color:' + colorOf(c) + '">' + svg(iconOf(c)) + '</span>';
  const SVG = {
    gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
    left: 'M15 18l-6-6 6-6', right: 'M9 6l6 6-6 6', close: 'M6 6l12 12M18 6L6 18',
    mic: 'M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v4'
  };

  /* ---------- Stockage ---------- */
  const KEY_L = 'budget-lines', KEY_C = 'budget-cfg';
  const load = (k, f) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : f; } catch (e) { return f; } };
  let D = load(KEY_L, []);
  let cfg = load(KEY_C, {});
  if (!Array.isArray(D)) D = [];
  if (!cfg || typeof cfg !== 'object') cfg = {};
  if (!Array.isArray(cfg.goals)) cfg.goals = [];
  if (!cfg.learned) cfg.learned = {};
  function save() {
    try { localStorage.setItem(KEY_L, JSON.stringify(D)); localStorage.setItem(KEY_C, JSON.stringify(cfg)); }
    catch (e) { toast("Enregistrement impossible : l'espace du téléphone est peut-être plein."); }
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  const put = (o) => { const k = D.findIndex((x) => x.id === o.id); if (k >= 0) D[k] = o; else D.push(o); };
  const drop = (id) => { D = D.filter((x) => x.id !== id); };
  const learn = (label, cat) => { C.learnKeys(label).forEach((k) => { cfg.learned[k] = cat; }); };

  /* ---------- État de l'écran ---------- */
  const S = { view: 'mois', n: cur(), filter: null, sim: null, sheet: null, lastIds: [] };

  function applyTheme() {
    const t = cfg.theme;
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
    else document.documentElement.removeAttribute('data-theme');
  }

  /* ---------- Toast ---------- */
  let toastT = null;
  function toast(text, actions) {
    const el = $('toast');
    el.innerHTML = '<span>' + esc(text) + '</span>' + (actions || []).map((a, k) => '<button type="button" data-t="' + k + '"' + (a.hl ? ' class="hl"' : '') + '>' + esc(a.label) + '</button>').join('');
    el.hidden = false;
    el.onclick = (e) => {
      const b = e.target.closest('button[data-t]'); if (!b) return;
      const a = actions[+b.getAttribute('data-t')]; el.hidden = true; clearTimeout(toastT); a.run();
    };
    clearTimeout(toastT);
    toastT = setTimeout(() => { el.hidden = true; }, actions && actions.length ? 6000 : 3500);
  }

  /* ---------- Rendu ---------- */
  function render() {
    ['mois', 'prev', 'reg'].forEach((v) => { $('v-' + v).hidden = S.view !== v; });
    document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('on', b.getAttribute('data-go') === S.view));
    if (S.view === 'mois') renderMois();
    else if (S.view === 'prev') renderPrev();
    else renderReg();
  }
  function go(v) {
    if (v !== 'mois' && S.view === 'mois') history.pushState({ view: v }, '');
    else if (v === 'mois' && S.view !== 'mois' && history.state && history.state.view) { ignorePop = true; history.back(); }
    S.view = v; render(); window.scrollTo(0, 0);
  }

  function soldeNow() {
    if (!cfg.solde || typeof cfg.solde.v !== 'number') return null;
    return C.balanceAt(D, cfg.solde, today());
  }

  function renderMois() {
    const t = today(), n = S.n, isCur = n === cur();
    const M = C.monthSummary(D, n, t, +cfg.budget || 0);
    const sol = soldeNow();
    let h = '';
    h += '<div class="head"><div><div class="sub">' + (isCur ? esc(cap(new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }))) : 'Mois passé ou à venir') + '</div>'
      + '<div class="month-nav"><button type="button" class="icon-btn plain" data-act="month" data-d="-1" aria-label="Mois précédent">' + svg(SVG.left) + '</button>'
      + '<h1>' + esc(cap(monthName(n, n !== cur() && Math.floor(n / 12) !== Math.floor(cur() / 12)))) + '</h1>'
      + '<button type="button" class="icon-btn plain" data-act="month" data-d="1" aria-label="Mois suivant">' + svg(SVG.right) + '</button></div></div>'
      + '<div class="month-nav">' + (sol !== null ? '<div class="solde">Solde<b>' + eur(sol) + '</b></div>' : '')
      + '<button type="button" class="icon-btn" data-act="go" data-v="reg" aria-label="Réglages et données">' + svg(SVG.gear) + '</button></div></div>';
    if (!isCur) h += '<button type="button" class="btn link" data-act="month-today" style="align-self:flex-start">Revenir au mois en cours</button>';

    // Rappel de sauvegarde
    const lastB = cfg.lastBackup ? Math.floor((Date.now() - cfg.lastBackup) / 86400000) : null;
    if (D.length >= 10 && (lastB === null || lastB >= 30)) {
      h += '<div class="warn" style="display:flex;align-items:center;gap:8px;justify-content:space-between"><span>' + (lastB === null ? 'Aucune sauvegarde de tes données.' : 'Dernière sauvegarde il y a ' + lastB + ' jours.') + '</span><button type="button" class="btn" style="min-height:40px" data-act="backup">Sauvegarder</button></div>';
    }

    // Premier lancement
    if (!D.some((i) => i.type === 'rev')) {
      h += '<div class="card"><h2>Pour commencer</h2><div class="muted">Ajoute ton salaire et tes charges fixes (loyer, crédit, abonnements). Le reste à vivre se calcule dessus. Tu peux aussi reprendre tes données de « Mon budget ».</div>'
        + '<div class="btns"><button type="button" class="btn pri" data-act="new-rec">Ajouter un revenu ou une charge</button></div>'
        + '<button type="button" class="btn" data-act="import">Importer depuis « Mon budget »</button></div>';
    }

    // Bilan du mois précédent
    if (isCur) {
      const pn = n - 1, pk = C.keyOf(pn);
      const P = C.monthSummary(D, pn, t, +cfg.budget || 0);
      const done = cfg.bilans && cfg.bilans[pk];
      const goals = cfg.goals.filter((g) => !g.done);
      if (!done && P.rev > 0 && P.reste >= 1 && D.some((i) => C.ymOf(i.date) <= pn)) {
        h += '<div class="card" style="border:1px solid var(--ac-soft)"><h2>Bilan de ' + esc(monthName(pn)) + '</h2>'
          + '<div class="muted">Il t\'est resté <b style="color:var(--tx)">' + eur0(P.reste) + '</b>.' + (goals.length ? ' Tu les mets de côté ?' : '') + '</div>';
        if (goals.length) {
          h += '<select id="bilan-goal" aria-label="Projet">' + goals.map((g) => '<option value="' + esc(g.id) + '">' + esc(g.label) + '</option>').join('') + '</select>'
            + '<div class="btns"><button type="button" class="btn pri" data-act="bilan-ok" data-v="' + Math.round(P.reste) + '">Verser ' + eur0(P.reste) + '</button><button type="button" class="btn" data-act="bilan-no">Garder</button></div>';
        } else {
          h += '<div class="btns"><button type="button" class="btn" data-act="bilan-no">OK</button></div>';
        }
        h += '</div>';
      }
    }

    // Reste à vivre
    const neg = M.reste < 0;
    h += '<div class="hero' + (neg ? ' neg' : '') + '"><div class="lbl">' + (isCur ? 'Reste à vivre ce mois' : 'Reste à vivre en ' + esc(monthName(n))) + '</div>'
      + '<div class="bigrow"><div class="big">' + (neg ? '−' : '') + eur0(Math.abs(M.reste)) + '</div>' + (isCur && M.reste > 0 ? '<div class="perday">' + eur0(M.perDay) + ' / jour</div>' : '') + '</div>';
    if (isCur && M.ref > 0) {
      h += '<div class="pill ' + (M.ecart >= 0 ? 'ok' : 'late') + '">' + (M.ecart >= 0 ? eur0(M.ecart) + " d'avance sur ton rythme" : eur0(-M.ecart) + ' au-dessus de ton rythme') + '</div>';
    }
    if (M.ref > 0) {
      h += '<div class="bar"><i style="width:' + Math.min(100, (M.spent + M.future) / M.ref * 100).toFixed(1) + '%"></i>' + (isCur ? '<span class="mark" style="left:' + (M.day / M.days * 100).toFixed(1) + '%"></span>' : '') + '</div>'
        + '<div class="legend"><span>' + eur0(M.spent + M.future) + ' dépensés sur ' + eur0(M.ref) + '</span>' + (isCur ? '<span>repère : aujourd\'hui</span>' : '') + '</div>';
    }
    h += '<div class="calc">Revenus ' + eur0(M.rev) + ' − charges ' + eur0(M.fix + M.recVar) + ' = ' + eur0(M.dispo) + ' disponibles' + (+cfg.budget > 0 ? ' · budget fixé à ' + eur0(+cfg.budget) : '') + '</div></div>';

    // Factures à confirmer
    if (M.toConfirm.length) {
      h += '<div class="card"><h2>À confirmer</h2>' + M.toConfirm.map((p) => '<div class="kv"><div>' + esc(p.line.label) + '<div class="d">prélevé le ' + esc(dayLabel(p.date)) + ' · prévu ' + eur(p.amount) + '</div></div>'
        + '<button type="button" class="btn" style="min-height:40px" data-act="confirm" data-id="' + esc(p.line.id) + '">Montant réel</button></div>').join('') + '</div>';
    }

    // Répartition
    const rep = C.byCategory(M.expenses, M.key);
    const tot = rep.reduce((x, r) => x + r.amount, 0);
    if (rep.length) {
      h += '<div class="card"><h2>Où part l\'argent</h2><div class="stack">' + rep.map((r) => '<i style="width:' + (r.amount / tot * 100).toFixed(1) + '%;background:' + colorOf(r.cat) + '"></i>').join('') + '</div>'
        + '<div class="chips">' + rep.map((r) => '<button type="button" class="chip soft' + (S.filter === r.cat ? ' on' : '') + '" data-act="filter" data-c="' + esc(r.cat) + '"><span class="dot" style="background:' + colorOf(r.cat) + '"></span>' + esc(r.cat) + ' <b>' + eur0(r.amount) + '</b></button>').join('') + '</div></div>';
    }

    // Prélèvements à venir
    if (M.pending.length) {
      const sum = M.pending.reduce((x, p) => x + p.amount, 0);
      h += '<div class="card"><div class="row-h"><h2>Encore prélevé ce mois</h2><span class="muted">' + eur0(sum) + '</span></div>'
        + M.pending.sort((a, b) => a.date.localeCompare(b.date)).map((p) => '<div class="kv"><span>' + esc(p.line.label) + ' <span class="d">· le ' + (+p.date.slice(8, 10)) + (p.line.variable ? ' · variable' : '') + '</span></span><span>' + (p.line.variable ? '≈ ' : '') + eur(p.amount) + '</span></div>').join('') + '</div>';
    }

    // Dépenses du mois
    let list = M.expenses.slice();
    if (S.filter) list = list.filter((i) => i.cat === S.filter);
    list.sort((a, b) => b.date.localeCompare(a.date) || (b.created || 0) - (a.created || 0));
    const revs = D.filter((i) => i.type === 'rev' && i.per === 0 && C.dueIn(i, n));
    h += '<div class="card" style="padding-bottom:6px"><div class="row-h"><h2>' + (S.filter ? esc(S.filter) + ' en ' + esc(monthName(n)) : 'Dépenses du mois') + '</h2>'
      + (S.filter ? '<button type="button" class="btn link" data-act="filter" data-c="">Tout afficher</button>' : '<span class="muted">' + list.length + '</span>') + '</div><div class="list">';
    h += list.length ? list.map(rowHTML).join('') : '<div class="empty">' + (S.filter ? 'Rien dans cette catégorie.' : 'Aucune dépense. Touche le micro pour en dicter une.') + '</div>';
    h += '</div></div>';
    if (revs.length && !S.filter) {
      h += '<div class="card" style="padding-bottom:6px"><h2>Rentrées ponctuelles</h2><div class="list">' + revs.map(rowHTML).join('') + '</div></div>';
    }
    $('v-mois').innerHTML = h;
  }
  function rowHTML(i) {
    const rev = i.type === 'rev';
    const meta = esc(i.cat) + ' · ' + (i.per > 0 ? esc(PER_TXT[i.per].toLowerCase()) : esc(dayLabel(i.date))) + (i.goal ? ' · payé par un projet' : '');
    return '<button type="button" class="item" data-act="edit" data-id="' + esc(i.id) + '">' + catIcon(i.cat)
      + '<span class="txt"><span class="t1">' + esc(i.label) + '</span><span class="t2">' + meta + '</span></span>'
      + '<span class="amt' + (rev ? ' pos' : '') + '">' + (rev ? '+' : '') + eur(C.amountFor(i, C.keyOf(S.n))) + '</span></button>';
  }

  /* ---------- Prévision ---------- */
  function renderPrev() {
    const t = today(), c0 = cur();
    const est = +cfg.budget > 0 ? +cfg.budget : C.autoEst(D, c0);
    const DS = S.sim ? D.concat([{ id: '_sim', type: 'var', per: 0, label: 'Simulation', cat: 'Autre', amount: S.sim.amount, date: C.keyOf(S.sim.n) + '-15' }]) : D;
    const sol = cfg.solde && typeof cfg.solde.v === 'number' ? cfg.solde : null;
    const N = 6;
    let vals, valsBase, title;
    if (sol) {
      const b = C.balances(DS, sol, t, est, N), b0 = C.balances(D, sol, t, est, N);
      vals = []; valsBase = [];
      for (let k = 0; k < N; k++) { vals.push(b[c0 + k]); valsBase.push(b0[c0 + k]); }
      title = 'Solde en fin de mois';
    } else {
      vals = []; valsBase = [];
      for (let k = 0; k < N; k++) { vals.push(C.monthPlan(DS, c0 + k, t, est).reste); valsBase.push(C.monthPlan(D, c0 + k, t, est).reste); }
      title = 'Reste prévu chaque mois';
    }
    const mx = Math.max(1, ...vals.map((v) => Math.abs(v)), ...valsBase.map((v) => Math.abs(v)));
    const avg = vals.reduce((x, v) => x + v, 0) / N;
    let h = '<div class="head"><h1>Prévision</h1><button type="button" class="icon-btn" data-act="go" data-v="reg" aria-label="Réglages et données">' + svg(SVG.gear) + '</button></div>';
    h += '<div class="card"><div class="row-h"><h2>' + title + '</h2><span class="muted small">6 mois</span></div>';
    if (!D.length) h += '<div class="empty">Ajoute ton salaire et tes charges pour voir ta prévision.</div>';
    else {
      h += '<div class="bars">' + vals.map((v, k) => {
        const low = v < 0 ? 'neg' : '';
        const simd = S.sim && Math.abs(v - valsBase[k]) > 0.5 ? ' sim' : '';
        return '<div class="col"><div class="v">' + (v < 0 ? '−' : '') + (Math.abs(v) >= 1000 ? (Math.abs(v) / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' k' : eur0(Math.abs(v))) + '</div><div class="b ' + low + simd + '" style="height:' + Math.max(4, Math.abs(v) / mx * 120).toFixed(0) + 'px"></div></div>';
      }).join('') + '</div><div class="blabels">' + vals.map((v, k) => '<div>' + mShort(c0 + k) + '</div>').join('') + '</div>';
      const worst = vals.reduce((a, v, k) => (v < vals[a] ? k : a), 0);
      h += '<div class="muted small">Mois le plus serré : ' + esc(monthName(c0 + worst)) + ' (' + (vals[worst] < 0 ? '−' : '') + eur0(Math.abs(vals[worst])) + ').'
        + (sol ? '' : ' Indique ton solde dans Réglages pour voir le solde du compte.') + '</div>';
      if (!(est > 0)) h += '<div class="warn">Aucune dépense courante comptée pour les mois à venir : la prévision est trop optimiste. Fixe un budget dans Réglages.</div>';
      else if (!(+cfg.budget > 0)) h += '<div class="muted small">Dépenses courantes comptées : ' + eur0(est) + ' par mois (ta moyenne récente).</div>';
    }
    // Et si…
    h += '<div style="border-top:1px solid var(--line);padding-top:12px;display:flex;flex-direction:column;gap:10px"><div style="font-weight:600">Et si…</div>';
    if (S.sim) {
      const diff = vals.map((v, k) => v - valsBase[k]);
      const minV = Math.min(...vals), minK = vals.indexOf(minV);
      h += '<div class="' + (minV < 0 ? 'warn' : 'okbox') + '">Achat de ' + eur0(S.sim.amount) + ' en ' + esc(monthName(S.sim.n)) + ' : ' + (minV < 0 ? 'ton compte passerait à découvert en ' + esc(monthName(c0 + minK)) + ' (−' + eur0(-minV) + ').' : 'le point le plus bas serait ' + eur0(minV) + ' en ' + esc(monthName(c0 + minK)) + '. Ça passe.') + '</div>'
        + '<div class="btns"><button type="button" class="btn" data-act="sim-off">Retirer</button><button type="button" class="btn pri" data-act="sim-keep">L\'ajouter pour de vrai</button></div>';
      void diff;
    } else {
      h += '<div class="grid2"><label class="field"><span>Montant (€)</span><input id="sim-a" type="number" inputmode="decimal" min="0" step="1" placeholder="800"></label>'
        + '<label class="field"><span>Mois</span><select id="sim-m">' + [0, 1, 2, 3, 4, 5].map((k) => '<option value="' + (c0 + k) + '">' + esc(cap(monthName(c0 + k))) + '</option>').join('') + '</select></label></div>'
        + '<button type="button" class="btn" data-act="sim-on">Simuler un achat</button>';
    }
    h += '</div></div>';

    // Dépenses espacées
    const up = C.upcoming(D, c0, t), prov = C.provision(D, c0);
    h += '<div class="card"><div class="row-h"><h2>Dépenses espacées et prévues</h2>' + (prov > 0 ? '<span class="muted small">à prévoir ' + eur0(prov) + '/mois</span>' : '') + '</div>';
    h += up.length ? '<div class="list">' + up.map((u) => '<button type="button" class="item" data-act="edit" data-id="' + esc(u.line.id) + '">' + catIcon(u.line.cat) + '<span class="txt"><span class="t1">' + esc(u.line.label) + '</span><span class="t2">' + esc(u.per ? PER_TXT[u.per].toLowerCase() : 'une fois') + ' · ' + esc(monthName(u.n, true)) + '</span></span><span class="amt">' + eur(u.amount) + '</span></button>').join('') + '</div>'
      : '<div class="empty">Rien de prévu. Ajoute une dépense avec « tous les 2, 3, 6 ou 12 mois », ou une dépense datée dans le futur.</div>';
    h += '</div>';

    // Épargne
    h += '<div class="card"><div class="row-h"><h2>Épargne et projets d\'achat</h2><button type="button" class="btn link" data-act="goal-new">+ Nouveau</button></div>';
    const gs = cfg.goals;
    if (!gs.length) h += '<div class="empty">Crée un projet (un achat précis, des vacances, un fonds d\'urgence) : l\'appli calcule combien mettre de côté chaque mois.</div>';
    gs.forEach((g) => {
      const need = C.goalNeed(g, c0);
      const pct = Math.min(100, (g.saved || 0) / g.amount * 100);
      let line;
      if (g.done) line = 'Acheté' + (g.doneDate ? ' le ' + dayLabel(g.doneDate) : '') + '.';
      else if (need.done) line = 'Objectif atteint.';
      else if (need.months === null) line = 'Sans date · il manque ' + eur0(need.left);
      else if (need.late) line = 'Date dépassée · il manque ' + eur0(need.left);
      else line = 'Pour ' + monthName(C.ymOf(g.by + '-01'), true) + ' : ' + eur0(need.perMonth) + '/mois';
      h += '<button type="button" class="item" style="flex-direction:column;align-items:stretch;gap:6px" data-act="goal" data-id="' + esc(g.id) + '">'
        + '<span class="kv"><span style="display:flex;align-items:center;gap:8px">' + esc(g.label) + (g.kind === 'achat' ? ' <span class="tag">Achat</span>' : '') + '</span><span>' + eur0(g.saved || 0) + ' / ' + eur0(g.amount) + '</span></span>'
        + '<span class="prog"><i style="width:' + pct.toFixed(1) + '%;' + (g.kind === 'achat' ? 'background:#7357C8' : '') + '"></i></span><span class="t2">' + esc(line) + '</span></button>';
    });
    const totalNeed = gs.reduce((x, g) => { const nd = C.goalNeed(g, c0); return x + (!g.done && nd.perMonth ? nd.perMonth : 0); }, 0);
    if (totalNeed > 0) h += '<div class="muted small">Tes projets demandent ' + eur0(totalNeed) + ' par mois.</div>';
    h += '</div>';
    $('v-prev').innerHTML = h;
  }

  /* ---------- Réglages ---------- */
  function renderReg() {
    const sol = soldeNow();
    let h = '<div class="head"><div style="display:flex;align-items:center;gap:4px"><button type="button" class="icon-btn plain" data-act="go" data-v="mois" aria-label="Retour" style="margin-left:-10px">' + svg(SVG.left) + '</button><h1>Réglages et données</h1></div></div>';

    h += '<div class="card"><h2>Comparer avec ma banque</h2>';
    h += sol !== null ? '<div class="muted">Solde selon l\'appli : <b style="color:var(--tx)">' + eur(sol) + '</b></div>' : '<div class="muted">Indique le solde affiché par ta banque aujourd\'hui. L\'appli le fera vivre avec tes dépenses.</div>';
    h += '<label class="field"><span>Solde affiché par ta banque (€)</span><input id="bank" type="number" inputmode="decimal" step="0.01" placeholder="' + (sol !== null ? sol.toFixed(2).replace('.', ',') : '0,00') + '"></label><div id="bank-out"></div>';
    h += '<div class="btns" id="bank-btns">' + (sol !== null ? '<button type="button" class="btn" data-act="bank-gap">Noter l\'écart</button>' : '') + '<button type="button" class="btn pri" data-act="bank-set">Caler le solde</button></div></div>';

    // Revenus et charges récurrentes
    const rec = D.filter((i) => i.per > 0 || (i.type === 'fixe')).filter((i) => !(i.end && C.ymOf(i.end + '-01') < cur()));
    rec.sort((a, b) => (a.type === 'rev' ? 0 : 1) - (b.type === 'rev' ? 0 : 1) || b.amount - a.amount);
    h += '<div class="card" style="padding-bottom:6px"><div class="row-h"><h2>Revenus et charges qui reviennent</h2><button type="button" class="btn link" data-act="new-rec">+ Ajouter</button></div><div class="list">';
    h += rec.length ? rec.map((i) => {
      const rev = i.type === 'rev';
      return '<button type="button" class="item" data-act="edit" data-id="' + esc(i.id) + '">' + catIcon(i.cat) + '<span class="txt"><span class="t1">' + esc(i.label) + '</span><span class="t2">' + esc(PER_TXT[i.per] || 'Une fois') + ' · le ' + (+i.date.slice(8, 10)) + (i.end ? ' · jusqu\'à ' + esc(monthName(C.ymOf(i.end + '-01'), true)) : '') + (i.variable ? ' · variable' : '') + '</span></span><span class="amt' + (rev ? ' pos' : '') + '">' + (rev ? '+' : '') + eur(i.amount) + '</span></button>';
    }).join('') : '<div class="empty">Rien pour l\'instant.</div>';
    h += '</div></div>';

    h += '<div class="card"><h2>Budget des dépenses courantes</h2><div class="muted">Facultatif. Sans budget, le reste à vivre part de tes revenus moins tes charges. Avec un budget, le reste est ce que tu t\'autorises à dépenser, et la différence est épargnée.</div>'
      + '<label class="field"><span>Budget par mois (€)</span><input id="budget" type="number" inputmode="decimal" min="0" step="10" value="' + (+cfg.budget > 0 ? +cfg.budget : '') + '" placeholder="Pas de budget"></label></div>';

    const lastB = cfg.lastBackup ? new Date(cfg.lastBackup).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : null;
    h += '<div class="card"><h2>Mes données</h2><div class="muted">Elles sont uniquement sur ce téléphone. Si tu le perds ou effaces les données de Chrome, elles sont perdues : sauvegarde régulièrement et range le fichier dans Google Drive ou envoie-le toi par mail.</div>'
      + '<div class="' + (lastB ? 'muted small' : 'warn') + '">' + (lastB ? 'Dernière sauvegarde : ' + esc(lastB) : 'Aucune sauvegarde pour l\'instant.') + '</div>'
      + '<button type="button" class="btn pri" data-act="backup">Sauvegarder maintenant</button>'
      + '<button type="button" class="btn" data-act="import">Importer (« Mon budget » ou une sauvegarde)</button>'
      + '<button type="button" class="btn" data-act="csv">Exporter en CSV</button>'
      + '<div class="muted small">' + D.length + ' lignes · ' + Object.keys(cfg.learned).length + ' mots retenus</div>'
      + '<button type="button" class="btn link" data-act="forget" style="align-self:flex-start">Oublier les mots retenus</button></div>';

    h += '<div class="card"><h2>Apparence</h2><div class="seg" role="group" aria-label="Thème">'
      + [['auto', 'Comme Android'], ['light', 'Clair'], ['dark', 'Sombre']].map(([v, l]) => '<button type="button" data-act="theme" data-v="' + v + '" class="' + ((cfg.theme || 'auto') === v ? 'on' : '') + '">' + l + '</button>').join('') + '</div></div>';

    h += '<div class="card"><h2>Astuce</h2><div class="muted">Appui long sur l\'icône de l\'appli : « Dicter une dépense » ou « Saisie au clavier ». Appui long sur le bouton micro : saisie au clavier.</div></div>';
    h += '<button type="button" class="btn danger" data-act="wipe">Tout effacer</button>';
    h += '<div class="muted small" style="text-align:center">Budget ' + VERSION + ' · rien ne quitte ce téléphone, sauf la dictée (voir Réglages Android).</div>';
    $('v-reg').innerHTML = h;
    const bank = $('bank');
    bank.oninput = () => {
      const v = parseFloat(String(bank.value).replace(',', '.'));
      const out = $('bank-out');
      if (!isFinite(v) || sol === null) { out.innerHTML = ''; return; }
      const gap = sol - v;
      out.innerHTML = Math.abs(gap) < 0.01 ? '<div class="okbox">Tout correspond.</div>' : '<div class="warn">Écart de ' + eur(Math.abs(gap)) + '. ' + (gap > 0 ? 'Une dépense a peut-être été oubliée.' : 'Une rentrée n\'a peut-être pas été notée.') + '</div>';
    };
    $('budget').onchange = (e) => { const v = parseFloat(e.target.value); if (isFinite(v) && v > 0) cfg.budget = v; else delete cfg.budget; save(); toast('Budget enregistré.'); };
  }

  /* ---------- Feuilles (saisie, modification…) ---------- */
  function openSheet(kind, data) {
    S.sheet = Object.assign({ kind }, data || {});
    $('sheet-wrap').hidden = false;
    renderSheet();
  }
  let ignorePop = false;
  function closeSheet(fromPop) {
    stopListening();
    const had = !!S.sheet;
    S.sheet = null;
    if (had && fromPop !== true && history.state && history.state.sheet) { ignorePop = true; history.back(); }
    $('sheet-wrap').hidden = true;
    $('sheet').innerHTML = '';
  }
  function renderSheet() {
    const sh = S.sheet; if (!sh) return;
    const el = $('sheet');
    if (sh.kind === 'ecoute') el.innerHTML = sheetEcoute(sh);
    else if (sh.kind === 'clavier') el.innerHTML = sheetClavier(sh);
    else if (sh.kind === 'verif') el.innerHTML = sheetVerif(sh);
    else if (sh.kind === 'edit') el.innerHTML = sheetEdit(sh);
    else if (sh.kind === 'goal') el.innerHTML = sheetGoal(sh);
    else if (sh.kind === 'confirm') el.innerHTML = sheetConfirm(sh);
    el.setAttribute('aria-label', { ecoute: 'Dictée', clavier: 'Saisie au clavier', verif: 'Vérifier', edit: 'Modifier', goal: 'Projet', confirm: 'Montant réel' }[sh.kind]);
  }

  /* Dictée */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null;
  function sheetEcoute(sh) {
    const on = sh.state === 'on';
    return '<div class="listen"><div class="muted" style="text-align:center">' + esc(sh.msg || (on ? 'Je t\'écoute… je m\'arrête quand tu te tais' : (SR ? 'Touche le micro et parle' : 'Écris ta dépense, ou utilise le micro de ton clavier'))) + '</div>'
      + (SR ? '<button type="button" class="mic' + (on ? ' on' : '') + '" data-act="mic" aria-label="' + (on ? 'Arrêter' : 'Parler') + '">' + svg(SVG.mic) + '</button>' : '')
      + '<div class="heard" id="heard">' + (sh.heard ? '« ' + esc(sh.heard) + ' »' : '') + '</div></div>'
      + '<div class="field"><span>Ou écris</span><input id="say-txt" type="text" enterkeyhint="done" autocomplete="off" placeholder="courses 42,50 hier, café 2"></div>'
      + '<div class="muted small" style="text-align:center">Exemples : « resto 18,50 et parking 4 », « loyer 450 tous les mois », « planches 85 € samedi »</div>'
      + '<div class="btns"><button type="button" class="btn" data-act="close-sheet">Annuler</button><button type="button" class="btn" data-act="to-clavier">Au clavier</button><button type="button" class="btn pri" data-act="say-ok">Valider</button></div>';
  }
  function startListening() {
    if (!SR) return;
    stopListening();
    try {
      rec = new SR();
      rec.lang = 'fr-FR'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
      let finalText = '';
      rec.onresult = (e) => {
        let interim = '';
        for (let k = e.resultIndex; k < e.results.length; k++) {
          const r = e.results[k];
          if (r.isFinal) finalText += r[0].transcript; else interim += r[0].transcript;
        }
        if (S.sheet && S.sheet.kind === 'ecoute') { S.sheet.heard = (finalText + ' ' + interim).trim(); const hd = $('heard'); if (hd) hd.textContent = S.sheet.heard ? '« ' + S.sheet.heard + ' »' : ''; }
      };
      rec.onerror = (e) => {
        if (!S.sheet || S.sheet.kind !== 'ecoute') return;
        const msg = { 'not-allowed': 'Micro refusé. Autorise-le dans les réglages du site, ou écris.', 'service-not-allowed': 'Dictée indisponible. Écris, ou utilise le micro du clavier.', 'no-speech': 'Je n\'ai rien entendu. Touche le micro pour réessayer.', 'network': 'Dictée impossible sans connexion. Utilise le micro du clavier (il marche hors ligne si le français est téléchargé) ou écris.', 'audio-capture': 'Aucun micro trouvé.' }[e.error];
        S.sheet.state = 'off'; S.sheet.msg = msg || 'La dictée s\'est arrêtée.'; S.sheet.failed = true; renderSheet();
      };
      rec.onend = () => {
        rec = null;
        if (!S.sheet || S.sheet.kind !== 'ecoute') return;
        const text = (S.sheet.heard || '').trim();
        if (S.sheet.failed) return;
        if (text) handleText(text, true);
        else { S.sheet.state = 'off'; S.sheet.msg = 'Je n\'ai rien entendu. Touche le micro pour réessayer.'; renderSheet(); }
      };
      rec.start();
      S.sheet.state = 'on'; S.sheet.msg = ''; S.sheet.failed = false; S.sheet.heard = '';
      renderSheet();
    } catch (e) {
      rec = null; S.sheet.state = 'off'; S.sheet.msg = 'Touche le micro pour parler.'; renderSheet();
    }
  }
  function stopListening() { if (rec) { const r = rec; rec = null; try { r.onend = null; r.abort(); } catch (e) { /* rien */ } } }

  /* Une phrase devient des dépenses : ajout direct si tout est clair, sinon vérification. */
  function handleText(text, spoken) {
    const items = C.parseSpeech(text, today(), cfg.learned);
    if (!items.length) {
      if (S.sheet && S.sheet.kind === 'ecoute') { S.sheet.state = 'off'; S.sheet.msg = 'Je n\'ai pas trouvé de montant dans « ' + text + ' ». Réessaie avec un prix.'; renderSheet(); }
      return;
    }
    const clear = items.every((i) => i.sure);
    if (clear) addItems(items);
    else openSheet('verif', { items, heard: spoken ? text : '' });
  }
  function addItems(items) {
    const t = Date.now();
    const made = items.map((it, k) => {
      const o = { id: uid(), type: it.type, per: it.per || 0, label: it.label, amount: it.amount, cat: it.cat, date: it.date || today(), created: t + k };
      return o;
    });
    made.forEach(put); save();
    closeSheet();
    S.lastIds = made.map((o) => o.id);
    S.view = 'mois'; S.n = cur(); S.filter = null;
    render();
    const total = made.reduce((x, o) => x + o.amount, 0);
    const txt = made.length > 1 ? made.length + ' dépenses ajoutées : ' + eur(total) : 'Ajouté : ' + made[0].label + ', ' + eur(made[0].amount);
    toast(txt, [
      { label: 'Modifier', run: () => { const id = S.lastIds[0]; if (made.length > 1) openSheet('verif', { items: made.map((o) => Object.assign({}, o)), replace: S.lastIds.slice() }); else openEdit(id); } },
      { label: 'Annuler', hl: true, run: () => { S.lastIds.forEach(drop); save(); S.lastIds = []; render(); toast('Annulé.'); } }
    ]);
  }

  /* Vérification d'une ou plusieurs dépenses comprises */
  function catOptions(sel, type) {
    const list = type === 'rev' ? C.CATS_REV : C.CATS_DEP;
    const all = list.indexOf(sel) < 0 && sel ? list.concat([sel]) : list;
    return all.map((c) => '<option' + (c === sel ? ' selected' : '') + '>' + esc(c) + '</option>').join('');
  }
  function sheetVerif(sh) {
    return '<div class="row-h" style="display:flex;justify-content:space-between;align-items:center"><h2>Vérifie avant d\'ajouter</h2><button type="button" class="icon-btn plain" data-act="close-sheet" aria-label="Fermer">' + svg(SVG.close) + '</button></div>'
      + (sh.heard ? '<div class="muted small">Entendu : « ' + esc(sh.heard) + ' »</div>' : '')
      + sh.items.map((it, k) => '<div class="pitem" data-k="' + k + '"><div class="grid2"><label class="field"><span>Libellé</span><input type="text" data-f="label" value="' + esc(it.label) + '"></label>'
        + '<label class="field"><span>Montant (€)</span><input type="number" inputmode="decimal" step="0.01" data-f="amount" value="' + it.amount + '"></label></div>'
        + '<div class="grid2"><label class="field"><span>Catégorie' + (it.sure === false ? ' (à choisir)' : '') + '</span><select data-f="cat">' + catOptions(it.cat, it.type) + '</select></label>'
        + '<label class="field"><span>Date</span><input type="date" data-f="date" value="' + esc(it.date) + '"></label></div>'
        + (it.per ? '<div class="muted small">' + esc(PER_TXT[it.per]) + '</div>' : '')
        + (sh.items.length > 1 ? '<button type="button" class="btn link" data-act="verif-del" data-k="' + k + '" style="align-self:flex-start;color:var(--neg)">Retirer</button>' : '') + '</div>').join('')
      + '<div class="btns"><button type="button" class="btn" data-act="close-sheet">Annuler</button><button type="button" class="btn pri grow" data-act="verif-ok">' + (sh.items.length > 1 ? 'Tout ajouter' : 'Ajouter') + '</button></div>';
  }
  function readVerif() {
    const sh = S.sheet;
    document.querySelectorAll('#sheet .pitem').forEach((box) => {
      const it = sh.items[+box.getAttribute('data-k')];
      box.querySelectorAll('[data-f]').forEach((inp) => {
        const f = inp.getAttribute('data-f');
        if (f === 'amount') it.amount = Math.round(parseFloat(String(inp.value).replace(',', '.')) * 100) / 100;
        else it[f] = inp.value;
      });
    });
  }

  /* Saisie au clavier */
  const kpAmount = (d) => { const v = parseFloat(String(d || '').replace(',', '.')); return isFinite(v) ? Math.round(v * 100) / 100 : 0; };
  function frequent() {
    const cnt = {};
    D.filter((i) => i.type === 'var' && i.per === 0).slice(-400).forEach((i) => { const k = i.label; cnt[k] = cnt[k] || { label: i.label, cat: i.cat, n: 0 }; cnt[k].n++; });
    let list = Object.values(cnt).sort((a, b) => b.n - a.n).slice(0, 8);
    const defaults = [['Courses', 'Courses'], ['Boulangerie', 'Courses'], ['Café', 'Restaurants'], ['Resto', 'Restaurants'], ['Essence', 'Transport'], ['Ébénisterie', 'Ébénisterie'], ['Pharmacie', 'Santé'], ['Sortie', 'Loisirs']];
    for (const [l, c] of defaults) { if (list.length >= 8) break; if (!list.some((x) => x.label.toLowerCase() === l.toLowerCase())) list.push({ label: l, cat: c }); }
    return list;
  }
  function sheetClavier(sh) {
    const amt = kpAmount(sh.digits);
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '⌫'];
    return '<div style="display:flex;justify-content:space-between;align-items:center"><h2>Saisie rapide</h2><button type="button" class="icon-btn plain" data-act="close-sheet" aria-label="Fermer">' + svg(SVG.close) + '</button></div>'
      + '<div class="amount" aria-live="polite">' + (sh.digits ? esc(sh.digits) + ' €' : '0 €') + '</div>'
      + '<div class="keys">' + keys.map((k) => '<button type="button" data-act="key" data-k="' + k + '" aria-label="' + (k === '⌫' ? 'Effacer' : (k === ',' ? 'Virgule' : k)) + '">' + k + '</button>').join('') + '</div>'
      + '<div class="flabel">' + (amt > 0 ? 'Touche un libellé pour ajouter' : 'Tape le montant, puis touche un libellé') + '</div>'
      + '<div class="chips">' + frequent().map((f, k) => '<button type="button" class="chip" data-act="freq" data-k="' + k + '"' + (amt > 0 ? '' : ' disabled style="opacity:.5"') + '><span class="dot" style="background:' + colorOf(f.cat) + '"></span>' + esc(f.label) + '</button>').join('')
      + '<button type="button" class="chip" data-act="freq-other">Autre…</button></div>';
  }

  /* Modification d'une ligne */
  function openEdit(id, preset) {
    const base = id ? D.find((x) => x.id === id) : null;
    if (id && !base) return;
    const n = S.n, key = C.keyOf(n);
    const it = base ? Object.assign({}, base, { amount: C.amountFor(base, key) }) : Object.assign({ id: null, type: 'var', per: 0, label: '', amount: '', cat: 'Courses', date: today() }, preset || {});
    openSheet('edit', { it, scope: 'from', isNew: !base });
  }
  function sheetEdit(sh) {
    const it = sh.it, isRec = it.per > 0, isNew = sh.isNew;
    const base = !isNew ? D.find((x) => x.id === it.id) : null;
    const showScope = base && base.per > 0 && C.ymOf(base.date) < S.n;
    const goalsA = cfg.goals.filter((g) => !g.done || g.id === it.goal);
    let h = '<div style="display:flex;justify-content:space-between;align-items:center"><h2>' + (isNew ? 'Nouvelle ligne' : 'Modifier') + '</h2><button type="button" class="icon-btn plain" data-act="close-sheet" aria-label="Fermer">' + svg(SVG.close) + '</button></div>';
    h += '<div class="seg" role="group" aria-label="Type">' + [['var', 'Dépense'], ['fixe', 'Charge fixe'], ['rev', 'Revenu']].map(([v, l]) => '<button type="button" data-act="ed-type" data-v="' + v + '" class="' + (it.type === v ? 'on' : '') + '">' + l + '</button>').join('') + '</div>';
    if (showScope) {
      h += '<div class="field"><span>Appliquer la modification à</span><div class="seg">' + [['one', 'Ce mois'], ['from', 'À partir de ce mois'], ['all', 'Toutes']].map(([v, l]) => '<button type="button" data-act="ed-scope" data-v="' + v + '" class="' + (sh.scope === v ? 'on' : '') + '">' + l + '</button>').join('') + '</div></div>';
    }
    const onlyAmount = showScope && sh.scope === 'one';
    h += '<div class="grid2"><label class="field"><span>Libellé</span><input id="ed-label" type="text" value="' + esc(it.label) + '"' + (onlyAmount ? ' disabled' : '') + ' placeholder="Ex. Loyer"></label>'
      + '<label class="field"><span>Montant (€)</span><input id="ed-amount" type="number" inputmode="decimal" step="0.01" min="0" value="' + (it.amount === '' ? '' : it.amount) + '"></label></div>';
    if (!onlyAmount) {
      const cats = it.type === 'rev' ? C.CATS_REV : C.CATS_DEP;
      const allC = cats.indexOf(it.cat) < 0 && it.cat ? cats.concat([it.cat]) : cats;
      h += '<div class="field"><span>Catégorie</span><div class="chips">' + allC.map((c) => '<button type="button" class="chip' + (c === it.cat ? ' on' : '') + '" data-act="ed-cat" data-v="' + esc(c) + '"><span class="dot" style="background:' + colorOf(c) + '"></span>' + esc(c) + '</button>').join('') + '</div></div>';
      h += '<div class="field"><span>Revient</span><div class="chips">' + C.PERS.map((p) => '<button type="button" class="chip' + ((it.per || 0) === p ? ' on' : '') + '" data-act="ed-per" data-v="' + p + '">' + PER_SHORT[p] + '</button>').join('') + '</div></div>';
      h += '<div class="grid2"><label class="field"><span>' + (isRec ? 'Premier prélèvement' : 'Date') + '</span><input id="ed-date" type="date" value="' + esc(it.date) + '"' + (showScope && sh.scope !== 'all' ? ' disabled' : '') + '></label>'
        + (isRec ? '<label class="field"><span>Jusqu\'à (facultatif)</span><input id="ed-end" type="month" value="' + esc(it.end || '') + '"></label>' : '<span></span>') + '</div>';
      if (it.type === 'fixe' || (isRec && it.type === 'var')) h += '<label class="check">Montant variable (à confirmer chaque fois)<input id="ed-var" type="checkbox"' + (it.variable ? ' checked' : '') + '></label>';
      if (it.type === 'var' && !isRec && goalsA.length) {
        h += '<label class="field"><span>Payé avec l\'argent d\'un projet</span><select id="ed-goal"><option value="">Non, sur mon budget du mois</option>' + goalsA.map((g) => '<option value="' + esc(g.id) + '"' + (it.goal === g.id ? ' selected' : '') + '>' + esc(g.label) + '</option>').join('') + '</select></label>';
      }
    }
    h += '<div class="btns">' + (isNew ? '<button type="button" class="btn" data-act="close-sheet">Annuler</button>' : '<button type="button" class="btn danger" data-act="ed-del">' + (base && base.per > 0 && C.ymOf(base.date) < S.n ? 'Arrêter' : 'Supprimer') + '</button>')
      + '<button type="button" class="btn pri grow" data-act="ed-save">Enregistrer</button></div>';
    if (!isNew && base && base.per > 0 && C.ymOf(base.date) < S.n) h += '<div class="muted small">« Arrêter » garde les mois passés et supprime à partir de ' + esc(monthName(S.n)) + '.</div>';
    return h;
  }
  function readEdit() {
    const it = S.sheet.it;
    const v = (id) => { const el = $(id); return el ? el.value : undefined; };
    if (v('ed-label') !== undefined && !$('ed-label').disabled) it.label = v('ed-label').trim();
    const a = parseFloat(String(v('ed-amount') || '').replace(',', '.'));
    it.amount = isFinite(a) ? Math.round(a * 100) / 100 : '';
    if ($('ed-date') && !$('ed-date').disabled) it.date = v('ed-date') || it.date;
    if ($('ed-end')) it.end = v('ed-end') || undefined;
    if ($('ed-var')) it.variable = $('ed-var').checked || undefined;
    if ($('ed-goal')) it.goal = v('ed-goal') || undefined;
  }
  function saveEdit() {
    readEdit();
    const sh = S.sheet, it = sh.it;
    if (!(it.amount > 0)) { toast('Saisis un montant supérieur à 0.'); return; }
    const base = !sh.isNew ? D.find((x) => x.id === it.id) : null;
    const showScope = base && base.per > 0 && C.ymOf(base.date) < S.n;
    const key = C.keyOf(S.n);
    if (!it.label && !(showScope && sh.scope === 'one')) { toast('Donne un libellé.'); return; }
    const clean = (o) => { const r = {}; Object.keys(o).forEach((k) => { if (o[k] !== undefined && o[k] !== '') r[k] = o[k]; }); if (!(r.per > 0)) { delete r.end; } if (r.type === 'rev' || r.per > 0) delete r.goal; if (r.type !== 'fixe' && !(r.per > 0)) delete r.variable; return r; };
    if (!base) {
      put(clean(Object.assign({}, it, { id: uid(), created: Date.now() })));
    } else if (showScope && sh.scope === 'one') {
      put(Object.assign({}, base, { ov: Object.assign({}, base.ov, { [key]: it.amount }) }));
    } else if (showScope && sh.scope === 'from') {
      put(Object.assign({}, base, { end: C.keyOf(S.n - 1) }));
      const day = C.pad(Math.min(28, parseInt(base.date.slice(8, 10), 10) || 1));
      const nw = clean(Object.assign({}, it, { id: uid(), date: key + '-' + day, ov: undefined, created: Date.now() }));
      put(nw);
    } else {
      const merged = clean(Object.assign({}, base, it));
      if (base.ov && base.amount !== it.amount && !showScope) delete merged.ov;
      put(merged);
    }
    if (it.label && it.cat) learn(it.label, it.cat);
    if (it.goal) {
      const g = cfg.goals.find((x) => x.id === it.goal);
      if (g && g.kind === 'achat' && !g.done && !base) { g.done = true; g.doneDate = it.date; }
    }
    save(); closeSheet(); render(); toast('Enregistré.');
  }
  function deleteEdit() {
    const it = S.sheet.it, base = D.find((x) => x.id === it.id);
    if (!base) return;
    const stop = base.per > 0 && C.ymOf(base.date) < S.n;
    const snapshot = Object.assign({}, base);
    if (stop) put(Object.assign({}, base, { end: C.keyOf(S.n - 1) })); else drop(base.id);
    save(); closeSheet(); render();
    toast(stop ? 'Arrêté à partir de ' + monthName(S.n) + '.' : 'Supprimé : ' + base.label, [{ label: 'Annuler', hl: true, run: () => { put(snapshot); save(); render(); } }]);
  }

  /* Montant réel d'une facture variable */
  function sheetConfirm(sh) {
    const l = D.find((x) => x.id === sh.id);
    if (!l) return '';
    return '<h2>' + esc(l.label) + '</h2><div class="muted">Montant prévu : ' + eur(C.amountFor(l, C.keyOf(S.n))) + '. Quel montant a vraiment été prélevé ?</div>'
      + '<label class="field"><span>Montant réel (€)</span><input id="cf-a" type="number" inputmode="decimal" step="0.01" min="0" value="' + C.amountFor(l, C.keyOf(S.n)) + '"></label>'
      + '<div class="btns"><button type="button" class="btn" data-act="close-sheet">Annuler</button><button type="button" class="btn pri grow" data-act="cf-ok">Confirmer</button></div>';
  }

  /* Projets d'épargne */
  function sheetGoal(sh) {
    const g = sh.g;
    let h = '<div style="display:flex;justify-content:space-between;align-items:center"><h2>' + (sh.isNew ? 'Nouveau projet' : esc(g.label)) + '</h2><button type="button" class="icon-btn plain" data-act="close-sheet" aria-label="Fermer">' + svg(SVG.close) + '</button></div>';
    h += '<div class="seg" role="group" aria-label="Type de projet">' + [['achat', 'Achat précis'], ['epargne', 'Épargne']].map(([v, l]) => '<button type="button" data-act="g-kind" data-v="' + v + '" class="' + (g.kind === v ? 'on' : '') + '">' + l + '</button>').join('') + '</div>';
    h += '<label class="field"><span>Nom</span><input id="g-label" type="text" maxlength="60" value="' + esc(g.label) + '" placeholder="' + (g.kind === 'achat' ? 'Ex. Scie sur table' : 'Ex. Fonds d\'urgence') + '"></label>'
      + '<div class="grid2"><label class="field"><span>Montant visé (€)</span><input id="g-amount" type="number" inputmode="decimal" min="0" step="1" value="' + (g.amount || '') + '"></label>'
      + '<label class="field"><span>Pour (facultatif)</span><input id="g-by" type="month" value="' + esc(g.by || '') + '"></label></div>'
      + '<label class="field"><span>Déjà mis de côté (€)</span><input id="g-saved" type="number" inputmode="decimal" min="0" step="1" value="' + (g.saved || '') + '"></label>';
    if (!sh.isNew) {
      h += '<div class="grid2"><label class="field"><span>Ajouter (€)</span><input id="g-add" type="number" inputmode="decimal" min="0" step="1" placeholder="50"></label><button type="button" class="btn" style="align-self:flex-end" data-act="g-add">Verser</button></div>';
      if (g.kind === 'achat' && !g.done) h += '<button type="button" class="btn" data-act="g-bought">C\'est acheté : ajouter la dépense</button><div class="muted small">La dépense sera payée par ce projet, sans toucher ton reste à vivre.</div>';
    }
    h += '<div class="btns">' + (sh.isNew ? '<button type="button" class="btn" data-act="close-sheet">Annuler</button>' : '<button type="button" class="btn danger" data-act="g-del">Supprimer</button>') + '<button type="button" class="btn pri grow" data-act="g-save">Enregistrer</button></div>';
    return h;
  }
  function readGoal() {
    const g = S.sheet.g;
    g.label = $('g-label').value.trim();
    g.amount = parseFloat($('g-amount').value) || 0;
    g.by = $('g-by').value || undefined;
    g.saved = parseFloat($('g-saved').value) || 0;
  }

  /* ---------- Sauvegarde, import, export ---------- */
  function download(name, text, type) {
    const blob = new Blob([text], { type });
    const file = typeof File !== 'undefined' ? new File([blob], name, { type }) : null;
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: name }).then(() => { done(); }).catch((e) => { if (e && e.name === 'AbortError') return; viaLink(); });
    } else viaLink();
    function viaLink() { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); done(); }
    function done() { if (type === 'application/json') { cfg.lastBackup = Date.now(); save(); render(); toast('Sauvegarde créée.'); } }
  }
  function backup() {
    download('budget-sauvegarde-' + today() + '.json', JSON.stringify({ version: 2, app: 'budget-pwa', exportedAt: new Date().toISOString(), lines: D, cfg }, null, 1), 'application/json');
  }
  function csv() {
    const T = { rev: 'Revenu', fixe: 'Charge fixe', var: 'Dépense' };
    const cell = (s) => { s = String(s == null ? '' : s); if (/^[=+\-@]/.test(s)) s = "'" + s; return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const rows = [['Type', 'Fréquence', 'Libellé', 'Catégorie', 'Montant (€)', 'Date', 'Fin']];
    D.slice().sort((a, b) => a.date.localeCompare(b.date)).forEach((i) => rows.push([T[i.type], PER_TXT[i.per] || '', i.label, i.cat, String(i.amount).replace('.', ','), i.date, i.end || '']));
    download('budget-' + today() + '.csv', '﻿' + rows.map((r) => r.map(cell).join(';')).join('\r\n'), 'text/csv');
  }
  const OK_D = /^\d{4}-\d{2}-\d{2}$/, OK_K = /^\d{4}-\d{2}$/;
  const numOK = (x) => typeof x === 'number' && isFinite(x) && x >= 0 && x < 1e9;
  function cleanLine(x) {
    if (!x || typeof x !== 'object') return null;
    if (['rev', 'fixe', 'var'].indexOf(x.type) < 0 || typeof x.label !== 'string' || !x.label.trim() || !numOK(x.amount) || !(x.amount > 0) || C.PERS.indexOf(+x.per) < 0 || typeof x.date !== 'string' || !OK_D.test(x.date)) return null;
    let cat = typeof x.cat === 'string' && x.cat.trim() ? x.cat.trim().slice(0, 60) : 'Autre';
    if (C.CAT_MAP[cat]) cat = C.CAT_MAP[cat];
    if (cat === 'Courses' && x.auto === 'fuel') cat = 'Transport';
    const o = { id: typeof x.id === 'string' && /^[A-Za-z0-9_\-.~:@+]{1,100}$/.test(x.id) ? x.id : uid(), type: x.type, per: +x.per, label: x.label.trim().slice(0, 120), amount: x.amount, cat, date: x.date };
    if (typeof x.end === 'string' && OK_K.test(x.end)) o.end = x.end;
    if (x.ov && typeof x.ov === 'object') { const ov = {}; Object.keys(x.ov).forEach((k) => { if (OK_K.test(k) && numOK(x.ov[k])) ov[k] = x.ov[k]; }); if (Object.keys(ov).length) o.ov = ov; }
    if (x.variable === true) o.variable = true;
    if (typeof x.goal === 'string') o.goal = x.goal;
    if (typeof x.created === 'number') o.created = x.created;
    return o;
  }
  function importObj(obj) {
    if (!obj || !Array.isArray(obj.lines) || obj.lines.length > 20000) throw new Error('format');
    const lines = obj.lines.map(cleanLine).filter(Boolean);
    lines.forEach(put);
    const c = obj.cfg && typeof obj.cfg === 'object' ? obj.cfg : {};
    if (numOK(c.budget) && c.budget > 0) cfg.budget = c.budget;
    if (c.solde && typeof c.solde === 'object' && typeof c.solde.v === 'number' && isFinite(c.solde.v) && OK_D.test(String(c.solde.d))) cfg.solde = { v: c.solde.v, d: c.solde.d };
    if (Array.isArray(c.goals)) {
      c.goals.slice(0, 50).forEach((g) => {
        if (!g || typeof g.label !== 'string' || !numOK(g.amount)) return;
        if (cfg.goals.some((x) => x.id === g.id)) return;
        cfg.goals.push({ id: typeof g.id === 'string' ? g.id : uid(), label: g.label.slice(0, 60), amount: g.amount, saved: numOK(g.saved) ? g.saved : 0, by: OK_K.test(String(g.by)) ? g.by : undefined, kind: g.kind === 'achat' ? 'achat' : (g.kind === 'epargne' ? 'epargne' : 'achat'), done: !!g.done, doneDate: g.doneDate });
      });
    }
    if (c.learned && typeof c.learned === 'object') Object.keys(c.learned).forEach((k) => { if (typeof c.learned[k] === 'string') cfg.learned[k] = c.learned[k]; });
    lines.forEach((l) => learn(l.label, l.cat));
    save(); render();
    toast(lines.length + ' lignes importées.');
  }
  $('file-in').onchange = (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = '';
    if (!f) return;
    if (f.size > 5000000) { toast('Fichier trop gros pour une sauvegarde de budget.'); return; }
    const r = new FileReader();
    r.onload = () => { try { importObj(JSON.parse(String(r.result))); } catch (x) { toast('Fichier illisible : choisis une sauvegarde .json.'); } };
    r.readAsText(f);
  };

  /* ---------- Événements ---------- */
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act], [data-go]');
    if (!b) return;
    if (b.hasAttribute('data-go')) { go(b.getAttribute('data-go')); return; }
    const act = b.getAttribute('data-act'), id = b.getAttribute('data-id'), v = b.getAttribute('data-v');
    const sh = S.sheet;
    switch (act) {
      case 'go': go(v); break;
      case 'month': S.n += +b.getAttribute('data-d'); S.filter = null; render(); break;
      case 'month-today': S.n = cur(); render(); break;
      case 'filter': { const c = b.getAttribute('data-c'); S.filter = !c || S.filter === c ? null : c; render(); break; }
      case 'edit': openEdit(id); break;
      case 'new-rec': openEdit(null, { type: 'fixe', per: 1, cat: 'Logement' }); break;
      case 'confirm': openSheet('confirm', { id }); break;
      case 'cf-ok': {
        const a = parseFloat($('cf-a').value); const l = D.find((x) => x.id === sh.id);
        if (l && a >= 0) { put(Object.assign({}, l, { ov: Object.assign({}, l.ov, { [C.keyOf(S.n)]: a }) })); save(); }
        closeSheet(); render(); break;
      }
      case 'bilan-ok': {
        const g = cfg.goals.find((x) => x.id === $('bilan-goal').value);
        const amount = +v;
        if (g) g.saved = (g.saved || 0) + amount;
        cfg.bilans = Object.assign({}, cfg.bilans, { [C.keyOf(cur() - 1)]: true });
        save(); render(); toast(eur0(amount) + ' versés sur ' + (g ? g.label : 'ton projet') + '.'); break;
      }
      case 'bilan-no': cfg.bilans = Object.assign({}, cfg.bilans, { [C.keyOf(cur() - 1)]: true }); save(); render(); break;
      case 'backup': backup(); break;
      case 'csv': csv(); break;
      case 'import': $('file-in').click(); break;
      case 'forget': cfg.learned = {}; save(); render(); toast('Mots retenus oubliés.'); break;
      case 'theme': cfg.theme = v === 'auto' ? undefined : v; save(); applyTheme(); render(); break;
      case 'wipe':
        if (confirm('Effacer toutes tes données de ce téléphone ? Fais une sauvegarde avant. Cette action est définitive.')) { D = []; cfg = { goals: [], learned: {} }; save(); render(); toast('Tout est effacé.'); }
        break;
      case 'bank-set': {
        const val = parseFloat(String($('bank').value).replace(',', '.'));
        if (!isFinite(val)) { toast('Saisis le solde affiché par ta banque.'); return; }
        cfg.solde = { v: val, d: today() }; save(); render(); toast('Solde calé sur celui de ta banque.'); break;
      }
      case 'bank-gap': {
        const val = parseFloat(String($('bank').value).replace(',', '.'));
        const sol = soldeNow();
        if (!isFinite(val) || sol === null) { toast('Saisis le solde affiché par ta banque.'); return; }
        const gap = Math.round((sol - val) * 100) / 100;
        if (Math.abs(gap) < 0.01) { toast('Aucun écart.'); return; }
        put({ id: uid(), type: gap > 0 ? 'var' : 'rev', per: 0, label: gap > 0 ? 'Écart avec la banque' : 'Rentrée non notée', amount: Math.abs(gap), cat: gap > 0 ? 'Autre' : 'Remboursements', date: today(), created: Date.now() });
        save(); render(); toast((gap > 0 ? 'Dépense' : 'Rentrée') + ' de ' + eur(Math.abs(gap)) + ' ajoutée. Touche-la pour la préciser.'); break;
      }
      case 'sim-on': {
        const a = parseFloat($('sim-a').value);
        if (!(a > 0)) { toast('Saisis un montant.'); return; }
        S.sim = { amount: a, n: +$('sim-m').value }; render(); break;
      }
      case 'sim-off': S.sim = null; render(); break;
      case 'sim-keep': { const s = S.sim; S.sim = null; openEdit(null, { amount: s.amount, date: C.keyOf(s.n) + (s.n === cur() ? today().slice(7) : '-15'), cat: 'Autre' }); break; }
      case 'goal-new': openSheet('goal', { isNew: true, g: { id: uid(), kind: 'achat', label: '', amount: 0, saved: 0 } }); break;
      case 'goal': { const g = cfg.goals.find((x) => x.id === id); if (g) openSheet('goal', { isNew: false, g: Object.assign({}, g) }); break; }
      case 'g-kind': readGoal(); sh.g.kind = v; renderSheet(); break;
      case 'g-add': { readGoal(); const a = parseFloat($('g-add').value); if (a > 0) { sh.g.saved = (sh.g.saved || 0) + a; renderSheet(); } break; }
      case 'g-save': {
        readGoal();
        if (!sh.g.label) { toast('Donne un nom au projet.'); return; }
        if (!(sh.g.amount > 0)) { toast('Saisis le montant visé.'); return; }
        const k = cfg.goals.findIndex((x) => x.id === sh.g.id);
        if (k >= 0) cfg.goals[k] = sh.g; else cfg.goals.push(sh.g);
        save(); closeSheet(); render(); break;
      }
      case 'g-del': if (confirm('Supprimer ce projet ?')) { cfg.goals = cfg.goals.filter((x) => x.id !== sh.g.id); save(); closeSheet(); render(); } break;
      case 'g-bought': {
        readGoal();
        const k = cfg.goals.findIndex((x) => x.id === sh.g.id);
        if (k >= 0) cfg.goals[k] = sh.g; else cfg.goals.push(sh.g);
        save();
        const g = sh.g;
        openEdit(null, { label: g.label, amount: g.saved > 0 ? g.saved : g.amount, goal: g.id, cat: 'Autre' });
        break;
      }
      case 'close-sheet': closeSheet(); break;
      case 'mic': if (rec) { try { rec.stop(); } catch (x) { /* rien */ } } else startListening(); break;
      case 'say-ok': { const t = $('say-txt').value.trim() || (sh.heard || ''); if (t) { stopListening(); handleText(t, false); } else toast('Dis ou écris une dépense.'); break; }
      case 'to-clavier': stopListening(); openSheet('clavier', { digits: '' }); break;
      case 'key': {
        const k = b.getAttribute('data-k');
        let d = sh.digits || '';
        if (k === '⌫') d = d.slice(0, -1);
        else if (k === ',') { if (d.indexOf(',') < 0) d = (d || '0') + ','; }
        else if (/,\d{2}$/.test(d)) return;
        else d = (d === '0' ? '' : d) + k;
        if (d.replace(',', '').length > 8) return;
        sh.digits = d;
        renderSheet(); break;
      }
      case 'freq': {
        const amt = kpAmount(sh.digits);
        if (!(amt > 0)) return;
        const f = frequent()[+b.getAttribute('data-k')];
        addItems([{ label: f.label, cat: f.cat, amount: amt, type: 'var', per: 0, date: today() }]); break;
      }
      case 'freq-other': { const amt = kpAmount(sh.digits) || ''; openEdit(null, { amount: amt }); break; }
      case 'verif-del': readVerif(); sh.items.splice(+b.getAttribute('data-k'), 1); renderSheet(); break;
      case 'verif-ok': {
        readVerif();
        const bad = sh.items.find((i) => !(i.amount > 0) || !i.label);
        if (bad) { toast('Chaque ligne doit avoir un libellé et un montant.'); return; }
        sh.items.forEach((i) => learn(i.label, i.cat));
        if (sh.replace) { sh.replace.forEach(drop); }
        const items = sh.items.map((i) => Object.assign({}, i, { type: isRevCat(i.cat) ? 'rev' : (i.type === 'rev' ? 'var' : i.type) }));
        addItems(items); break;
      }
      case 'ed-type': readEdit(); sh.it.type = v; if (v === 'rev' && !isRevCat(sh.it.cat)) sh.it.cat = 'Salaire'; if (v !== 'rev' && isRevCat(sh.it.cat)) sh.it.cat = v === 'fixe' ? 'Logement' : 'Courses'; if (v === 'fixe' && !(sh.it.per > 0)) sh.it.per = 1; renderSheet(); break;
      case 'ed-scope': readEdit(); sh.scope = v; renderSheet(); break;
      case 'ed-cat': readEdit(); sh.it.cat = v; renderSheet(); break;
      case 'ed-per': readEdit(); sh.it.per = +v; if (sh.it.type === 'fixe' && sh.it.per === 0) sh.it.type = 'var'; renderSheet(); break;
      case 'ed-save': saveEdit(); break;
      case 'ed-del': deleteEdit(); break;
      default: break;
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target && e.target.id === 'say-txt') { e.preventDefault(); const t = e.target.value.trim(); if (t) { stopListening(); handleText(t, false); } }
    if (e.key === 'Escape' && S.sheet) closeSheet();
  });

  /* Bouton micro : appui court = dictée, appui long = clavier. */
  const fab = $('fab');
  let pressT = null, longDone = false;
  const startPress = () => { longDone = false; clearTimeout(pressT); pressT = setTimeout(() => { longDone = true; if (navigator.vibrate) navigator.vibrate(15); openSheet('clavier', { digits: '' }); }, 500); };
  const endPress = () => clearTimeout(pressT);
  fab.addEventListener('pointerdown', startPress);
  fab.addEventListener('pointerup', endPress);
  fab.addEventListener('pointerleave', endPress);
  fab.addEventListener('pointercancel', endPress);
  fab.addEventListener('contextmenu', (e) => e.preventDefault());
  fab.addEventListener('click', () => { if (longDone) { longDone = false; return; } openDictation(); });
  function openDictation() { openSheet('ecoute', { state: 'off' }); if (SR) startListening(); else setTimeout(() => { const i = $('say-txt'); if (i) i.focus(); }, 50); }

  /* Retour Android : ferme la feuille ouverte plutôt que de quitter l'appli. */
  window.addEventListener('popstate', () => { if (ignorePop) { ignorePop = false; return; } if (S.sheet) closeSheet(true); else if (S.view !== 'mois') { S.view = 'mois'; render(); } });
  const _open = openSheet;
  openSheet = function (k, d) { if (!S.sheet) history.pushState({ sheet: 1 }, ''); _open(k, d); };

  /* ---------- Démarrage ---------- */
  applyTheme();
  render();
  const action = new URLSearchParams(location.search).get('action');
  if (action === 'dicter') openDictation();
  else if (action === 'clavier') openSheet('clavier', { digits: '' });
  if (action) history.replaceState(null, '', location.pathname);
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  // Le mois change pendant que l'appli est ouverte.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
})();
