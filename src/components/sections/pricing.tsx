import { Check } from "lucide-react";
import Link from "next/link";
import { pricingPlans } from "~/config/subscription";
import { getCurrentSession } from "~/lib/server/auth/session";
import { getUserSubscriptionPlan } from "~/lib/server/payment";
import { cn } from "~/lib/utils";
import { getI18n, getScopedI18n } from "~/locales/server";
import { Badge } from "../ui/badge";
import { buttonVariants } from "../ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../ui/card";

export default async function Pricing() {
  const { user } = await getCurrentSession();
  const subscription = user ? await getUserSubscriptionPlan(user.id) : null;
  const t = await getScopedI18n("pricing");
  const fullT = await getI18n();

  return (
    <section>
      <div className="container space-y-8 py-12 md:py-16 lg:py-20">
        <div className="mx-auto flex max-w-2xl flex-col items-center space-y-4 text-center">
          <h2 className="font-heading text-4xl font-bold md:text-5xl">
            {t("title")}
          </h2>
          <p className="max-w-md text-balance leading-normal text-muted-foreground sm:text-lg sm:leading-7">
            {t("subtitle")}
          </p>
        </div>
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:mx-auto lg:max-w-4xl">
          {pricingPlans.map((plan) => {
            const isCurrentPlan = subscription
              ? plan.isPro === subscription.isPro
              : false;

            return (
              <Card
                key={plan.id}
                className={cn(
                  "relative flex flex-col transition duration-200 ease-in-out",
                  {
                    "border-2 border-primary shadow-lg": plan.isPro,
                    border: !plan.isPro,
                  }
                )}
              >
                <CardHeader>
                  <CardTitle>{t(plan.titleKey as any)}</CardTitle>
                  {isCurrentPlan && (
                    <Badge variant="outline" className="absolute right-4 top-4">
                      {t("currentPlan")}
                    </Badge>
                  )}
                  <CardDescription>
                    {t(plan.descriptionKey as any)}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex-1">
                  <p className="mb-6 mt-2 flex items-baseline justify-center gap-x-2">
                    <span className="text-5xl font-bold tracking-tight text-primary">
                      ${plan.price}
                    </span>
                    <span className="text-sm font-semibold leading-6 tracking-wide text-muted-foreground">
                      {t("perMonth")}
                    </span>
                  </p>
                  <ul className="space-y-3 text-sm">
                    {plan.features.map((feature, index) => (
                      <li key={index} className="flex items-center gap-2">
                        <Check
                          className={cn(
                            "h-5 w-5",
                            feature.included
                              ? "text-primary"
                              : "text-muted-foreground"
                          )}
                        />
                        <span
                          className={cn({
                            "text-muted-foreground line-through":
                              !feature.included,
                          })}
                        >
                          {fullT(
                            `pricing.${plan.id}.${feature.key}` as any
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
                <CardFooter className="justify-center pt-6">
                  {plan.isPro ? (
                    <Link
                      href={user ? "/dashboard/billing" : "/login"}
                      className={cn(buttonVariants({ size: "lg" }), "w-full")}
                    >
                      {user
                        ? subscription?.isPro
                          ? t("managePlan")
                          : t("upgradeToPro")
                        : t("getStarted")}
                    </Link>
                  ) : (
                    (!user || !subscription) && (
                      <Link
                        href="/login"
                        className={cn(
                          buttonVariants({ variant: "outline", size: "lg" }),
                          "w-full"
                        )}
                      >
                        {t("getStarted")}
                      </Link>
                    )
                  )}
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
