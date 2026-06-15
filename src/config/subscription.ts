import { type SubscriptionPlan } from "~/types";

export interface PlanFeatureKey {
  key: string;
  included: boolean;
}

export interface PricingPlan {
  id: "free" | "pro";
  isPro: boolean;
  price: number;
  titleKey: string;
  descriptionKey: string;
  features: PlanFeatureKey[];
}

export const freePlan: SubscriptionPlan = {
  name: "Free",
  stripePriceId: "",
};

export const proPlan: SubscriptionPlan = {
  name: "PRO",
  stripePriceId: process.env.STRIPE_PRO_PLAN_ID as string,
};

export const pricingPlans: PricingPlan[] = [
  {
    id: "free",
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
