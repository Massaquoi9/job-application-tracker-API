import { prisma } from "../db/client.js";
import { AppError } from "../lib/AppError.js";

export async function listApplications(userId, { status, page, limit }) {
  const where = {
    user_id: userId,
    deleted_at: null,
    ...(status && { status }),
  };

  const [items, total] = await prisma.$transaction([
    prisma.jobApplication.findMany({
      where,
      orderBy: { created_at: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.jobApplication.count({ where }),
  ]);

  return { items, page, limit, total };
}

export async function getApplication(userId, id) {
  const application = await prisma.jobApplication.findFirst({
    where: { id, user_id: userId, deleted_at: null },
  });
  if (!application) throw new AppError("Application not found", 404);
  return application;
}

export function createApplication(userId, data) {
  return prisma.jobApplication.create({
    data: { ...data, user_id: userId },
  });
}

export async function updateApplication(userId, id, data) {
  await getApplication(userId, id);
  return prisma.jobApplication.update({ where: { id }, data });
}

export async function deleteApplication(userId, id) {
  await getApplication(userId, id);
  await prisma.jobApplication.update({
    where: { id },
    data: { deleted_at: new Date() },
  });
}