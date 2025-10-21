import { promises as fs } from "fs";
import path from "path";
import { IdiomEntry, IdiomStatus } from "@/types/idiom";

const DATA_FILE = path.join(process.cwd(), "data", "idioms.json");

const sortByUpdated = (items: IdiomEntry[]): IdiomEntry[] =>
  [...items].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );

const ensureDataFile = async (): Promise<void> => {
  try {
    await fs.access(DATA_FILE);
  } catch {
    const initial: IdiomEntry[] = [];
    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(initial, null, 2), "utf-8");
  }
};

const readAll = async (): Promise<IdiomEntry[]> => {
  await ensureDataFile();
  const content = await fs.readFile(DATA_FILE, "utf-8");
  const data = JSON.parse(content) as IdiomEntry[];
  return data.map((entry) => ({ ...entry }));
};

const writeAll = async (items: IdiomEntry[]): Promise<void> => {
  await fs.writeFile(DATA_FILE, JSON.stringify(sortByUpdated(items), null, 2), "utf-8");
};

const matchesSearch = (entry: IdiomEntry, search?: string): boolean => {
  if (!search) {
    return true;
  }
  const value = search.trim().toLowerCase();
  if (value.length === 0) {
    return true;
  }
  const phrase = entry.phrase.toLowerCase();
  const emojis = entry.emojis.join("").toLowerCase();
  return phrase.includes(value) || emojis.includes(value);
};

export const idiomStore = {
  async list(status?: IdiomStatus, search?: string): Promise<IdiomEntry[]> {
    const items = await readAll();
    const filtered = items.filter((item) => {
      if (status && item.status !== status) {
        return false;
      }
      return matchesSearch(item, search);
    });
    return sortByUpdated(filtered);
  },

  async findById(id: string): Promise<IdiomEntry | undefined> {
    const items = await readAll();
    return items.find((item) => item.id === id);
  },

  async add(entry: Omit<IdiomEntry, "id" | "createdAt" | "updatedAt">): Promise<IdiomEntry> {
    const nowIso = new Date().toISOString();
    const fullEntry: IdiomEntry = {
      ...entry,
      id: `idiom-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    const items = await readAll();
    items.push(fullEntry);
    await writeAll(items);
    return fullEntry;
  },

  async update(
    id: string,
    changes: Partial<Pick<IdiomEntry, "phrase" | "emojis" | "status">>,
  ): Promise<IdiomEntry | undefined> {
    const items = await readAll();
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) {
      return undefined;
    }
    const updated: IdiomEntry = {
      ...items[index],
      phrase: changes.phrase !== undefined ? changes.phrase : items[index].phrase,
      emojis: changes.emojis !== undefined ? changes.emojis : items[index].emojis,
      status: changes.status !== undefined ? changes.status : items[index].status,
      updatedAt: new Date().toISOString(),
    };
    items[index] = updated;
    await writeAll(items);
    return updated;
  },

  async updateStatus(id: string, status: IdiomStatus): Promise<IdiomEntry | undefined> {
    return idiomStore.update(id, { status });
  },

  async remove(id: string): Promise<boolean> {
    const items = await readAll();
    const next = items.filter((item) => item.id !== id);
    if (next.length === items.length) {
      return false;
    }
    await writeAll(next);
    return true;
  },

  async replaceAll(entries: IdiomEntry[]): Promise<void> {
    await writeAll(entries);
  },
};
