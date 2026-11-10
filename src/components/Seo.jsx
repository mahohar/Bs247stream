import { useEffect } from "react";

export const SITE_NAME = "bs247";
export const SITE_ORIGIN = "https://terastream.site";
export const SITE_IMAGE =
  "https://media.base44.com/images/public/6adcf6f9060335d3af83a6b6/f848ab550_generated_image.png";

const DEFAULT_DESCRIPTION =
  "bs247 — stream and download movies, web series and anime in HD, and unlock files instantly with the bs247 Telegram bot.";

function setMeta(key, content, attr = "name") {
  if (!content) return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

/**
 * Per-page SEO: title, description, canonical, Open Graph and Twitter tags.
 * Keyword is kept to the single brand term "bs247".
 */
export default function Seo({
  title,
  description = DEFAULT_DESCRIPTION,
  image = SITE_IMAGE,
  path = "/",
  type = "website",
  noindex = false,
}) {
  const fullTitle = title
    ? `${title} | ${SITE_NAME}`
    : `${SITE_NAME} — Watch Movies, Series & Anime Online`;
  const url = `${SITE_ORIGIN}${path}`;

  useEffect(() => {
    document.title = fullTitle;
    setMeta("description", description);
    setMeta("keywords", SITE_NAME);
    setMeta("robots", noindex ? "noindex, follow" : "index, follow, max-image-preview:large");
    setMeta("og:title", fullTitle, "property");
    setMeta("og:description", description, "property");
    setMeta("og:url", url, "property");
    setMeta("og:type", type, "property");
    setMeta("og:site_name", SITE_NAME, "property");
    setMeta("og:image", image, "property");
    setMeta("twitter:card", "summary_large_image");
    setMeta("twitter:title", fullTitle);
    setMeta("twitter:description", description);
    setMeta("twitter:image", image);

    let link = document.head.querySelector('link[rel="canonical"]');
    if (!link) {
      link = document.createElement("link");
      link.setAttribute("rel", "canonical");
      document.head.appendChild(link);
    }
    link.setAttribute("href", url);
  }, [fullTitle, description, url, image, type, noindex]);

  return null;
}