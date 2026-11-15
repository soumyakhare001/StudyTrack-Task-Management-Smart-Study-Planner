
import { createNotification } from "../../services/NotificationService.js";
import { sendBrowserNotification } from "../../services/PushNotificationService.js";

export const sendTestNotification = async (req, res) => {
  try {
    const result = await createNotification({
      userId: req.userId,
      eventKey: `test-browser-${Date.now()}`,
      type: "system",
      title: "Zen notification test",
      message: "Great! Your browser push notification is working.",
      priority: "normal",
      actionUrl: "/",
    });

    if (result.skipped) {
      return res.status(200).json(result);
    }

    const browserDelivery = result.deliveries.find(
      (delivery) => delivery.channel === "browser"
    );

    if (!browserDelivery) {
      return res.status(400).json({
        success: false,
        message:
          "Browser delivery was not created. Check browser notification preferences and subscription.",
      });
    }

    const deliveryResult = await sendBrowserNotification(
      browserDelivery._id
    );

    return res.status(200).json({
      success: deliveryResult?.success || false,
      message: deliveryResult?.success
        ? "Test browser notification sent."
        : "Browser notification delivery failed.",
      deliveryResult,
    });
  } catch (error) {
    console.error("Test notification error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to send test notification.",
    });
  }
};
