"use client";

import { useEffect, useState } from "react";

function decodeApplicationServerKey(value) {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  return Uint8Array.from(raw, character => character.charCodeAt(0));
}

async function getResponseError(response) {
  const payload = await response.json();
  return payload.error || "Push notification setup failed.";
}

export default function PushNotifications() {
  const [subscription, setSubscription] = useState(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    let active = true;
    if ("serviceWorker" in navigator && "PushManager" in window) {
      navigator.serviceWorker.getRegistration()
        .then(registration => registration?.pushManager.getSubscription() || null)
        .then(currentSubscription => {
          if (active) setSubscription(currentSubscription);
        })
        .catch(error => {
          console.error("Unable to check push notification status:", error);
          if (active) setStatus("Unable to check this device's notification status.");
        });
    }

    return () => {
      active = false;
    };
  }, []);

  const enableNotifications = async () => {
    setBusy(true);
    setStatus("");
    try {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) ||
          !("Notification" in window)) {
        throw new Error("Push notifications are not supported by this browser.");
      }

      const isAppleMobile =
        /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      const isStandalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        navigator.standalone === true;
      if (isAppleMobile && !isStandalone) {
        throw new Error("On iPhone or iPad, add TCL Portal to your Home Screen before enabling notifications.");
      }
      if (Notification.permission === "denied") {
        throw new Error("Notifications are blocked in this browser's site settings.");
      }
      const permission = Notification.permission === "granted"
        ? "granted"
        : await Notification.requestPermission();
      if (permission !== "granted") {
        throw new Error("Allow notifications in the browser prompt to enable alerts.");
      }

      const keyResponse = await fetch("/api/push/key");
      if (!keyResponse.ok) throw new Error(await getResponseError(keyResponse));
      const { publicKey } = await keyResponse.json();
      const registration = await navigator.serviceWorker.register("/sw.js", {
        scope: "/",
        updateViaCache: "none",
      });
      const currentSubscription = await registration.pushManager.getSubscription();
      const nextSubscription = currentSubscription || await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: decodeApplicationServerKey(publicKey),
      });

      const saveResponse = await fetch("/api/push/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextSubscription.toJSON()),
      });
      if (!saveResponse.ok) throw new Error(await getResponseError(saveResponse));

      setSubscription(nextSubscription);
      setStatus("Push alerts are enabled on this device.");
    } catch (error) {
      console.error("Unable to enable push notifications:", error);
      setStatus(error.message || "Unable to enable push notifications.");
    } finally {
      setBusy(false);
    }
  };

  const disableNotifications = async () => {
    if (!subscription) return;
    setBusy(true);
    setStatus("");
    try {
      const response = await fetch("/api/push/subscriptions", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: subscription.endpoint }),
      });
      if (!response.ok) throw new Error(await getResponseError(response));
      await subscription.unsubscribe();
      setSubscription(null);
      setStatus("Push alerts are disabled on this device.");
    } catch (error) {
      console.error("Unable to disable push notifications:", error);
      setStatus(error.message || "Unable to disable push notifications.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="push-notification-settings" aria-labelledby="push-notifications-title">
      <h3 id="push-notifications-title">Phone push notifications</h3>
      <p>
        Get alerts for annual returns deadlines, fully paid invoices, client birthdays, and a daily business summary at 9:00 AM Lagos time.
      </p>
      <button
        className="btn btn-primary"
        type="button"
        onClick={subscription ? disableNotifications : enableNotifications}
        disabled={busy}
      >
        {busy ? "Updating..." : subscription ? "Turn off notifications" : "Enable notifications on this device"}
      </button>
      {status && <p className="push-notification-status" role="status">{status}</p>}
    </section>
  );
}
