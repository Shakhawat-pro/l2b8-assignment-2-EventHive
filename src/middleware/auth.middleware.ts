import type { JwtUserPayload, UserRole } from "../modules/auth/auth.interface";
import type { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/AppError";
import jwt from "jsonwebtoken";
import { env } from "../config/env";


const extractToken = (header: string | undefined): string | null => {
    if (!header) return null;
    const value = header.trim();
    if (!value) return null;
    const parts = value.split(/\s+/);
    if (parts.length === 2 && parts[0]!.toLowerCase() === "bearer") return parts[1]!;
    if (parts.length === 1 && parts[0]!.toLowerCase() !== "bearer") return parts[0]!;
    return null;
};

export const auth = (...roles: UserRole[]) => {
    return async (req: Request, _res: Response, next: NextFunction) => {
        const token = extractToken(req.headers.authorization);
        if (!token) {
            return next(new AppError(401, "Unauthorized: token missing or malformed"));
        }

        let decoded: JwtUserPayload;
        try {
            const payload = jwt.verify(token, env.JWT_SECRET!);
            if (typeof payload !== "object" || !payload || !("id" in payload) || !("role" in payload)) {
                return next(new AppError(401, "Unauthorized: invalid token payload"));
            }
            decoded = { id: payload.id, role: payload.role };

        } catch (error) {
            return next(new AppError(401, "Unauthorized: invalid token"));
        }
        req.user = decoded;

        if (roles.length && !roles.includes(decoded.role)) {
            return next(new AppError(403, "Forbidden: insufficient permissions"));
        }

        next();

    };
}