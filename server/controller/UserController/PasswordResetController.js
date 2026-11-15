
import crypto from "crypto";
import bcrypt from "bcrypt";

import { User } from "../../models/Usermodel.js";
import PasswordReset from "../../models/PasswordResetModel.js";
import { sendEmail } from "../../services/EmailService.js";


// STEP 1: REQUEST OTP
export const requestPasswordReset = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email || typeof email !== "string") {
            return res.status(400).json({
                message: "Valid email is required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const user = await User.findOne({
            email: normalizedEmail
        });

        if (!user) {
            return res.status(200).json({
                message: "If an account exists, an OTP will be sent."
            });
        }

        const existingRequest = await PasswordReset.findOne({
            userId: user._id
        });

        if (
            existingRequest &&
            Date.now() - existingRequest.createdAt.getTime() < 60 * 1000
        ) {
            return res.status(429).json({
                message: "Please wait before requesting another OTP."
            });
        }

        const otp = crypto.randomInt(100000, 1000000).toString();

        const otpHash = await bcrypt.hash(otp, 10);

        const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

        await PasswordReset.findOneAndUpdate(
            { userId: user._id },
            {
                $set: {
                    otpHash,
                    expiresAt,
                    attempts: 0,
                    verified: false,
                    resetTokenHash: null,
                    resetTokenExpiresAt: null
                }
            },
            {
                upsert: true,
                new: true,
                setDefaultsOnInsert: true
            }
        );

        await sendEmail({
            to: user.email,
            subject: "StudyTrack Password Reset OTP",
            html: `
                <h2>Password Reset Request</h2>
                <p>Your StudyTrack verification code is:</p>
                <h1>${otp}</h1>
                <p>This OTP expires in 5 minutes.</p>
                <p>If you did not request this, please ignore this email.</p>
            `
        });

        return res.status(200).json({
            message: "If an account exists, an OTP will be sent."
        });

    } catch (error) {
        console.error("Password reset request error:", error);

        return res.status(500).json({
            message: "Unable to process password reset request."
        });
    }
};


// STEP 2: VERIFY OTP
export const verifyResetOTP = async (req, res) => {
    try {
        const { email, otp } = req.body;

        if (
            !email ||
            typeof email !== "string" ||
            !otp ||
            !/^\d{6}$/.test(otp)
        ) {
            return res.status(400).json({
                message: "Valid email and 6-digit OTP are required"
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        });

        if (!user) {
            return res.status(400).json({
                message: "Invalid or expired OTP"
            });
        }

        const resetRequest = await PasswordReset.findOne({
            userId: user._id
        });

        if (
            !resetRequest ||
            resetRequest.verified ||
            resetRequest.expiresAt <= new Date()
        ) {
            return res.status(400).json({
                message: "Invalid or expired OTP"
            });
        }

        if (resetRequest.attempts >= 5) {
            return res.status(429).json({
                message: "Too many incorrect attempts"
            });
        }

        const isMatch = await bcrypt.compare(
            otp,
            resetRequest.otpHash
        );

        if (!isMatch) {
            // Increment only if the attempt count has not changed.
            const updatedRequest = await PasswordReset.findOneAndUpdate(
                {
                    _id: resetRequest._id,
                    verified: false,
                    attempts: resetRequest.attempts,
                    expiresAt: { $gt: new Date() }
                },
                {
                    $inc: { attempts: 1 }
                },
                { new: true }
            );

            if (!updatedRequest) {
                return res.status(400).json({
                    message: "Invalid or expired OTP"
                });
            }

            return res.status(400).json({
                message: "Invalid or expired OTP"
            });
        }

        const resetToken = crypto.randomBytes(32).toString("hex");

        const resetTokenHash = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        // Atomically mark the OTP as verified.
        const verifiedRequest = await PasswordReset.findOneAndUpdate(
            {
                _id: resetRequest._id,
                verified: false,
                attempts: resetRequest.attempts,
                expiresAt: { $gt: new Date() }
            },
            {
                $set: {
                    verified: true,
                    resetTokenHash,
                    resetTokenExpiresAt: new Date(
                        Date.now() + 10 * 60 * 1000
                    )
                }
            },
            { new: true }
        );

        if (!verifiedRequest) {
            return res.status(400).json({
                message: "Invalid or expired OTP"
            });
        }

        return res.status(200).json({
            message: "OTP verified successfully",
            resetToken
        });

    } catch (error) {
        console.error("OTP verification error:", error);

        return res.status(500).json({
            message: "Unable to verify OTP"
        });
    }
};


// STEP 3: RESET PASSWORD
export const resetPassword = async (req, res) => {
    try {
        const { resetToken, newPassword, confirmPassword } = req.body;

        if (
            !resetToken ||
            !newPassword ||
            !confirmPassword
        ) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        if (
            typeof resetToken !== "string" ||
            !/^[a-f0-9]{64}$/i.test(resetToken)
        ) {
            return res.status(400).json({
                message: "Invalid or expired reset token"
            });
        }

        if (
            typeof newPassword !== "string" ||
            typeof confirmPassword !== "string"
        ) {
            return res.status(400).json({
                message: "Invalid password"
            });
        }

        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                message: "Passwords do not match"
            });
        }

        if (newPassword.length < 8 || newPassword.length > 128) {
            return res.status(400).json({
                message: "Password must contain 8 to 128 characters"
            });
        }

        // Hash the token received from the frontend.
        const resetTokenHash = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        // Consume the token exactly once.
        const resetRequest = await PasswordReset.findOneAndUpdate(
            {
                resetTokenHash,
                verified: true,
                resetTokenExpiresAt: {
                    $gt: new Date()
                }
            },
            {
                $set: {
                    resetTokenHash: null,
                    resetTokenExpiresAt: null,
                    verified: false
                }
            },
            {
                new: true
            }
        );

        if (!resetRequest) {
            return res.status(400).json({
                message: "Invalid or expired reset token"
            });
        }

        const hashedPassword = await bcrypt.hash(
            newPassword,
            12
        );

        const updatedUser = await User.updateOne(
            { _id: resetRequest.userId },
            {
                $set: {
                    password: hashedPassword
                }
            }
        );

        if (updatedUser.matchedCount === 0) {
            await PasswordReset.deleteOne({
                _id: resetRequest._id
            });

            return res.status(404).json({
                message: "User not found"
            });
        }

        // Remove the consumed reset request.
        await PasswordReset.deleteOne({
            _id: resetRequest._id
        });

        return res.status(200).json({
            message: "Password reset successfully. Please log in again."
        });

    } catch (error) {
        console.error("Password reset error:", error);

        return res.status(500).json({
            message: "Unable to reset password"
        });
    }
};
