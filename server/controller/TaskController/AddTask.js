
import { Task } from "../../models/TaskModel.js";
import Availability from "../../models/Availability.js";
import ZenTaskDetails from "../../models/ZenTaskDetails.js";

export const AddTask = async (req, res) => {
  let createTask = null;

  try {
    const {
      TaskTittle,
      discription,
      periority,
      subject,
      dueDate,
    } = req.body;

    // Validate title
    if (typeof TaskTittle !== "string" || !TaskTittle.trim()) {
      return res.status(400).json({
        message: "Task title is required",
      });
    }

    // Validate priority
    if (!["low", "medium", "high"].includes(periority)) {
      return res.status(400).json({
        message: "Priority must be low, medium, or high",
      });
    }

    // Validate due date
    let parsedDueDate = null;

    if (dueDate) {
      parsedDueDate = new Date(dueDate);

      if (Number.isNaN(parsedDueDate.getTime())) {
        return res.status(400).json({
          message: "Please provide a valid due date",
        });
      }
    }

    // Ensure authentication
    if (!req.userId) {
      return res.status(401).json({
        message: "Please log in to create a task",
      });
    }

    // Get user's preferred session duration
    const userAvailability = await Availability.findOne({
      userId: req.userId,
    });

    const preferredDuration =
      userAvailability?.preferredSessionDuration ?? 60;

    // Create task
    createTask = await Task.create({
      TaskTittle: TaskTittle.trim(),
      discription:
        typeof discription === "string" ? discription.trim() : "",
      subject: typeof subject === "string" ? subject.trim() : "",
      periority,
      owner: req.userId,
      dueDate: parsedDueDate,
    });

    // Create Zen duration details
    const zenDetails = await ZenTaskDetails.create({
      userId: req.userId,
      taskId: createTask._id,
      estimatedDuration: preferredDuration,
      remainingDuration: preferredDuration,
      completedDuration: 0,
    });

    return res.status(201).json({
      message: "Task created successfully",
      task: createTask,
      zenDetails,
    });
  } catch (error) {
    console.error("AddTask error:", error);

    // Roll back task if ZenTaskDetails creation fails
    if (createTask?._id) {
      await Task.findByIdAndDelete(createTask._id);
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: error.message,
      });
    }

    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid task data",
      });
    }

    return res.status(500).json({
      message: "Task could not be created",
    });
  }
};
