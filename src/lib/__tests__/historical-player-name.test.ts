import assert from "node:assert/strict";
import {
  formatHistoricalPlayerName,
  normalizeNameComparison,
} from "../historical-player-name";

const cases: Array<{
  name: string;
  input: {
    player_id: string;
    full_name: string;
    extra?: Record<string, unknown>;
  };
  expected: string;
}> = [
  {
    name: "ordomag001 con Chadwick",
    input: {
      player_id: "ordomag001",
      full_name: "Magglio Ordonez Delgado",
      extra: { canonical_name_chadwick: "Magglio Ordoñez" },
    },
    expected: "Magglio Ordoñez",
  },
  {
    name: "ordomag001 sin Chadwick",
    input: {
      player_id: "ordomag001",
      full_name: "Magglio Ordonez Delgado",
    },
    expected: "Magglio Ordonez",
  },
  {
    name: "carrchi001 sin Chadwick",
    input: {
      player_id: "carrchi001",
      full_name: "Alfonso Carrasquel Colon",
    },
    expected: "Alfonso Carrasquel",
  },
  {
    name: "blandam001 con Chadwick",
    input: {
      player_id: "blandam001",
      full_name: "Damaso Blanco Caripe",
      extra: { canonical_name_chadwick: "Damaso Blanco" },
    },
    expected: "Damaso Blanco",
  },
  {
    name: "blandam001 sin Chadwick",
    input: {
      player_id: "blandam001",
      full_name: "Damaso Blanco Caripe",
    },
    expected: "Damaso Blanco",
  },
  {
    name: "chaceli001 sin Chadwick",
    input: {
      player_id: "chaceli001",
      full_name: "Elio Chacon Rodriguez",
    },
    expected: "Elio Chacon",
  },
  {
    name: "cabrmig001 con Chadwick",
    input: {
      player_id: "cabrmig001",
      full_name: "Jose Miguel Cabrera Torres",
      extra: { canonical_name_chadwick: "Miguel Cabrera" },
    },
    expected: "Miguel Cabrera",
  },
  {
    name: "cabrmig001 sin Chadwick",
    input: {
      player_id: "cabrmig001",
      full_name: "Jose Miguel Cabrera Torres",
    },
    expected: "Miguel Cabrera",
  },
  {
    name: "herrodu001 con Chadwick",
    input: {
      player_id: "herrodu001",
      full_name: "David Odubel Herrera",
      extra: { canonical_name_chadwick: "Odubel Herrera" },
    },
    expected: "Odubel Herrera",
  },
  {
    name: "herrodu001 sin Chadwick",
    input: {
      player_id: "herrodu001",
      full_name: "David Odubel Herrera",
    },
    expected: "Odubel Herrera",
  },
  {
    name: "galaand001 sin Chadwick",
    input: {
      player_id: "galaand001",
      full_name: "Andres Jose Galarraga",
    },
    expected: "Andres Galarraga",
  },
  {
    name: "acunron002 con Chadwick",
    input: {
      player_id: "acunron002",
      full_name: "Ronald Jose Acuña Blanco",
      extra: { canonical_name_chadwick: "Ronald Acuña" },
    },
    expected: "Ronald Acuña",
  },
  {
    name: "acunron002 sin Chadwick",
    input: {
      player_id: "acunron002",
      full_name: "Ronald Jose Acuña Blanco",
    },
    expected: "Ronald Acuña",
  },
  {
    name: "sainjos001 sin Chadwick (apellido compuesto Saint Clair)",
    input: {
      player_id: "sainjos001",
      full_name: "Jose Saint Clair",
    },
    expected: "Jose Saint Clair",
  },
  {
    name: "deleomm001 sin Chadwick (apellido compuesto De Leon)",
    input: {
      player_id: "deleomm001",
      full_name: "Emmanuel De Leon",
    },
    expected: "Emmanuel De Leon",
  },
  {
    name: "armaant002 sin Chadwick (sufijo Jr.)",
    input: {
      player_id: "armaant002",
      full_name: "Tony Armas Jr.",
    },
    expected: "Tony Armas Jr.",
  },
  {
    name: "guard anti-falso-match garclui002 (Luis vs Lino Garcia)",
    input: {
      player_id: "garclui002",
      full_name: "Luis Garcia",
      extra: { canonical_name_chadwick: "Lino Garcia" },
    },
    expected: "Luis Garcia",
  },
  {
    name: "guard anti-falso-match garcang001 (Angel vs Miguel Garcia)",
    input: {
      player_id: "garcang001",
      full_name: "Angel Garcia",
      extra: { canonical_name_chadwick: "Miguel Garcia" },
    },
    expected: "Angel Garcia",
  },
];

for (const tc of cases) {
  const actual = formatHistoricalPlayerName(tc.input);
  assert.equal(actual, tc.expected, `${tc.name}: expected "${tc.expected}", got "${actual}"`);
}

assert.equal(
  normalizeNameComparison("Magglio Ordoñez"),
  "magglio ordonez",
  "normalizeNameComparison debe ignorar mayusculas y diacriticos"
);
assert.notEqual(
  normalizeNameComparison("Magglio Ordonez Delgado"),
  normalizeNameComparison("Magglio Ordoñez"),
  "Debe detectar diferencia entre nombre legal y nombre mostrado"
);

console.log(`PASS: ${cases.length} historical-player-name cases + normalizeNameComparison`);
