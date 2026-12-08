/** What the operator typed, as tags are compared: no leading #, no surrounding spaces, any letter case. */
export const normalizeTagQuery = (text: string) => text.trim().replace(/^#/, '').trim().toLowerCase();

/**
 * The animals whose tag contains what the operator typed, read off the ear tag in any order:
 * the exact tag first, then the tags that start with it, then the rest, each group in herd order.
 */
export function findByTag<A extends { tag: string }>(animals: A[], query: string): A[] {
  const wanted = normalizeTagQuery(query);
  if (!wanted) return [];

  const rank = (tag: string) => (tag === wanted ? 0 : tag.startsWith(wanted) ? 1 : 2);
  return animals
    .map((animal) => ({ animal, tag: animal.tag.toLowerCase() }))
    .filter(({ tag }) => tag.includes(wanted))
    .sort((a, b) => rank(a.tag) - rank(b.tag))
    .map(({ animal }) => animal);
}
