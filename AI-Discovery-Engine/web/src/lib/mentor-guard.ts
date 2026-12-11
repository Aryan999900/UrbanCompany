import { NextResponse } from "next/server";

/**
 * Production mentor mode: block mutating APIs unless the request
 * carries a matching researcher passcode header.
 *
 * Header: `x-researcher-passcode`
 * Env:    `RESEARCHER_PASSCODE` (server-only; never NEXT_PUBLIC_)
 *
 * Local/dev: writes allowed without a passcode.
 */
export function assertWritableOr403(
  request: Request,
): NextResponse | null {
  if (process.env.NODE_ENV !== "production") {
    return null;
  }

  const expected = process.env.RESEARCHER_PASSCODE?.trim();
  if (!expected) {
    return NextResponse.json(
      {
        error:
          "Write APIs are locked in production mentor mode. Set RESEARCHER_PASSCODE on Vercel to enable researcher edits.",
        mentor_readonly: true,
      },
      { status: 403 },
    );
  }

  const provided = request.headers.get("x-researcher-passcode")?.trim();
  if (provided !== expected) {
    return NextResponse.json(
      {
        error:
          "Missing or invalid x-researcher-passcode. Public mentor view is read-only.",
        mentor_readonly: true,
      },
      { status: 403 },
    );
  }

  return null;
}

export function isProductionMentorReadonly(): boolean {
  return (
    process.env.NODE_ENV === "production" &&
    !process.env.RESEARCHER_PASSCODE?.trim()
  );
}
