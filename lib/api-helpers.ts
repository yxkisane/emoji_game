import { NextRequest, NextResponse } from "next/server";
import { appConfig } from "@/lib/config";

const resolveAllowedOrigin = (requestOrigin: string | null): string => {
  const { corsAllowedOrigins } = appConfig;
  if (corsAllowedOrigins.includes("*")) {
    return "*";
  }
  if (requestOrigin && corsAllowedOrigins.includes(requestOrigin)) {
    return requestOrigin;
  }
  return corsAllowedOrigins[0] ?? (requestOrigin ?? "*");
};

const appendVary = (response: NextResponse, header: string) => {
  const current = response.headers.get("Vary");
  if (!current) {
    response.headers.set("Vary", header);
    return;
  }
  const values = current.split(",").map((item) => item.trim().toLowerCase());
  if (!values.includes(header.toLowerCase())) {
    response.headers.set("Vary", `${current}, ${header}`);
  }
};

export const withCors = <T>(response: NextResponse<T>, request?: NextRequest): NextResponse<T> => {
  const allowedOrigin = resolveAllowedOrigin(request?.headers.get("origin") ?? null);
  response.headers.set("Access-Control-Allow-Origin", allowedOrigin);
  response.headers.set("Access-Control-Allow-Methods", "GET,POST,PATCH,OPTIONS");
  response.headers.set("Access-Control-Allow-Headers", "Content-Type,Authorization");
  response.headers.set("Access-Control-Allow-Credentials", "true");
  appendVary(response, "Origin");
  return response;
};

export const corsPreflight = (request: NextRequest): NextResponse =>
  withCors(new NextResponse(null, { status: 204 }), request);
