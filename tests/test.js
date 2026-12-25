// node tests/test.js : spielt einen kleinen Vortrag mit Hörfehlern durch und prüft die Folienwechsel
for (const f of ['motor', 'thema', 'mitleser', 'skript']) require('../' + f + '.js');
const F = [
  ['Bienen in der Stadt', 'Herzlich willkommen zu meinem Vortrag. Heute geht es um Bienen, die mitten in der Stadt leben, und warum das erstaunlich gut klappt.'],
  ['Vorteile gegenüber dem Land: mehr Blütenvielfalt, weniger Pestizide', 'Auf dem Land gibt es oft nur Raps und Mais. In der Stadt blüht vom Frühling bis in den Herbst immer irgendetwas, auf Balkonen, in Parks und auf Friedhöfen.'],
  ['Honigertrag im Vergleich', 'Schauen wir uns den Honig an. Ein Volk in der Stadt bringt in diesem Beispiel fünfundvierzig Kilogramm, auf dem Land sind es nur dreißig.'],
  ['So entsteht Honig', 'Wie entsteht der Honig eigentlich? Die Arbeiterinnen bringen Nektar und Pollen in den Stock. Dort wird der Nektar eingedickt und in Waben gelagert.'],
];
let fehler = 0;
for (let lauf = 0; lauf < 20; lauf++) {
  const M = new Mitleser(F.map(([titel, rede]) => ({ titel, text: titel, teile: [rede] }))); let satz = [], zeit = 0;
  F.forEach(([, rede], i) => {
    if (M.jetzt !== i) { fehler++; console.log(`Lauf ${lauf}: sollte auf Folie ${i + 1} sein, ist auf ${M.jetzt + 1}`); M.geheZu(i); }
    rede.split(' ').forEach((w, k) => { zeit += 400; satz.push((k * 7 + lauf * 3) % 13 === 0 ? 'hallo' : w); if (satz.length > 22) { M.fertig(satz.join(' '), zeit); satz = []; } else M.hoere(satz.join(' '), zeit); });
    M.hoere(satz.join(' '), zeit); M.takt(zeit + 1600);
  });
}
console.log(fehler ? `${fehler} Fehler in 60 Wechseln` : 'Alle 60 Folienwechsel richtig'); process.exit(fehler > 1 ? 1 : 0);
