import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const serverlessRoot = new URL('../', import.meta.url);
const read = (path) => readFileSync(fileURLToPath(new URL(path, serverlessRoot)), 'utf8');

const keyboards = read('lib/keyboards.js');
const messageHandler = read('handlers/message.js');
const callbackHandler = read('handlers/callback_query.js');
const packageJson = JSON.parse(read('package.json'));
const safeDeploy = read('scripts/safe-deploy.sh');
const deployPaths = read('tgcloud/DEPLOY_PATHS.txt');

function exportedFunctionBody(source, name) {
  const start = source.indexOf('export function ' + name);
  assert.notEqual(start, -1, 'missing keyboard function: ' + name);
  const next = source.indexOf('\nexport function ', start + 1);
  return source.slice(start, next === -1 ? source.length : next);
}

// Every static reply-keyboard label in the role menus must have a message route.
for (const name of [
  'userKeyboard',
  'adminKeyboard',
  'ownerKeyboard',
  'subLeaderKeyboard',
  'ownerSubLeaderMenuKeyboard',
  'settingsKeyboard',
]) {
  const body = exportedFunctionBody(keyboards, name);
  const labels = [...body.matchAll(/text:\s*'((?:\\.|[^'])*)'/g)].map((m) => m[1]);
  for (const label of labels) {
    assert.ok(
      messageHandler.includes("text === '" + label + "'") ||
        messageHandler.includes("text.startsWith('" + label + "'"),
      name + ' button has no message handler: ' + label,
    );
  }
}

for (const label of ['📊 عملکرد من', '🆘 درخواست کمک']) {
  assert.ok(exportedFunctionBody(keyboards, 'adminKeyboard').includes("text: '" + label + "'"));
  assert.ok(messageHandler.includes("text === '" + label + "'"));
}

// Every inline callback in the dedicated role panels must be represented by a callback route.
for (const path of ['lib/admin_panel.js', 'lib/owner_panel.js', 'lib/subleader_panel.js']) {
  const panel = read(path);
  const values = [...panel.matchAll(/callback_data:\s*'((?:\\.|[^'])*)'/g)].map((m) => m[1]);
  for (const value of new Set(values)) {
    assert.ok(
      callbackHandler.includes("data === '" + value + "'") ||
        callbackHandler.includes("data.startsWith('" + value + "'"),
      path + ' callback has no handler: ' + value,
    );
  }
}

// The search-result actions must reuse the implemented owner review routes.
const searchActions = exportedFunctionBody(keyboards, 'msgSearchActionsInline');
assert.ok(searchActions.includes("callback_data: 'search_approve:' + msgId"));
assert.ok(searchActions.includes("callback_data: 'reject_direct:' + msgId"));
assert.ok(callbackHandler.includes("data.startsWith('search_approve:')"));
assert.ok(callbackHandler.includes("data.startsWith('reject_direct:')"));
assert.ok(!searchActions.includes('smsg_ok:'));
assert.ok(!searchActions.includes('smsg_no:'));

// Status-only review buttons must acknowledge taps instead of leaving Telegram's spinner active.
assert.ok(callbackHandler.includes("data === 'review_done' || data === 'review_taken'"));

// Owners may use their own shift/performance routes, but not the admin-only help action.
const ownerKeyboard = exportedFunctionBody(keyboards, 'ownerKeyboard');
assert.ok(ownerKeyboard.includes("text: '📊 عملکرد من'"));
assert.ok(ownerKeyboard.includes("text: '⏰ شیفت من'"));
const helpStart = callbackHandler.indexOf("if (data === 'ap:help')");
const helpEnd = callbackHandler.indexOf("if (data === 'ap:bug')", helpStart);
const helpRoute = callbackHandler.slice(helpStart, helpEnd);
assert.ok(helpRoute.includes("if (role !== 'admin')"));
assert.ok(helpRoute.includes('درخواست کمک مخصوص ادمین‌های کانال است'));

// The deploy command must run the script that copies canonical sources into the runtime mirror.
assert.equal(packageJson.scripts.deploy, 'bash scripts/safe-deploy.sh');
assert.ok(safeDeploy.includes('cp -f lib/*.js tgcloud/lib/'));
assert.ok(safeDeploy.includes('cp -f handlers/*.js tgcloud/handlers/'));
assert.ok(deployPaths.includes('Canonical editable sources'));
assert.ok(deployPaths.includes('Runtime deployment mirror'));

// Canonical sources and the checked-in runtime mirror must not drift.
assert.equal(read('lib/keyboards.js'), read('tgcloud/lib/keyboards.js'));
assert.equal(read('handlers/callback_query.js'), read('tgcloud/handlers/callback_query.js'));
assert.equal(read('handlers/message.js'), read('tgcloud/handlers/message.js'));

console.log('panel_routes: all structural checks passed');
