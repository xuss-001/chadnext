"use server";

import { type Project } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentSession } from "~/lib/server/auth/session";
import { prisma } from "~/lib/server/db";
import { getUserSubscriptionPlan } from "~/lib/server/payment";

const MAX_FREE_PROJECTS = 3;

const projectSchema = z.object({
  name: z
    .string()
    .min(1, "Project name is required.")
    .max(100, "Project name must be at most 100 characters."),
  domain: z
    .string()
    .min(1, "Project domain is required.")
    .max(253, "Domain must be at most 253 characters.")
    .regex(
      /^[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?)*$/,
      "Invalid domain format."
    ),
});

type Payload = z.infer<typeof projectSchema>;

export async function createProject(rawPayload: unknown) {
  const { user, session } = await getCurrentSession();

  if (!session || !user) {
    throw new Error("Unauthorized");
  }

  const parsed = projectSchema.safeParse(rawPayload);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((i) => i.message).join(", "));
  }

  const subscriptionPlan = await getUserSubscriptionPlan(user.id);
  if (!subscriptionPlan.isPro) {
    const count = await prisma.project.count({
      where: { userId: user.id },
    });
    if (count >= MAX_FREE_PROJECTS) {
      throw new Error(
        "Free plan limit reached. Please upgrade to create more projects."
      );
    }
  }

  await prisma.project.create({
    data: {
      ...parsed.data,
      user: {
        connect: {
          id: user.id,
        },
      },
    },
  });

  revalidatePath(`/dashboard/projects`);
}

export async function checkIfFreePlanLimitReached() {
  const { user, session } = await getCurrentSession();

  if (!session || !user) {
    throw new Error("Unauthorized");
  }

  const subscriptionPlan = await getUserSubscriptionPlan(user.id);

  if (subscriptionPlan.isPro) return false;

  const count = await prisma.project.count({
    where: {
      userId: user.id,
    },
  });

  return count >= MAX_FREE_PROJECTS;
}

export async function getProjects() {
  const { user, session } = await getCurrentSession();

  if (!session || !user) {
    throw new Error("Unauthorized");
  }

  const projects = await prisma.project.findMany({
    where: {
      userId: user.id,
    },
    orderBy: {
      createdAt: "desc",
    },
  });
  return projects as Project[];
}

export async function getProjectById(id: string) {
  const { user, session } = await getCurrentSession();

  if (!session || !user) {
    throw new Error("Unauthorized");
  }

  const project = await prisma.project.findFirst({
    where: {
      id,
      userId: user.id,
    },
  });
  return project as Project;
}

export async function updateProjectById(id: string, rawPayload: unknown) {
  const { user, session } = await getCurrentSession();

  if (!session || !user) {
    throw new Error("Unauthorized");
  }

  const parsed = projectSchema.safeParse(rawPayload);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((i) => i.message).join(", "));
  }

  await prisma.project.update({
    where: {
      id,
      userId: user.id,
    },
    data: parsed.data,
  });
  revalidatePath(`/dashboard/projects`);
}

export async function deleteProjectById(id: string) {
  const { user, session } = await getCurrentSession();

  if (!session || !user) {
    throw new Error("Unauthorized");
  }

  await prisma.project.delete({
    where: {
      id,
      userId: user.id,
    },
  });
  revalidatePath(`/dashboard/projects`);
  redirect("/dashboard/projects");
}
