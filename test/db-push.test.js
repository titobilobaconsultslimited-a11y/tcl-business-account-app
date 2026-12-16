const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const originalDirectory = process.cwd();
const originalDatabaseUrl = process.env.DATABASE_URL;
const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'tcl-push-test-'));
delete process.env.DATABASE_URL;
process.chdir(temporaryDirectory);
const db = require('../lib/db');

test.after(() => {
  process.chdir(originalDirectory);
  fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  if (originalDatabaseUrl === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = originalDatabaseUrl;
});

test('stores push subscriptions and claims notification events only once', async () => {
  const subscription = {
    endpoint: 'https://push.example.test/device-1',
    keys: { p256dh: 'public-device-key', auth: 'device-auth-key' },
  };

  await db.savePushSubscription(subscription);
  await db.savePushSubscription(subscription);
  assert.deepEqual(await db.getPushSubscriptions(), [{
    endpoint: subscription.endpoint,
    p256dh: subscription.keys.p256dh,
    auth: subscription.keys.auth,
  }]);

  assert.equal(await db.claimPushNotificationEvent('daily-summary:2026-12-16'), true);
  assert.equal(await db.claimPushNotificationEvent('daily-summary:2026-12-16'), false);
  await db.releasePushNotificationEvent('daily-summary:2026-12-16');
  assert.equal(await db.claimPushNotificationEvent('daily-summary:2026-12-16'), true);

  await db.deletePushSubscription(subscription.endpoint);
  assert.deepEqual(await db.getPushSubscriptions(), []);
});
