
import { User } from "../models/Usermodel.js";

export const AdminMiddleware = async (req, res, next) => {
    try {
        const user = await User.findById(req.userId)
            .select("Username email role");

        if (!user) {
            return res.status(401).json({
                message: "User not found"
            });
        }

        if (user.role !== "admin") {
            return res.status(403).json({
                message: "Admin access denied"
            });
        }

        req.adminUser = user;
        next();

    } catch (error) {
        console.log(error.name, error.message);

        return res.status(500).json({
            message: "Admin authorization failed"
        });
    }
};
