export function slugifyTitle(title: string): string {
  const base = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return base.length > 0 ? base : "tree";
}

export function slugCandidate(title: string, attempt: number): string {
  const base = slugifyTitle(title);
  if (attempt === 0) {
    return base;
  }
  const suffix = `-${attempt + 1}`;
  return `${base.slice(0, 80 - suffix.length)}${suffix}`;
}
