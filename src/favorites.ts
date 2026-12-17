// Small helper module wrapping the /favorites endpoints + a tiny in-memory
// cache of favorited IDs so list screens can highlight hearts without
// re-querying on every render.
import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/src/auth";

export type FavoriteType = "vendor" | "venue" | "idea";

type IdsByType = Partial<Record<FavoriteType, string[]>>;

let cache: IdsByType = {};
const subs: Array<(c: IdsByType) => void> = [];

function notify() {
  for (const s of subs) s({ ...cache });
}

export async function refreshFavoriteIds(): Promise<IdsByType> {
  try {
    const r = await apiFetch<IdsByType>("/favorites/ids");
    cache = r || {};
  } catch {
    cache = {};
  }
  notify();
  return cache;
}

export function getFavoriteIds(): IdsByType {
  return cache;
}

export async function toggleFavorite(
  item_type: FavoriteType,
  item_id: string,
): Promise<boolean> {
  const r = await apiFetch<{ favorited: boolean }>("/favorites/toggle", {
    method: "POST",
    body: JSON.stringify({ item_type, item_id }),
  });
  const list = cache[item_type] || [];
  if (r.favorited) {
    if (!list.includes(item_id)) cache = { ...cache, [item_type]: [...list, item_id] };
  } else {
    cache = { ...cache, [item_type]: list.filter((x) => x !== item_id) };
  }
  notify();
  return r.favorited;
}

export function useFavorites(item_type?: FavoriteType) {
  const [ids, setIds] = useState<IdsByType>(cache);
  useEffect(() => {
    const cb = (c: IdsByType) => setIds(c);
    subs.push(cb);
    // Lazy-load on first hook usage
    if (Object.keys(cache).length === 0) refreshFavoriteIds();
    return () => {
      const i = subs.indexOf(cb);
      if (i >= 0) subs.splice(i, 1);
    };
  }, []);

  const isFav = useCallback(
    (id: string, type: FavoriteType = item_type || "vendor") => {
      return (ids[type] || []).includes(id);
    },
    [ids, item_type],
  );

  const toggle = useCallback(
    async (id: string, type: FavoriteType = item_type || "vendor") => {
      return toggleFavorite(type, id);
    },
    [item_type],
  );

  return { ids, isFav, toggle };
}
