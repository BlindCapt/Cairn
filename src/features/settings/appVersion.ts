/** "0.1.0 · build 1a2b3c4": lets the user check that an installed app picked up a new deployment. */
export function formatAppVersion(version: string, build: string): string {
  return build ? `${version} · build ${build}` : version;
}
