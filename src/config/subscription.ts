import { type SubscriptionPlan } from "~/types";

export interface PlanFeatureKey {
  key: string;
  included: boolean;
}

export interface PricingPlan {
  id: "free" | "pro";
  name: string;
  description: string;
  stripePriceId: string;
  isPro: boolean;
  price: number;
  titleKey: string;
  descriptionKey: string;
  features: PlanFeatureKey[];
}

export const freePlan: SubscriptionPlan = {
  name: "Free",
  description:
    "You can create up to 3 Projects. Upgrade to the PRO plan for unlimited projects.",
  stripePriceId: "",
};

export const proPlan: SubscriptionPlan = {
  name: "PRO",
  description: "Now you have unlimited projects!",
  stripePriceId: process.env.STRIPE_PRO_PLAN_ID as string,
};

export const pricingPlans: PricingPlan[] = [
  {
    id: "free",
    ...freePlan,
    isPro: false,
    price: 0,
    titleKey: "freePlan",
    descriptionKey: "freeDescription",
    features: [
      { key: "projects", included: true },
      { key: "analytics", included: true },
      { key: "support", included: true },
      { key: "customDomains", included: false },
      { key: "prioritySupport", included: false },
    ],
  },
  {
    id: "pro",
    ...proPlan,
    isPro: true,
    price: 10,
    titleKey: "proPlan",
    descriptionKey: "proDescription",
    features: [
      { key: "projects", included: true },
      { key: "analytics", included: true },
      { key: "support", included: true },
      { key: "customDomains", included: true },
      { key: "prioritySupport", included: true },
    ],
  },
];
