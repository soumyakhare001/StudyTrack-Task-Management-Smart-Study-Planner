import AvailabilityRoutes from "./AvailabilityRoutes.js";
import TaskIntegrationRoutes from "./TaskIntegrationRoutes.js";
import SchedulerRoutes from "./SchedulerRoutes.js";
import express from "express"
import { Signin } from "../controller/UserController/Singin.js";
import { login } from "../controller/UserController/Login.js";
import { logout } from "../controller/UserController/logout.js";
import { AuthMiddleware } from "../middleware/Authmiddleware.js";
import { DeleteAccount } from "../controller/UserController/Delete.js";
import { AddTask } from "../controller/TaskController/AddTask.js";
import { ShowTask } from "../controller/TaskController/ShowTask.js";
import { UpdateTask } from "../controller/TaskController/UpdateTask.js";
import { DeleteTask } from "../controller/TaskController/DeleteTask.js";
import { completeTask } from "../controller/TaskController/status.js";
import { GetTaskById } from "../controller/TaskController/Gettask.js";
import {
    getDeadlines,
    updateDeadline
} from "../controller/TaskController/deadlineRoutes.js";

import {
    requestPasswordReset,
    verifyResetOTP,
    resetPassword
} from "../controller/UserController/PasswordResetController.js";
import { AdminLogin } from "../controller/AdminController/AdminLogin.js";
import { AdminMiddleware } from "../middleware/AdminMiddleware.js";
import { getAdminDashboard } from "../controller/AdminController/AdminDashboard.js";



import {
    changePassword
} from "../controller/UserController/ChangePassword.js";


import {
    getAdminUsers,
    deleteUserByAdmin
} from "../controller/AdminController/AdminUserController.js";

import {
    changeEmail
} from "../controller/UserController/ChangeEmailController.js";

export const router = express.Router();
router.get('/check-auth', AuthMiddleware, (req, res) => {
    res.status(200).json({
        isAuthenticated: true,
        userId: req.userId
    });
});
router.post('/signin', Signin);
router.post('/login', login);
router.post('/logout', logout);
router.delete('/delete', AuthMiddleware, DeleteAccount);
router.post('/addtask', AuthMiddleware, AddTask);
router.get('/alltask', AuthMiddleware, ShowTask);
router.patch('/update/:id', AuthMiddleware, UpdateTask);
router.get('/update/:id', AuthMiddleware, GetTaskById);
router.delete('/deletetask/:id', AuthMiddleware, DeleteTask);
router.patch('/status/:id', AuthMiddleware, completeTask);
router.get('/deadlines', AuthMiddleware, getDeadlines);

router.patch('/deadlines/:id', AuthMiddleware, updateDeadline);
// Zen routes
router.use("/zen/availability", AvailabilityRoutes);
router.use("/zen/tasks", TaskIntegrationRoutes);
router.use("/zen/schedule", SchedulerRoutes);
router.post("/forgot-password", requestPasswordReset);

router.post("/verify-reset-otp", verifyResetOTP);

router.post("/reset-password", resetPassword);

// Admin authentication
router.post("/admin/login", AdminLogin);

router.get(
    "/admin/check-auth",
    AuthMiddleware,
    AdminMiddleware,
    (req, res) => {
        return res.status(200).json({
            isAuthenticated: true,
            admin: req.adminUser
        });
    }
);

router.get(
    "/admin/dashboard",
    AuthMiddleware,
    AdminMiddleware,
    getAdminDashboard
);

router.post(
    "/change-email",
    AuthMiddleware,
    changeEmail
);

router.patch(
    "/change-password",
    AuthMiddleware,
    changePassword
);
router.get(
    "/admin/users",
    AuthMiddleware,
    AdminMiddleware,
    getAdminUsers
);

router.delete(
    "/admin/users/:id",
    AuthMiddleware,
    AdminMiddleware,
    deleteUserByAdmin
);