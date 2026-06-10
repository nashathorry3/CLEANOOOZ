import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handler } from "@/lib/api";

const schema = z.object({ locale: z.enum(["de", "en"]) });

export const POST = handler(async (req: NextRequest) => {
  const { locale } = schema.parse(await req.json());
  const res = NextResponse.json({ ok: true });
  res.cookies.set("locale", locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
  return res;
});
