"use client";

import { useMemo, useState } from "react";
import { emojiCatalogEntries } from "@/lib/emoji-catalog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";

interface EmojiSelectorProps {
  label?: string;
  onSelect: (emoji: string) => void;
}

export const EmojiSelector = ({ label = "选择 Emoji", onSelect }: EmojiSelectorProps) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    if (!query) {
      return emojiCatalogEntries;
    }
    const normalized = query.trim().toLowerCase();
    return emojiCatalogEntries.filter((entry) => {
      if (entry.char.includes(normalized)) {
        return true;
      }
      const name = entry.name ?? "";
      const nameMatch = name.toLowerCase().includes(normalized);
      const keywordMatch = (entry.keywords ?? []).some((keyword) => keyword.toLowerCase().includes(normalized));
      return nameMatch || keywordMatch;
    });
  }, [query]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline">
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>挑选 Emoji</DialogTitle>
          <DialogDescription>点击 Emoji 添加到当前词条</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索 Emoji..."
          />
          <div className="grid grid-cols-8 gap-2 max-h-80 overflow-y-auto">
            {filtered.map((entry, index) => {
              const name = entry.name ?? "";
              const keywordsText = (entry.keywords ?? []).join(", ");

              return (
                <HoverCard key={`${entry.char}-${index}`}>
                  <HoverCardTrigger asChild>
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(entry.char);
                        setOpen(false);
                      }}
                      className="flex items-center justify-center rounded-md border bg-background p-2 text-2xl transition hover:border-primary hover:bg-primary/10"
                      aria-label={`选择 ${name || entry.char}`}
                    >
                      <span className="text-2xl">{entry.char}</span>
                    </button>
                  </HoverCardTrigger>
                  <HoverCardContent className="space-y-1">
                    {name && <p className="text-sm font-medium">{name}</p>}
                    {keywordsText && (
                      <p className="text-sm text-muted-foreground leading-snug">{keywordsText}</p>
                    )}
                  </HoverCardContent>
                </HoverCard>
              );
            })}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
