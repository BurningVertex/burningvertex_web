// Data baked into the prerendered HTML at build time (see
// scripts/prerender.js). Seeding each section's initial state with the
// same Sanity content that was prerendered means React's first render
// matches the HTML it hydrates — no hydration mismatch, no flash of
// empty sections. The live fetch in useEffect still runs and refreshes
// the content exactly as before. Without prerendered data (local dev)
// this returns an empty array, i.e. the old behaviour.
export const prerendered = (type) => {
  const data = typeof window !== 'undefined' && window.__BV_PRERENDERED__;
  return (data && Array.isArray(data[type])) ? data[type] : [];
};
