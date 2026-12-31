import type { WikimediaImageResult } from '../types/biodiversity';

const mediaCache = new Map<string, WikimediaImageResult | null>();

export async function fetchSpeciesReferencePhoto(
  scientificName: string,
  signal?: AbortSignal,
): Promise<WikimediaImageResult | null> {
  const key = scientificName.trim();
  if (mediaCache.has(key)) {
    return mediaCache.get(key) ?? null;
  }

  const encoded = encodeURIComponent(key.replace(/\s+/g, '_'));
  const endpoint = `https://en.wikipedia.org/api/rest_v1/page/summary/${encoded}`;

  try {
    const res = await fetch(endpoint, {
      signal,
      headers: { Accept: 'application/json' },
    });

    if (!res.ok) {
      mediaCache.set(key, null);
      return null;
    }

    const data = (await res.json()) as {
      title?: string;
      thumbnail?: { source?: string; width?: number; height?: number };
      originalimage?: { source?: string };
      content_urls?: { desktop?: { page?: string } };
    };

    const thumbUrl = data.thumbnail?.source;
    if (!thumbUrl) {
      mediaCache.set(key, null);
      return null;
    }

    const result: WikimediaImageResult = {
      url: data.originalimage?.source ?? thumbUrl,
      thumbUrl,
      title: data.title ?? scientificName,
      artist: 'Wikimedia Commons / Wikipedia reference image',
      license: 'See source page for license details',
      pageUrl: data.content_urls?.desktop?.page ?? `https://en.wikipedia.org/wiki/${encoded}`,
    };

    mediaCache.set(key, result);
    return result;
  } catch (err) {
    if ((err as Error).name === 'AbortError') {
      throw err;
    }
    mediaCache.set(key, null);
    return null;
  }
}
