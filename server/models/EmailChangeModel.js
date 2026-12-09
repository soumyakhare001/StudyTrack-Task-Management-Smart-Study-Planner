
import mongoose from "mongoose";

const emailChangeSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true
        },

        newEmail: {
            type: String,
            trim: true,
            lowercase: true
        },

        otpHash: {
            type: String
        },

        stage: {
            type: String,
            enum: ["old_email", "old_verified", "new_email"],
            required: true
        },

        expiresAt: {
            type: Date
        },

        oldEmailVerifiedAt: {
            type: Date
        },

        lastOtpSentAt: {
            type: Date
        },

        attempts: {
            type: Number,
            default: 0
        }
    },
    { timestamps: true }
);

const EmailChange = mongoose.model(
    "EmailChange",
    emailChangeSchema
);

export default EmailChange;
