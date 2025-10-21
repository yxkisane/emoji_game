"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { GuessMode } from "@/components/game/guess-mode";
import { useApprovedIdioms } from "@/hooks/use-approved-idioms";
import { usePersistentState } from "@/hooks/use-persistent-state";
import { GUESS_STATE_KEY, defaultGuessProgress } from "@/lib/game-state";
import { IdiomEntry } from "@/types/idiom";

const arraysEqual = (a: string[], b: string[]) =>
  a.length === b.length && a.every((value, index) => value === b[index]);

export const GuessGamePage = () => {
  const { idioms, loading, refresh } = useApprovedIdioms();
  const [progress, setProgress] = usePersistentState(GUESS_STATE_KEY, defaultGuessProgress);

  useEffect(() => {
    const validIds = new Set(idioms.map((item: IdiomEntry) => item.id));
    setProgress((prev) => {
      const filteredSolved = prev.solvedIds.filter((id) => validIds.has(id));
      const filteredFailed = prev.failedIds.filter((id) => validIds.has(id));
      const currentId = prev.currentId && validIds.has(prev.currentId) ? prev.currentId : null;
      if (
        arraysEqual(filteredSolved, prev.solvedIds) &&
        arraysEqual(filteredFailed, prev.failedIds) &&
        currentId === prev.currentId
      ) {
        return prev;
      }
      return {
        currentId,
        attemptsUsed: prev.attemptsUsed,
        solvedIds: filteredSolved,
        failedIds: filteredFailed,
      };
    });
  }, [idioms, setProgress]);

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>猜测模式</CardTitle>
          <CardDescription>根据 Emoji 猜出成语，每题最多尝试三次。</CardDescription>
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
      <GuessMode idioms={idioms} progress={progress} onProgressChange={setProgress} />
    </div>
  );
};
