import { fetchWithFailover } from './loadBalancer';
import type { Category } from '../store/slices/categorySlice';

function extractCategoriesArray(rawData: any): Category[] {
  if (!rawData) return [];
  if (Array.isArray(rawData)) return rawData;
  if (Array.isArray(rawData.results)) return rawData.results;
  if (Array.isArray(rawData.categories)) return rawData.categories;
  if (Array.isArray(rawData.data)) return rawData.data;
  return [];
}

/**
 * Fetches live categories & subcategories strictly from the backend API.
 * Returns [] if the API is unreachable or returns no categories (never returns static/fallback items).
 */
export async function fetchApiCategoriesServer(
  revalidateSeconds: number = 120,
  options?: { timeoutMs?: number; maxRetries?: number }
): Promise<Category[]> {
  const timeoutMs = options?.timeoutMs ?? 2500;
  const maxRetries = options?.maxRetries ?? 0;

  for (const endpoint of ['/api/categories/', '/categories/']) {
    try {
      const fetchInit: any = {
        timeoutMs,
        maxRetries,
      };
      if (revalidateSeconds > 0) {
        fetchInit.next = { revalidate: revalidateSeconds };
      } else {
        fetchInit.cache = 'no-store';
      }

      const { response } = await fetchWithFailover(endpoint, fetchInit);
      if (!response.ok) continue;
      const json = await response.json();
      const payload = json?.data !== undefined ? json.data : json;
      const list = extractCategoriesArray(payload);
      if (list.length > 0) {
        return list;
      }
    } catch {
      // Try next endpoint
    }
  }
  return [];
}
