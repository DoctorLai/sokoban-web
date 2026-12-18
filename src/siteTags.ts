import type { HtmlTagDescriptor } from "vite";

/** Third-party services configured in `site.config.json`. */
export interface SiteConfig {
  googleAnalyticsEnabled: boolean;
  adsenseEnabled: boolean;
  adsenseClient: string;
}

const GOOGLE_ANALYTICS_SRC = "https://doctorlai.github.io/ga.js";
const ADSENSE_SRC =
  "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js";
const ADSENSE_CLIENT = /^ca-pub-\d{16}$/;

/**
 * Returns the `<head>` script tags for the enabled services.
 * Throws on invalid settings so a bad config fails the build instead of
 * silently changing what is deployed.
 */
export function siteTags(config: SiteConfig): HtmlTagDescriptor[] {
  for (const key of ["googleAnalyticsEnabled", "adsenseEnabled"] as const) {
    if (typeof config[key] !== "boolean") {
      throw new Error(`site.config.json: "${key}" must be true or false`);
    }
  }

  const tags: HtmlTagDescriptor[] = [];
  if (config.googleAnalyticsEnabled) {
    tags.push({
      tag: "script",
      attrs: { async: true, src: GOOGLE_ANALYTICS_SRC },
      injectTo: "head",
    });
  }
  if (config.adsenseEnabled) {
    if (!ADSENSE_CLIENT.test(config.adsenseClient)) {
      throw new Error(
        `site.config.json: "adsenseClient" must be "ca-pub-" followed by 16 digits, got "${config.adsenseClient}"`,
      );
    }
    tags.push({
      tag: "script",
      attrs: {
        async: true,
        src: `${ADSENSE_SRC}?client=${config.adsenseClient}`,
        crossorigin: "anonymous",
      },
      injectTo: "head",
    });
  }
  return tags;
}
