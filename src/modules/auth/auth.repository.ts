import { pool } from "../../config/db";
import type { PublicUser, UserRole, UserRow } from "./auth.interface";

const PUBLIC_COLUMNS = "id, name, email, role, created_at, updated_at";

const findByEmail = async (email: string): Promise<UserRow | null> => {
  const { rows } = await pool.query("SELECT * FROM users WHERE email = $1", [
    email,
  ]);
  return rows[0] ?? null;
};

const create = async (data: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}): Promise<PublicUser | null> => {

  const { rows } = await pool.query<PublicUser>(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (email) DO NOTHING
     RETURNING ${PUBLIC_COLUMNS}`,
    [data.name, data.email, data.password, data.role],
  );

  return rows[0] ?? null;
};



export const authRepository = {
  findByEmail,
  create,
};
