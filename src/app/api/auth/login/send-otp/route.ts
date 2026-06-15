import { z } from "zod";
import { EmailServiceError, InputError } from "~/lib/errors";
import { generateEmailVerificationCode } from "~/lib/server/auth";
import { prisma } from "~/lib/server/db";
import { sendOTP } from "~/lib/server/mail";

const sendOTPSchema = z.object({
  email: z.string().email("Invalid email format"),
});

export const POST = async (req: Request) => {
  try {
    const body = await req.json();
    const validated = sendOTPSchema.safeParse(body);

    if (!validated.success) {
      return new Response(JSON.stringify({ error: "Invalid email format" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const { email } = validated.data;

    const user = await prisma.user.upsert({
      where: {
        email,
      },
      update: {},
      create: {
        email,
        emailVerified: false,
      },
    });

    const otp = await generateEmailVerificationCode(user.id, email);
    await sendOTP({
      toMail: email,
      code: otp,
      userName: user.name?.split(" ")[0] || "",
    });

    return new Response(null, {
      status: 200,
    });
  } catch (error) {
    if (error instanceof InputError) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (error instanceof EmailServiceError) {
      console.error("Email service error:", error.cause);
      return new Response(
        JSON.stringify({ error: "Failed to send verification email. Please try again later." }),
        {
          status: 503,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    console.error("Send OTP unexpected error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
};
