import { revalidatePath } from "next/cache";
import { type NextRequest } from "next/server";
import type Stripe from "stripe";
import { z } from "zod";
import { siteConfig } from "~/config/site";
import { proPlan } from "~/config/subscription";
import { getCurrentSession } from "~/lib/server/auth/session";
import { getUserSubscriptionPlan, stripe } from "~/lib/server/payment";

export async function GET(req: NextRequest) {
  const locale = req.cookies.get("Next-Locale")?.value || "en";

  const billingUrl = siteConfig(locale).url + "/dashboard/billing/";
  try {
    const { user, session } = await getCurrentSession();

    if (!session || !user) {
      return new Response("Unauthorized", { status: 401 });
    }

    const subscriptionPlan = await getUserSubscriptionPlan(user.id);

    if (subscriptionPlan.isPro && subscriptionPlan.stripeCustomerId) {
      const stripeSession = await stripe.billingPortal.sessions.create({
        customer: subscriptionPlan.stripeCustomerId,
        return_url: billingUrl,
      });

      return Response.json({ url: stripeSession.url });
    }

    if (!proPlan.stripePriceId) {
      console.error("STRIPE_PRO_PLAN_ID is not configured");
      return new Response("Billing configuration error", { status: 500 });
    }

    const checkoutParams: Stripe.Checkout.SessionCreateParams = {
      success_url: billingUrl,
      cancel_url: billingUrl,
      payment_method_types: ["card"],
      mode: "subscription",
      line_items: [
        {
          price: proPlan.stripePriceId,
          quantity: 1,
        },
      ],
      metadata: {
        userId: user.id,
      },
    };

    if (subscriptionPlan.stripeCustomerId) {
      checkoutParams.customer = subscriptionPlan.stripeCustomerId;
    } else {
      if (!user.email) {
        return new Response("User email is missing", { status: 400 });
      }
      checkoutParams.customer_email = user.email;
    }

    const stripeSession = await stripe.checkout.sessions.create(checkoutParams);
    revalidatePath(`/dashboard/billing`);
    return new Response(JSON.stringify({ url: stripeSession.url }));
  } catch (error) {
    if (error instanceof z.ZodError) {
      return new Response(JSON.stringify(error.issues), { status: 422 });
    }

    return new Response(null, { status: 500 });
  }
}
