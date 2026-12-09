
import { User } from "../../models/Usermodel.js";
import { genToken } from "../../Config/token.js";
import bcrypt from "bcrypt";

export const AdminLogin = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        const user = await User.findOne({ email });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const match = await bcrypt.compare(password, user.password);

        if (!match) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        if (user.role !== "admin") {
            return res.status(403).json({
                message: "Admin access only"
            });
        }

        const token = genToken(user._id);

        res.cookie("token", token, {
            httpOnly: true,
            secure: true,
            sameSite: "none",
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        return res.status(200).json({
            message: "Admin login successful",
            admin: {
                id: user._id,
                Username: user.Username,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.log(error.name, error.message);

        return res.status(500).json({
            message: "Admin login failed"
        });
    }
};
