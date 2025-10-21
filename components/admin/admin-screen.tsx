"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { EmojiSelector } from "@/components/emoji/emoji-selector";
import { idiomClient } from "@/lib/idiom-client";
import { splitGraphemes } from "@/lib/grapheme";
import { IdiomEntry, IdiomStatus } from "@/types/idiom";
import { toast } from "sonner";

const STATUS_ORDER: IdiomStatus[] = ["pending", "approved", "rejected"];

const statusLabel: Record<IdiomStatus, string> = {
  pending: "待审批",
  approved: "已通过",
  rejected: "已驳回",
};

const statusVariant: Record<IdiomStatus, "default" | "secondary" | "destructive"> = {
  pending: "secondary",
  approved: "default",
  rejected: "destructive",
};

const PAGE_SIZE = 10;

type PageIndicator = number | "ellipsis";

const buildPaginationItems = (totalPages: number, currentPage: number): PageIndicator[] => {
  if (totalPages <= 1) {
    return [];
  }
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages = new Set<number>([
    1,
    2,
    totalPages - 1,
    totalPages,
    currentPage - 1,
    currentPage,
    currentPage + 1,
  ]);

  const sorted = Array.from(pages)
    .filter((page) => page >= 1 && page <= totalPages)
    .sort((a, b) => a - b);

  const result: PageIndicator[] = [];
  for (let index = 0; index < sorted.length; index += 1) {
    result.push(sorted[index]);
    const nextValue = sorted[index + 1];
    if (nextValue && nextValue - sorted[index] > 1) {
      result.push("ellipsis");
    }
  }

  return result;
};

export const AdminScreen = () => {
  const [entries, setEntries] = useState<IdiomEntry[]>([]);
  const [activeStatus, setActiveStatus] = useState<IdiomStatus>("pending");
  const [loading, setLoading] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [editingEntry, setEditingEntry] = useState<IdiomEntry | null>(null);
  const [editPhrase, setEditPhrase] = useState("");
  const [editEmojiInput, setEditEmojiInput] = useState("");
  const [editLoading, setEditLoading] = useState(false);
  const [deleteLoadingId, setDeleteLoadingId] = useState<string | null>(null);
  const [pageByStatus, setPageByStatus] = useState<Record<IdiomStatus, number>>({
    pending: 1,
    approved: 1,
    rejected: 1,
  });

  useEffect(() => {
    const handle = window.setTimeout(() => {
      setDebouncedSearch(searchValue.trim());
    }, 300);
    return () => window.clearTimeout(handle);
  }, [searchValue]);

  const fetchEntries = useCallback(async (search?: string) => {
    try {
      setLoading(true);
      const normalizedSearch = search && search.length > 0 ? search : undefined;
      const data = await idiomClient.list({ search: normalizedSearch });
      setEntries(data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "加载失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchEntries(debouncedSearch);
  }, [debouncedSearch, fetchEntries]);

  const entriesByStatus = useMemo(() => {
    const grouped: Record<IdiomStatus, IdiomEntry[]> = {
      pending: [],
      approved: [],
      rejected: [],
    };
    entries.forEach((entry) => {
      grouped[entry.status].push(entry);
    });
    return grouped;
  }, [entries]);

  const statusCounts = useMemo(() => {
    return {
      pending: entriesByStatus.pending.length,
      approved: entriesByStatus.approved.length,
      rejected: entriesByStatus.rejected.length,
    };
  }, [entriesByStatus]);

  useEffect(() => {
    setPageByStatus({ pending: 1, approved: 1, rejected: 1 });
  }, [debouncedSearch]);

  useEffect(() => {
    setPageByStatus((prev) => {
      let changed = false;
      const next = { ...prev };
      STATUS_ORDER.forEach((status) => {
        const total = statusCounts[status];
        const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
        const current = prev[status] ?? 1;
        const clamped = Math.min(current, pageCount);
        if (clamped !== current) {
          next[status] = clamped;
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [statusCounts]);

  const editPhraseUnits = useMemo(() => splitGraphemes(editPhrase), [editPhrase]);
  const editEmojiUnits = useMemo(() => splitGraphemes(editEmojiInput), [editEmojiInput]);

  const handleRefresh = useCallback(() => {
    void fetchEntries(debouncedSearch);
  }, [debouncedSearch, fetchEntries]);

  const updateEntryStatus = useCallback(
    async (id: string, status: IdiomStatus) => {
      try {
        await idiomClient.updateStatus(id, status);
        toast.success("状态已更新");
        await fetchEntries(debouncedSearch);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "更新失败");
      }
    },
    [debouncedSearch, fetchEntries],
  );

  const handlePageChange = useCallback((status: IdiomStatus, nextPage: number) => {
    setPageByStatus((prev) => {
      const clamped = Math.max(1, nextPage);
      if ((prev[status] ?? 1) === clamped) {
        return prev;
      }
      return { ...prev, [status]: clamped };
    });
  }, []);

  const openEdit = (entry: IdiomEntry) => {
    setEditingEntry(entry);
    setEditPhrase(entry.phrase);
    setEditEmojiInput(entry.emojis.join(""));
  };

  const closeEdit = () => {
    setEditingEntry(null);
    setEditPhrase("");
    setEditEmojiInput("");
  };

  const removeEmojiAt = (index: number) => {
    setEditEmojiInput((prev) => {
      const units = splitGraphemes(prev);
      units.splice(index, 1);
      return units.join("");
    });
  };

  const handleEditSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingEntry) {
      return;
    }
    if (editPhraseUnits.length === 0) {
      toast.error("请输入成语");
      return;
    }
    if (editEmojiUnits.length !== editPhraseUnits.length) {
      toast.error("Emoji 数量需要与字数一致");
      return;
    }
    try {
      setEditLoading(true);
      await idiomClient.update(editingEntry.id, {
        phrase: editPhrase.trim(),
        emojis: editEmojiUnits,
      });
      toast.success("词条已更新");
      closeEdit();
      await fetchEntries(debouncedSearch);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "更新失败");
    } finally {
      setEditLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      setDeleteLoadingId(id);
      await idiomClient.remove(id);
      toast.success("词条已删除");
      await fetchEntries(debouncedSearch);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "删除失败");
    } finally {
      setDeleteLoadingId(null);
    }
  };

  const formatDate = (value: string) => new Date(value).toLocaleString();

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>词库审批</CardTitle>
          <CardDescription>审批用户提交的 Emoji 成语词条</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-1 flex-col gap-2 md:flex-row md:items-center md:gap-4">
            <div className="text-sm text-muted-foreground">
              当前总数：{entries.length}，待审批：{statusCounts.pending}
            </div>
            <Input
              value={searchValue}
              onChange={(event) => setSearchValue(event.target.value)}
              placeholder="搜索成语或 Emoji"
              className="w-full max-w-xs"
            />
          </div>
          <Button type="button" onClick={handleRefresh} disabled={loading}>
            {loading ? "加载中..." : "刷新"}
          </Button>
        </CardContent>
      </Card>
      <Tabs value={activeStatus} onValueChange={(value: string) => setActiveStatus(value as IdiomStatus)}>
        <TabsList>
          {STATUS_ORDER.map((status) => (
            <TabsTrigger key={status} value={status}>
              {statusLabel[status]}
            </TabsTrigger>
          ))}
        </TabsList>
        {STATUS_ORDER.map((status) => {
          const statusEntries = entriesByStatus[status];
          const totalItems = statusEntries.length;
          const pageCount = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
          const storedPage = pageByStatus[status] ?? 1;
          const currentPage = Math.min(Math.max(storedPage, 1), pageCount);
          const pageStartIndex = (currentPage - 1) * PAGE_SIZE;
          const pageItems = statusEntries.slice(pageStartIndex, pageStartIndex + PAGE_SIZE);
          const paginationItems = buildPaginationItems(pageCount, currentPage);
          const goToPage = (page: number) => {
            const clamped = Math.min(Math.max(page, 1), pageCount);
            handlePageChange(status, clamped);
          };

          return (
            <TabsContent key={status} value={status} hidden={activeStatus !== status}>
              <Card>
                <CardHeader>
                  <CardTitle>{statusLabel[status]}</CardTitle>
                  <CardDescription>共 {statusCounts[status]} 条</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>成语</TableHead>
                        <TableHead>Emoji</TableHead>
                        <TableHead>状态</TableHead>
                        <TableHead>提交时间</TableHead>
                        <TableHead>更新时间</TableHead>
                        <TableHead className="text-right">操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {totalItems === 0 ? (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center text-muted-foreground">
                            暂无数据
                          </TableCell>
                        </TableRow>
                      ) : (
                        pageItems.map((entry) => (
                          <TableRow key={entry.id}>
                            <TableCell>{entry.phrase}</TableCell>
                            <TableCell className="text-2xl">{entry.emojis.join("")}</TableCell>
                            <TableCell>
                              <Badge variant={statusVariant[entry.status]}>{statusLabel[entry.status]}</Badge>
                            </TableCell>
                            <TableCell>{formatDate(entry.createdAt)}</TableCell>
                            <TableCell>{formatDate(entry.updatedAt)}</TableCell>
                            <TableCell className="flex flex-wrap justify-end gap-2">
                              <Button
                                type="button"
                                variant="outline"
                                disabled={entry.status === "approved"}
                                onClick={() => void updateEntryStatus(entry.id, "approved")}
                              >
                                通过
                              </Button>
                              <Button
                                type="button"
                                variant="destructive"
                                disabled={entry.status === "rejected"}
                                onClick={() => void updateEntryStatus(entry.id, "rejected")}
                              >
                                驳回
                              </Button>
                              <Button type="button" variant="outline" onClick={() => openEdit(entry)}>
                                编辑
                              </Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    type="button"
                                    variant="destructive"
                                    disabled={deleteLoadingId === entry.id}
                                  >
                                    {deleteLoadingId === entry.id ? "删除中..." : "删除"}
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>确认删除该词条？</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      删除后将无法恢复：{entry.phrase} / {entry.emojis.join("")}
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel disabled={deleteLoadingId === entry.id}>
                                      取消
                                    </AlertDialogCancel>
                                    <AlertDialogAction
                                      disabled={deleteLoadingId === entry.id}
                                      onClick={() => void handleDelete(entry.id)}
                                    >
                                      确认删除
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                    <TableCaption>
                      每页显示 {PAGE_SIZE} 条，审批后词条会立即同步到前台词库。
                    </TableCaption>
                  </Table>
                  {pageCount > 1 && (
                    <div className="mt-4 flex justify-center">
                      <Pagination>
                        <PaginationContent>
                          <PaginationItem>
                            <PaginationPrevious
                              href="#"
                              aria-disabled={currentPage === 1}
                              className={currentPage === 1 ? "pointer-events-none opacity-50" : undefined}
                              onClick={(event) => {
                                event.preventDefault();
                                if (currentPage > 1) {
                                  goToPage(currentPage - 1);
                                }
                              }}
                            />
                          </PaginationItem>
                          {paginationItems.map((item, index) => (
                            <PaginationItem key={`${status}-${item}-${index}`}>
                              {item === "ellipsis" ? (
                                <PaginationEllipsis />
                              ) : (
                                <PaginationLink
                                  href="#"
                                  isActive={item === currentPage}
                                  onClick={(event) => {
                                    event.preventDefault();
                                    goToPage(item);
                                  }}
                                >
                                  {item}
                                </PaginationLink>
                              )}
                            </PaginationItem>
                          ))}
                          <PaginationItem>
                            <PaginationNext
                              href="#"
                              aria-disabled={currentPage === pageCount}
                              className={currentPage === pageCount ? "pointer-events-none opacity-50" : undefined}
                              onClick={(event) => {
                                event.preventDefault();
                                if (currentPage < pageCount) {
                                  goToPage(currentPage + 1);
                                }
                              }}
                            />
                          </PaginationItem>
                        </PaginationContent>
                      </Pagination>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          );
        })}
      </Tabs>
      <Dialog
        open={editingEntry !== null}
        onOpenChange={(open) => {
          if (!open) {
            closeEdit();
          }
        }}
      >
        <DialogContent>
          <form className="flex flex-col gap-4" onSubmit={handleEditSubmit}>
            <DialogHeader>
              <DialogTitle>编辑词条</DialogTitle>
              <DialogDescription>调整文字与 Emoji 后保存即可立即生效。</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-2">
                <Label htmlFor="edit-phrase">成语</Label>
                <Input
                  id="edit-phrase"
                  value={editPhrase}
                  onChange={(event) => setEditPhrase(event.target.value)}
                  placeholder="请输入成语"
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="edit-emojis">Emoji 序列</Label>
                  <EmojiSelector onSelect={(emoji) => setEditEmojiInput((prev) => `${prev}${emoji}`)} />
                </div>
                <Textarea
                  id="edit-emojis"
                  value={editEmojiInput}
                  onChange={(event) => setEditEmojiInput(event.target.value)}
                  placeholder="请输入 Emoji 序列"
                  required
                />
                <div className="flex flex-wrap gap-2">
                  {editEmojiUnits.map((emoji, index) => (
                    <button
                      key={`${emoji}-${index}`}
                      type="button"
                      className="flex items-center gap-2 rounded-md border bg-secondary px-3 py-1 text-lg transition hover:border-destructive hover:bg-destructive/10"
                      onClick={() => removeEmojiAt(index)}
                    >
                      <span>{emoji}</span>
                      <span className="text-xs text-muted-foreground">移除</span>
                    </button>
                  ))}
                </div>
                <p className="text-sm text-muted-foreground">
                  当前字数：{editPhraseUnits.length}，Emoji 数量：{editEmojiUnits.length}
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeEdit} disabled={editLoading}>
                取消
              </Button>
              <Button type="submit" disabled={editLoading}>
                {editLoading ? "保存中..." : "保存修改"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
