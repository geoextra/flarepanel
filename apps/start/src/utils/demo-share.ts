/**
 * The dashboard's DEMO_SHARE_IDS: comma-separated ids of public shares that
 * show the synthetic demo data (flarepanel.dev's live demo). Those pages say
 * so in a banner; every other share looks as before.
 */
export function parseDemoShareIds(raw: string | undefined): string[] {
  return (raw ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
}

export function isDemoShare(
  shareId: string,
  demoShareIds: readonly string[] | undefined
): boolean {
  return Boolean(shareId) && (demoShareIds ?? []).includes(shareId);
}
