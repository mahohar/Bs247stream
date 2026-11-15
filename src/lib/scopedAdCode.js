// Use the provider's supported async JS path inside our isolated frame.
// Its legacy iframe path writes into about:blank, which a sandbox blocks.
export default function scopedAdCode(code) {
  let scoped = false;
  const markup = String(code || "").replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (tag, attributes, body) => {
    if (/\bsrc\s*=/i.test(attributes) || !/\batOptions\s*=/.test(body)) return tag;
    scoped = true;
    return `<script${attributes}>${body}
if (window.atOptions && window.atOptions.format === 'iframe') {
  window.atAsyncOptions = window.atAsyncOptions || [];
  window.atAsyncOptions.push(Object.assign({}, window.atOptions, {
    format: 'js', async: true, container: 'bs-ad-root'
  }));
  delete window.atOptions;
}
</script>`;
  });
  if (!scoped) return markup;
  return markup.replace(/<script\b([^>]*\bsrc\s*=[^>]*)>/gi, (tag, attributes) =>
    /\basync(?:\s|=|$)/i.test(attributes) ? tag : `<script async data-cfasync="false"${attributes}>`
  );
}