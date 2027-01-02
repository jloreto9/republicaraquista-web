import type { MetadataRoute } from "next";

const BASE_URL = "https://republicaraquistapp.com";

const PUBLIC_ROUTES: ReadonlyArray<{
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  priority: number;
}> = [
  { path: "/", changeFrequency: "hourly", priority: 1.0 },
  { path: "/jugadores", changeFrequency: "daily", priority: 0.9 },
  { path: "/individuales", changeFrequency: "daily", priority: 0.9 },
  { path: "/standings", changeFrequency: "daily", priority: 0.9 },
  { path: "/draft", changeFrequency: "daily", priority: 0.85 },
  { path: "/rachas", changeFrequency: "daily", priority: 0.85 },
  { path: "/calendario", changeFrequency: "daily", priority: 0.85 },
  { path: "/game-center", changeFrequency: "always", priority: 0.85 },
  { path: "/colectivas", changeFrequency: "daily", priority: 0.8 },
  { path: "/spray-charts", changeFrequency: "daily", priority: 0.8 },
  { path: "/pitching", changeFrequency: "daily", priority: 0.8 },
  { path: "/wpa", changeFrequency: "daily", priority: 0.75 },
  { path: "/situacional", changeFrequency: "daily", priority: 0.75 },
  { path: "/bullpen", changeFrequency: "daily", priority: 0.75 },
  { path: "/matchup", changeFrequency: "weekly", priority: 0.7 },
  { path: "/park-factors", changeFrequency: "weekly", priority: 0.7 },
  { path: "/roster", changeFrequency: "weekly", priority: 0.7 },
  { path: "/noticueva", changeFrequency: "hourly", priority: 0.8 },
  { path: "/mas", changeFrequency: "monthly", priority: 0.5 },
  { path: "/privacidad", changeFrequency: "yearly", priority: 0.3 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.3 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return PUBLIC_ROUTES.map(({ path, changeFrequency, priority }) => ({
    url: `${BASE_URL}${path}`,
    lastModified,
    changeFrequency,
    priority,
  }));
}
