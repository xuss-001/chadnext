"use client";

import { useState } from "react";
import Icons from "~/components/shared/icons";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { toast } from "~/hooks/use-toast";
import { cn, formatDate } from "~/lib/utils";
import { useScopedI18n } from "~/locales/client";
import { type UserSubscriptionPlan } from "~/types";
interface BillingFormProps extends React.HTMLAttributes<HTMLFormElement> {
  subscriptionPlan: UserSubscriptionPlan & {
    isCanceled: boolean;
  };
}

export function BillingForm({
  subscriptionPlan,
  className,
  ...props
}: BillingFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const t = useScopedI18n("billing");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setIsLoading(true);

    const response = await fetch("/api/stripe");

    if (!response?.ok) {
      return toast({
        title: t("somethingWentWrong"),
        description: t("pleaseRefresh"),
        variant: "destructive",
      });
    }

    const data = await response.json();
    if (data.url) {
      window.location.href = data.url;
    }

    setIsLoading(false);
  }

  return (
    <form className={cn(className)} onSubmit={onSubmit} {...props}>
      <Card>
        <CardHeader>
          <CardTitle>{t("title")}</CardTitle>
          <CardDescription>
            <em>
              {t("currentPlan", { plan: subscriptionPlan.name })}
            </em>
          </CardDescription>
        </CardHeader>
        <CardContent className="font-medium">
          {subscriptionPlan.isPro
            ? t("proDescription")
            : t("freeDescription")}
        </CardContent>
        <CardFooter className="flex flex-col items-start space-y-2 md:flex-row md:justify-between md:space-x-0">
          <Button type="submit" role="link" disabled={isLoading}>
            {isLoading && <Icons.spinner className="h-4 w-4 animate-spin" />}
            {subscriptionPlan.isPro ? t("manageSubscription") : t("upgradeToPro")}
          </Button>
          {subscriptionPlan.isPro ? (
            <p className="rounded-full text-xs font-medium md:self-end">
              {subscriptionPlan.isCanceled
                ? t("cancelNotice")
                : t("renewNotice")}
              {formatDate(subscriptionPlan.stripeCurrentPeriodEnd)}.
            </p>
          ) : null}
        </CardFooter>
      </Card>
    </form>
  );
}
