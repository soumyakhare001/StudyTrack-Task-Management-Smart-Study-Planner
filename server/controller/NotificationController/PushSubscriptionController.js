
import PushSubscription from "../../models/PushSubscription.js";

export const savePushSubscription = async (req, res) => {
  try {
    const { subscription, deviceName } = req.body;

    if (
      !subscription?.endpoint ||
      !subscription?.keys?.p256dh ||
      !subscription?.keys?.auth
    ) {
      return res.status(400).json({
        message: "Invalid browser subscription.",
      });
    }

    const savedSubscription =
      await PushSubscription.findOneAndUpdate(
        { endpoint: subscription.endpoint },
        {
          $set: {
            userId: req.userId,
            endpoint: subscription.endpoint,
            keys: {
              p256dh: subscription.keys.p256dh,
              auth: subscription.keys.auth,
            },
            deviceName: deviceName || "Unknown device",
            lastUsedAt: new Date(),
          },
        },
        {
          new: true,
          upsert: true,
          runValidators: true,
          setDefaultsOnInsert: true,
        }
      );

    return res.status(200).json({
      message: "Browser notifications enabled.",
      subscriptionId: savedSubscription._id,
    });
  } catch (error) {
    console.error("Subscription error:", error.message);

    return res.status(500).json({
      message: "Could not save browser subscription.",
    });
  }
};

export const removePushSubscription = async (req, res) => {
  try {
    const { endpoint } = req.body;

    if (!endpoint) {
      return res.status(400).json({
        message: "Subscription endpoint is required.",
      });
    }

    await PushSubscription.deleteOne({
      userId: req.userId,
      endpoint,
    });

    return res.status(200).json({
      message: "Browser notifications disabled.",
    });
  } catch (error) {
    console.error("Unsubscribe error:", error.message);

    return res.status(500).json({
      message: "Could not remove browser subscription.",
    });
  }
};
