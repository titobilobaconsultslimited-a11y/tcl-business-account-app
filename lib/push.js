const webPush = require('web-push');
const db = require('./db');

function configureWebPush() {
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY || !VAPID_SUBJECT) {
    throw new Error('Web Push is not configured. Set the VAPID environment variables.');
  }
  webPush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
}

async function sendPushNotification(notification) {
  const subscriptions = await db.getPushSubscriptions();
  if (subscriptions.length === 0) return { sent: 0 };

  configureWebPush();
  const claimed = await db.claimPushNotificationEvent(notification.key);
  if (!claimed) return { sent: 0, duplicate: true };

  try {
    const results = await Promise.all(subscriptions.map(async subscription => {
      try {
        await webPush.sendNotification(
          {
            endpoint: subscription.endpoint,
            keys: {
              p256dh: subscription.p256dh,
              auth: subscription.auth,
            },
          },
          JSON.stringify({
            title: notification.title,
            body: notification.body,
            url: notification.url || '/',
          })
        );
        return { sent: true };
      } catch (error) {
        if (error.statusCode === 404 || error.statusCode === 410) {
          await db.deletePushSubscription(subscription.endpoint);
          return { sent: false };
        }
        return { sent: false, error };
      }
    }));

    const errors = results.filter(result => result.error).map(result => result.error);
    if (errors.length > 0) {
      throw new AggregateError(errors, 'One or more push notifications could not be delivered.');
    }

    return { sent: results.filter(result => result.sent).length };
  } catch (error) {
    await db.releasePushNotificationEvent(notification.key);
    throw error;
  }
}

module.exports = { sendPushNotification };
