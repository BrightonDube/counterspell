// The Grimoire is prerendered so its HTML carries the route title, description and canonical tags.
// The route reads `?concept=` only in the browser (see +page.svelte), because SvelteKit rejects
// `url.searchParams` while prerendering.
export const prerender = true;
