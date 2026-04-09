import jwt from "jsonwebtoken";
import { env } from "../config/env";

type AuthPayload = {
  sub: string;
  role: string;
};

export function signAuthToken(payload: AuthPayload): string {
  const expiresIn = env.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"];

  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn,
  });
}

export function verifyAuthToken(token: string): AuthPayload {
  return jwt.verify(token, env.JWT_SECRET) as AuthPayload;
}
