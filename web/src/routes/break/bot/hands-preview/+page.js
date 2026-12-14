// The hands preview is for development only. In production the route answers 404.
import { error } from '@sveltejs/kit';

/** Pages under this route are never prerendered. */
export const prerender = false;

export function load() {
  if (!import.meta.env.DEV) {
    error(404, 'Not found');
  }
  return {};
}
