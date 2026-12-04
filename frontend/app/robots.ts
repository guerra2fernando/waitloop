import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/dashboard", "/api", "/invite", "/confirm", "/unsubscribe"],
      },
    ],
    sitemap: "https://waitloop.lengrowth.com/sitemap.xml",
  };
}
