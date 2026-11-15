
import Availability from "../../models/Availability.js";

// Create Availability
export const createAvailability = async (req, res) => {
  try {
    const {
      timezone,
      dailyStudyGoal,
      preferredSessionDuration,
      breakDuration,
      availability,
    } = req.body;

    // Check whether availability already exists
    const existingAvailability = await Availability.findOne({
      userId: req.userId,
    });

    if (existingAvailability) {
      return res.status(409).json({
        message: "Availability already exists. Please update it.",
      });
    }

    // Validate availability slots
    if (!Array.isArray(availability) || availability.length === 0) {
      return res.status(400).json({
        message: "At least one availability slot is required",
      });
    }

    for (const slot of availability) {
      if (
        !slot.day ||
        !slot.startTime ||
        !slot.endTime ||
        !/^([01]\d|2[0-3]):([0-5]\d)$/.test(slot.startTime) ||
        !/^([01]\d|2[0-3]):([0-5]\d)$/.test(slot.endTime) ||
        slot.startTime >= slot.endTime
      ) {
        return res.status(400).json({
          message: "Invalid availability slot",
        });
      }
    }

    const newAvailability = await Availability.create({
      userId: req.userId,
      timezone,
      dailyStudyGoal,
      preferredSessionDuration,
      breakDuration,
      availability,
    });

    return res.status(201).json({
      message: "Availability saved successfully",
      availability: newAvailability,
    });

  } catch (error) {
    console.error("Create Availability Error:", error);

    return res.status(500).json({
      message: "Unable to save availability",
    });
  }
};


// Get Availability
export const getAvailability = async (req, res) => {
  try {
    const availability = await Availability.findOne({
      userId: req.userId,
    });

    if (!availability) {
      return res.status(404).json({
        message: "Availability not found",
      });
    }

    return res.status(200).json({
      availability,
    });

  } catch (error) {
    console.error("Get Availability Error:", error);

    return res.status(500).json({
      message: "Unable to fetch availability",
    });
  }
};


// Update Availability
export const updateAvailability = async (req, res) => {
  try {
    const {
      timezone,
      dailyStudyGoal,
      preferredSessionDuration,
      breakDuration,
      availability,
    } = req.body;

    if (availability !== undefined) {
      if (!Array.isArray(availability) || availability.length === 0) {
        return res.status(400).json({
          message: "At least one availability slot is required",
        });
      }

      for (const slot of availability) {
        if (
          !slot.day ||
          !slot.startTime ||
          !slot.endTime ||
          !/^([01]\d|2[0-3]):([0-5]\d)$/.test(slot.startTime) ||
          !/^([01]\d|2[0-3]):([0-5]\d)$/.test(slot.endTime) ||
          slot.startTime >= slot.endTime
        ) {
          return res.status(400).json({
            message: "Invalid availability slot",
          });
        }
      }
    }

    const updatedAvailability = await Availability.findOneAndUpdate(
      { userId: req.userId },
      {
        $set: {
          ...(timezone !== undefined && { timezone }),
          ...(dailyStudyGoal !== undefined && { dailyStudyGoal }),
          ...(preferredSessionDuration !== undefined && {
            preferredSessionDuration,
          }),
          ...(breakDuration !== undefined && { breakDuration }),
          ...(availability !== undefined && { availability }),
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedAvailability) {
      return res.status(404).json({
        message: "Availability not found. Create it first.",
      });
    }

    return res.status(200).json({
      message: "Availability updated successfully",
      availability: updatedAvailability,
    });

  } catch (error) {
    console.error("Update Availability Error:", error);

    return res.status(500).json({
      message: "Unable to update availability",
    });
  }
};
