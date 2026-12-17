import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { signUp, auth, create, password } from "./helpers.js";

describe("route parameters", () => {
  const calls = [
    (id) => request(app).get(`/api/applications/${id}`),
    (id) => request(app).patch(`/api/applications/${id}`).send({ status: "offer" }),
    (id) => request(app).delete(`/api/applications/${id}`),
  ];

  it.each(["abc", "0", "-1", "1.5"])("rejects id %s on every route", async (id) => {
    const token = await signUp("alice@example.com");
    for (const call of calls) {
      const res = await call(id).set(auth(token));
      expect(res.status).toBe(400);
    }
  });
});

describe("query strings", () => {
  it.each(["limit=0", "limit=101", "page=0", "page=abc", "status=banana", "q="])(
    "rejects ?%s",
    async (qs) => {
      const token = await signUp("alice@example.com");
      const res = await request(app).get(`/api/applications?${qs}`).set(auth(token));
      expect(res.status).toBe(400);
    }
  );
});

describe("update bodies", () => {
  it.each([
    ["an invalid status", { status: "banana" }],
    ["a blank company", { company: "   " }],
    ["a too-long company", { company: "x".repeat(101) }],
    ["an invalid url", { job_url: "not a url" }],
    ["only unknown fields", { hack: true }],
  ])("rejects %s", async (_name, body) => {
    const token = await signUp("alice@example.com");
    const created = await create(token, { company: "Acme", job_title: "Dev" });

    const res = await request(app)
      .patch(`/api/applications/${created.id}`)
      .set(auth(token))
      .send(body);

    expect(res.status).toBe(400);
  });

  it("lets you clear an optional field with null", async () => {
    const token = await signUp("alice@example.com");
    const created = await create(token, {
      company: "Acme",
      job_title: "Dev",
      location: "Austin",
    });

    const res = await request(app)
      .patch(`/api/applications/${created.id}`)
      .set(auth(token))
      .send({ location: null });

    expect(res.status).toBe(200);
    expect(res.body.location).toBeNull();
  });
});

describe("auth bodies", () => {
  it.each([
    ["an invalid email", { email: "nope", password }],
    ["a missing password", { email: "a@example.com" }],
    ["an over-long password", { email: "a@example.com", password: "Aa1!" + "x".repeat(100) }],
  ])("rejects registration with %s", async (_name, body) => {
    const res = await request(app).post("/api/auth/register").send(body);
    expect(res.status).toBe(400);
  });

  it("rejects login with a missing password", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "a@example.com" });
    expect(res.status).toBe(400);
  });

  it("treats email case and surrounding spaces as the same account", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ email: " Alice@Example.com ", password });

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "alice@example.com", password });

    expect(res.status).toBe(200);
  });
});