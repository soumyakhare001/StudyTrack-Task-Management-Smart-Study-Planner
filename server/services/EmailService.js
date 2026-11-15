import transporter from "../Config/email.js";

export const sendEmail = async ({ to, subject, html }) => {
    try {
        const info = await transporter.sendMail({
            from: process.env.EMAIL,
            to,
            subject,
            html
        });

        return {
            success: true,
            messageId: info.messageId
        };

    } catch (error) {
        console.error("Email sending failed:", error.message);
        throw error;
    }
};