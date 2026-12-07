import assert from 'node:assert/strict';
import test from 'node:test';
import * as catalog from './catalog-state.ts';

function storage() {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
}
const token = (sub, expiration) => `header.${Buffer.from(JSON.stringify({ sub, exp: expiration })).toString('base64url')}.signature`;

test('account ownership survives token refresh and separates guest and other accounts', () => {
  assert.equal(catalog.catalogOwner(token(11, 10)), catalog.catalogOwner(token(11, 20)));
  assert.notEqual(catalog.catalogOwner(token(11, 20)), catalog.catalogOwner(token(12, 20)));
  assert.notEqual(catalog.catalogOwner(''), catalog.catalogOwner(token(11, 20)));
});

test('existing mobile comparison survives the upgrade and account changes clear it', () => {
  const store = storage();
  store.setItem(catalog.PROGRAM_COMPARE_KEY, JSON.stringify(['a', 'b']));
  assert.deepEqual(catalog.readProgramCompare('user:11', store), ['a', 'b']);
  catalog.writeProgramCompare('user:11', ['a', 'b', 'c'], store);
  assert.deepEqual(catalog.readProgramCompare('user:11', store), ['a', 'b', 'c']);
  assert.deepEqual(catalog.readProgramCompare('user:12', store), []);
  assert.deepEqual(catalog.readProgramCompare('guest', store), []);
});

test('comparison deduplicates, caps at four, preserves encoded slugs and tolerates blocked storage', () => {
  assert.deepEqual(catalog.compareSlugs(['a', ' a ', '', 42, 'b', 'c', 'd', 'e']), ['a', 'b', 'c', 'd']);
  const values = ['院校项目', 'program/with spaces'];
  const url = new URL(catalog.programCompareUrl(values), 'https://example.test');
  assert.deepEqual(url.searchParams.get('slugs').split(','), values);
  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.deepEqual(catalog.readProgramCompare('user:11', blocked), []);
  assert.deepEqual(catalog.writeProgramCompare('user:11', values, blocked), values);
  assert.deepEqual(catalog.readProgramCompare('user:11', blocked), values);
  assert.deepEqual(catalog.readProgramCompare('user:12', blocked), []);
});

test('return snapshots retain loaded pages and sorting, isolate filters/accounts and expire from fetch time', () => {
  const snapshot = { items: [{ slug: 'a' }, { slug: 'b' }], loadedPage: 2, total: 36, hasMore: true, sort: 'duration', fetchedAt: 100 };
  catalog.writeCatalogSnapshot('user:11|programs|Germany', snapshot, snapshot.fetchedAt);
  const restored = catalog.readCatalogSnapshot('user:11|programs|Germany', 101);
  assert.equal(restored.loadedPage, 2);
  assert.equal(restored.sort, 'duration');
  restored.items.pop();
  assert.equal(catalog.readCatalogSnapshot('user:11|programs|Germany', 102).items.length, 2);
  assert.equal(catalog.readCatalogSnapshot('user:12|programs|Germany', 101), null);
  assert.equal(catalog.readCatalogSnapshot('user:11|programs|England', 101), null);
  catalog.writeCatalogSnapshot('user:11|programs|Germany', { ...snapshot, sort: 'tuition' }, snapshot.fetchedAt);
  assert.equal(catalog.readCatalogSnapshot('user:11|programs|Germany', 100 + catalog.CATALOG_CACHE_TTL), null);
});

test('retrying a page does not duplicate entries or append duplicates within the returned page', () => {
  const previous = [{ slug: 'a' }, { slug: 'b' }];
  const next = [{ slug: 'b' }, { slug: 'c' }, { slug: 'c' }, { slug: 'd' }];
  assert.deepEqual(catalog.appendCatalogPage(previous, next, item => item.slug).map(item => item.slug), ['a', 'b', 'c', 'd']);
  assert.equal(previous.length, 2);
});
