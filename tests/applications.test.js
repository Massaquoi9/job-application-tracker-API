import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { prisma } from "../src/db/client.js";
import { signUp, auth, create } from "./helpers.js";

describe("access control", () => {
  it("requires a token", async () => {
    const res = await request(app).get("/api/applications");
    expect(res.status).toBe(401);
  });

  it("hides one user's application from another user", async () => {
    const alice = await signUp("alice@example.com");
    const bob = await signUp("bob@example.com");

    const created = await request(app)
      .post("/api/applications")
      .set(auth(alice))
      .send({ company: "Acme", job_title: "Developer" });
    expect(created.status).toBe(201);
    expect(created.body.id).toBeTypeOf("number");
    expect(created.body.user_id).toBeTypeOf("number");

    const id = created.body.id;

    const asAlice = await request(app).get(`/api/applications/${id}`).set(auth(alice));
    const asBob = await request(app).get(`/api/applications/${id}`).set(auth(bob));

    expect(asAlice.status).toBe(200);
    expect(asBob.status).toBe(404);
  });

  it("stops another user from changing or deleting it", async () => {
    const alice = await signUp("alice@example.com");
    const bob = await signUp("bob@example.com");
    const created = await create(alice, { company: "Acme", job_title: "Dev" });

    const patch = await request(app)
      .patch(`/api/applications/${created.id}`)
      .set(auth(bob))
      .send({ status: "offer" });
    const del = await request(app)
      .delete(`/api/applications/${created.id}`)
      .set(auth(bob));
    expect(patch.status).toBe(404);
    expect(del.status).toBe(404);

    const still = await request(app)
      .get(`/api/applications/${created.id}`)
      .set(auth(alice));
    expect(still.status).toBe(200);
    expect(still.body.status).toBe("applied");
  });
});

describe("create", () => {
  it("sets defaults and ignores a client-supplied user_id", async () => {
    const token = await signUp("alice@example.com");

    const res = await request(app)
      .post("/api/applications")
      .set(auth(token))
      .send({ company: "Acme", job_title: "Dev", user_id: 999 });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe("applied");
    expect(res.body.salary_currency).toBe("USD");
    expect(res.body.user_id).not.toBe(999);
  });

  it.each([
    ["a missing job_title", { company: "Acme" }],
    ["an invalid status", { company: "A", job_title: "B", status: "banana" }],
    ["a badly formatted date", { company: "A", job_title: "B", date_applied: "12/15/2026" }],
    ["salary_min above salary_max", { company: "A", job_title: "B", salary_min: 90000, salary_max: 70000 }],
  ])("rejects %s", async (_name, body) => {
    const token = await signUp("alice@example.com");

    const res = await request(app)
      .post("/api/applications")
      .set(auth(token))
      .send(body);

    expect(res.status).toBe(400);
  });
});

describe("list, filter, search and pagination", () => {
  it("filters by status and paginates", async () => {
    const token = await signUp("alice@example.com");
    await create(token, { company: "A", job_title: "Dev", status: "applied" });
    await create(token, { company: "B", job_title: "Dev", status: "applied" });
    await create(token, { company: "C", job_title: "Dev", status: "interview" });

    const page = await request(app)
      .get("/api/applications?limit=2&page=2")
      .set(auth(token));
    expect(page.body.items).toHaveLength(1);
    expect(page.body.total).toBe(3);

    const filtered = await request(app)
      .get("/api/applications?status=interview")
      .set(auth(token));
    expect(filtered.body.items).toHaveLength(1);
    expect(filtered.body.items[0].company).toBe("C");
  });

  it("searches company and job title, only within your own data", async () => {
    const alice = await signUp("alice@example.com");
    const bob = await signUp("bob@example.com");
    await create(alice, { company: "Google", job_title: "Backend Developer" });
    await create(alice, { company: "Acme", job_title: "Goose Wrangler" });
    await create(alice, { company: "Initech", job_title: "Analyst" });
    await create(bob, { company: "Google Cloud", job_title: "Engineer" });

    const res = await request(app).get("/api/applications?q=Goo").set(auth(alice));

    expect(res.body.total).toBe(2);
    expect(res.body.items.map((i) => i.company).sort()).toEqual(["Acme", "Google"]);
  });

  it("leaves deleted applications out of the list", async () => {
    const token = await signUp("alice@example.com");
    const keep = await create(token, { company: "Keep", job_title: "Dev" });
    const drop = await create(token, { company: "Drop", job_title: "Dev" });
    await request(app).delete(`/api/applications/${drop.id}`).set(auth(token));

    const res = await request(app).get("/api/applications").set(auth(token));

    expect(res.body.total).toBe(1);
    expect(res.body.items[0].id).toBe(keep.id);
  });
});

describe("update", () => {
  it("updates only the fields that were sent", async () => {
    const token = await signUp("alice@example.com");
    const created = await create(token, { company: "Acme", job_title: "Dev" });

    const res = await request(app)
      .patch(`/api/applications/${created.id}`)
      .set(auth(token))
      .send({ status: "interview" });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("interview");
    expect(res.body.company).toBe("Acme");

    const empty = await request(app)
      .patch(`/api/applications/${created.id}`)
      .set(auth(token))
      .send({});
    expect(empty.status).toBe(400);
  });

  it("rejects a partial update that breaks the salary range", async () => {
    const token = await signUp("alice@example.com");
    const created = await create(token, {
      company: "Acme",
      job_title: "Dev",
      salary_min: 50000,
      salary_max: 80000,
    });
    const patch = (body) =>
      request(app)
        .patch(`/api/applications/${created.id}`)
        .set(auth(token))
        .send(body);

    expect((await patch({ salary_min: 90000 })).status).toBe(400);
    expect((await patch({ salary_max: 40000 })).status).toBe(400);
    expect((await patch({ salary_min: 60000 })).status).toBe(200);
  });

  it("will not update an application after it was deleted", async () => {
    const token = await signUp("alice@example.com");
    const created = await create(token, { company: "Acme", job_title: "Dev" });
    await request(app).delete(`/api/applications/${created.id}`).set(auth(token));

    const res = await request(app)
      .patch(`/api/applications/${created.id}`)
      .set(auth(token))
      .send({ status: "offer" });

    expect(res.status).toBe(404);
  });
});

describe("delete", () => {
  it("soft-deletes: gone from the API, still in the database", async () => {
    const token = await signUp("alice@example.com");
    const created = await create(token, { company: "Acme", job_title: "Dev" });

    const del = await request(app)
      .delete(`/api/applications/${created.id}`)
      .set(auth(token));
    expect(del.status).toBe(204);

    const gone = await request(app)
      .get(`/api/applications/${created.id}`)
      .set(auth(token));
    expect(gone.status).toBe(404);

    const row = await prisma.jobApplication.findUnique({ where: { id: created.id } });
    expect(row.deleted_at).not.toBeNull();
  });
});