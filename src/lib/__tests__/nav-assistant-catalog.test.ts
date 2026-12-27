import assert from "node:assert/strict";
import {
  extractPlayerCandidate,
  normalizeQuery,
  parseLlmJsonResponse,
  routeLocally,
  sanitizeAssistantLinks,
} from "../nav-assistant-catalog";

// 1. normalizeQuery elimina acentos y puntuación
assert.equal(normalizeQuery("¿Dónde veo el Número Mágico?"), "donde veo el numero magico");

// 2. routeLocally resuelve preguntas reales de fanáticos ($0)
{
  const pechofriadas = routeLocally("donde veo las pechofriadas?");
  assert.equal(pechofriadas.confident, true);
  assert.equal(pechofriadas.links[0]?.href, "/");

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
  assert.equal(extractPlayerCandidate("donde estan las posiciones"), null);
  assert.equal(extractPlayerCandidate("donde veo el bullpen"), null);
  assert.equal(extractPlayerCandidate("numeros de la temporada"), null);
}

// 4. sanitizeAssistantLinks aplica whitelist estricta
{
  const cleaned = sanitizeAssistantLinks([
    { title: "Posiciones", href: "/standings" },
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
      "/standings",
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

// 5. parseLlmJsonResponse soporta JSON plano, fenced y texto inválido sin lanzar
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

console.log("nav-assistant-catalog.test.ts: ALL PASSED");
