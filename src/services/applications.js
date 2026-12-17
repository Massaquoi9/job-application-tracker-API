import { prisma } from "../db/client.js";
import { AppError } from "../lib/AppError.js";

export async function listApplications(userId, { status, q, page, limit }) {
  const where = {
    user_id: userId,
    deleted_at: null,
    ...(status && { status }),
    ...(q && {
      OR: [{ company: { contains: q } }, { job_title: { contains: q } }],
    }),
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
  const existing = await getApplication(userId, id);

  const min = data.salary_min !== undefined ? data.salary_min : existing.salary_min;
  const max = data.salary_max !== undefined ? data.salary_max : existing.salary_max;
  if (min != null && max != null && Number(min) > Number(max)) {
    throw new AppError("salary_min cannot exceed salary_max", 400);
  }

  const { count } = await prisma.jobApplication.updateMany({
    where: { id, user_id: userId, deleted_at: null },
    data,
  });
  if (count === 0) throw new AppError("Application not found", 404);

  return getApplication(userId, id);
}

export async function deleteApplication(userId, id) {
  const { count } = await prisma.jobApplication.updateMany({
    where: { id, user_id: userId, deleted_at: null },
    data: { deleted_at: new Date() },
  });
  if (count === 0) throw new AppError("Application not found", 404);
}