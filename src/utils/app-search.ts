export type SearchableApp = { name: string; description: string };

export function filterApplications<T extends SearchableApp>(apps: T[], query: string): T[] {
  const normalized = query.trim().toLocaleLowerCase();
  if (!normalized) return apps;
  return apps.filter((app) =>
    app.name.toLocaleLowerCase().includes(normalized) ||
    app.description.toLocaleLowerCase().includes(normalized)
  );
}
