import mongoose from "mongoose";
import { Task } from "../../models/TaskModel.js";
import ZenTaskDetails from "../../models/ZenTaskDetails.js";

// GET: Fetch the logged-in user's pending tasks

// GET: Fetch pending tasks and initialize missing Zen duration details
export const getZenTasks = async (req, res) => {
  try {
    const tasks = await Task.find({
      owner: req.userId,
      status: "pending",
    }).sort({ dueDate: 1 });

    const taskIds = tasks.map((task) => task._id);

    // Create default duration details for tasks that don't have them.
    // Default estimate: 60 minutes.
    if (taskIds.length > 0) {
      await ZenTaskDetails.bulkWrite(
        taskIds.map((taskId) => ({
          updateOne: {
            filter: {
              userId: req.userId,
              taskId,
            },
            update: {
              $setOnInsert: {
                estimatedDuration: 60,
                remainingDuration: 60,
                completedDuration: 0,
              },
            },
            upsert: true,
          },
        }))
      );
    }

    const details = await ZenTaskDetails.find({
      userId: req.userId,
      taskId: { $in: taskIds },
    });

    const detailsMap = new Map(
      details.map((item) => [item.taskId.toString(), item])
    );

    const result = tasks.map((task) => ({
      ...task.toObject(),
      zenDetails: detailsMap.get(task._id.toString()) || null,
    }));

    return res.status(200).json({
      message: "Tasks fetched successfully",
      tasks: result,
    });
  } catch (error) {
    console.error("Get Zen tasks error:", error);
    return res.status(500).json({
      message: "Unable to fetch tasks",
    });
  }
};



// POST: Save estimated duration for an existing task
export const createTaskDetails = async (req, res) => {
  try {
    const { taskId } = req.params;
    const { estimatedDuration } = req.body;

    if (!mongoose.Types.ObjectId.isValid(taskId)) {
      return res.status(400).json({ message: "Invalid task ID" });
    }

    if (
      typeof estimatedDuration !== "number" ||
      !Number.isFinite(estimatedDuration) ||
      estimatedDuration < 1
    ) {
      return res.status(400).json({
        message: "Estimated duration must be a number greater than 0",
      });
    }

    const task = await Task.findOne({
      _id: taskId,
      owner: req.userId,
      status: "pending",
    });

    if (!task) {
      return res.status(404).json({
        message: "Pending task not found",
      });
    }

    const existingDetails = await ZenTaskDetails.findOne({
      userId: req.userId,
      taskId,
    });

    if (existingDetails) {
      return res.status(409).json({
        message: "Duration details already exist for this task",
      });
    }

    const details = await ZenTaskDetails.create({
      userId: req.userId,
      taskId,
      estimatedDuration,
      remainingDuration: estimatedDuration,
      completedDuration: 0,
    });

    return res.status(201).json({
      message: "Task duration saved successfully",
      details,
    });
  } catch (error) {
    console.error("Create task details error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Duration details already exist for this task",
      });
    }

    return res.status(500).json({
      message: "Unable to save task duration",
    });
  }
};


// PATCH: Update duration details
export const updateTaskDetails = async (req, res) => {
  try {
    const { taskId } = req.params;
    const { estimatedDuration, completedDuration } = req.body;

    if (!mongoose.Types.ObjectId.isValid(taskId)) {
      return res.status(400).json({
        message: "Invalid task ID",
      });
    }

    const updates = {};

    if (estimatedDuration !== undefined) {
      if (
        typeof estimatedDuration !== "number" ||
        !Number.isFinite(estimatedDuration) ||
        estimatedDuration < 1
      ) {
        return res.status(400).json({
          message: "Estimated duration must be at least 1 minute",
        });
      }

      updates.estimatedDuration = estimatedDuration;
    }

    if (completedDuration !== undefined) {
      if (
        typeof completedDuration !== "number" ||
        !Number.isFinite(completedDuration) ||
        completedDuration < 0
      ) {
        return res.status(400).json({
          message: "Completed duration cannot be negative",
        });
      }

      updates.completedDuration = completedDuration;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: "Provide duration information to update",
      });
    }

    const task = await Task.findOne({
      _id: taskId,
      owner: req.userId,
      status: "pending",
    });

    if (!task) {
      return res.status(404).json({
        message: "Pending task not found",
      });
    }

    const details = await ZenTaskDetails.findOne({
      userId: req.userId,
      taskId,
    });

    if (!details) {
      return res.status(404).json({
        message: "Task duration details not found",
      });
    }

    const newEstimatedDuration =
      updates.estimatedDuration ?? details.estimatedDuration;

    const newCompletedDuration =
      updates.completedDuration ?? details.completedDuration;

    if (newCompletedDuration > newEstimatedDuration) {
      return res.status(400).json({
        message: "Completed duration cannot exceed estimated duration",
      });
    }

    updates.remainingDuration =
      newEstimatedDuration - newCompletedDuration;

    Object.assign(details, updates);
    await details.save();

    return res.status(200).json({
      message: "Task duration updated successfully",
      details,
    });
  } catch (error) {
    console.error("Update task details error:", error);

    return res.status(500).json({
      message: "Unable to update task duration",
    });
  }
};