import { NextRequest, NextResponse } from "next/server";

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Keep /api/webhook accessible for GitHub Actions render progress updates
  if (pathname.startsWith("/api/webhook")) {
    return NextResponse.next();
  }

  const expectedUser = process.env.STUDIO_USER;
  const expectedPass = process.env.STUDIO_PASS;

  if (!expectedUser || !expectedPass) {
    return new NextResponse("Studio access locked: STUDIO_USER / STUDIO_PASS not configured.", {
      status: 401,
    });
  }

  const authHeader = req.headers.get("authorization");
  if (authHeader && authHeader.startsWith("Basic ")) {
    const base64Credentials = authHeader.split(" ")[1];
    const decoded = atob(base64Credentials);
    const separatorIndex = decoded.indexOf(":");
    const user = decoded.slice(0, separatorIndex);
    const pass = decoded.slice(separatorIndex + 1);

    if (user === expectedUser && pass === expectedPass) {
      return NextResponse.next();
    }
  }

  return new NextResponse("Authentication Required — CloudAndCode60 Private Studio", {
    status: 401,
    headers: {
      "WWW-Authenticate": 'Basic realm="CloudAndCode60 Private Studio"',
    },
  });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};