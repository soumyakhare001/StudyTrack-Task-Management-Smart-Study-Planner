
import { User } from "../../models/Usermodel.js";
import { Task } from "../../models/TaskModel.js";
import ZenTaskDetails from "../../models/ZenTaskDetails.js";
import Session from "../../models/Session.js";

export const getAdminDashboard = async (req, res) => {
    try {
        // Include older users whose role field does not exist yet.
        const normalUsers = {
            $or: [
                { role: "user" },
                { role: { $exists: false } }
            ]
        };

        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
        sevenDaysAgo.setHours(0, 0, 0, 0);

        const [
            totalUsers,
            totalAdmins,
            totalTasks,
            completedTasks,
            pendingTasks,
            totalSessions,
            sessionStats,
            totalZenTasks,
            zenTaskStats,
            recentUsers,
            sessionActivity
        ] = await Promise.all([

            User.countDocuments(normalUsers),

            User.countDocuments({ role: "admin" }),

            Task.countDocuments(),

            Task.countDocuments({ status: "completed" }),

            Task.countDocuments({ status: "pending" }),

            Session.countDocuments(),

            Session.aggregate([
                {
                    $group: {
                        _id: null,

                        completedSessions: {
                            $sum: {
                                $cond: [
                                    { $eq: ["$status", "completed"] },
                                    1,
                                    0
                                ]
                            }
                        },

                        partiallyCompletedSessions: {
                            $sum: {
                                $cond: [
                                    { $eq: ["$status", "partially-completed"] },
                                    1,
                                    0
                                ]
                            }
                        },

                        interruptedSessions: {
                            $sum: {
                                $cond: [
                                    { $eq: ["$status", "interrupted"] },
                                    1,
                                    0
                                ]
                            }
                        },

                        missedSessions: {
                            $sum: {
                                $cond: [
                                    { $eq: ["$status", "missed"] },
                                    1,
                                    0
                                ]
                            }
                        },

                        actualStudyMinutes: {
                            $sum: "$actualDuration"
                        }
                    }
                }
            ]),

            ZenTaskDetails.countDocuments(),

            ZenTaskDetails.aggregate([
                {
                    $group: {
                        _id: null,
                        estimatedDuration: {
                            $sum: "$estimatedDuration"
                        },
                        completedDuration: {
                            $sum: "$completedDuration"
                        },
                        remainingDuration: {
                            $sum: "$remainingDuration"
                        }
                    }
                }
            ]),

            User.find(normalUsers)
                .select("Username email role")
                .sort({ _id: -1 })
                .limit(5)
                .lean(),

            Session.aggregate([
                {
                    $addFields: {
                        activityDate: {
                            $ifNull: ["$endTime", "$startTime"]
                        }
                    }
                },
                {
                    $match: {
                        activityDate: {
                            $gte: sevenDaysAgo,
                            $lte: new Date()
                        }
                    }
                },
                {
                    $group: {
                        _id: {
                            $dateToString: {
                                format: "%Y-%m-%d",
                                date: "$activityDate",
                                timezone: "Asia/Kolkata"
                            }
                        },
                        totalSessions: { $sum: 1 },
                        actualStudyMinutes: {
                            $sum: "$actualDuration"
                        }
                    }
                },
                {
                    $sort: { _id: 1 }
                }
            ])
        ]);

        const sessionData = sessionStats[0] || {};
        const zenData = zenTaskStats[0] || {};

        const actualStudyMinutes =
            sessionData.actualStudyMinutes || 0;

        const dashboard = {
            users: {
                total: totalUsers,
                admins: totalAdmins,
                recent: recentUsers.map(user => ({
                    id: user._id,
                    Username: user.Username,
                    email: user.email,
                    role: user.role || "user",
                    joinedAt: user._id.getTimestamp()
                }))
            },

            tasks: {
                total: totalTasks,
                completed: completedTasks,
                pending: pendingTasks
            },

            zen: {
                totalSessions,
                completedSessions:
                    sessionData.completedSessions || 0,
                partiallyCompletedSessions:
                    sessionData.partiallyCompletedSessions || 0,
                interruptedSessions:
                    sessionData.interruptedSessions || 0,
                missedSessions:
                    sessionData.missedSessions || 0,

                actualStudyMinutes:
                    Number(actualStudyMinutes.toFixed(2)),

                actualStudyHours:
                    Number((actualStudyMinutes / 60).toFixed(2))
            },

            zenTasks: {
                total: totalZenTasks,
                estimatedDuration:
                    zenData.estimatedDuration || 0,
                completedDuration:
                    zenData.completedDuration || 0,
                remainingDuration:
                    zenData.remainingDuration || 0
            },

            activity: sessionActivity
        };

        return res.status(200).json({
            success: true,
            dashboard
        });

    } catch (error) {
        console.log(
            "Admin dashboard error:",
            error.name,
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to fetch dashboard statistics"
        });
    }
};
