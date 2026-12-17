import { describe, it, expect, vi } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { sendPasswordResetEmail } from "../src/lib/mailer.js";
import { password, cookieOf } from "./helpers.js";

vi.mock("../src/lib/mailer.js", () => ({
  sendPasswordResetEmail: vi.fn().mockResolvedValue(undefined),
}));

const credentials = { email: "test@example.com", password };

const register = () => request(app).post("/api/auth/register").send(credentials);

describe("registration", () => {
  it("creates a user, returns an access token and sets an httpOnly cookie", async () => {
    const res = await register();

    expect(res.status).toBe(201);
    expect(res.body.accessToken).toBeTypeOf("string");
    expect(res.body.user.email).toBe(credentials.email);
    expect(res.body.user.id).toBeTypeOf("number");
    expect(res.body.user.password_hash).toBeUndefined();
    expect(res.headers["set-cookie"].join()).toMatch(/HttpOnly/i);
  });

  it("rejects a duplicate email with 409 and a code", async () => {
    await register();
    const res = await register();

    expect(res.status).toBe(409);
    expect(res.body.code).toBe("EMAIL_TAKEN");
  });

  it("rejects a weak password", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "weak@example.com", password: "weak" });

    expect(res.status).toBe(400);
    expect(res.body.details[0].field).toBe("body.password");
  });
});

describe("login", () => {
  it("logs in with correct credentials", async () => {
    await register();
    const res = await request(app).post("/api/auth/login").send(credentials);

    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeTypeOf("string");
  });

  it("gives the same error for a wrong password and an unknown email", async () => {
    await register();

    const wrongPassword = await request(app)
      .post("/api/auth/login")
      .send({ email: credentials.email, password: "Wr0ng!Password" });
    const unknownEmail = await request(app)
      .post("/api/auth/login")
      .send({ email: "nobody@example.com", password });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.message).toBe(unknownEmail.body.message);
  });
});

describe("refresh tokens", () => {
  it("rotates the refresh token on every use", async () => {
    const reg = await register();
    const first = cookieOf(reg);

    const res = await request(app).post("/api/auth/refresh").set("Cookie", first);

    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeTypeOf("string");
    expect(cookieOf(res)).not.toBe(first);
  });

  it("rejects a refresh request with no cookie", async () => {
    const res = await request(app).post("/api/auth/refresh");
    expect(res.status).toBe(401);
  });

  it("revokes the whole session when an old token is replayed", async () => {
    const reg = await register();
    const first = cookieOf(reg);

    const rotated = await request(app).post("/api/auth/refresh").set("Cookie", first);
    const second = cookieOf(rotated);

    const replay = await request(app).post("/api/auth/refresh").set("Cookie", first);
    expect(replay.status).toBe(401);

    const afterReplay = await request(app).post("/api/auth/refresh").set("Cookie", second);
    expect(afterReplay.status).toBe(401);
  });
});

describe("logout", () => {
  it("ends the session so its refresh token stops working", async () => {
    const reg = await register();
    const cookie = cookieOf(reg);

    const out = await request(app).post("/api/auth/logout").set("Cookie", cookie);
    expect(out.status).toBe(204);

    const refresh = await request(app).post("/api/auth/refresh").set("Cookie", cookie);
    expect(refresh.status).toBe(401);
  });
});

describe("logout all devices", () => {
  it("kills refresh tokens and already-issued access tokens", async () => {
    const reg = await register();
    const { accessToken } = reg.body;

    // JWT timestamps have 1-second resolution, so let the clock tick over
    await new Promise((resolve) => setTimeout(resolve, 1100));

    const out = await request(app)
      .post("/api/auth/logout-all")
      .set("Authorization", `Bearer ${accessToken}`);
    expect(out.status).toBe(204);

    const protectedRoute = await request(app)
      .get("/api/applications")
      .set("Authorization", `Bearer ${accessToken}`);
    expect(protectedRoute.status).toBe(401);

    const refresh = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", cookieOf(reg));
    expect(refresh.status).toBe(401);
  });
});

describe("password reset", () => {
  it("answers the same whether or not the email exists", async () => {
    await register();

    const known = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: credentials.email });
    const unknown = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: "nobody@example.com" });

    expect(known.status).toBe(200);
    expect(unknown.status).toBe(200);
    expect(known.body).toEqual(unknown.body);
  });

  it("resets once, ends old sessions and rejects reuse of the link", async () => {
    const reg = await register();

    await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: credentials.email });
    const [, link] = sendPasswordResetEmail.mock.calls[0];
    const token = new URL(link).searchParams.get("token");

    const newPassword = "N3w!Passw0rdHere";
    const reset = await request(app)
      .post("/api/auth/reset-password")
      .send({ token, password: newPassword });
    expect(reset.status).toBe(200);

    const reuse = await request(app)
      .post("/api/auth/reset-password")
      .send({ token, password: "An0ther!Passw0rd" });
    expect(reuse.status).toBe(400);

    const oldLogin = await request(app).post("/api/auth/login").send(credentials);
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: credentials.email, password: newPassword });
    expect(newLogin.status).toBe(200);

    const oldSession = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", cookieOf(reg));
    expect(oldSession.status).toBe(401);
  });

  it("does not use up the link when the new password is too weak", async () => {
    await register();
    await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: credentials.email });
    const [, link] = sendPasswordResetEmail.mock.calls[0];
    const token = new URL(link).searchParams.get("token");

    const weak = await request(app)
      .post("/api/auth/reset-password")
      .send({ token, password: "weak" });
    expect(weak.status).toBe(400);

    const strong = await request(app)
      .post("/api/auth/reset-password")
      .send({ token, password: "N3w!Passw0rdHere" });
    expect(strong.status).toBe(200);
  });
});