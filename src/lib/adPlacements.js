// Ad banner placements — AdBanner entity ke supported values
export const AD_PLACEMENTS = [
  { value: "global_top", label: "All pages — header / top" },
  { value: "global_bottom", label: "All pages — footer / bottom" },
  { value: "home_top", label: "Home — top" },
  { value: "home_inline", label: "Home — below blog" },
  { value: "post_top", label: "Blog post — top" },
  { value: "post_bottom", label: "Blog post — bottom" },
  { value: "unlock_stage1", label: "Unlock stage 1" },
  { value: "unlock_stage2", label: "Unlock stage 2" },
];

export function placementLabel(value) {
  return AD_PLACEMENTS.find((p) => p.value === value)?.label || value || "—";
}