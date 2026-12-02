// The Grimoire reads `?concept=` from the request URL in the browser, which is not available while prerendering.
// The page is served by the SPA fallback instead, the same as the problem page.
export const prerender = false;
