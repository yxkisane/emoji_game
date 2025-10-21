"use client";

import { useCallback, useEffect, useState } from "react";
import { idiomClient } from "@/lib/idiom-client";
import { IdiomEntry } from "@/types/idiom";
import { toast } from "sonner";

interface UseApprovedIdiomsReturn {
  idioms: IdiomEntry[];
  loading: boolean;
  refresh: () => Promise<void>;
}

export const useApprovedIdioms = (): UseApprovedIdiomsReturn => {
  const [idioms, setIdioms] = useState<IdiomEntry[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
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
    void load();
  }, [load]);

  return {
    idioms,
    loading,
    refresh: load,
  };
};
