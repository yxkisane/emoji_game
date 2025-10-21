"use client";

import { Dispatch, SetStateAction, useEffect, useState } from "react";

type UsePersistentStateReturn<T> = [T, Dispatch<SetStateAction<T>>];

export const usePersistentState = <T>(
  key: string,
  initialValue: T,
): UsePersistentStateReturn<T> => {
  const [value, setValue] = useState<T>(initialValue);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const stored = window.localStorage.getItem(key);
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as T;
        setValue(parsed);
      } catch {
        window.localStorage.removeItem(key);
      }
    }
  }, [key]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    window.localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);

  return [value, setValue];
};
