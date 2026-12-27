/** Point the app at the local Supabase stack and run the database tests. */
import { execSync, spawnSync } from 'node:child_process';

let status;
try {
  status = execSync('npx supabase status -o env', {
    stdio: ['ignore', 'pipe', 'ignore'],
  }).toString();
} catch {
  console.error('Start the local stack first: npx supabase start');
  process.exit(1);
}
const read = (key) => status.match(new RegExp(`^${key}="?([^"\\r\\n]+)`, 'm'))?.[1] ?? '';

const { status: code } = spawnSync(
  'npx',
  ['jest', 'db.test', '--no-cache', ...process.argv.slice(2)],
  {
    stdio: 'inherit',
    shell: true,
    env: {
      ...process.env,
      EXPO_PUBLIC_SUPABASE_URL: read('API_URL'),
      EXPO_PUBLIC_SUPABASE_ANON_KEY: read('ANON_KEY'),
    },
  },
);
process.exit(code ?? 1);
