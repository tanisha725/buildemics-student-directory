import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

// robots.txt only guides well-behaved crawlers. Privacy is enforced by the server,
// which never returns private or unpublished data to anyone who isn't the owner.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/students", "/students/", "/llms.txt"],
        disallow: ["/dashboard", "/admin", "/api/", "/login", "/signup"],
      },
    ],
    sitemap: siteUrl("/sitemap.xml"),
    host: siteUrl(),
  };
}
