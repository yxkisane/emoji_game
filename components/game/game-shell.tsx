"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { ConnectMode } from "@/components/game/connect-mode";
import { GuessMode } from "@/components/game/guess-mode";
import { idiomClient } from "@/lib/idiom-client";
import { usePersistentState } from "@/hooks/use-persistent-state";
import { ConnectProgress, GameMode, GuessProgress } from "@/types/game";
import { IdiomEntry } from "@/types/idiom";
import { toast } from "sonner";

const CONNECT_STATE_KEY = "emoji-game-connect";
const GUESS_STATE_KEY = "emoji-game-guess";

const defaultConnect: ConnectProgress = {
  completedIds: [],
  mistakes: 0,
  sequence: [],
};

const defaultGuess: GuessProgress = {
  currentId: null,
  attemptsUsed: 0,
  solvedIds: [],
  failedIds: [],
};

interface GameShellProps {
  mode: GameMode;
  onModeChange: (mode: GameMode) => void;
}

export const GameShell = ({ mode, onModeChange }: GameShellProps) => {
  const [idioms, setIdioms] = useState<IdiomEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [connectProgress, setConnectProgress] = usePersistentState(CONNECT_STATE_KEY, defaultConnect);
  const [guessProgress, setGuessProgress] = usePersistentState(GUESS_STATE_KEY, defaultGuess);

  const fetchIdioms = useCallback(async () => {
    try {
      setLoading(true);
  const data = await idiomClient.list({ status: "approved" });
      setIdioms(data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "加载词库失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchIdioms();
  }, [fetchIdioms]);

  const validIdSet = useMemo(() => new Set(idioms.map((item) => item.id)), [idioms]);

  useEffect(() => {
    const arraysEqual = (a: string[], b: string[]) =>
      a.length === b.length && a.every((value, index) => value === b[index]);

    setConnectProgress((prev) => {
      const filteredCompleted = prev.completedIds.filter((id) => validIdSet.has(id));
      const filteredSequence = prev.sequence.filter((id) => validIdSet.has(id));
      if (arraysEqual(filteredCompleted, prev.completedIds) && arraysEqual(filteredSequence, prev.sequence)) {
        return prev;
      }
      return {
        completedIds: filteredCompleted,
        mistakes: prev.mistakes,
        sequence: filteredSequence,
      };
    });

    setGuessProgress((prev) => {
      const filteredSolved = prev.solvedIds.filter((id) => validIdSet.has(id));
      const filteredFailed = prev.failedIds.filter((id) => validIdSet.has(id));
      const currentId = prev.currentId && validIdSet.has(prev.currentId) ? prev.currentId : null;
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
  }, [setConnectProgress, setGuessProgress, validIdSet]);

  return (
    <Tabs
      value={mode}
      onValueChange={(value: string) => onModeChange(value as GameMode)}
      className="flex flex-col gap-6"
    >
      <div className="flex items-center justify-between gap-4">
        <TabsList>
          <TabsTrigger value="connect">连线模式</TabsTrigger>
          <TabsTrigger value="guess">猜测模式</TabsTrigger>
        </TabsList>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onModeChange(mode === "connect" ? "guess" : "connect")}
          >
            切换到{mode === "connect" ? "猜测模式" : "连线模式"}
          </Button>
          <Button type="button" onClick={() => void fetchIdioms()} disabled={loading}>
            {loading ? "加载中..." : "刷新词库"}
          </Button>
        </div>
      </div>
      <TabsContent value="connect" hidden={mode !== "connect"}>
        <ConnectMode idioms={idioms} progress={connectProgress} onProgressChange={setConnectProgress} />
      </TabsContent>
      <TabsContent value="guess" hidden={mode !== "guess"}>
        <GuessMode idioms={idioms} progress={guessProgress} onProgressChange={setGuessProgress} />
      </TabsContent>
    </Tabs>
  );
};
