"use client";

import { FormEvent, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EmojiSelector } from "@/components/emoji/emoji-selector";
import { idiomClient } from "@/lib/idiom-client";
import { splitGraphemes } from "@/lib/grapheme";
import { IdiomEntry } from "@/types/idiom";
import { toast } from "sonner";

interface AddIdiomFormProps {
  onCreated?: (entry: IdiomEntry) => void;
}

export const AddIdiomForm = ({ onCreated }: AddIdiomFormProps) => {
  const [phrase, setPhrase] = useState("");
  const [emojiInput, setEmojiInput] = useState("");
  const [loading, setLoading] = useState(false);

  const emojiUnits = useMemo(() => splitGraphemes(emojiInput), [emojiInput]);
  const phraseUnits = useMemo(() => splitGraphemes(phrase), [phrase]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) {
      return;
    }
    if (phraseUnits.length === 0) {
      toast.error("请输入成语");
      return;
    }
    if (emojiUnits.length !== phraseUnits.length) {
      toast.error("Emoji 数量需要与字数一致");
      return;
    }
    try {
      setLoading(true);
      const created = await idiomClient.create({
        phrase: phrase.trim(),
        emojis: emojiUnits,
      });
      toast.success("词条已提交，等待审批");
      setPhrase("");
      setEmojiInput("");
      onCreated?.(created);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "提交失败");
    } finally {
      setLoading(false);
    }
  };

  const removeEmojiAt = (index: number) => {
    setEmojiInput((prev) => {
      const units = splitGraphemes(prev);
      units.splice(index, 1);
      return units.join("");
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>添加词库</CardTitle>
        <CardDescription>一个字对应一个 Emoji，请保证长度一致</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-2">
            <Label htmlFor="phrase">成语</Label>
            <Input
              id="phrase"
              value={phrase}
              onChange={(event) => setPhrase(event.target.value)}
              placeholder="例如：宁死不屈"
              required
            />
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="emojiInput">Emoji 序列</Label>
              <EmojiSelector onSelect={(emoji) => setEmojiInput((prev) => `${prev}${emoji}`)} />
            </div>
            <Textarea
              id="emojiInput"
              value={emojiInput}
              onChange={(event) => setEmojiInput(event.target.value)}
              placeholder="例如：🍋4️⃣🙅🏻‍♀️🍪"
              required
            />
            <div className="flex flex-wrap gap-2">
              {emojiUnits.map((emoji, index) => (
                <button
                  key={`${emoji}-${index}`}
                  type="button"
                  aria-label={`移除 ${emoji}`}
                  className="flex items-center gap-2 rounded-md border bg-secondary px-3 py-1 text-lg transition hover:border-destructive hover:bg-destructive/10"
                  onClick={() => removeEmojiAt(index)}
                >
                  <span>{emoji}</span>
                  <span className="text-xs text-muted-foreground">移除</span>
                </button>
              ))}
            </div>
            <p className="text-sm text-muted-foreground">
              当前字数：{phraseUnits.length}，Emoji 数量：{emojiUnits.length}
            </p>
          </div>
          <Button type="submit" disabled={loading}>
            {loading ? "提交中..." : "提交词条"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};
