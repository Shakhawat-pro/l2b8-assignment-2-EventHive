export type UserRole = "attendee" | "organizer";

export interface JwtUserPayload {
  id: number;
  role: UserRole;
}

export interface UserRow {
  id: number;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

export type PublicUser = Omit<UserRow, "password">;
