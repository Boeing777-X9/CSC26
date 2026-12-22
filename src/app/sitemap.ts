import type { MetadataRoute } from "next";

const BASE = "https://csc-26.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ["", "/events", "/teams", "/gallery", "/docs", "/certificates"];
  return routes.map((route) => ({
    url: `${BASE}${route}`,
    changeFrequency: route === "" || route === "/events" ? "weekly" : "monthly",
    priority: route === "" ? 1 : 0.8,
  }));
}
