"use server";

import { revalidatePath } from "next/cache";
import { getCurrentSession } from "~/lib/server/auth/session";
import { prisma } from "~/lib/server/db";
import { utapi } from "~/lib/server/upload";
import { getImageKeyFromUrl, isOurCdnUrl } from "~/lib/utils";
import { settingsSchema, type payload } from "~/types";

export type UpdateUserResult =
  | { success: true }
  | { success: false; code: "UNAUTHORIZED" | "VALIDATION" | "UNKNOWN"; message: string };

export const updateUser = async (id: string, payload: payload): Promise<UpdateUserResult> => {
  const { session, user } = await getCurrentSession();
  if (!session || user.id !== id) {
    return { success: false, code: "UNAUTHORIZED", message: "Session expired. Please log in again." };
  }

  const updateUserSchema = settingsSchema.omit({ email: true });
  const validated = updateUserSchema.safeParse(payload);
  if (!validated.success) {
    const issues = validated.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join(", ");
    return { success: false, code: "VALIDATION", message: issues };
  }

  try {
    const allowedFields = {
      name: validated.data.name,
      picture: validated.data.picture,
    };

    await prisma.user.update({
      where: { id },
      data: allowedFields,
    });

    revalidatePath("/dashboard/settings");
    return { success: true };
  } catch (error) {
    console.error("Update user DB error:", error);
    return { success: false, code: "UNKNOWN", message: "Something went wrong. Please try again." };
  }
};

export type RemoveImageResult =
  | { success: true }
  | { success: false; error: string };

export async function removeUserOldImageFromCDN(
  newImageUrl: string,
  currentImageUrl: string
): Promise<RemoveImageResult> {
  if (!isOurCdnUrl(currentImageUrl)) {
    return { success: true };
  }

  try {
    const currentImageFileKey = getImageKeyFromUrl(currentImageUrl);
    if (currentImageFileKey) {
      await utapi.deleteFiles(currentImageFileKey);
    }
    return { success: true };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return { success: false, error: message };
  }
}

export async function removeNewImageFromCDN(image: string): Promise<RemoveImageResult> {
  if (!isOurCdnUrl(image)) {
    return { success: true };
  }

  try {
    const imageFileKey = getImageKeyFromUrl(image);
    if (imageFileKey) {
      await utapi.deleteFiles(imageFileKey);
    }
    return { success: true };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return { success: false, error: message };
  }
}
