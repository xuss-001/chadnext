"use server";

import { revalidatePath } from "next/cache";
import { getCurrentSession } from "~/lib/server/auth/session";
import { prisma } from "~/lib/server/db";
import { utapi } from "~/lib/server/upload";
import { getImageKeyFromUrl, isOurCdnUrl } from "~/lib/utils";
import { settingsSchema, type payload } from "~/types";

export const updateUser = async (id: string, payload: payload) => {
  const { session, user } = await getCurrentSession();
  if (!session || user.id !== id) {
    throw new Error("Unauthorized");
  }

  const updateUserSchema = settingsSchema.omit({ email: true });
  const validated = updateUserSchema.safeParse(payload);
  if (!validated.success) {
    const issues = validated.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join(", ");
    throw new Error(`Validation failed: ${issues}`);
  }

  const allowedFields = {
    name: validated.data.name,
    picture: validated.data.picture,
  };

  await prisma.user.update({
    where: { id },
    data: allowedFields,
  });

  revalidatePath("/dashboard/settings");
};

export async function removeUserOldImageFromCDN(
  newImageUrl: string,
  currentImageUrl: string
) {
  if (!isOurCdnUrl(currentImageUrl)) return;

  try {
    const currentImageFileKey = getImageKeyFromUrl(currentImageUrl);
    if (currentImageFileKey) {
      await utapi.deleteFiles(currentImageFileKey);
    }
  } catch (e) {
    console.error("Failed to remove old image from CDN:", e);
  }
}

export async function removeNewImageFromCDN(image: string) {
  if (!isOurCdnUrl(image)) return;

  try {
    const imageFileKey = getImageKeyFromUrl(image);
    if (imageFileKey) {
      await utapi.deleteFiles(imageFileKey);
    }
  } catch (e) {
    console.error("Failed to remove new image from CDN:", e);
  }
}
