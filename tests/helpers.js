import request from "supertest";
import app from "../src/app.js";

export const password = "Str0ng!Passw0rd";

export async function signUp(email) {
  const res = await request(app)
    .post("/api/auth/register")
    .send({ email, password });
  return res.body.accessToken;
}

export const auth = (token) => ({ Authorization: `Bearer ${token}` });

export async function create(token, body) {
  const res = await request(app)
    .post("/api/applications")
    .set(auth(token))
    .send(body);
  return res.body;
}

export const cookieOf = (res) =>
  res.headers["set-cookie"]
    .find((c) => c.startsWith("refresh_token="))
    .split(";")[0];