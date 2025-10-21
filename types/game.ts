import { IdiomEntry } from "@/types/idiom";

export type GameMode = "connect" | "guess";

export interface GameData {
  approvedIdioms: IdiomEntry[];
}

export interface ConnectProgress {
  completedIds: string[];
  mistakes: number;
  sequence: string[];
}

export interface GuessProgress {
  currentId: string | null;
  attemptsUsed: number;
  solvedIds: string[];
  failedIds: string[];
}
