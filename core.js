/* Fonctions pures : calculs du budget et compréhension des phrases dictées.
   Aucun accès au DOM ni au stockage ici, pour pouvoir les tester. */
(function (root) {
  'use strict';

  /* ---------- Dates ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  const ymOf = (d) => { const p = String(d).slice(0, 7).split('-'); return +p[0] * 12 + +p[1] - 1; };
  const keyOf = (n) => Math.floor(n / 12) + '-' + pad((n % 12) + 1);
  const dim = (n) => new Date(Math.floor(n / 12), (n % 12) + 1, 0).getDate();
  const todayStr = (d) => { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const addDays = (s, k) => todayStr(new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10) + k));

  /* ---------- Lignes ----------
     { id, type: 'rev'|'fixe'|'var', per: 0|1|2|3|6|12|24, label, amount, cat,
       date: 'AAAA-MM-JJ', end?: 'AAAA-MM', ov?: { 'AAAA-MM': montant },
       variable?: true (facture à confirmer), goal?: id du projet qui la paie } */
  const PERS = [0, 1, 2, 3, 6, 12, 24];
  const amountFor = (i, key) => (i.ov && typeof i.ov[key] === 'number') ? i.ov[key] : i.amount;
  const dueIn = (i, n) => {
    if (i.end && n > ymOf(i.end)) return false;
    const k = n - ymOf(i.date);
    return i.per === 0 ? k === 0 : (k >= 0 && k % i.per === 0);
  };
  const occ = (i, n) => i.per === 0 ? i.date : keyOf(n) + '-' + pad(Math.min(parseInt(String(i.date).slice(8, 10), 10) || 1, dim(n)));

  /* Le mois vu par l'écran d'accueil. */
  function monthSummary(D, n, today, budget) {
    const key = keyOf(n), cur = ymOf(today);
    let rev = 0, fix = 0, recVar = 0, spent = 0, future = 0;
    const pending = [], toConfirm = [], expenses = [];
    D.forEach((i) => {
      if (!dueIn(i, n) || i.goal) return;
      const a = amountFor(i, key), d = occ(i, n);
      if (i.type === 'rev') { rev += a; return; }
      if (i.type === 'fixe' || i.per > 0) {
        if (i.type === 'fixe') fix += a; else recVar += a;
        if (d > today) pending.push({ line: i, date: d, amount: a });
        else if (i.variable && !(i.ov && typeof i.ov[key] === 'number')) toConfirm.push({ line: i, date: d, amount: a });
        return;
      }
      if (d <= today || n < cur) spent += a; else future += a;
      expenses.push(i);
    });
    const dispo = rev - fix - recVar;
    const ref = budget > 0 ? budget : dispo;
    const reste = ref - spent - future;
    const out = { key, rev, fix, recVar, dispo, ref, spent, future, reste, pending, toConfirm, expenses, current: n === cur };
    if (n === cur) {
      const day = +today.slice(8, 10), days = dim(n);
      out.day = day; out.days = days;
      out.daysLeft = days - day + 1;
      out.perDay = reste / out.daysLeft;
      out.expected = ref * day / days;
      out.ecart = out.expected - spent;
    }
    return out;
  }

  /* Répartition des dépenses du mois par catégorie. */
  function byCategory(lines, key) {
    const t = {};
    lines.forEach((i) => { t[i.cat] = (t[i.cat] || 0) + amountFor(i, key); });
    return Object.keys(t).map((c) => ({ cat: c, amount: t[c] })).sort((a, b) => b.amount - a.amount);
  }

  /* Moyenne des dépenses ponctuelles des 3 derniers mois qui en ont. */
  function autoEst(D, cur) {
    let s = 0, c = 0;
    for (let k = 1; k <= 3; k++) {
      const n = cur - k;
      const t = D.reduce((x, i) => x + ((i.type === 'var' && i.per === 0 && !i.goal && ymOf(i.date) === n) ? i.amount : 0), 0);
      if (t > 0) { s += t; c++; }
    }
    return c ? s / c : 0;
  }

  /* Plan d'un mois pour la prévision. Le passé est le réel ; le mois en cours et les suivants
     comptent au moins « est » de dépenses courantes. */
  function monthPlan(D, n, today, est) {
    const key = keyOf(n), cur = ymOf(today);
    let rev = 0, fix = 0, recVar = 0, past = 0, fut = 0;
    D.forEach((i) => {
      if (!dueIn(i, n) || i.goal) return;
      const a = amountFor(i, key);
      if (i.type === 'rev') rev += a;
      else if (i.type === 'fixe') fix += a;
      else if (i.per > 0) recVar += a;
      else if (i.date <= today) past += a;
      else fut += a;
    });
    const cour = n < cur ? past + fut : Math.max(est, past) + fut;
    return { n, rev, fix, recVar, past, fut, cour, reste: rev - fix - recVar - cour };
  }

  /* Solde du compte à une date, à partir d'un solde connu { v, d }. */
  function balanceAt(D, sol, day) {
    let b = sol.v;
    for (let n = ymOf(sol.d); n <= ymOf(day); n++) {
      const key = keyOf(n);
      D.forEach((i) => {
        if (!dueIn(i, n)) return;
        const d = occ(i, n);
        if (d <= sol.d || d > day) return;
        const a = amountFor(i, key);
        b += i.type === 'rev' ? a : -a;
      });
    }
    return b;
  }

  /* Solde prévu en fin de chaque mois, du mois en cours à N mois. */
  function balances(D, sol, today, est, N) {
    const cur = ymOf(today), out = {};
    let b = sol.v;
    for (let n = ymOf(sol.d); n < cur + N; n++) {
      const key = keyOf(n);
      let past = 0;
      D.forEach((i) => {
        if (!dueIn(i, n)) return;
        const a = amountFor(i, key), d = occ(i, n);
        if (i.type === 'var' && i.per === 0 && !i.goal && d <= today) past += a;
        if (d <= sol.d) return;
        b += i.type === 'rev' ? a : -a;
      });
      if (n === cur) b -= Math.max(0, est - past);
      else if (n > cur) b -= est;
      if (n >= cur) out[n] = b;
    }
    return out;
  }

  /* Prochaines dépenses espacées (tous les 2 mois ou plus) et ponctuelles à venir, sur 12 mois. */
  function upcoming(D, cur, today) {
    const out = [];
    D.forEach((i) => {
      if (i.type === 'rev') return;
      if (i.per > 1) {
        for (let n = cur; n < cur + 24; n++) {
          if (!dueIn(i, n) || occ(i, n) <= today) continue;
          out.push({ n, line: i, amount: amountFor(i, keyOf(n)), per: i.per });
          break;
        }
      } else if (i.per === 0 && i.date > today && ymOf(i.date) < cur + 12) {
        out.push({ n: ymOf(i.date), line: i, amount: i.amount, per: 0 });
      }
    });
    return out.sort((a, b) => a.n - b.n || b.amount - a.amount);
  }
  const provision = (D, cur) => D.reduce((x, i) => x + ((i.type !== 'rev' && i.per > 1 && !(i.end && cur > ymOf(i.end))) ? i.amount / i.per : 0), 0);

  /* Projet d'épargne : combien par mois pour arriver à temps. */
  function goalNeed(g, cur) {
    const left = Math.max(0, g.amount - (g.saved || 0));
    if (left <= 0) return { left: 0, months: 0, perMonth: 0, done: true };
    if (!g.by) return { left, months: null, perMonth: null };
    const months = ymOf(g.by) - cur + 1;
    return { left, months, perMonth: months > 0 ? left / months : null, late: months < 1 };
  }

  /* ---------- Catégories ---------- */
  const CATS_DEP = ['Courses', 'Restaurants', 'Transport', 'Logement', 'Santé', 'Vêtements', 'Loisirs', 'Vacances',
    'Cadeaux et fêtes', 'Ébénisterie', 'Abonnements', 'Assurances', 'Frais bancaires', 'Impôts', 'Crédit', 'Pro / frais', 'Autre'];
  const CATS_REV = ['Salaire', 'Heures sup', 'Primes', 'Remboursements', 'Ventes'];
  /* Anciennes catégories de « Mon budget » renommées ou fusionnées. */
  const CAT_MAP = { 'Énergie': 'Logement', 'Energie': 'Logement', 'Épargne': 'Autre', 'Hygiène et beauté': 'Courses' };

  const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’'`]/g, ' ').replace(/-/g, ' ');

  /* Mots qui rangent une dépense dans une catégorie (sans accents, en minuscules). */
  const KEYWORDS = {
    'Courses': 'courses,course,supermarche,leclerc,lidl,carrefour,auchan,intermarche,super u,hyper u,monoprix,aldi,casino,franprix,netto,biocoop,boulangerie,pain,baguette,croissant,marche,primeur,boucherie,fromagerie,epicerie,picard,drive,hygiene,shampoing,gel douche,dentifrice,deodorant,coiffeur,cosmetique,maquillage,rasoir,savon,lessive,papier toilette',
    'Restaurants': 'resto,restau,restaurant,cafe,bar,kebab,pizza,pizzeria,mcdo,mc do,macdo,burger,sushi,brasserie,dejeuner,diner,midi,verre,verres,biere,bieres,apero,uber eats,deliveroo,sandwich,boulot midi,cantine,snack,glace',
    'Transport': 'essence,plein,carburant,gasoil,gazole,diesel,sp95,sp98,total,station,peage,autoroute,parking,stationnement,train,sncf,ter,tgv,bus,tram,metro,uber,taxi,blablacar,garage,pneu,pneus,vidange,revision,controle technique,lavage,carte grise,essuie glace,batterie',
    'Logement': 'loyer,charges,coloc,colocation,meuble,ikea,deco,decoration,menage,aspirateur,electromenager,ampoule,linge,draps,vaisselle',
    'Santé': 'pharmacie,medecin,docteur,generaliste,dentiste,kine,kinesitherapeute,ophtalmo,opticien,lunettes,lentilles,analyses,laboratoire,osteo,osteopathe,psy,hopital,medicament,medicaments,consultation',
    'Vêtements': 'vetement,vetements,chaussures,baskets,pull,jean,tshirt,t shirt,veste,manteau,chemise,pantalon,chaussettes,sous vetements,zara,kiabi,h&m,uniqlo,celio',
    'Loisirs': 'cinema,cine,concert,livre,livres,jeu,jeux,jeu video,sport,musee,expo,exposition,sortie,bowling,escalade,piscine,theatre,fnac,festival,billard,karting,match,velo',
    'Vacances': 'vacances,hotel,airbnb,avion,vol,billet avion,camping,voyage,gite,location vacances,week end,weekend,booking',
    'Cadeaux et fêtes': 'cadeau,cadeaux,anniversaire,anniv,noel,fete,mariage,fleurs,bouquet,naissance',
    'Ébénisterie': 'bois,planche,planches,chene,noyer,hetre,frene,merisier,contreplaque,medium,mdf,tasseau,scie,rabot,ciseau,ciseaux a bois,outil,outils,outillage,vis,clous,colle,vernis,huile,cire,teinte,quincaillerie,leroy merlin,leroy,brico,bricomarche,castorama,mr bricolage,bricolage,ponceuse,papier de verre,abrasif,abrasifs,defonceuse,serre joint,serre joints,atelier,machine,lame,lames,meche,meches,perceuse,visseuse,etabli,festool,makita,bosch,dewalt,wurth',
    'Abonnements': 'abonnement,netflix,spotify,deezer,disney,canal,amazon prime,prime video,forfait,telephone,portable,mobile,internet,box,free,orange,sfr,bouygues,sosh,red,icloud,google one,youtube premium,salle de sport,basic fit',
    'Assurances': 'assurance,mutuelle,maif,macif,matmut,axa,gmf,maaf,allianz,groupama,mma',
    'Frais bancaires': 'frais bancaires,frais bancaire,agios,cotisation carte,carte bancaire,tenue de compte,commission',
    'Impôts': 'impot,impots,taxe,amende,pv,proces verbal,tresor public',
    'Crédit': 'credit,pret,emprunt,mensualite,echeance pret',
    'Pro / frais': 'note de frais,frais pro,professionnel',
    'Salaire': 'salaire,paie,paye du mois,virement salaire',
    'Heures sup': 'heures sup,heures supplementaires',
    'Primes': 'prime,primes,bonus,interessement,participation,13e mois,treizieme mois',
    'Remboursements': 'remboursement,rembourse,remboursee,secu,cpam,ameli,remboursement mutuelle',
    'Ventes': 'vente,vendu,vendue,vinted,leboncoin,le bon coin'
  };
  const KW = [];
  Object.keys(KEYWORDS).forEach((cat) => KEYWORDS[cat].split(',').forEach((w) => KW.push({ w: w.trim(), cat })));
  KW.sort((a, b) => b.w.length - a.w.length);
  const hasWord = (text, w) => (' ' + text + ' ').indexOf(' ' + w + ' ') >= 0;

  /* Catégorie d'un libellé : d'abord ce que tu as appris à l'appli, puis les mots connus. */
  function guessCat(label, learned) {
    const t = norm(label).replace(/[^a-z0-9& ]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!t) return null;
    learned = learned || {};
    if (learned[t]) return { cat: learned[t], src: 'appris' };
    const words = t.split(' ');
    for (const w of words) if (learned[w]) return { cat: learned[w], src: 'appris' };
    for (const k of KW) if (hasWord(t, k.w)) return { cat: k.cat, src: 'mot', word: k.w };
    return null;
  }
  /* Ce qu'on retient quand tu corriges une catégorie. */
  function learnKeys(label) {
    const t = norm(label).replace(/[^a-z0-9& ]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!t) return [];
    const keys = [t];
    const first = t.split(' ')[0];
    if (first && first.length >= 3 && first !== t) keys.push(first);
    return keys;
  }

  /* ---------- Nombres dits en toutes lettres ---------- */
  const UNITS = { zero: 0, un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9,
    dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16 };
  const TENS = { vingt: 20, vingts: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60 };
  function wordsToDigits(text) {
    const toks = text.split(/(\s+|-)/);
    const out = [];
    let cur = null, total = 0, last = null;
    const flush = () => { if (cur !== null || total) { out.push(' ' + String(total + (cur || 0)) + ' '); } cur = null; total = 0; last = null; };
    for (let k = 0; k < toks.length; k++) {
      const raw = toks[k], w = norm(raw).trim();
      if (raw === '-' || /^\s+$/.test(raw) || raw === '') {
        if (cur === null && !total) out.push(raw);
        continue;
      }
      if (w === 'et' && (cur !== null || total) && k + 2 < toks.length && /^(un|une|onze)$/.test(norm(toks[k + 2]).trim())) continue;
      if (UNITS[w] !== undefined) {
        const v = UNITS[w];
        if (cur !== null && cur % 10 !== 0 && !(cur % 100 === 0 && cur > 0)) flush();
        else if (cur !== null && v >= 10 && cur % 100 !== 0 && cur % 100 !== 60 && cur % 100 !== 80) flush();
        cur = (cur || 0) + v; last = 'u';
      } else if (TENS[w] !== undefined) {
        const v = TENS[w];
        if (v === 20 && last === 'u' && cur === 4) { cur = 80; last = 't'; continue; }
        if (v === 20 && last === 'u' && cur % 100 === 4) { cur = cur - 4 + 80; last = 't'; continue; }
        if (cur !== null && cur % 100 !== 0) flush();
        cur = (cur || 0) + v; last = 't';
      } else if (w === 'cent' || w === 'cents') {
        cur = (cur || 1) * 100; last = 'c';
      } else if (w === 'mille') {
        total += (cur || 1) * 1000; cur = 0; last = 'm';
      } else {
        flush();
        out.push(raw);
      }
    }
    flush();
    return out.join('').replace(/\s+/g, ' ').trim();
  }

  /* ---------- Compréhension d'une phrase ---------- */
  const WEEKDAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const MONTHS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];

  /* Montant : « 18,50 », « 18.50 », « 18 € 50 », « 18 euros 50 », « 18 € ». */
  function findAmount(s) {
    let m = s.match(/(\d{1,6})\s*(?:€|euros?|eur)\s*(\d{1,2})(?!\d|\s*(?:€|euros?))/i);
    if (m) return { amount: +m[1] + (+m[2]) / (m[2].length === 1 ? 10 : 100), text: m[0] };
    m = s.match(/(\d{1,6}(?:[.,]\d{1,2})?)\s*(?:€|euros?|eur)\b/i) || s.match(/(\d{1,6}[.,]\d{1,2})(?!\d)/);
    if (m) return { amount: parseFloat(m[1].replace(',', '.')), text: m[0] };
    m = s.match(/(\d{1,6})\s+(\d{2})(?!\d)\s*$/);
    if (m && +m[2] < 100) return { amount: +m[1] + (+m[2]) / 100, text: m[0] };
    const all = s.match(/\d{1,6}(?:[.,]\d{1,2})?/g);
    if (all) { const last = all[all.length - 1]; return { amount: parseFloat(last.replace(',', '.')), text: last }; }
    return null;
  }

  function findDate(s, today) {
    const t = norm(s);
    let m;
    if (/\bavant hier\b/.test(t)) return { date: addDays(today, -2), re: /avant[- ]hier/i };
    if (/\bhier\b/.test(t)) return { date: addDays(today, -1), re: /\bhier( (matin|midi|soir))?\b/i };
    if (/\b(aujourd hui|ce matin|ce midi|ce soir|tout a l heure)\b/.test(t)) return { date: today, re: /aujourd['’ ]hui|ce matin|ce midi|ce soir|tout à l['’ ]heure|tout a l['’ ]heure/i };
    m = t.match(/\b(?:le )?(\d{1,2}|1er|premier) (janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre)\b/);
    if (m) {
      const day = m[1] === '1er' || m[1] === 'premier' ? 1 : +m[1];
      const mo = MONTHS.indexOf(m[2]);
      let y = +today.slice(0, 4);
      let d = y + '-' + pad(mo + 1) + '-' + pad(day);
      if (d > today) d = (y - 1) + d.slice(4);
      return { date: d, re: new RegExp('(le )?(' + m[1] + ') ' + '[a-zéû]+', 'i') };
    }
    m = t.match(/\ble (\d{1,2}|1er|premier)\b(?!\s*(?:€|euros?|[.,]\d))/);
    if (m) {
      const day = m[1] === '1er' || m[1] === 'premier' ? 1 : +m[1];
      if (day >= 1 && day <= 31) {
        let n = ymOf(today);
        let d = keyOf(n) + '-' + pad(Math.min(day, dim(n)));
        if (d > today) { n--; d = keyOf(n) + '-' + pad(Math.min(day, dim(n))); }
        return { date: d, re: new RegExp('\\ble ' + m[1] + '\\b', 'i') };
      }
    }
    for (let k = 0; k < 7; k++) {
      const re = new RegExp('\\b' + WEEKDAYS[k] + '( dernier)?\\b');
      if (re.test(t)) {
        const d0 = new Date(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10));
        let back = (d0.getDay() - k + 7) % 7;
        return { date: addDays(today, -back), re: new RegExp(WEEKDAYS[k] + '( dernier)?', 'i') };
      }
    }
    return null;
  }

  function findPer(s) {
    const t = norm(s);
    const rules = [
      [/\btous les (2|deux) ans\b/, 24], [/\btous les (12|douze) mois\b|\bpar an\b|\bchaque annee\b|\btous les ans\b|\bannuel(le)?\b/, 12],
      [/\btous les (6|six) mois\b|\bsemestriel(le)?\b/, 6], [/\btous les (3|trois) mois\b|\btrimestriel(le)?\b|\bchaque trimestre\b/, 3],
      [/\btous les (2|deux) mois\b|\bbimestriel(le)?\b/, 2], [/\btous les mois\b|\bchaque mois\b|\bmensuel(le)?\b|\bpar mois\b/, 1]
    ];
    for (const [re, per] of rules) if (re.test(t)) return per;
    return 0;
  }
  const PER_RE = /tous les (?:\d+|deux|trois|six|douze) (?:mois|ans)|tous les (?:mois|ans)|chaque (?:mois|année|annee|trimestre)|par (?:mois|an)|(?:mensuel|annuel|trimestriel|semestriel|bimestriel)(?:le)?/gi;
  const FILLER_START = /^(?:(?:1|et|puis|alors|donc|j['’ ]?ai|j ai|pay[ée]|d[ée]pens[ée]|achet[ée]|mis|pris|une?|des|du|de la|de l['’]|d['’]|de|pour|en|au|aux|la|le|les)\s+)+/i;
  const FILLER_END = /\s+(?:de|d['’]|du|des|pour|en|au|à|a|le|la|les|et)$/i;
  const FIXE_CATS = ['Logement', 'Abonnements', 'Assurances', 'Crédit', 'Impôts', 'Frais bancaires'];
  const REV_CATS = CATS_REV;

  function cleanLabel(s) {
    let l = s.replace(/\s+/g, ' ').trim();
    for (let k = 0; k < 3; k++) l = l.replace(FILLER_START, '').replace(FILLER_END, '').trim();
    l = l.replace(/^[,.;:\s]+|[,.;:\s]+$/g, '');
    return l ? l.charAt(0).toUpperCase() + l.slice(1) : '';
  }

  /* Découpe une phrase en dépenses. Renvoie [{ label, amount, cat, type, per, date, sure }] */
  function parseSpeech(text, today, learned) {
    const t0 = wordsToDigits(String(text || '').trim());
    if (!t0) return [];
    const parts = t0.split(/\s*(?:;|\n|,\s+(?=\D)|\bpuis\b|\bet puis\b|\bet\b(?=[^0-9]*\d))\s*/i).filter((p) => p && p.trim());
    const segs = [];
    let carry = '';
    parts.forEach((p) => {
      const has = /\d/.test(p);
      if (!has) { carry = carry ? carry + ' et ' + p : p; return; }
      segs.push(carry ? carry + ' et ' + p : p); carry = '';
    });
    if (carry && segs.length) segs[segs.length - 1] += ' ' + carry;
    const shared = { date: null, per: 0 };
    const items = segs.map((s) => {
      let rest = s;
      const dt = findDate(rest, today);
      if (dt) rest = rest.replace(dt.re, ' ');
      const per = findPer(rest);
      rest = rest.replace(PER_RE, ' ');
      const am = findAmount(rest);
      if (!am || !(am.amount > 0)) return null;
      if (dt) shared.date = dt.date;
      rest = rest.replace(am.text, ' ').replace(/€|\beuros?\b|\beur\b/gi, ' ');
      const label = cleanLabel(rest) || 'Dépense';
      const g = guessCat(label, learned);
      const cat = g ? g.cat : 'Autre';
      let type = REV_CATS.indexOf(cat) >= 0 ? 'rev' : (per > 0 && FIXE_CATS.indexOf(cat) >= 0 ? 'fixe' : 'var');
      return { label, amount: Math.round(am.amount * 100) / 100, cat, type, per, date: dt ? dt.date : null, sure: !!g && label !== 'Dépense' };
    }).filter(Boolean);
    items.forEach((i) => { if (!i.date) i.date = shared.date || today; });
    return items;
  }

  const api = { pad, ymOf, keyOf, dim, todayStr, addDays, PERS, amountFor, dueIn, occ, monthSummary, byCategory, autoEst,
    monthPlan, balanceAt, balances, upcoming, provision, goalNeed, CATS_DEP, CATS_REV, CAT_MAP, norm, guessCat, learnKeys,
    wordsToDigits, findAmount, findDate, findPer, parseSpeech, FIXE_CATS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Core = api;
})(typeof window !== 'undefined' ? window : globalThis);
