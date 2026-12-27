import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Many assets are SVG logos; allow them through next/image.
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  async redirects() {
    return [
      // Old Webflow collection-template paths that never had real content
      { source: "/works-pagelist", destination: "/works-categories/all", permanent: true },
      { source: "/works-pagelist/:slug", destination: "/works/:slug", permanent: true },
      { source: "/works", destination: "/works-categories/all", permanent: true },
      { source: "/blog", destination: "/spark-blog/main", permanent: true },
      { source: "/spark-blog", destination: "/spark-blog/main", permanent: true },
      { source: "/works-categories", destination: "/works-categories/all", permanent: true },
      // Unpublished on the old site too; send old links to the works list instead of a 404
      { source: "/works/bariks", destination: "/works-categories/all", permanent: false },
      { source: "/services/product-transformation", destination: "/services", permanent: false },
      // Old Webflow collection item pages (team, clients, testimonials)
      { source: "/team/:slug", destination: "/about", permanent: true },
      { source: "/clients/:slug", destination: "/about", permanent: true },
      { source: "/testimonial/:slug", destination: "/about", permanent: true },
    ];
  },
};

export default nextConfig;
