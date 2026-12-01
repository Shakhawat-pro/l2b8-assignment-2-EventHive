import { env } from "../../config/env";
import { AppError } from "../../utils/AppError";
import type { JwtUserPayload, UserRow } from "./auth.interface";
import { authRepository } from "./auth.repository";
import bcrypt from "bcrypt";
import jwt, { type SignOptions } from "jsonwebtoken";


const signupIntoDB = async (payload: UserRow) => {
    const { name, email, password, role } = payload;

    const hashedPassword = await bcrypt.hash(password, 12);
    const newUser = await authRepository.create({ name, email, password: hashedPassword, role, });
    if (!newUser) {
        throw new AppError(409, "Email is already registered");
    }
    return newUser;
};

const loginIntoDB = async (inputs: UserRow) => {
    const user = await authRepository.findByEmail(inputs.email);
    const validPassword = user ? await bcrypt.compare(inputs.password, user.password) : false;
    if (!user || !validPassword) {
        throw new AppError(401, "Invalid email or password");
    }

    const payload: JwtUserPayload = { id: user.id, role: user.role };
    const token = jwt.sign(payload, env.JWT_SECRET, {
        expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
    });
    return {
        token,
        user: { id: user.id, name: user.name, email: user.email, role: user.role },
    };
};
export const authService = {
    signupIntoDB,
    loginIntoDB,
};
