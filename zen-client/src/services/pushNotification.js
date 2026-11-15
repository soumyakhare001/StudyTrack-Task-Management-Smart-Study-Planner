
import api from "./api";

const publicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY;

const convertBase64ToUint8Array = (base64String) => {
  const padding = "=".repeat(
    (4 - (base64String.length % 4)) % 4
  );

  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  const rawData = window.atob(base64);

  return Uint8Array.from(
    [...rawData].map((character) => character.charCodeAt(0))
  );
};

export const enableBrowserNotifications = async () => {
  if (!("serviceWorker" in navigator)) {
    throw new Error("Service workers are not supported.");
  }

  if (!("PushManager" in window)) {
    throw new Error("Push notifications are not supported.");
  }

  if (!("Notification" in window)) {
    throw new Error("Notifications are not supported.");
  }

  if (!publicKey) {
    throw new Error("VITE_VAPID_PUBLIC_KEY is missing.");
  }

  const permission = await Notification.requestPermission();

  if (permission !== "granted") {
    throw new Error("Notification permission was not granted.");
  }

  const registration = await navigator.serviceWorker.register("/sw.js");

  await navigator.serviceWorker.ready;

  let subscription = await registration.pushManager.getSubscription();

  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: convertBase64ToUint8Array(publicKey),
    });
  }

  await api.post("/notifications/push/subscribe", {
    subscription: subscription.toJSON(),
    deviceName: navigator.userAgent,
  });

  return {
    success: true,
    message: "Browser notifications enabled.",
  };
};
