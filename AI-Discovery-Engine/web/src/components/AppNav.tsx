"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_LINKS, isActivePath } from "@/lib/nav";
import { ThemeToggle } from "@/components/ThemeToggle";

export function AppNav() {
  const pathname = usePathname();

  return (
    <header className="app-nav sticky top-0 z-40">
      <div className="app-nav__inner">
        <Link
          href="/"
          className="app-nav__brand"
          aria-label="Urban Company — go to home"
        >
          <span className="app-nav__mark" aria-hidden="true">
            uc
          </span>
          <span className="app-nav__wordmark">Urban Company</span>
        </Link>

        <nav aria-label="Main" className="app-nav__links">
          {NAV_LINKS.map((link) => {
            const active = isActivePath(pathname, link);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className="app-nav__link"
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <ThemeToggle />
      </div>
    </header>
  );
}
