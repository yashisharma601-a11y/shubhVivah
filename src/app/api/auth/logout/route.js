import { NextResponse } from "next/server";

export async function GET(request) {
  const response = NextResponse.redirect(new URL("/login", request.url));
  const isHttps =
    request.headers.get("x-forwarded-proto") === "https" ||
    request.nextUrl?.protocol === "https:";

  response.cookies.set("shubhvivah_session", "", {
    httpOnly: true,
    secure: isHttps,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });

  // Purge HTTP network cache and back-forward cache for secure logout
  response.headers.set("Clear-Site-Data", '"cache"');
  response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");

  return response;
}

export async function POST(request) {
  const response = NextResponse.json({
    success: true,
    message: "Logged out successfully.",
  });
  const isHttps =
    request.headers.get("x-forwarded-proto") === "https" ||
    request.nextUrl?.protocol === "https:";

  response.cookies.set("shubhvivah_session", "", {
    httpOnly: true,
    secure: isHttps,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });

  // Purge HTTP network cache and back-forward cache for secure logout
  response.headers.set("Clear-Site-Data", '"cache"');
  response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");

  return response;
}
