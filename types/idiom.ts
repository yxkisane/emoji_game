export type IdiomStatus = "pending" | "approved" | "rejected";

export interface IdiomEntry {
  id: string;
  phrase: string;
  emojis: string[];
  status: IdiomStatus;
  createdAt: string;
  updatedAt: string;
}
