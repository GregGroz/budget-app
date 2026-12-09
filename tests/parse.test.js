const C = require('../core.js');
const T = '2026-12-09';
const cases = [
  'resto midi 18,50 et parking 4 euros',
  'resto midi dix-huit cinquante',
  'courses 42,50 hier',
  'Courses Leclerc 42 € 50',
  'loyer 650 tous les mois',
  'planches de chêne 85 € samedi',
  'boulangerie 3,80, pharmacie 14,70',
  'sel et poivre 3 €',
  'salaire 2450 le 28 novembre',
  'contrôle technique 78 € tous les deux ans',
  'cadeau de Noël pour maman 45',
  'quatre-vingt-dix-neuf euros de vis et colle',
  'café 2',
  'j\'ai payé 12 euros de péage',
  'assurance auto 420 par an',
];
for (const c of cases) console.log(JSON.stringify(c), '->', JSON.stringify(C.parseSpeech(c, T, {}).map(i => [i.label, i.amount, i.cat, i.type, i.per, i.date, i.sure])));
console.log(C.wordsToDigits('dix-huit cinquante'), '|', C.wordsToDigits('quatre-vingt-dix-neuf'), '|', C.wordsToDigits('deux cent trente'), '|', C.wordsToDigits('soixante-dix-sept'), '|', C.wordsToDigits('vingt et un'));
