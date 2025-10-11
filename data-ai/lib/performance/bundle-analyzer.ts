import type { NextConfig } from "next";
import type { Configuration, WebpackPluginInstance } from "webpack";
import { BundleAnalyzerPlugin } from "webpack-bundle-analyzer";

type WebpackCallback = NonNullable<NextConfig["webpack"]>;

interface AnalyzerNextConfig extends NextConfig {
  webpack?: WebpackCallback;
}

export function withBundleAnalyzer(
  nextConfig: AnalyzerNextConfig = {}
): AnalyzerNextConfig {
  return {
    ...nextConfig,
    webpack(config: Configuration, options) {
      const plugins: WebpackPluginInstance[] = config.plugins ?? [];

      if (process.env.ANALYZE === "true") {
        plugins.push(
          new BundleAnalyzerPlugin({
            analyzerMode: "static",
            reportFilename: options.isServer
              ? "../analyze/server.html"
              : "./analyze/client.html",
            defaultSizes: "parsed",
            openAnalyzer: false,
            generateStatsFile: true,
            statsFilename: options.isServer
              ? "../analyze/server.json"
              : "./analyze/client.json",
          })
        );
      }

      config.plugins = plugins;

      if (typeof nextConfig.webpack === "function") {
        return nextConfig.webpack(config, options);
      }

      return config;
    },
  };
}

export default withBundleAnalyzer;
