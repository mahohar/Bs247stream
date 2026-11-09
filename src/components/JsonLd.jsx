import { useEffect } from "react";

// Page-level structured data (schema.org) — Google ko title, rating aur poster samajh aate hain
export default function JsonLd({ data }) {
  const json = data ? JSON.stringify(data) : "";

  useEffect(() => {
    if (!json) return;
    const el = document.createElement("script");
    el.type = "application/ld+json";
    el.textContent = json;
    document.head.appendChild(el);
    return () => {
      el.remove();
    };
  }, [json]);

  return null;
}