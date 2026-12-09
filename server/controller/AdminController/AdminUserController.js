
import mongoose from "mongoose";

import { User } from "../../models/Usermodel.js";
import { Task } from "../../models/TaskModel.js";
import ZenTaskDetails from "../../models/ZenTaskDetails.js";
import Session from "../../models/Session.js";

// Get all normal users
export const getAdminUsers = async (req, res) => {
    try {
        const users = await User.find({
            $or: [
                { role: "user" },
                { role: { $exists: false } }
            ]
        })
            .select("_id Username role")
            .sort({ _id: -1 })
            .lean();

        return res.status(200).json({
            success: true,
            users: users.map((user) => ({
                id: user._id.toString(),
                Username: user.Username,
                role: user.role || "user",
                joinedAt: user._id.getTimestamp()
            }))
        });

    } catch (error) {
        console.error("Get admin users error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch users"
        });
    }
};


// Delete a user account by admin
export const deleteUserByAdmin = async (req, res) => {
    try {
        const { id } = req.params;

        // Validate MongoDB ID
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID"
            });
        }

        // Find only normal users, never admins
        const user = await User.findOne({
            _id: id,
            $or: [
                { role: "user" },
                { role: { $exists: false } }
            ]
        }).select("_id Username");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found or admin account cannot be deleted"
            });
        }

        // Delete user's associated records
        await Promise.all([
            Task.deleteMany({
                owner: user._id
            }),

            ZenTaskDetails.deleteMany({
                userId: user._id
            }),

            Session.deleteMany({
                userId: user._id
            })
        ]);

        // Delete the user account last
        const result = await User.deleteOne({
            _id: user._id
        });

        if (result.deletedCount !== 1) {
            return res.status(500).json({
                success: false,
                message: "Unable to delete user account"
            });
        }

        return res.status(200).json({
            success: true,
            message: `User ${user.Username} deleted successfully`,
            deletedUserId: user._id.toString()
        });

    } catch (error) {
        console.error("Admin delete user error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to delete user account"
        });
    }
};
