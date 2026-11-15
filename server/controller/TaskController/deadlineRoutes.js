
import mongoose from "mongoose";
import { Task } from "../../models/TaskModel.js";


const getDeadlineState = (dueDate, status) => {
  if (status === "completed") return "completed";
  if (!dueDate) return "no-deadline";

  const deadline = new Date(dueDate);
  const now = new Date();

  if (deadline < now) return "overdue";

  const hoursRemaining =
    (deadline.getTime() - now.getTime()) / (1000 * 60 * 60);

  if (hoursRemaining <= 24) return "due-soon";

  return "upcoming";
};

// GET: /api/deadlines
export const getDeadlines = async (req, res) => {
  try {
    const tasks = await Task.find({
      owner: req.userId
    })
      .select("TaskTittle discription subject periority status dueDate")
      .sort({ dueDate: 1 })
      .lean();

    const summary = {
      total: tasks.length,
      overdue: 0,
      dueSoon: 0,
      upcoming: 0,
      completed: 0,
      noDeadline: 0
    };

    const formattedTasks = tasks.map((task) => {
      const deadlineState = getDeadlineState(
        task.dueDate,
        task.status
      );

      switch (deadlineState) {
        case "overdue":
          summary.overdue++;
          break;
        case "due-soon":
          summary.dueSoon++;
          break;
        case "upcoming":
          summary.upcoming++;
          break;
        case "completed":
          summary.completed++;
          break;
        case "no-deadline":
          summary.noDeadline++;
          break;
      }

      return {
        ...task,
        deadlineState
      };
    });

    return res.status(200).json({
      success: true,
      summary,
      tasks: formattedTasks
    });
  } catch (error) {
    console.error("getDeadlines:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch deadlines."
    });
  }
};

// PATCH: /api/deadlines/:id
export const updateDeadline = async (req, res) => {
  try {
    const { id } = req.params;
    const { dueDate } = req.body ?? {};

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID."
      });
    }

    // Accept only the dueDate field.
    if (
      Object.keys(req.body ?? {}).length !== 1 ||
      !Object.hasOwn(req.body ?? {}, "dueDate")
    ) {
      return res.status(400).json({
        success: false,
        message: "Only the dueDate field is allowed."
      });
    }

    let parsedDate = null;

    if (dueDate !== null) {
      if (
        typeof dueDate !== "string" ||
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(dueDate)
      ) {
        return res.status(400).json({
          success: false,
          message: "Provide a valid date and time."
        });
      }

      parsedDate = new Date(dueDate);

      if (
        Number.isNaN(parsedDate.getTime()) ||
        parsedDate.toISOString().slice(0, 16) !== dueDate
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid date and time."
        });
      }

      if (parsedDate.getTime() <= Date.now()) {
        return res.status(400).json({
          success: false,
          message: "Deadline must be in the future."
        });
      }
    }

    const task = await Task.findOneAndUpdate(
      {
        _id: id,
        owner: req.userId
      },
      {
        $set: {
          dueDate: parsedDate
        }
      },
      {
        new: true,
        runValidators: true
      }
    ).select("TaskTittle dueDate status");

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Deadline updated successfully.",
      task: {
        ...task.toObject(),
        deadlineState: getDeadlineState(
          task.dueDate,
          task.status
        )
      }
    });
  } catch (error) {
    console.error("updateDeadline:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to update deadline."
    });
  }
};
