export const PROGRAM_COMPARE_KEY = "goabroady:mobile:program-compare";
const COMPARE_OWNER_KEY = "goabroady:program-compare:owner";
export const PROGRAM_COMPARE_CHANGED = "goabroady:program-compare-changed";
export const CATALOG_CACHE_TTL = 5 * 60 * 1000;
const snapshots = new Map<string, { savedAt: number; value: CatalogSnapshot<any> }>();
let memoryCompare: { owner: string; slugs: string[] } | null = null;

export type CatalogSnapshot<T> = { items: T[]; loadedPage: number; total: number; hasMore: boolean; sort: string; fetchedAt: number };

export function catalogOwner(token: string) {
  if (!token) return "guest";
  try {
    const encoded = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const claims = JSON.parse(atob(encoded.padEnd(Math.ceil(encoded.length / 4) * 4, "=")));
    const id = claims.sub ?? claims.user_id ?? claims.id;
    if (id != null) return `user:${String(id)}`;
  } catch {}
  // Never put access tokens in storage keys; malformed tokens remain isolated.
  let hash = 2166136261;
  for (const character of token) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  return `session:${hash >>> 0}`;
}

export function compareSlugs(value: unknown): string[] {
  return Array.isArray(value) ? [...new Set(value.filter((slug): slug is string => typeof slug === "string" && Boolean(slug.trim())).map(slug => slug.trim()))].slice(0, 4) : [];
}

export function readProgramCompare(owner: string, suppliedStorage?: Pick<Storage, "getItem" | "setItem">): string[] {
  try {
    const storage = suppliedStorage || window.sessionStorage;
    const storedOwner = storage.getItem(COMPARE_OWNER_KEY);
    if (storedOwner !== null && storedOwner !== owner) {
      memoryCompare = { owner, slugs: [] };
      storage.setItem(PROGRAM_COMPARE_KEY, "[]");
      storage.setItem(COMPARE_OWNER_KEY, owner);
      return [];
    }
    const slugs = compareSlugs(JSON.parse(storage.getItem(PROGRAM_COMPARE_KEY) || "[]"));
    // Adopt the old mobile array once, preserving selections across this upgrade.
    if (storedOwner === null) storage.setItem(COMPARE_OWNER_KEY, owner);
    memoryCompare = { owner, slugs };
    return slugs;
  } catch { return memoryCompare?.owner === owner ? [...memoryCompare.slugs] : []; }
}

export function writeProgramCompare(owner: string, value: string[], suppliedStorage?: Pick<Storage, "setItem">) {
  const slugs = compareSlugs(value);
  memoryCompare = { owner, slugs };
  try {
    const storage = suppliedStorage || window.sessionStorage;
    storage.setItem(PROGRAM_COMPARE_KEY, JSON.stringify(slugs));
    storage.setItem(COMPARE_OWNER_KEY, owner);
  } catch {}
  return slugs;
}

export function programCompareUrl(slugs: string[]) {
  return `/program-compare?${new URLSearchParams({ slugs: compareSlugs(slugs).join(",") })}`;
}

export function readCatalogSnapshot<T>(key: string, now = Date.now()): CatalogSnapshot<T> | null {
  const entry = snapshots.get(key);
  if (!entry || now - entry.savedAt >= CATALOG_CACHE_TTL) {
    snapshots.delete(key);
    return null;
  }
  return { ...entry.value, items: [...entry.value.items] };
}

export function writeCatalogSnapshot<T>(key: string, value: CatalogSnapshot<T>, now = Date.now()) {
  snapshots.delete(key);
  snapshots.set(key, { savedAt: now, value: { ...value, items: [...value.items] } });
  while (snapshots.size > 20) snapshots.delete(snapshots.keys().next().value!);
}

export function appendCatalogPage<T>(previous: T[], next: T[], key: (item: T) => string) {
  const seen = new Set(previous.map(key));
  return [...previous, ...next.filter(item => { const id = key(item); if (seen.has(id)) return false; seen.add(id); return true; })];
}
