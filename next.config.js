/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [
      {
        // The intro film rarely changes; let browsers keep it for a day.
        source: "/intro/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
    ];
  },
};

module.exports = nextConfig;
