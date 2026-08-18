import { NextResponse } from "next/server";
import { db } from "@/lib/prisma";
import {
  createSessionToken,
  verifyPassword,
} from "@/lib/auth";
import { loginSchema } from "@/lib/validations";
import { publicErrorMessage } from "@/lib/errors";
import { attachSessionCookie } from "@/lib/session-cookie";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const prisma = await db();
    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email.toLowerCase() },
    });

    if (!user || !(await verifyPassword(parsed.data.password, user.password))) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    const token = await createSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
    });

    const response = NextResponse.json({
      id: user.id,
      name: user.name,
      email: user.email,
    });
    return attachSessionCookie(response, token);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: publicErrorMessage(error, "Login failed") },
      { status: 500 }
    );
  }
}
