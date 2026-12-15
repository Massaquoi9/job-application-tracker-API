import crypto from "node:crypto";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { prisma } from "../db/client.js";
import { env } from "../config/env.js";
import { AppError } from "../lib/AppError.js";
import { sendPasswordResetEmail } from "../lib/mailer.js";

const SALT_ROUNDS = 12;
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", SALT_ROUNDS);

function signToken(userId) {
  return jwt.sign({}, env.JWT_SECRET, {
    subject: String(userId),
    expiresIn: env.JWT_EXPIRES_IN,
    algorithm: "HS256",
  });
};

function serializeUser(user) {
  return {
    id: user.id.toString(),
    email: user.email,
    created_at: user.created_at,
  };
};

export async function register({ email, password }) {
  const password_hash = await bcrypt.hash(password, SALT_ROUNDS);

  try {
    const user = await prisma.user.create({
      data: { email, password_hash },
      select: { id: true, email: true, created_at: true },
    });
    return {
      user: serializeUser(user),
      accessToken: signToken(user.id),
      refreshToken: await issueRefreshToken(user.id),
    };
  } catch (error) {
    if (error.code === "P2002") throw new AppError("Email already registered", 409, undefined, "EMAIL_TAKEN");
    throw error;
  }
}

export async function login({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email } });

  const passwordMatches = await bcrypt.compare(
    password,
    user?.password_hash ?? DUMMY_HASH
  );

  if (!user || !passwordMatches) {
    throw new AppError("Invalid email or password", 401);
  }

  return {
    user: serializeUser(user),
    accessToken: signToken(user.id),
    refreshToken: await issueRefreshToken(user.id),
  };
};

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

export async function requestPasswordReset({ email }) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return; // same outcome as success: the caller can't tell

  const token = crypto.randomBytes(32).toString("hex");

  await prisma.$transaction([
    prisma.passwordResetToken.deleteMany({
      where: { user_id: user.id, used_at: null },
    }),
    prisma.passwordResetToken.create({
      data: {
        user_id: user.id,
        token_hash: hashToken(token),
        expires_at: new Date(Date.now() + RESET_TOKEN_TTL_MS),
      },
    }),
  ]);

  const link = `${env.APP_URL}/reset-password?token=${token}`;
  sendPasswordResetEmail(user.email, link).catch(console.error);
}

export async function resetPassword({ token, password }) {
  const record = await prisma.passwordResetToken.findUnique({
    where: { token_hash: hashToken(token) },
  });

  if (!record || record.used_at || record.expires_at < new Date()) {
    throw new AppError("Invalid or expired reset link", 400);
  }

  const password_hash = await bcrypt.hash(password, SALT_ROUNDS);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.user_id },
      data: { password_hash, tokens_valid_after: new Date() },
    }),
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { used_at: new Date() },
    }),

    prisma.refreshToken.updateMany({
      where: { user_id: record.user_id, revoked_at: null },
      data: { revoked_at: new Date() },
    }),
  ]);
};

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

async function issueRefreshToken(userId, familyId = crypto.randomUUID()) {
  const token = crypto.randomBytes(32).toString("hex");
  await prisma.refreshToken.create({
    data: {
      user_id: userId,
      family_id: familyId,
      token_hash: hashToken(token),
      expires_at: new Date(Date.now() + REFRESH_TTL_MS),
    },
  });
  return token;
};

export async function refreshSession(oldToken) {
  if (!oldToken) throw new AppError("Authentication required", 401);

  const record = await prisma.refreshToken.findUnique({
    where: { token_hash: hashToken(oldToken) },
  });
  if (!record) throw new AppError("Session expired", 401);

  if (record.revoked_at) {
    // A used token came back: possible theft. Kill the whole family.
    await prisma.refreshToken.updateMany({
      where: { family_id: record.family_id, revoked_at: null },
      data: { revoked_at: new Date() },
    });
    throw new AppError("Session expired", 401);
  }

  if (record.expires_at < new Date()) throw new AppError("Session expired", 401);

  const { count } = await prisma.refreshToken.updateMany({
    where: { id: record.id, revoked_at: null },
    data: { revoked_at: new Date() },
  });
  if (count === 0) throw new AppError("Session expired", 401);

  return {
    accessToken: signToken(record.user_id),
    refreshToken: await issueRefreshToken(record.user_id, record.family_id),
  };
};

export async function logout(token) {
  if (!token) return;
  const record = await prisma.refreshToken.findUnique({
    where: { token_hash: hashToken(token) },
  });
  if (!record) return;
  await prisma.refreshToken.updateMany({
    where: { family_id: record.family_id, revoked_at: null },
    data: { revoked_at: new Date() },
  });
}

export async function logoutAll(userId) {
  const now = new Date();
  await prisma.$transaction([
    prisma.refreshToken.updateMany({
      where: { user_id: userId, revoked_at: null },
      data: { revoked_at: now },
    }),
    prisma.user.update({
      where: { id: userId },
      data: { tokens_valid_after: now },
    }),
  ]);
}