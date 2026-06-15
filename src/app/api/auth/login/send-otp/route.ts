import { generateEmailVerificationCode } from "~/lib/server/auth";
import { prisma } from "~/lib/server/db";
import { sendOTP } from "~/lib/server/mail";

export const POST = async (req: Request) => {
  let body: { email?: string };
  try {
    body = await req.json();
  } catch {
    return new Response("Invalid request body", { status: 400 });
  }

  if (!body.email || typeof body.email !== "string" || !body.email.includes("@")) {
    return new Response("A valid email is required", { status: 400 });
  }

  try {
    const user = await prisma.user.upsert({
      where: {
        email: body.email,
      },
      update: {},
      create: {
        email: body.email,
        emailVerified: false,
      },
    });

    const otp = await generateEmailVerificationCode(user.id, body.email);
    await sendOTP({
      toMail: body.email,
      code: otp,
      userName: user.name?.split(" ")[0] || "",
    });

    return new Response(null, {
      status: 200,
    });
  } catch (error) {
    console.log(error);

    return new Response(null, {
      status: 500,
    });
  }
};
