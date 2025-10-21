import emojiData from "@/data/emoji-catalog.json" assert { type: "json" };

type EmojiCatalogEntry = {
  char: string;
  name: string;
  keywords: string[];
};

const typedEmojiData = emojiData as EmojiCatalogEntry[];

export const emojiCatalog: ReadonlyArray<string> = typedEmojiData.map((item) => item.char);

export const emojiCatalogEntries: ReadonlyArray<EmojiCatalogEntry> = typedEmojiData;
