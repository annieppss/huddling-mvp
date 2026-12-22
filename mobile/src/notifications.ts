import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { listMedicineCards } from "@/app/cards/card-local.store";

const reminderKey = "igemoyak.mobile.expiry-notifications";
const baseId = 24000;
const reminderCount = 60;

export function remindersEnabled() {
  return localStorage.getItem(reminderKey) === "yes";
}

export async function stopReminders() {
  if (Capacitor.isNativePlatform()) {
    const { notifications } = await LocalNotifications.getPending();
    const owned = notifications.filter(item => item.id >= baseId && item.id < baseId + reminderCount);
    if (owned.length) await LocalNotifications.cancel({ notifications: owned });
    // Remove already delivered expiry notifications as well.
    const delivered = await LocalNotifications.getDeliveredNotifications();
    const displayed = delivered.notifications.filter(item => item.id >= baseId && item.id < baseId + reminderCount);
    if (displayed.length) await LocalNotifications.removeDeliveredNotifications({ notifications: displayed });
  }
}

async function scheduleReminders() {
  if (!Capacitor.isNativePlatform()) return;
  await stopReminders();
  if (!remindersEnabled() || (await LocalNotifications.checkPermissions()).display !== "granted") return;

  const cards = await listMedicineCards();
  const dates = new Set<string>();
  for (const card of cards) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(card.expiryDate)) continue;
    const date = new Date(card.expiryDate + "T09:00:00");
    if (!Number.isFinite(date.getTime())) continue;
    for (const days of [7, 1, 0]) {
      const reminder = new Date(date);
      reminder.setDate(reminder.getDate() - days);
      if (reminder.getTime() > Date.now()) dates.add(reminder.toISOString());
    }
  }
  const upcoming = [...dates].sort().slice(0, reminderCount);
  if (upcoming.length) await LocalNotifications.schedule({
    notifications: upcoming.map((date, index) => ({
      id: baseId + index,
      title: "이게모약?",
      body: "내 약장의 유통기한을 확인해 보세요.",
      schedule: { at: new Date(date) },
      isExactNotification: false,
    })),
  });
}

let queue = Promise.resolve();
export function refreshReminders() {
  queue = queue.catch(() => {}).then(scheduleReminders);
  return queue;
}

export async function setReminders(enabled: boolean) {
  if (!Capacitor.isNativePlatform()) throw new Error("native app required");
  if (enabled && (await LocalNotifications.requestPermissions()).display !== "granted") {
    return false;
  }
  localStorage.setItem(reminderKey, enabled ? "yes" : "no");
  try {
    await refreshReminders();
  } catch (error) {
    if (enabled) localStorage.setItem(reminderKey, "no");
    throw error;
  }
  return enabled;
}
