import { revalidatePath } from "next/cache";
import { z } from "zod";
import { verifyVerificationCode } from "~/lib/server/auth";
import { setSessionTokenCookie } from "~/lib/server/auth/cookies";
import {
  createSession,
  generateSessionToken,
  invalidateAllSessions,
} from "~/lib/server/auth/session";
import { prisma } from "~/lib/server/db";
import { sendWelcomeEmail } from "~/lib/server/mail";

const verifyOTPSchema = z.object({
  email: z.string().email("Invalid email format"),
  code: z.string().regex(/^\d{6}$/, "Invalid OTP format"),
});

export const POST = async (req: Request) => {
  try {
    const body = await req.json();
    const validated = verifyOTPSchema.safeParse(body);

    if (!validated.success) {
      return new Response(JSON.stringify({ error: "Invalid input" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const { email, code } = validated.data;

    const user = await prisma.user.findFirst({
      where: {
        email,
      },
      select: {
        id: true,
        email: true,
        emailVerified: true,
        name: true,
      },
    });

    if (!user) {
      return new Response(JSON.stringify({ error: "User not found" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const isValid = await verifyVerificationCode(
      { id: user.id, email: user.email! },
      code
    );

    if (!isValid) {
      return new Response(JSON.stringify({ error: "Invalid OTP" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    await invalidateAllSessions(user.id);

    const isFirstVerification = !user.emailVerified;
    if (isFirstVerification) {
      await prisma.user.update({
        where: {
          id: user.id,
        },
        data: {
          emailVerified: true,
        },
      });

      if (user.email && user.name) {
        sendWelcomeEmail({
          toMail: user.email,
          userName: user.name.split(" ")[0] || user.name,
        }).catch((e) => console.error("Welcome email failed (non-blocking):", e));
      }
    }

    const sessionToken = generateSessionToken();
    const session = await createSession(sessionToken, user.id);
    await setSessionTokenCookie(sessionToken, session.expiresAt);
    revalidatePath("/", "layout");
    return new Response(null, {
      status: 200,
    });
  } catch (error) {
    console.error("Verify OTP error:", error);
    return new Response(JSON.stringify({ error: "Internal Server Error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};
