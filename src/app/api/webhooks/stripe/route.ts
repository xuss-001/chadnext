import { type NextRequest } from "next/server";
import { buffer } from "node:stream/consumers";
import type Stripe from "stripe";
import { prisma } from "~/lib/server/db";
import { stripe } from "~/lib/server/payment";

export async function POST(req: NextRequest) {
  const body = await buffer(req.body as unknown as AsyncIterable<any>);
  const signature = req.headers.get("Stripe-Signature");

  if (!signature) {
    return new Response("Missing Stripe-Signature header", { status: 400 });
  }

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error("STRIPE_WEBHOOK_SECRET is not configured");
    return new Response("Webhook secret not configured", { status: 500 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (error) {
    if (error instanceof Error) {
      return new Response(`Webhook Error: ${error.message}`, { status: 400 });
    }
    return new Response("Webhook signature verification failed", {
      status: 400,
    });
  }

  if (
    event.type === "checkout.session.completed" ||
    event.type === "checkout.session.async_payment_succeeded"
  ) {
    const session = event.data.object as Stripe.Checkout.Session;

    if (!session.subscription || typeof session.subscription !== "string") {
      console.error("Missing or invalid subscription ID in checkout session");
      return new Response("Missing subscription ID", { status: 400 });
    }

    if (!session.metadata?.userId) {
      console.error("Missing userId in checkout session metadata");
      return new Response("Missing user metadata", { status: 400 });
    }

    const subscription = await stripe.subscriptions.retrieve(
      session.subscription
    );

    if (!subscription.customer || typeof subscription.customer !== "string") {
      console.error("Missing or invalid customer ID on subscription");
      return new Response("Missing customer ID", { status: 400 });
    }

    const subscriptionItem = subscription.items.data[0];
    if (!subscriptionItem) {
      console.error("No subscription items found");
      return new Response("Missing subscription items", { status: 400 });
    }

    if (!subscriptionItem.current_period_end) {
      console.error("Missing current_period_end on subscription item");
      return new Response("Missing subscription period end", { status: 400 });
    }

    try {
      await prisma.user.update({
        where: {
          id: session.metadata.userId,
        },
        data: {
          stripeSubscriptionId: subscription.id,
          stripeCustomerId: subscription.customer,
          stripePriceId: subscriptionItem.price.id,
          stripeCurrentPeriodEnd: new Date(
            subscriptionItem.current_period_end * 1000
          ),
        },
      });
    } catch (error) {
      console.error("Failed to update user subscription:", error);
      return new Response("Database update failed", { status: 500 });
    }
  } else if (event.type === "invoice.payment_succeeded") {
    const invoice = event.data.object as Stripe.Invoice;

    const rawSubscriptionId =
      invoice.parent?.subscription_details?.subscription;

    if (!rawSubscriptionId || typeof rawSubscriptionId !== "string") {
      console.error("Missing or invalid subscription ID in invoice");
      return new Response("Missing subscription ID in invoice", { status: 400 });
    }

    const subscriptionId: string = rawSubscriptionId;

    const subscription =
      await stripe.subscriptions.retrieve(subscriptionId);

    const subscriptionItem = subscription.items.data[0];
    if (!subscriptionItem) {
      console.error("No subscription items found in invoice");
      return new Response("Missing subscription items", { status: 400 });
    }

    if (!subscriptionItem.current_period_end) {
      console.error("Missing current_period_end on subscription item");
      return new Response("Missing subscription period end", { status: 400 });
    }

    try {
      await prisma.user.update({
        where: {
          stripeSubscriptionId: subscription.id,
        },
        data: {
          stripePriceId: subscriptionItem.price.id,
          stripeCurrentPeriodEnd: new Date(
            subscriptionItem.current_period_end * 1000
          ),
        },
      });
    } catch (error) {
      console.error("Failed to update user subscription from invoice:", error);
      return new Response("Database update failed", { status: 500 });
    }
  } else {
    // Intentionally ignore other event types (e.g. customer.subscription.updated,
    // invoice.payment_failed, etc.). Return 200 so Stripe doesn't retry them.
    return new Response(null, { status: 200 });
  }

  return new Response(null, { status: 200 });
}
