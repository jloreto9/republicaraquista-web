import assert from "node:assert/strict";
import {
  APP_ROUTE_CATALOG,
  extractBarePlayerCandidate,
  extractPlayerCandidate,
  normalizeQuery,
  parseLlmJsonResponse,
  routeLocally,
  sanitizeAssistantLinks,
} from "../nav-assistant-catalog";

// 1. normalizeQuery elimina acentos y puntuación
assert.equal(normalizeQuery("¿Dónde veo el Número Mágico?"), "donde veo el numero magico");

// 2. routeLocally resuelve preguntas reales, siglas cortas, deep-links y typos ($0)
{
  const pechofriadas = routeLocally("donde veo las pechofriadas?");
  assert.equal(pechofriadas.confident, true);
  assert.equal(pechofriadas.links[0]?.href, "/?tab=leones-stats");

  const pechofriadaSing = routeLocally("pechofriada");
  assert.equal(pechofriadaSing.confident, true);
  assert.equal(pechofriadaSing.links[0]?.href, "/?tab=leones-stats");

  const historicos = routeLocally("donde busco jugadores de 1990?");
  assert.equal(historicos.confident, true);
  assert.equal(historicos.links[0]?.href, "/jugadores?mode=historical");

  const magico = routeLocally("numero magico de leones");
  assert.equal(magico.confident, true);
  assert.equal(magico.links[0]?.href, "/standings?tab=magic");

  const zonas = routeLocally("donde esta la zona de strike?");
  assert.equal(zonas.confident, true);
  assert.equal(zonas.links[0]?.href, "/spray-charts");

  const radio = routeLocally("quiero escuchar la radio");
  assert.equal(radio.confident, true);
  assert.equal(radio.links[0]?.href, "#radio");
  assert.equal(radio.links[0]?.action, "open-radio");

  // Siglas cortas con confident === true
  const shortAcronymCases: Array<[string, string]> = [
    ["OPS", "/individuales"],
    ["ERA", "/individuales?tab=pitching"],
    ["WPA", "/wpa"],
    ["FIP", "/individuales?tab=pitching"],
    ["BvP", "/matchup"],
    ["TV", "/calendario"],
    ["LOB", "/situacional"],
    ["M#", "/standings?tab=magic"],
  ];
  for (const [q, expectedHref] of shortAcronymCases) {
    const res = routeLocally(q);
    assert.equal(res.confident, true, `"${q}" debe ser confident`);
    assert.equal(
      res.links[0]?.href,
      expectedHref,
      `"${q}" debe resolver a ${expectedHref}, obtuvo ${res.links[0]?.href}`
    );
  }

  // Deep-links específicos
  assert.equal(routeLocally("lideres de pitcheo").links[0]?.href, "/individuales?tab=pitching");
  assert.equal(routeLocally("fildeo").links[0]?.href, "/individuales?tab=fielding");
  assert.equal(routeLocally("premios MVP").links[0]?.href, "/individuales?tab=awards");
  assert.equal(routeLocally("simulador de clasificacion").links[0]?.href, "/standings?tab=simulator");
  assert.equal(routeLocally("power rankings").links[0]?.href, "/standings?tab=elo");
  assert.equal(routeLocally("lineup de hoy").links[0]?.href, "/bullpen?tab=lineups");

  // Plurales / singulares / typos
  assert.equal(routeLocally("jonron").confident, true);
  assert.equal(routeLocally("jonron").links[0]?.href, "/individuales");
  assert.equal(routeLocally("lesion").confident, true);
  assert.equal(routeLocally("lesion").links[0]?.href, "/noticueva");
  assert.equal(routeLocally("calenario").confident, true);
  assert.equal(routeLocally("calenario").links[0]?.href, "/calendario");

  const ambigua = routeLocally("hola que tal como estas");
  assert.equal(ambigua.confident, false);
  assert.ok(ambigua.links.length > 0);
}

// 3. extractPlayerCandidate detecta nombres y descarta términos reservados
{
  assert.equal(extractPlayerCandidate("donde veo los numeros de Leal"), "Leal");
  assert.equal(
    extractPlayerCandidate("que esta haciendo Victor Bericoto"),
    "Victor Bericoto"
  );
  assert.equal(extractPlayerCandidate("perfil de Baudilio"), "Baudilio");
  assert.equal(
    extractPlayerCandidate("cuantos jonrones tiene Bericoto"),
    "Bericoto"
  );
  assert.equal(
    extractPlayerCandidate("como esta bateando Harold Castro"),
    "Harold Castro"
  );
  assert.equal(extractPlayerCandidate("donde estan las posiciones"), null);
  assert.equal(extractPlayerCandidate("donde veo el bullpen"), null);
  assert.equal(extractPlayerCandidate("numeros de la temporada"), null);
}

// 4. extractBarePlayerCandidate detecta nombres directos y "<jugador> + métrica"
{
  assert.equal(extractBarePlayerCandidate("Erick Leal"), "Erick Leal");
  assert.equal(extractBarePlayerCandidate("Bericoto"), "Bericoto");
  assert.equal(extractBarePlayerCandidate("Bericoto OPS"), "Bericoto");
  assert.equal(extractBarePlayerCandidate("Rondón spray chart"), "Rondon");
  assert.equal(extractBarePlayerCandidate("hola que tal"), null);
  assert.equal(extractBarePlayerCandidate("posiciones"), null);
  assert.equal(extractBarePlayerCandidate("bullpen"), null);
  assert.equal(extractBarePlayerCandidate("pechofriadas"), null);
  assert.equal(extractBarePlayerCandidate("OPS"), null);
}

// 5. sanitizeAssistantLinks aplica whitelist estricta (incluyendo deep-links)
{
  const cleaned = sanitizeAssistantLinks([
    { title: "Leones Stats", href: "/?tab=leones-stats" },
    { title: "Jugador", href: "/jugadores?player=682674&type=batter&season=2026" },
    { title: "Histórico", href: "/jugadores?mode=historical&hid=baudilio_1" },
    { title: "Radio", href: "#radio" },
    { title: "Ruta Falsa", href: "/falsa-inventada" },
    { title: "Externa", href: "https://evil.com" },
    { title: "XSS", href: "javascript:alert(1)" },
  ]);
  assert.equal(cleaned.length, 3);
  assert.deepEqual(
    cleaned.map((c) => c.href),
    [
      "/?tab=leones-stats",
      "/jugadores?player=682674&type=batter&season=2026",
      "/jugadores?mode=historical&hid=baudilio_1",
    ]
  );

  const blocked = sanitizeAssistantLinks([
    { title: "Ruta Falsa", href: "/falsa-inventada" },
    { title: "Externa", href: "https://evil.com" },
    { title: "XSS", href: "javascript:alert(1)" },
  ]);
  assert.deepEqual(blocked, []);
}

// 6. parseLlmJsonResponse soporta JSON plano, fenced y texto inválido sin lanzar
{
  const plain = parseLlmJsonResponse(
    JSON.stringify({
      answer: "Puedes revisarlo en Posiciones.",
      links: [{ title: "Posiciones", href: "/standings" }],
    })
  );
  assert.ok(plain);
  assert.equal(plain.links[0]?.href, "/standings");

  const fenced = parseLlmJsonResponse(
    "```json\n{\"answer\":\"Aquí tienes el calendario.\",\"links\":[{\"title\":\"Calendario\",\"href\":\"/calendario\"},{\"title\":\"Mala\",\"href\":\"https://x.com\"}]}\n```"
  );
  assert.ok(fenced);
  assert.equal(fenced.links.length, 1);
  assert.equal(fenced.links[0]?.href, "/calendario");

  assert.equal(parseLlmJsonResponse("texto sin json valido"), null);
  assert.equal(parseLlmJsonResponse(""), null);
}

// 7. Invariantes LVBP: ningún title ni summary expone ELO, sabermétrica ni Statcast
{
  const forbidden = /\bELO\b|saberm[eé]tric|exit velocity|launch angle|\bbarrels?\b|sprint speed/i;
  for (const entry of APP_ROUTE_CATALOG) {
    assert.ok(
      !forbidden.test(entry.title),
      `Título prohibido en catálogo (${entry.id}): ${entry.title}`
    );
    assert.ok(
      !forbidden.test(entry.summary),
      `Resumen prohibido en catálogo (${entry.id}): ${entry.summary}`
    );
  }
}

console.log("nav-assistant-catalog.test.ts: ALL PASSED");
