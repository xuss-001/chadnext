"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useScopedI18n } from "~/locales/client";
import { buttonVariants } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import Icons from "../shared/icons";
import LogoutButton from "../shared/logout-button";

const navItems = [
  {
    titleKey: "projects",
    href: "/dashboard/projects",
    icon: Icons.projectPlus,
  },
  {
    titleKey: "billing",
    href: "/dashboard/billing",
    icon: Icons.billing,
  },
  {
    titleKey: "settings",
    href: "/dashboard/settings",
    icon: Icons.settings,
  },
] as const;

interface SidebarNavProps extends React.HTMLAttributes<HTMLElement> {
  className?: string;
}

export default function SidebarNav({ className, ...props }: SidebarNavProps) {
  const pathname = usePathname();
  const isActive = (href: string) => pathname === href;
  const t = useScopedI18n("sidebar");
  return (
    <nav
      className={cn("flex h-full gap-x-2 lg:flex-col lg:gap-y-1.5", className)}
      {...props}
    >
      {navItems.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={cn(
            buttonVariants({ variant: "ghost" }),
            isActive(item.href)
              ? "bg-muted hover:bg-muted"
              : "hover:bg-transparent hover:underline",
            "justify-start"
          )}
        >
          {<item.icon className="mr-2 h-4 w-4 " />} {t(item.titleKey)}
        </Link>
      ))}

      <LogoutButton className="mt-auto hidden lg:block" />
    </nav>
  );
}
