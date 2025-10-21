"use client";

import {
  ClipboardEvent,
  Dispatch,
  FormEvent,
  SetStateAction,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { IdiomEntry } from "@/types/idiom";
import { GuessProgress } from "@/types/game";
import { splitGraphemes } from "@/lib/grapheme";
import { toast } from "sonner";

interface GuessModeProps {
  idioms: IdiomEntry[];
  progress: GuessProgress;
  onProgressChange: Dispatch<SetStateAction<GuessProgress>>;
}

const MAX_ATTEMPTS = 3;

const pickRandomId = (entries: IdiomEntry[]): string | null => {
  if (entries.length === 0) {
    return null;
  }
  const index = Math.floor(Math.random() * entries.length);
  return entries[index]?.id ?? null;
};

export const GuessMode = ({ idioms, progress, onProgressChange }: GuessModeProps) => {
  const remainingEntries = useMemo(
    () => idioms.filter((item) => !progress.solvedIds.includes(item.id) && !progress.failedIds.includes(item.id)),
    [idioms, progress.failedIds, progress.solvedIds],
  );

  const remainingIds = useMemo(() => remainingEntries.map((item) => item.id), [remainingEntries]);

  const activeId = useMemo(() => {
    if (progress.currentId && remainingIds.includes(progress.currentId)) {
      return progress.currentId;
    }
    return null;
  }, [progress.currentId, remainingIds]);

  const currentIdiom = idioms.find((item) => item.id === activeId);
  const [answers, setAnswers] = useState<string[]>([]);
  const lastIdRef = useRef<string | null>(null);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const pendingFocusIndexRef = useRef<number | null>(null);

  useEffect(() => {
    if (remainingIds.length === 0) {
      return;
    }
    if (!activeId) {
      const randomId = pickRandomId(remainingEntries);
      if (randomId) {
        onProgressChange((prev) => ({
          ...prev,
          currentId: randomId,
          attemptsUsed: 0,
        }));
      }
    }
  }, [activeId, onProgressChange, remainingEntries, remainingIds.length]);

  useEffect(() => {
    if (!currentIdiom) {
      return;
    }
    const expectedLength = splitGraphemes(currentIdiom.phrase).length;
    if (lastIdRef.current !== currentIdiom.id) {
      setAnswers(new Array(expectedLength).fill(""));
      pendingFocusIndexRef.current = 0;
      lastIdRef.current = currentIdiom.id;
    } else {
      setAnswers((prev) => (prev.length === expectedLength ? prev : new Array(expectedLength).fill("")));
    }
    if (progress.currentId !== currentIdiom.id) {
      onProgressChange((prev) => ({
        ...prev,
        currentId: currentIdiom.id,
        attemptsUsed: 0,
      }));
    }
  }, [currentIdiom, onProgressChange, progress.currentId]);

  const applyCharacters = useCallback((characters: string[], startIndex: number) => {
    setAnswers((prev) => {
      if (prev.length === 0) {
        pendingFocusIndexRef.current = null;
        return prev;
      }
      const next = [...prev];
      if (characters.length === 0) {
        next[startIndex] = "";
        pendingFocusIndexRef.current = startIndex;
        return next;
      }
      let cursor = startIndex;
      characters.forEach((char) => {
        if (cursor < next.length) {
          next[cursor] = char;
          cursor += 1;
        }
      });
      let focus = cursor;
      while (focus < next.length && next[focus]) {
        focus += 1;
      }
      if (focus >= next.length) {
        focus = next.length - 1;
      }
      pendingFocusIndexRef.current = Math.max(focus, 0);
      return next;
    });
  }, []);

  const unsolvedCount = useMemo(
    () =>
      idioms.filter((item) => !progress.solvedIds.includes(item.id) && !progress.failedIds.includes(item.id)).length,
    [idioms, progress.failedIds, progress.solvedIds],
  );

  const handleChange = (value: string, index: number) => {
    const characters = splitGraphemes(value).filter((char) => char !== "\u200b" && char !== "\ufeff");
    applyCharacters(characters, index);
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>, index: number) => {
    event.preventDefault();
    const text = event.clipboardData?.getData("text") ?? "";
    if (!text) {
      return;
    }
    const characters = splitGraphemes(text).filter((char) => char !== "\u200b" && char !== "\ufeff");
    applyCharacters(characters, index);
  };

  const moveToNext = (updated: GuessProgress) => {
    const remainingPool = idioms.filter(
      (item) => !updated.solvedIds.includes(item.id) && !updated.failedIds.includes(item.id),
    );
    const nextEntry = remainingPool.length > 0 ? remainingPool[Math.floor(Math.random() * remainingPool.length)] : null;
    const nextId = nextEntry?.id ?? null;
    onProgressChange((prev) => ({
      ...prev,
      ...updated,
      currentId: nextId,
      attemptsUsed: 0,
    }));
    if (nextEntry) {
      const length = splitGraphemes(nextEntry.phrase).length;
      setAnswers(new Array(length).fill(""));
      lastIdRef.current = nextEntry.id;
      pendingFocusIndexRef.current = 0;
    } else {
      setAnswers([]);
      lastIdRef.current = null;
      pendingFocusIndexRef.current = null;
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!currentIdiom) {
      return;
    }
    const attempt = answers.join("").trim();
    if (attempt.length === 0) {
      toast.error("请输入你的猜测");
      return;
    }
    if (attempt === currentIdiom.phrase) {
      toast.success("回答正确！");
      const updated: GuessProgress = {
        currentId: currentIdiom.id,
        attemptsUsed: 0,
        solvedIds: Array.from(new Set([...progress.solvedIds, currentIdiom.id])),
        failedIds: [...progress.failedIds],
      };
      moveToNext(updated);
    } else {
      const nextAttempts = progress.attemptsUsed + 1;
      if (nextAttempts >= MAX_ATTEMPTS) {
        toast.error(`未猜出，正确答案：${currentIdiom.phrase}`);
        const updated: GuessProgress = {
          currentId: currentIdiom.id,
          attemptsUsed: 0,
          solvedIds: [...progress.solvedIds],
          failedIds: Array.from(new Set([...progress.failedIds, currentIdiom.id])),
        };
        moveToNext(updated);
      } else {
        toast.error(`不正确，再试一次（剩余 ${MAX_ATTEMPTS - nextAttempts} 次机会）`);
        onProgressChange((prev) => ({
          ...prev,
          attemptsUsed: nextAttempts,
        }));
      }
    }
  };

  useEffect(() => {
    const targetIndex = pendingFocusIndexRef.current;
    if (targetIndex === null || targetIndex < 0) {
      return;
    }
    pendingFocusIndexRef.current = null;
    const node = inputRefs.current[targetIndex];
    if (node) {
      node.focus();
      node.select();
    }
  }, [answers]);

  if (!currentIdiom) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>猜测完成</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            {progress.solvedIds.length + progress.failedIds.length === 0
              ? "请先添加并审批词条"
              : "本轮所有成语已结束，欢迎继续挑战"}
          </p>
          <Button
            type="button"
            className="mt-4"
            onClick={() =>
              onProgressChange({
                currentId: null,
                attemptsUsed: 0,
                solvedIds: [],
                failedIds: [],
              })
            }
          >
            重新开始
          </Button>
        </CardContent>
      </Card>
    );
  }

  const emojiDisplay = currentIdiom.emojis.join("");
  const phraseUnits = splitGraphemes(currentIdiom.phrase);

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>猜成语</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="text-center text-4xl">{emojiDisplay}</div>
          <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            <div className="flex flex-wrap justify-center gap-2">
              {phraseUnits.map((_, index) => (
                <Input
                  key={`guess-${index}`}
                  ref={(node) => {
                    inputRefs.current[index] = node;
                  }}
                  className="h-12 w-12 text-center text-xl"
                  value={answers[index] ?? ""}
                  onChange={(event) => handleChange(event.target.value, index)}
                  onPaste={(event) => handlePaste(event, index)}
                  inputMode="text"
                />
              ))}
            </div>
            <Button type="submit">提交答案</Button>
          </form>
          <p className="text-sm text-muted-foreground text-center">
            剩余机会：{MAX_ATTEMPTS - progress.attemptsUsed} / {MAX_ATTEMPTS} | 未完成词条：{unsolvedCount}
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
