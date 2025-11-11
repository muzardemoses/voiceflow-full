import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

// Setup notification categories
export const setupNotificationCategories = async () => {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("reminders", {
      name: "Reminders",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#FF231F7C",
    });

    await Notifications.setNotificationChannelAsync("tasks", {
      name: "Tasks",
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 250, 250, 250],
    });
  }
};

// Request notification permissions
export const requestNotificationPermissions = async () => {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  return finalStatus === "granted";
};

// Schedule a notification for a reminder
export const scheduleReminderNotification = async (entry) => {
  try {
    if (!entry.due_date) return null;

    const dueDate = new Date(entry.due_date);
    const now = new Date();

    // Don't schedule notifications for past dates
    if (dueDate <= now) return null;

    // Calculate trigger time (5 minutes before due date)
    const triggerTime = new Date(dueDate.getTime() - 5 * 60 * 1000);

    // Don't schedule if trigger time is in the past
    if (triggerTime <= now) return null;

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: getNotificationTitle(entry.type),
        body: entry.title,
        data: {
          entryId: entry.id,
          type: entry.type,
          priority: entry.priority,
        },
        categoryIdentifier: entry.type === "reminder" ? "reminders" : "tasks",
      },
      trigger: {
        date: triggerTime,
      },
    });

    return notificationId;
  } catch (error) {
    console.error("Error scheduling notification:", error);
    return null;
  }
};

// Cancel a scheduled notification
export const cancelNotification = async (notificationId) => {
  try {
    if (notificationId) {
      await Notifications.cancelScheduledNotificationAsync(notificationId);
    }
  } catch (error) {
    console.error("Error cancelling notification:", error);
  }
};

// Get appropriate notification title based on entry type
const getNotificationTitle = (type) => {
  switch (type) {
    case "task":
      return "📋 Task Reminder";
    case "reminder":
      return "⏰ Reminder";
    case "idea":
      return "💡 Idea Review";
    default:
      return "📝 VoiceFlow Reminder";
  }
};

// Schedule daily summary notification
export const scheduleDailySummaryNotification = async () => {
  try {
    // Cancel existing daily notification
    const scheduledNotifications =
      await Notifications.getAllScheduledNotificationsAsync();
    const dailySummaryNotification = scheduledNotifications.find(
      (notification) => notification.content.data?.type === "daily_summary",
    );

    if (dailySummaryNotification) {
      await Notifications.cancelScheduledNotificationAsync(
        dailySummaryNotification.identifier,
      );
    }

    // Schedule daily summary for 7 PM
    const now = new Date();
    const trigger = new Date();
    trigger.setHours(19, 0, 0, 0); // 7:00 PM

    // If it's already past 7 PM today, schedule for tomorrow
    if (trigger <= now) {
      trigger.setDate(trigger.getDate() + 1);
    }

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: "📊 Daily Summary",
        body: "Review your productivity for today",
        data: {
          type: "daily_summary",
        },
        categoryIdentifier: "tasks",
      },
      trigger: {
        date: trigger,
        repeats: true,
      },
    });

    return notificationId;
  } catch (error) {
    console.error("Error scheduling daily summary notification:", error);
    return null;
  }
};

// Get notification permission status
export const getNotificationPermissionStatus = async () => {
  const { status } = await Notifications.getPermissionsAsync();
  return status;
};

// Handle notification response (when user taps on notification)
export const addNotificationResponseReceivedListener = (callback) => {
  return Notifications.addNotificationResponseReceivedListener(callback);
};

// Handle incoming notifications (when app is in foreground)
export const addNotificationReceivedListener = (callback) => {
  return Notifications.addNotificationReceivedListener(callback);
};
