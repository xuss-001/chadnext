import { revalidatePath } from "next/cache";
import { verifyVerificationCode } from "~/lib/server/auth";
import { setSessionTokenCookie } from "~/lib/server/auth/cookies";
import {
  createSession,
  generateSessionToken,
  invalidateAllSessions,
} from "~/lib/server/auth/session";
import { prisma } from "~/lib/server/db";

export const POST = async (req: Request, response: Response) => {
  let body: { email?: string; code?: string };
  try {
    body = await req.json();
  } catch {
    return new Response("Invalid request body", { status: 400 });
  }

  if (!body.email || !body.code) {
    return new Response("Email and code are required", { status: 400 });
  }

  try {
    const user = await prisma.user.findFirst({
      where: {
        email: body.email,
      },
      select: {
        id: true,
        email: true,
        emailVerified: true,
      },
    });

    if (!user) {
      return new Response("User not found", {
        status: 400,
      });
    }

    if (!user.email) {
      return new Response("User email is missing", {
        status: 400,
      });
    }

    const isValid = await verifyVerificationCode(
      { id: user.id, email: user.email },
      body.code
    );

    if (!isValid) {
      return new Response("Invalid OTP", {
        status: 400,
      });
    }

    await invalidateAllSessions(user.id);

    if (!user.emailVerified) {
      await prisma.user.update({
        where: {
          id: user.id,
        },
        data: {
          emailVerified: true,
        },
      });
    }
    const sessionToken = generateSessionToken();
    const session = await createSession(sessionToken, user.id);
    await setSessionTokenCookie(sessionToken, session.expiresAt);
    revalidatePath("/", "layout");
    return new Response(null, {
      status: 200,
    });
  } catch (error) {
    return new Response("Internal Server Error", {
      status: 500,
    });
  }
};
