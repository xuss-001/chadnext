"use server";

import { type Project } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentSession } from "~/lib/server/auth/session";
import { prisma } from "~/lib/server/db";
import { getUserSubscriptionPlan } from "~/lib/server/payment";

const MAX_FREE_PROJECTS = 3;

export enum ActionErrorCode {
  VALIDATION_ERROR = "VALIDATION_ERROR",
  FREE_PLAN_LIMIT_REACHED = "FREE_PLAN_LIMIT_REACHED",
  PROJECT_NOT_FOUND = "PROJECT_NOT_FOUND",
  UNAUTHORIZED = "UNAUTHORIZED",
  INTERNAL_ERROR = "INTERNAL_ERROR",
}

type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string; code: ActionErrorCode };

function error(
  code: ActionErrorCode,
  message: string
): ActionResult<never> {
  return { success: false, error: message, code };
}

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

async function requireAuth() {
  const { user, session } = await getCurrentSession();
  if (!session || !user) {
    throw new Error("Unauthorized");
  }
  return user;
}

type TxCreateResult =
  | { ok: true }
  | { ok: false; reason: "FREE_PLAN_LIMIT" };

export async function createProject(
  rawPayload: unknown
): Promise<ActionResult> {
  const user = await requireAuth();

  const parsed = projectSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return error(
      ActionErrorCode.VALIDATION_ERROR,
      parsed.error.issues.map((i) => i.message).join(", ")
    );
  }

  let txResult: TxCreateResult;
  try {
    txResult = await prisma.$transaction(async (tx) => {
      const subscriptionPlan = await getUserSubscriptionPlan(user.id);
      if (!subscriptionPlan.isPro) {
        const count = await tx.project.count({
          where: { userId: user.id },
        });
        if (count >= MAX_FREE_PROJECTS) {
          return { ok: false, reason: "FREE_PLAN_LIMIT" } as const;
        }
      }

      await tx.project.create({
        data: {
          ...parsed.data,
          user: { connect: { id: user.id } },
        },
      });

      return { ok: true } as const;
    });
  } catch {
    return error(
      ActionErrorCode.INTERNAL_ERROR,
      "Failed to create project. Please try again."
    );
  }

  if (!txResult.ok) {
    return error(
      ActionErrorCode.FREE_PLAN_LIMIT_REACHED,
      "Free plan limit reached. Please upgrade to create more projects."
    );
  }

  revalidatePath(`/dashboard/projects`);
  return { success: true, data: undefined };
}

export async function checkIfFreePlanLimitReached(): Promise<boolean> {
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

  return prisma.project.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });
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
    return error(
      ActionErrorCode.VALIDATION_ERROR,
      parsed.error.issues.map((i) => i.message).join(", ")
    );
  }

  let result: { count: number };
  try {
    result = await prisma.project.updateMany({
      where: { id, userId: user.id },
      data: parsed.data,
    });
  } catch {
    return error(
      ActionErrorCode.INTERNAL_ERROR,
      "Failed to update project. Please try again."
    );
  }

  if (result.count === 0) {
    return error(
      ActionErrorCode.PROJECT_NOT_FOUND,
      "Project not found."
    );
  }

  revalidatePath(`/dashboard/projects`);
  return { success: true, data: undefined };
}

export async function deleteProjectById(
  id: string
): Promise<ActionResult> {
  const user = await requireAuth();

  let result: { count: number };
  try {
    result = await prisma.project.deleteMany({
      where: { id, userId: user.id },
    });
  } catch {
    return error(
      ActionErrorCode.INTERNAL_ERROR,
      "Failed to delete project. Please try again."
    );
  }

  if (result.count === 0) {
    return error(
      ActionErrorCode.PROJECT_NOT_FOUND,
      "Project not found."
    );
  }

  revalidatePath(`/dashboard/projects`);
  redirect("/dashboard/projects");
}
