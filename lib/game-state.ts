import { ConnectProgress, GuessProgress } from "@/types/game";

export const CONNECT_STATE_KEY = "emoji-game-connect";
export const GUESS_STATE_KEY = "emoji-game-guess";

export const defaultConnectProgress: ConnectProgress = {
  completedIds: [],
  mistakes: 0,
  sequence: [],
};

export const defaultGuessProgress: GuessProgress = {
  currentId: null,
  attemptsUsed: 0,
  solvedIds: [],
  failedIds: [],
};
