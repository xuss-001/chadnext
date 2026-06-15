import ThanksTemp from "emails/thanks";
import VerificationTemp from "emails/verification";
import { Resend } from "resend";
import { z } from "zod";
import { type SendOTPProps, type SendWelcomeEmailProps } from "~/types";
import { generateId } from "../utils";
import { ReactNode } from "react";

export const resend = new Resend(process.env.RESEND_API_KEY);

const emailSchema = z.string().email();
const otpCodeSchema = z.string().regex(/^\d{6}$/);

export const sendWelcomeEmail = async ({
  toMail,
  userName,
}: SendWelcomeEmailProps) => {
  const emailValid = emailSchema.safeParse(toMail);
  if (!emailValid.success) {
    console.error("Invalid email address for welcome email:", toMail);
    return;
  }

  const subject = "Thanks for using ChadNext!";
  const temp = ThanksTemp({ userName }) as ReactNode;

  try {
    await resend.emails.send({
      from: `ChadNext App <chadnext@moinulmoin.com>`,
      to: toMail,
      subject: subject,
      headers: {
        "X-Entity-Ref-ID": generateId(),
      },
      react: temp,
      text: "",
    });
  } catch (error) {
    console.error("Failed to send welcome email:", error);
  }
};

export const sendOTP = async ({ toMail, code, userName }: SendOTPProps) => {
  const emailValid = emailSchema.safeParse(toMail);
  if (!emailValid.success) {
    console.error("Invalid email address for OTP:", toMail);
    throw new Error("Invalid email address");
  }

  const codeValid = otpCodeSchema.safeParse(code);
  if (!codeValid.success) {
    console.error("Invalid OTP code format:", code);
    throw new Error("Invalid OTP code format");
  }

  const subject = "OTP for ChadNext";
  const temp = VerificationTemp({ userName, code }) as ReactNode;

  try {
    await resend.emails.send({
      from: `ChadNext App <chadnext@moinulmoin.com>`,
      to: toMail,
      subject: subject,
      headers: {
        "X-Entity-Ref-ID": generateId(),
      },
      react: temp,
      text: "",
    });
  } catch (error) {
    console.error("Failed to send OTP email:", error);
    throw new Error("Failed to send verification email. Please try again.");
  }
};
