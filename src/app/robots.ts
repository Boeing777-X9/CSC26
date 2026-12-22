import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin/", "/member/", "/api/", "/auth/"],
    },
    sitemap: "https://csc-26.vercel.app/sitemap.xml",
  };
}
