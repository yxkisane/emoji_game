import { NextRequest, NextResponse } from "next/server";
import { idiomStore } from "@/lib/idiom-store";
import { splitGraphemes } from "@/lib/grapheme";
import { IdiomStatus } from "@/types/idiom";
import { corsPreflight, withCors } from "@/lib/api-helpers";

type UpdatePayload = {
  status?: IdiomStatus;
  phrase?: string;
  emojis?: string[];
};

const isStatus = (value: string): value is IdiomStatus =>
  value === "pending" || value === "approved" || value === "rejected";

const sanitizePhrase = (phrase: string): string => phrase.trim();

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const { id } = await context.params;
  try {
    const existing = await idiomStore.findById(id);
    if (!existing) {
      return withCors(NextResponse.json({ message: "Not found" }, { status: 404 }), request);
    }

    const body = (await request.json()) as unknown;
    if (typeof body !== "object" || body === null) {
      return withCors(NextResponse.json({ message: "Invalid payload" }, { status: 400 }), request);
    }
    const candidate = body as UpdatePayload;
    const hasAnyField =
      candidate.status !== undefined || candidate.phrase !== undefined || candidate.emojis !== undefined;
    if (!hasAnyField) {
      return withCors(NextResponse.json({ message: "No update fields provided" }, { status: 400 }), request);
    }

    const updates: UpdatePayload = {};

    if (candidate.status !== undefined) {
      if (!isStatus(candidate.status)) {
        return withCors(NextResponse.json({ message: "Invalid status" }, { status: 400 }), request);
      }
      updates.status = candidate.status;
    }

    if (candidate.phrase !== undefined) {
      if (typeof candidate.phrase !== "string") {
        return withCors(NextResponse.json({ message: "Invalid phrase" }, { status: 400 }), request);
      }
      const sanitized = sanitizePhrase(candidate.phrase);
      if (sanitized.length === 0) {
        return withCors(NextResponse.json({ message: "Phrase cannot be empty" }, { status: 400 }), request);
      }
      updates.phrase = sanitized;
    }

    if (candidate.emojis !== undefined) {
      if (!Array.isArray(candidate.emojis) || candidate.emojis.length === 0) {
        return withCors(NextResponse.json({ message: "Emoji list cannot be empty" }, { status: 400 }), request);
      }
      const invalidEmoji = candidate.emojis.some((item) => typeof item !== "string" || item.length === 0);
      if (invalidEmoji) {
        return withCors(NextResponse.json({ message: "Emoji list is invalid" }, { status: 400 }), request);
      }
      updates.emojis = [...candidate.emojis];
    }

    const targetPhrase = updates.phrase ?? existing.phrase;
    const targetPhraseUnits = splitGraphemes(targetPhrase);
    const targetEmojis = updates.emojis ?? existing.emojis;

    if (targetPhraseUnits.length !== targetEmojis.length) {
      return withCors(
        NextResponse.json({ message: "Emoji length must match phrase length" }, { status: 400 }),
        request,
      );
    }

    const updated = await idiomStore.update(id, updates);
    if (!updated) {
      return withCors(NextResponse.json({ message: "Not found" }, { status: 404 }), request);
    }
    return withCors(NextResponse.json(updated), request);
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

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const { id } = await context.params;
  try {
    const removed = await idiomStore.remove(id);
    if (!removed) {
      return withCors(NextResponse.json({ message: "Not found" }, { status: 404 }), request);
    }
    return withCors(new NextResponse(null, { status: 204 }), request);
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
