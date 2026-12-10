import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { prisma } from "../db/client.js";
import { env } from "../config/env.js";
import { AppError } from "../lib/AppError.js";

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
      token: signToken(user.id),
    };
  } catch (error) {
    if (error.code === "P2002") throw new AppError("Email already registered", 409);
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
    token: signToken(user.id),
  };
}