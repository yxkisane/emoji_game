import Link from "next/link";
import { AddIdiomForm } from "@/components/home/add-idiom-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function AddIdiomRoute() {
  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-8 px-6 py-12">
      <section className="flex flex-col gap-4">
        <h1 className="text-4xl font-bold">提交新的 Emoji 成语</h1>
        <p className="text-muted-foreground text-lg">
          提交后词条会进入待审批列表，审核通过即可在游戏中使用。请确保成语字数与 Emoji 数量完全一致。
        </p>
        <div>
          <Button asChild variant="outline">
            <Link href="/">返回首页</Link>
          </Button>
        </div>
      </section>
      <AddIdiomForm />
      <Card>
        <CardHeader>
          <CardTitle>提交提示</CardTitle>
          <CardDescription>帮助管理员快速审核你的词条</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>• 每个字请对应一个 Emoji，建议选择寓意清晰的图标。</p>
          <p>• 避免重复提交已存在的成语，管理员可在后台直接审批。</p>
          <p>• 若需批量导入，可与管理员联系或提交 Issue。</p>
        </CardContent>
      </Card>
    </main>
  );
}
