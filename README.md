## 成语 Emoji 连线游戏

基于 Next.js + TypeScript + shadcn/ui 构建的网页游戏，支持 Emoji 连线与猜成语两种玩法，并内置词库管理后台。

### 功能特性
- 连线模式：左右两列匹配词语和对应的 Emoji，全部配对通关。
- 猜测模式：根据 Emoji 猜成语，每题 3 次机会，统计答对与失败的题目。
- 词库管理：前台可提交新词条，后台审批后实时同步到游戏。
- 本地持久化：玩家进度使用 LocalStorage 保存，刷新后仍可继续。
- API 服务：基于 Next.js Route Handler，词库数据持久化到 `data/idioms.json`。

### 环境配置
复制 `.env.example` 为 `.env.local`，并根据实际环境调整：

```
NEXT_PUBLIC_API_BASE_URL=http://localhost:3000
CORS_ALLOWED_ORIGIN=http://localhost:3000
```

前后端都会使用该地址调用接口，API 默认开放跨域访问。

### 开发

```bash
pnpm install
pnpm dev
```

访问 `http://localhost:3000` 体验首页与游戏，访问 `http://localhost:3000/admin` 进入后台审批页面。

### 构建与生产

```bash
pnpm build
pnpm start
```

### 目录结构

- `app/`：Next.js 路由、页面与 API。
- `components/`：shadcn/ui 组件扩展与业务组件。
- `data/idioms.json`：词库持久化文件。
- `lib/`：配置、客户端请求与工具函数。
- `types/`：统一的 TypeScript 类型定义。
