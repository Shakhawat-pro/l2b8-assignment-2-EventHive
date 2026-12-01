import type { Request, Response } from "express";
import { authService } from "./auth.service";

const signup = async (req: Request, res: Response) => {
    try {
        const result = await authService.signupIntoDB(req.body);

        res.status(201).json({
            success: true,
            message: "User registered successfully",
            data: result,
        });
    } catch (error) {
        console.log(error)
        res.status(400).json({
            success: false,
            message: (error as Error).message,
            data: null,
        });
    }
};

const login = async (req: Request, res: Response) => {
    try {
        const result = await authService.loginIntoDB(req.body);
        res.status(200).json({
            success: true,
            message: "Login successful",
            data: result,
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: (error as Error).message,
            data: null,
        });
    }
};

export const authController = {
    signup,
    login,
};
