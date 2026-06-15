import { type SubscriptionPlan } from "~/types";

export const freePlan: SubscriptionPlan = {
  name: "Free",
  description:
    "You can create up to 3 Projects. Upgrade to the PRO plan for unlimited projects.",
  stripePriceId: "",
};

const proPlanPriceId = process.env.STRIPE_PRO_PLAN_ID;
if (!proPlanPriceId) {
  console.warn("STRIPE_PRO_PLAN_ID is not configured. Pro plan checkout will not work.");
}

export const proPlan: SubscriptionPlan = {
  name: "PRO",
  description: "Now you have unlimited projects!",
  stripePriceId: proPlanPriceId || "",
};
