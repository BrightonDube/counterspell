// The Grimoire catalogue reads its `concept` filter from the URL and loads the catalogue in the browser,
// so the page is not prerendered. Prerendering would read `url.searchParams` at build time, which SvelteKit refuses.
export const prerender = false;
