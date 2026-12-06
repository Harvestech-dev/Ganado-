const compact = (text: string) => text.replace(/\s/g, '').toLowerCase();

/** Search by part of the tag or of the RFID (spaces ignored, so "0000 1014" finds "032 0000 10148140"). */
export function matchesSearch(animal: { tag: string; rfid: string | null }, query: string): boolean {
  const needle = compact(query);
  if (!needle) return true;
  return compact(animal.tag).includes(needle) || (animal.rfid !== null && compact(animal.rfid).includes(needle));
}
