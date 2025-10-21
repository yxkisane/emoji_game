"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const HomeScreen = () => {
  return (
    <div className="flex flex-col gap-10">
      <section className="flex flex-col gap-6 rounded-2xl border bg-card p-8 shadow-sm">
        <div className="flex flex-col gap-4">
          <h1 className="text-4xl font-bold">成语 Emoji 连线游戏</h1>
          <p className="text-muted-foreground text-lg">
            体验连线与猜测两种玩法，挑战成语与 Emoji 的脑洞组合，并支持在线提交词库与后台审批。
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/game/connect">进入连线模式</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/game/guess">进入猜测模式</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/idioms/add">提交词库</Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="/admin">后台审批</Link>
          </Button>
        </div>
      </section>
      <section className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>连线模式</CardTitle>
            <CardDescription>匹配词语与 Emoji，锻炼记忆与反应力。</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            正确连线所有词条即可过关，支持错误统计与进度本地缓存，刷新后也不会丢失记录。
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>猜测模式</CardTitle>
            <CardDescription>根据 Emoji 还原成语含义。</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            每题最多尝试三次，系统会统计正确与失败的题目，帮助复盘错题与学习效果。
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>词库生态</CardTitle>
            <CardDescription>支持提交、审批与实时同步。</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            用户可以提交符合规则的 Emoji 组合，管理员在后台审批后即可发布到前台词库中。
          </CardContent>
        </Card>
      </section>
    </div>
  );
};
