export type NavLink = {
  href: string;
  label: string;
  match: string[];
};

/** Primary destinations — flat labels, no step theater. */
export const NAV_LINKS: NavLink[] = [
  { href: "/", label: "Home", match: ["/"] },
  {
    href: "/walkthrough",
    label: "Tour",
    match: ["/walkthrough", "/slide"],
  },
  { href: "/sources", label: "Sources", match: ["/sources", "/coverage"] },
  { href: "/evidence", label: "Evidence", match: ["/evidence"] },
  { href: "/coding", label: "Coding", match: ["/coding"] },
  { href: "/review", label: "Review", match: ["/review"] },
  {
    href: "/opportunities",
    label: "Findings",
    match: ["/themes", "/opportunities", "/brief"],
  },
  { href: "/evidence-log", label: "Log", match: ["/evidence-log"] },
];

export function isActivePath(pathname: string, link: NavLink): boolean {
  if (link.href === "/") return pathname === "/";
  return link.match.some(
    (m) => pathname === m || pathname.startsWith(`${m}/`),
  );
}
