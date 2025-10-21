import { NextRequest, NextResponse } from "next/server";
import { idiomStore } from "@/lib/idiom-store";
import { IdiomStatus } from "@/types/idiom";
import { corsPreflight, withCors } from "@/lib/api-helpers";

type CreateIdiomPayload = {
  phrase: string;
  emojis: string[];
};

const isValidStatus = (value: string | null): value is IdiomStatus =>
  value === "pending" || value === "approved" || value === "rejected";

const sanitizePhrase = (phrase: string): string => phrase.trim();

const validatePayload = (payload: unknown): payload is CreateIdiomPayload => {
  if (typeof payload !== "object" || payload === null) {
    return false;
  }
  const candidate = payload as Record<string, unknown>;
  if (typeof candidate.phrase !== "string") {
    return false;
  }
  if (!Array.isArray(candidate.emojis)) {
    return false;
  }
  if (candidate.emojis.length === 0) {
    return false;
  }
  return candidate.emojis.every((item) => typeof item === "string" && item.length > 0);
};

export async function GET(request: NextRequest): Promise<NextResponse> {
  const statusQuery = request.nextUrl.searchParams.get("status");
  const status = isValidStatus(statusQuery) ? statusQuery : undefined;
  const search = request.nextUrl.searchParams.get("search") ?? undefined;
  const data = await idiomStore.list(status, search ?? undefined);
  return withCors(NextResponse.json(data), request);
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();
    if (!validatePayload(body)) {
      return withCors(
        NextResponse.json({ message: "Invalid payload" }, { status: 400 }),
        request,
      );
    }
    const phrase = sanitizePhrase(body.phrase);
    if (phrase.length === 0) {
      return withCors(
        NextResponse.json({ message: "Phrase cannot be empty" }, { status: 400 }),
        request,
      );
    }
    if (phrase.length !== body.emojis.length) {
      return withCors(
        NextResponse.json(
          { message: "The number of emojis must match the number of characters" },
          { status: 400 },
        ),
        request,
      );
    }
    const newEntry = await idiomStore.add({
      phrase,
      emojis: body.emojis,
      status: "pending",
    });
    return withCors(NextResponse.json(newEntry, { status: 201 }), request);
  } catch (error) {
    return withCors(
      NextResponse.json(
        { message: error instanceof Error ? error.message : "Unknown error" },
        { status: 500 },
      ),
      request,
    );
  }
}

export function OPTIONS(request: NextRequest): NextResponse {
  return corsPreflight(request);
}
