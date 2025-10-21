"use client";

import {
  Dispatch,
  SetStateAction,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { IdiomEntry } from "@/types/idiom";
import { ConnectProgress } from "@/types/game";
import { toast } from "sonner";

interface ConnectModeProps {
  idioms: IdiomEntry[];
  progress: ConnectProgress;
  onProgressChange: Dispatch<SetStateAction<ConnectProgress>>;
}

type EmojiOption = {
  id: string;
  display: string;
};

type ConnectionLine = {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  status: "completed" | "preview";
};

const ROUND_SIZE = 10;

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

export const ConnectMode = ({ idioms, progress, onProgressChange }: ConnectModeProps) => {
  const [leftSelection, setLeftSelection] = useState<string | null>(null);
  const [rightSelection, setRightSelection] = useState<string | null>(null);
  const [lines, setLines] = useState<ConnectionLine[]>([]);
  const [svgSize, setSvgSize] = useState({ width: 0, height: 0 });
  const containerRef = useRef<HTMLDivElement | null>(null);
  const leftRefs = useRef(new Map<string, HTMLButtonElement>());
  const rightRefs = useRef(new Map<string, HTMLButtonElement>());

  const idiomLookup = useMemo(() => {
    const map = new Map<string, IdiomEntry>();
    idioms.forEach((item) => {
      map.set(item.id, item);
    });
    return map;
  }, [idioms]);

  const roundIdioms = useMemo(() => {
    const items: IdiomEntry[] = [];
    progress.sequence.forEach((id) => {
      const entry = idiomLookup.get(id);
      if (entry) {
        items.push(entry);
      }
    });
    return items;
  }, [idiomLookup, progress.sequence]);

  const roundIds = useMemo(() => new Set(roundIdioms.map((item) => item.id)), [roundIdioms]);

  const completedSet = useMemo(
    () => new Set(progress.completedIds.filter((id) => roundIds.has(id))),
    [progress.completedIds, roundIds],
  );

  const emojiOptions = useMemo<EmojiOption[]>(() => {
    const options = roundIdioms.map((item) => ({
      id: item.id,
      display: item.emojis.join(""),
    }));
    return shuffle(options);
  }, [roundIdioms]);

  const relevantCompleted = useMemo(
    () => progress.completedIds.filter((id) => roundIds.has(id)),
    [progress.completedIds, roundIds],
  );

  const resetSelections = () => {
    setLeftSelection(null);
    setRightSelection(null);
  };

  const handleMatch = (phraseId: string, emojiId: string) => {
    if (phraseId === emojiId) {
      if (completedSet.has(phraseId)) {
        toast.info("该成语已经完成");
        resetSelections();
        return;
      }
      onProgressChange((prev) => ({
        completedIds: prev.completedIds.includes(phraseId)
          ? prev.completedIds
          : [...prev.completedIds, phraseId],
        mistakes: prev.mistakes,
        sequence: prev.sequence,
      }));
      toast.success("连线成功");
      resetSelections();
    } else {
      toast.error("连线错误，再试一次");
      onProgressChange((prev) => ({
        completedIds: [...prev.completedIds],
        mistakes: prev.mistakes + 1,
        sequence: prev.sequence,
      }));
      resetSelections();
    }
  };

  const handleLeftSelect = (phraseId: string) => {
    if (completedSet.has(phraseId)) {
      toast.info("该成语已经完成");
      return;
    }
    const nextLeft = leftSelection === phraseId ? null : phraseId;
    setLeftSelection(nextLeft);
    if (nextLeft && rightSelection) {
      handleMatch(nextLeft, rightSelection);
    }
  };

  const handleRightSelect = (emojiId: string) => {
    if (completedSet.has(emojiId)) {
      toast.info("该成语已经完成");
      return;
    }
    const nextRight = rightSelection === emojiId ? null : emojiId;
    setRightSelection(nextRight);
    if (leftSelection && nextRight) {
      handleMatch(leftSelection, nextRight);
    }
  };

  const completedAll = completedSet.size === roundIdioms.length && roundIdioms.length > 0;

  const updateLines = useCallback(() => {
    const container = containerRef.current;
    if (!container) {
      setLines([]);
      setSvgSize({ width: 0, height: 0 });
      return;
    }

    const containerRect = container.getBoundingClientRect();

    const getLinePoint = (element: HTMLButtonElement | undefined, side: "left" | "right") => {
      if (!element) {
        return null;
      }
      const rect = element.getBoundingClientRect();
      return {
        x:
          side === "left"
            ? rect.left - containerRect.left
            : rect.right - containerRect.left,
        y: rect.top - containerRect.top + rect.height / 2,
      };
    };

    const nextLines: ConnectionLine[] = [];

    for (const id of relevantCompleted) {
      const start = getLinePoint(leftRefs.current.get(id), "right");
      const end = getLinePoint(rightRefs.current.get(id), "left");
      if (start && end) {
        nextLines.push({
          id: `completed-${id}`,
          x1: start.x,
          y1: start.y,
          x2: end.x,
          y2: end.y,
          status: "completed",
        });
      }
    }

    if (leftSelection && rightSelection) {
      const start = getLinePoint(leftRefs.current.get(leftSelection), "right");
      const end = getLinePoint(rightRefs.current.get(rightSelection), "left");
      if (start && end && !(completedSet.has(leftSelection) && leftSelection === rightSelection)) {
        nextLines.push({
          id: `preview-${leftSelection}-${rightSelection}`,
          x1: start.x,
          y1: start.y,
          x2: end.x,
          y2: end.y,
          status: "preview",
        });
      }
    }

    setSvgSize({ width: containerRect.width, height: containerRect.height });
    setLines(nextLines);
  }, [completedSet, leftSelection, relevantCompleted, rightSelection]);

  useLayoutEffect(() => {
    updateLines();
  }, [updateLines]);

  useEffect(() => {
    const handle = () => updateLines();
    window.addEventListener("resize", handle);
    return () => window.removeEventListener("resize", handle);
  }, [updateLines]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver(() => {
      updateLines();
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [updateLines]);

  useEffect(() => {
    if (roundIdioms.length === 0) {
      setLines([]);
      setSvgSize({ width: 0, height: 0 });
    }
  }, [roundIdioms.length]);

  const handleResetProgress = () => {
    resetSelections();
    onProgressChange((prev) => ({
      completedIds: [],
      mistakes: 0,
      sequence: prev.sequence,
    }));
    toast.info("已重置当前进度");
  };

  const handleNextRound = () => {
    if (idioms.length === 0) {
      toast.info("暂无可用词语");
      return;
    }
    const availableIds = idioms.map((item) => item.id);
    const targetSize = Math.min(ROUND_SIZE, availableIds.length);
    if (targetSize === 0) {
      toast.info("暂无可用词语");
      return;
    }
    let nextSequence = shuffle(availableIds).slice(0, targetSize);
    if (nextSequence.length === 0) {
      toast.info("暂无可用词语");
      return;
    }
    if (nextSequence.length === progress.sequence.length) {
      let attempts = 0;
      while (attempts < 3 && nextSequence.every((value, index) => value === progress.sequence[index])) {
        nextSequence = shuffle(availableIds).slice(0, targetSize);
        attempts += 1;
      }
    }
    resetSelections();
    onProgressChange({
      completedIds: [],
      mistakes: 0,
      sequence: nextSequence,
    });
    toast.success("新的一轮开始啦，继续加油！");
  };

  if (roundIdioms.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>暂无可用的连线题目</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">请刷新词库或等待管理员审核新的成语。</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="relative -mx-4 px-4 pb-2 sm:mx-0 sm:px-0">
        <div className="overflow-x-auto pb-4">
          <div
            ref={containerRef}
            className="relative flex min-w-max flex-row flex-nowrap items-start gap-6 lg:gap-16"
          >
            <Card className="z-0 flex w-[8rem] flex-none flex-col sm:w-[12rem] lg:w-auto lg:flex-1">
              <CardHeader>
                <CardTitle>词语</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                {roundIdioms.map((idiom) => {
                  const isSelected = leftSelection === idiom.id;
                  const isCompleted = completedSet.has(idiom.id);
                  return (
                    <Button
                      key={idiom.id}
                      ref={(node) => {
                        if (node) {
                          leftRefs.current.set(idiom.id, node);
                        } else {
                          leftRefs.current.delete(idiom.id);
                        }
                      }}
                      variant={isCompleted ? "secondary" : isSelected ? "default" : "outline"}
                      className="justify-center px-3 py-2 text-sm text-center sm:px-4 sm:text-base"
                      onClick={() => handleLeftSelect(idiom.id)}
                    >
                      <span className="w-full text-center">{idiom.phrase}</span>
                    </Button>
                  );
                })}
              </CardContent>
            </Card>
            <Card className="z-0 flex w-[13rem] flex-none flex-col sm:w-[16rem] lg:w-auto lg:flex-1">
              <CardHeader>
                <CardTitle>Emoji</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                {emojiOptions.map((option) => {
                  const isSelected = rightSelection === option.id;
                  const isCompleted = completedSet.has(option.id);
                  return (
                    <Button
                      key={option.id}
                      ref={(node) => {
                        if (node) {
                          rightRefs.current.set(option.id, node);
                        } else {
                          rightRefs.current.delete(option.id);
                        }
                      }}
                      variant={isCompleted ? "secondary" : isSelected ? "default" : "outline"}
                      className="justify-center px-3 py-2 text-2xl"
                      onClick={() => handleRightSelect(option.id)}
                    >
                      <span>{option.display}</span>
                    </Button>
                  );
                })}
              </CardContent>
            </Card>
            {svgSize.width > 0 && svgSize.height > 0 && (
              <svg
                className="pointer-events-none absolute inset-0 z-10 h-full w-full"
                width={svgSize.width}
                height={svgSize.height}
                viewBox={`0 0 ${svgSize.width} ${svgSize.height}`}
              >
                {lines.map((line) => (
                  <line
                    key={line.id}
                    x1={line.x1}
                    y1={line.y1}
                    x2={line.x2}
                    y2={line.y2}
                    stroke="#CCCCCC"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeDasharray={line.status === "preview" ? "10 6" : undefined}
                    opacity={line.status === "preview" ? 0.65 : 0.9}
                  />
                ))}
              </svg>
            )}
          </div>
        </div>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>进度</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-4">
          <span>
            已完成：{completedSet.size} / {roundIdioms.length}
          </span>
          <span>错误次数：{progress.mistakes}</span>
          {completedAll && (
            <span className="font-semibold text-green-600 dark:text-green-400">恭喜完成本轮！</span>
          )}
          <Button type="button" variant="outline" onClick={handleResetProgress}>
            重置当前轮次
          </Button>
          <Button type="button" onClick={handleNextRound} disabled={idioms.length === 0}>
            下一组随机题
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};
