// Runs the database tests locally, inside a throwaway postgres:16 container (requires Docker).
// Usage: npm run test:sql
import { spawnSync } from 'node:child_process';

const result = spawnSync(
  'docker',
  [
    'run',
    '--rm',
    '-v',
    `${process.cwd()}:/repo`,
    '-w',
    '/repo',
    'postgres:16',
    'bash',
    'scripts/test_sql.sh',
    '--local',
  ],
  // Git Bash would rewrite the /repo paths without this.
  { stdio: 'inherit', env: { ...process.env, MSYS_NO_PATHCONV: '1' } },
);

if (result.error) {
  console.error(`Could not start Docker: ${result.error.message}`);
  process.exit(1);
}
process.exit(result.status ?? 1);
