import * as authService from "../services/auth.js";
import { env } from "../config/env.js";

const REFRESH_COOKIE = "refresh_token";

const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/api/auth",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};
const { maxAge, ...clearOptions } = cookieOptions;

export async function register(req, res) {
  const { user, accessToken, refreshToken } = await authService.register(req.validated.body);
  res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions);
  res.status(201).json({ user, accessToken });
};

export async function login(req, res) {
  const { user, accessToken, refreshToken } = await authService.login(req.validated.body);
  res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions);
  res.json({ user, accessToken });
};

export async function refresh(req, res) {
  try {
    const { accessToken, refreshToken } = await authService.refreshSession(req.cookies[REFRESH_COOKIE]);
    res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions);
    res.json({ accessToken });
  } catch (error) {
    res.clearCookie(REFRESH_COOKIE, clearOptions);
    throw error;
  }
};

export async function logout(req, res) {
  await authService.logout(req.cookies[REFRESH_COOKIE]);
  res.clearCookie(REFRESH_COOKIE, clearOptions);
  res.status(204).end();
};

export async function forgotPassword(req, res) {
  await authService.requestPasswordReset(req.validated.body);
  res.json({ message: "If an account exists for that email, a reset link has been sent." });
};

export async function resetPassword(req, res) {
  await authService.resetPassword(req.validated.body);
  res.json({ message: "Password updated. You can now log in." });
};

export async function logoutAll(req, res) {
  await authService.logoutAll(req.user.id);
  res.clearCookie(REFRESH_COOKIE, clearOptions);
  res.status(204).end();
}