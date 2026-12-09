import { NextResponse } from "next/server";
import {
  createSessionToken,
  getExpectedAdminCredentials,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const expected = getExpectedAdminCredentials();
    if (!expected) {
      return NextResponse.json(
        {
          error:
            "Admin credentials are not configured on the server. Set ADMIN_USERNAME, ADMIN_PASSWORD, and ADMIN_SESSION_SECRET in environment variables.",
        },
        { status: 503 }
      );
    }

    const body = (await request.json()) as {
      username?: string;
      password?: string;
    };

    if (
      body.username?.trim() !== expected.username ||
      body.password !== expected.password
    ) {
      return NextResponse.json(
        { error: "Invalid admin username or password." },
        { status: 401 }
      );
    }

    const token = createSessionToken(expected.username);
    if (!token) {
      return NextResponse.json(
        {
          error:
            "ADMIN_SESSION_SECRET is not configured on the server.",
        },
        { status: 503 }
      );
    }

    const response = NextResponse.json({
      ok: true,
      username: expected.username,
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      secure: process.env.NODE_ENV === "production",
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Malformed login request." },
      { status: 400 }
    );
  }
}
