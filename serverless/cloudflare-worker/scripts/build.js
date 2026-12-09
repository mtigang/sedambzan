import * as esbuild from 'esbuild';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

await esbuild.build({
  entryPoints: [path.join(root, 'src/index.js')],
  bundle: true,
  outfile: path.join(root, 'dist/index.js'),
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  conditions: ['worker', 'browser', 'import'],
  mainFields: ['module', 'main'],
  external: [],
  alias: {
    sdk: path.join(root, 'src/runtime/sdk.js'),
    'sdk/db': path.join(root, 'src/runtime/db-ops.js'),
    schema: path.join(root, 'src/schema.js'),
    // lib/* paths used as 'lib/foo'
    'lib/config': path.join(root, 'src/lib/config.js'),
    'lib/dbutil': path.join(root, 'src/lib/dbutil.js'),
    'lib/keyboards': path.join(root, 'src/lib/keyboards.js'),
    'lib/users': path.join(root, 'src/lib/users.js'),
    'lib/state': path.join(root, 'src/lib/state.js'),
    'lib/time': path.join(root, 'src/lib/time.js'),
    'lib/validation': path.join(root, 'src/lib/validation.js'),
    'lib/resolve': path.join(root, 'src/lib/resolve.js'),
    'lib/subleader': path.join(root, 'src/lib/subleader.js'),
    'lib/submit_user_message': path.join(root, 'src/lib/submit_user_message.js'),
    'lib/announcements': path.join(root, 'src/lib/announcements.js'),
    'lib/announce_drain': path.join(root, 'src/lib/announce_drain.js'),
    'lib/anonymous': path.join(root, 'src/lib/anonymous.js'),
    'lib/owner_analytics': path.join(root, 'src/lib/owner_analytics.js'),
    'lib/hole_drain': path.join(root, 'src/lib/hole_drain.js'),
    'lib/db_export': path.join(root, 'src/lib/db_export.js'),
  },
  logLevel: 'info',
  legalComments: 'none',
  treeShaking: true,
  minify: false,
});

console.log('build ok');
