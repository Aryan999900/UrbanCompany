export type GateResult =
  | { ok: true }
  | { ok: false; code: string; message: string };

const BLOCKED_LOCATOR_PATTERNS: { code: string; re: RegExp; message: string }[] =
  [
    {
      code: "EX-LOGIN-UC",
      re: /urbancompany\.com\/.*(login|account|dashboard|my-?bookings)/i,
      message: "Logged-in Urban Company pages are out of scope.",
    },
    {
      code: "EX-LOGIN-UC",
      re: /urbanclap\.com\/.*(login|account|dashboard)/i,
      message: "Logged-in UrbanClap/UC account pages are out of scope.",
    },
    {
      code: "EX-LOGIN-UC",
      re: /^(uc-app:|urbancompany:\/\/|app:\/\/urban)/i,
      message: "Urban Company app deep links / in-app capture are out of scope.",
    },
    {
      code: "EX-PRIVATE",
      re: /^(whatsapp:|tg:|sms:|mailto:)/i,
      message: "Private chat / message schemes are out of scope.",
    },
  ];

const BLOCKED_ACCESS_FLAGS = new Set([
  "logged_in_urban_company_page",
  "urban_company_app",
  "private_chat",
]);

export function assertPermittedLocator(locator: string): GateResult {
  const value = locator.trim();
  if (!value) {
    return {
      ok: false,
      code: "EX-MISSING-LOCATOR",
      message: "source_locator or manual ref is required.",
    };
  }

  for (const rule of BLOCKED_LOCATOR_PATTERNS) {
    if (rule.re.test(value)) {
      return { ok: false, code: rule.code, message: rule.message };
    }
  }

  const lower = value.toLowerCase();
  if (
    lower.includes("logged-in") ||
    lower.includes("logged_in") ||
    lower.includes("from uc app") ||
    lower.includes("urban company app screenshot")
  ) {
    return {
      ok: false,
      code: "EX-LOGIN-UC",
      message: "UC app / logged-in capture is out of scope.",
    };
  }

  return { ok: true };
}

export function assertPermittedAccessFlag(flag?: string | null): GateResult {
  if (!flag) return { ok: true };
  if (BLOCKED_ACCESS_FLAGS.has(flag)) {
    return {
      ok: false,
      code: "EX-LOGIN-UC",
      message: `Access flag "${flag}" is out of scope.`,
    };
  }
  return { ok: true };
}

export function isExcludedSourcePermission(
  permission: string | undefined,
): boolean {
  return permission === "exclude";
}
