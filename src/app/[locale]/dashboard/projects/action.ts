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

type ProjectPayload = z.infer<typeof projectSchema>;

type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string };

function requireAuth() {
  return getCurrentSession().then(({ user, session }) => {
    if (!session || !user) {
      throw new Error("Unauthorized");
    }
    return user;
  });
}

export async function createProject(
  rawPayload: unknown
): Promise<ActionResult> {
  const user = await requireAuth();

  const parsed = projectSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues.map((i) => i.message).join(", "),
    };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const subscriptionPlan = await getUserSubscriptionPlan(user.id);
      if (!subscriptionPlan.isPro) {
        const count = await tx.project.count({
          where: { userId: user.id },
        });
        if (count >= MAX_FREE_PROJECTS) {
          throw new Error("__FREE_PLAN_LIMIT__");
        }
      }

      await tx.project.create({
        data: {
          ...parsed.data,
          user: {
            connect: { id: user.id },
          },
        },
      });
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "__FREE_PLAN_LIMIT__"
    ) {
      return {
        success: false,
        error:
          "Free plan limit reached. Please upgrade to create more projects.",
      };
    }
    return {
      success: false,
      error: "Failed to create project. Please try again.",
    };
  }

  revalidatePath(`/dashboard/projects`);
  return { success: true, data: undefined };
}

export async function checkIfFreePlanLimitReached() {
  const user = await requireAuth();

  const subscriptionPlan = await getUserSubscriptionPlan(user.id);
  if (subscriptionPlan.isPro) return false;

  const count = await prisma.project.count({
    where: { userId: user.id },
  });

  return count >= MAX_FREE_PROJECTS;
}

export async function getProjects(): Promise<Project[]> {
  const user = await requireAuth();

  const projects = await prisma.project.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });
  return projects;
}

export async function getProjectById(
  id: string
): Promise<Project | null> {
  const user = await requireAuth();

  return prisma.project.findFirst({
    where: { id, userId: user.id },
  });
}

export async function updateProjectById(
  id: string,
  rawPayload: unknown
): Promise<ActionResult> {
  const user = await requireAuth();

  const parsed = projectSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues.map((i) => i.message).join(", "),
    };
  }

  try {
    const result = await prisma.project.updateMany({
      where: { id, userId: user.id },
      data: parsed.data,
    });
    if (result.count === 0) {
      return { success: false, error: "Project not found." };
    }
  } catch {
    return {
      success: false,
      error: "Failed to update project. Please try again.",
    };
  }

  revalidatePath(`/dashboard/projects`);
  return { success: true, data: undefined };
}

export async function deleteProjectById(id: string) {
  const user = await requireAuth();

  await prisma.project.deleteMany({
    where: { id, userId: user.id },
  });
  revalidatePath(`/dashboard/projects`);
  redirect("/dashboard/projects");
}
