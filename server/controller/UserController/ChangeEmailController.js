
import bcrypt from "bcrypt";
import { User } from "../../models/Usermodel.js";

   const emailRegex =
    /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export const changeEmail = async (req, res) => {
    try {
        const { currentPassword, newEmail } = req.body;

        // Validate input
        if (
            !currentPassword ||
            typeof currentPassword !== "string"
        ) {
            return res.status(400).json({
                message: "Please enter your current password"
            });
        }

        if (
            !newEmail ||
            typeof newEmail !== "string" ||
            !emailRegex.test(newEmail.trim())
        ) {
            return res.status(400).json({
                message: "Please enter a valid new email"
            });
        }

        const normalizedEmail = newEmail.trim().toLowerCase();

        // Find authenticated user
        const user = await User.findById(req.userId);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        // Check if new email is same as current email
        if (user.email.toLowerCase() === normalizedEmail) {
            return res.status(400).json({
                message: "This is already your current email"
            });
        }

        // Verify current password
        const isPasswordCorrect = await bcrypt.compare(
            currentPassword,
            user.password
        );

        if (!isPasswordCorrect) {
            return res.status(401).json({
                message: "Incorrect current password"
            });
        }

        // Check whether email is already registered
        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: "This email is already registered"
            });
        }

        // Update email
        user.email = normalizedEmail;
        await user.save();

        return res.status(200).json({
            message: "Email changed successfully",
            email: user.email
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "This email is already registered"
            });
        }

        console.error("Change email error:", error);

        return res.status(500).json({
            message: "Unable to change email"
        });
    }
};
