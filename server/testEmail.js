
import dotenv from "dotenv";
dotenv.config();

import transporter from "./Config/email.js";

try {
    await transporter.verify();
    console.log("Email server is ready!");
} catch (error) {
    console.log("Email configuration failed:", error.message);
}
import "dotenv/config";
import { sendEmail } from "./services/EmailService.js";

try {
    await sendEmail({
        to: process.env.EMAIL,
        subject: "StudyTrack Email Test",
        html: `
            <h2>Hello from StudyTrack!</h2>
            <p>Your email service is working successfully.</p>
        `
    });

    console.log("Test email sent successfully!");
} catch (error) {
    console.log("Test failed:", error.message);
}