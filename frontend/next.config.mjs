const exporting = process.env.NODE_ENV === "production";
export default {
  devIndicators: false,
  agentRules: false,
  experimental: { agentUpgrade: false },
  ...(exporting
    ? { output: "export" }
    : {
        async rewrites() {
          return [
            {
              source: "/api/:path*",
              destination: "http://127.0.0.1:8097/api/:path*",
            },
          ];
        },
      }),
};
