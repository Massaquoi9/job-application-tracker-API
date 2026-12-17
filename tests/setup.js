import { afterAll, beforeEach } from "vitest";
import { env } from "../src/config/env.js";
import { prisma } from "../src/db/client.js";

if (!env.DB_NAME.endsWith("_test")) {
  throw new Error(`Refusing to run tests against "${env.DB_NAME}": test database names must end in _test`);
}

beforeEach(async () => {
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});
