// Loads the public Grimoire catalogue from `GET /api/problems` through the shared JSON helper. The request
// sends no user selector: the server reads the caller from the session cookie, if there is one.
import { getJson, type RequestOptions } from '../api/client';
import { parseCatalogue, type CatalogueList } from './types';

/** Fetches the catalogue list. Failures are `ApiRequestError`s with the server's stable code. */
export function loadCatalogue(
  options: RequestOptions = {}
): Promise<CatalogueList> {
  return getJson('/api/problems', parseCatalogue, options);
}
