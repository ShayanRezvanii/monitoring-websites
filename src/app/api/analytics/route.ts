import { NextResponse } from "next/server";
import { AuthError, requireUser } from "@/lib/auth";
import { getAnalytics } from "@/lib/analytics";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(request.url);
    const range = Number(searchParams.get("range") ?? "7");
    const days = ([1, 7, 30].includes(range) ? range : 7) as 1 | 7 | 30;
    const data = await getAnalytics(user.id, days);
    return NextResponse.json(data);
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
