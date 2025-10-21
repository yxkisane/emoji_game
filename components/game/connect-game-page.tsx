"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ConnectMode } from "@/components/game/connect-mode";
import { useApprovedIdioms } from "@/hooks/use-approved-idioms";
import { usePersistentState } from "@/hooks/use-persistent-state";
import { CONNECT_STATE_KEY, defaultConnectProgress } from "@/lib/game-state";
import { IdiomEntry } from "@/types/idiom";

const ROUND_SIZE = 10;

const arraysEqual = (a: string[], b: string[]) =>
  a.length === b.length && a.every((value, index) => value === b[index]);

const shuffle = <T,>(items: readonly T[]): T[] => {
  const buffer = [...items];
  for (let index = buffer.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    const temp = buffer[index];
    buffer[index] = buffer[swapIndex];
    buffer[swapIndex] = temp;
  }
  return buffer;
};

export const ConnectGamePage = () => {
  const { idioms, loading, refresh } = useApprovedIdioms();
  const [progress, setProgress] = usePersistentState(CONNECT_STATE_KEY, defaultConnectProgress);

  useEffect(() => {
    if (idioms.length === 0) {
      setProgress((prev) => {
        if (prev.completedIds.length === 0 && prev.mistakes === 0 && prev.sequence.length === 0) {
          return prev;
        }
        return defaultConnectProgress;
      });
      return;
    }

    const allIds = idioms.map((item: IdiomEntry) => item.id);
    const validIds = new Set(allIds);

    setProgress((prev) => {
      const filteredCompleted = prev.completedIds.filter((id) => validIds.has(id));
      const uniqueSequence = Array.from(new Set(prev.sequence.filter((id) => validIds.has(id))));
      const targetSize = Math.min(ROUND_SIZE, allIds.length);

      let nextSequence = uniqueSequence.slice(0, targetSize);
      if (nextSequence.length < targetSize) {
        const remaining = allIds.filter((id) => !nextSequence.includes(id));
        if (remaining.length > 0) {
          const needed = targetSize - nextSequence.length;
          nextSequence = [...nextSequence, ...shuffle(remaining).slice(0, needed)];
        }
      }
      if (nextSequence.length === 0 && targetSize > 0) {
        nextSequence = shuffle(allIds).slice(0, targetSize);
      }

      const normalizedCompleted = filteredCompleted.filter((id) => nextSequence.includes(id));

      const sequenceChanged = !arraysEqual(nextSequence, prev.sequence);
      const completedChanged = !arraysEqual(normalizedCompleted, prev.completedIds);

      if (!sequenceChanged && !completedChanged) {
        return prev;
      }

      return {
        completedIds: normalizedCompleted,
        mistakes: sequenceChanged ? 0 : prev.mistakes,
        sequence: nextSequence,
      };
    });
  }, [idioms, setProgress]);

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>连线模式</CardTitle>
          <CardDescription>将词语与对应的 Emoji 完整连线即可通关。</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-4">
          <Button asChild variant="outline">
            <Link href="/">返回首页</Link>
          </Button>
          <span>当前词库：{idioms.length} 条</span>
          <Button type="button" onClick={() => void refresh()} disabled={loading}>
            {loading ? "加载中..." : "刷新词库"}
          </Button>
        </CardContent>
      </Card>
      <ConnectMode idioms={idioms} progress={progress} onProgressChange={setProgress} />
    </div>
  );
};
