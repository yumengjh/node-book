# 中小型综合实战：做一个带鉴权、数据库、上传能力的完整服务

到这里，这套教程其实已经把 Node.js 的主要地基都铺完了：

- 运行时认知、模块系统、事件循环
- 文件系统、Buffer、Stream、进程
- HTTP、框架、中间件、上传下载、WebSocket
- PostgreSQL、数据访问、认证授权、安全基础
- CLI、工程化、SSR / BFF、测试、日志、部署与性能

这一篇，我们要把这些能力真正收束成一个**中小型综合项目视角**。目标不是把所有代码都铺满，而是让你看到：当一个真实服务从 0 到 1 长出来时，前面学过的每个知识点到底会落在什么位置。

## 本篇目标

读完这篇，你应该能做到这些事：看懂一个中小型 Node.js 服务项目该怎么分层和拆目录，知道数据库、鉴权、上传、中间件、日志、配置、部署这些能力怎么串成一套完整服务，也能为自己动手做一个小型实战项目建立清晰蓝图。

## 本篇核心知识

本篇重点围绕这些内容展开：**项目分层、目录结构、配置管理、数据库设计、认证中间件、文件上传、静态与私有资源、日志与错误治理、接口边界、演进思路。**

## 项目目标：做一个“小型内容管理服务”

这个综合项目，我们可以把它设定成一个很典型、又足够贴近真实工作的服务：

### 功能范围

- 用户注册与登录
- JWT 鉴权
- 文章 CRUD
- 文章封面上传
- 当前用户个人资料接口
- 健康检查接口
- 基础日志和错误处理中间件

### 为什么选这个范围

因为它刚好能覆盖前面几章学过的大部分关键能力：

- 有数据库和关系建模
- 有认证与授权
- 有文件上传下载
- 有中间件和错误处理
- 有配置管理和日志
- 有可以继续扩展的空间

## 先看项目目录应该怎么拆

一个比较稳的中小型目录可以先像这样：

```text
content-service/
  src/
    app.ts
    server.ts
    config/
      env.ts
    db/
      pool.ts
    middlewares/
      auth.ts
      error.ts
      request-id.ts
      request-log.ts
    modules/
      auth/
        auth.controller.ts
        auth.service.ts
        auth.repository.ts
      users/
        users.controller.ts
        users.service.ts
        users.repository.ts
      posts/
        posts.controller.ts
        posts.service.ts
        posts.repository.ts
      uploads/
        uploads.controller.ts
        uploads.service.ts
    utils/
      password.ts
      response.ts
  uploads/
  sql/
    init.sql
```

### 这个结构最重要的意义是什么

不是“长得高级”，而是：

- 配置单独放
- 数据库连接单独放
- 中间件单独放
- 业务按模块拆
- 控制层、服务层、数据访问层逐步分开

这会让项目随着规模增长时，不至于所有代码最后都堆到 `server.ts` 里。

## 这个项目的数据模型可以怎么设计

### users 表

```sql
create table users (
  id bigint generated always as identity primary key,
  email text not null unique,
  nickname text not null,
  password_hash text not null,
  role text not null default 'user',
  avatar_url text,
  created_at timestamp not null default now()
);
```

### posts 表

```sql
create table posts (
  id bigint generated always as identity primary key,
  author_id bigint not null references users(id),
  title text not null,
  content text not null,
  cover_url text,
  created_at timestamp not null default now(),
  updated_at timestamp not null default now()
);
```

### 为什么这两张表已经够做一个完整 demo

因为它们已经能承载：

- 用户身份
- 用户角色
- 文章作者关系
- 封面上传后的资源地址

这个体量足以让你把数据库、鉴权和文件处理串起来。

## 请求链路应该怎么组织

可以先用一张图建立全局视角：

```text
浏览器 / App
      ↓
Express / Hono 服务入口
      ↓
请求 id 中间件
      ↓
日志中间件
      ↓
JSON body 解析
      ↓
认证中间件（按需）
      ↓
模块 controller
      ↓
service 组织业务逻辑
      ↓
repository 访问 PostgreSQL
      ↓
响应 / 错误处理中间件
```

这条链就是一个中小型服务最基础的骨架。

## 配置层应该先做什么

不要一开始就散落地读 `process.env`。更稳的方式是集中收口。

### TypeScript 示例：`config/env.ts`

```ts
export const env = {
  port: Number(process.env.PORT ?? 3000),
  jwtSecret: process.env.JWT_SECRET ?? 'dev-secret',
  uploadDir: process.env.UPLOAD_DIR ?? 'uploads',
  pgHost: process.env.PGHOST ?? '127.0.0.1',
  pgPort: Number(process.env.PGPORT ?? 5432),
  pgUser: process.env.PGUSER ?? 'postgres',
  pgPassword: process.env.PGPASSWORD ?? 'postgres',
  pgDatabase: process.env.PGDATABASE ?? 'content_service',
};
```

### 为什么这一步特别重要

因为它让配置读取变成一个明确入口，后面测试、部署和重构都会轻松很多。

## 数据访问层应该怎么做

repository 层的职责通常是：

- 专注 SQL 和数据读写
- 不直接关心 HTTP 请求细节
- 返回尽量清晰的数据结构

### `posts.repository.ts` 示例

```ts
import { pool } from '../db/pool';

export async function listPosts(limit: number, offset: number) {
  const result = await pool.query(
    `select posts.id, posts.title, posts.cover_url, users.nickname as author_name
     from posts
     join users on users.id = posts.author_id
     order by posts.created_at desc
     limit $1 offset $2`,
    [limit, offset],
  );

  return result.rows;
}

export async function createPost(authorId: number, title: string, content: string) {
  const result = await pool.query(
    `insert into posts (author_id, title, content)
     values ($1, $2, $3)
     returning id, author_id, title, content, cover_url, created_at`,
    [authorId, title, content],
  );

  return result.rows[0];
}
```

这里继续贯彻的仍然是之前那条主线：**参数化查询、分层、SQL 与 HTTP 分离。**

## 服务层应该承担什么

service 层更适合承担：

- 业务规则组合
- 权限判断
- 多步操作组织
- 事务边界

例如“创建文章并写操作日志”就更像 service 层该做的事，而不是 controller 或 repository 单独做。

### `posts.service.ts` 示例

```ts
import * as postsRepository from './posts.repository';

export async function createPostForUser(
  userId: number,
  input: { title: string; content: string },
) {
  const title = input.title.trim();
  const content = input.content.trim();

  if (title.length < 2) {
    throw new Error('title is too short');
  }

  if (content.length < 10) {
    throw new Error('content is too short');
  }

  return postsRepository.createPost(userId, title, content);
}
```

### 为什么这里不直接写在 controller 里

因为 controller 更适合做：

- 读请求参数
- 调 service
- 返回响应

而不是塞满业务规则和 SQL。

## 认证链路在这个项目里怎么落地

### 登录流程

```text
POST /auth/login
      ↓
查 users 表
      ↓
校验密码哈希
      ↓
签发 JWT
      ↓
返回 token
```

### 后续受保护接口

```text
请求带 Authorization: Bearer <token>
      ↓
auth 中间件验签
      ↓
把用户信息挂到 req.auth
      ↓
后续 controller / service 按需读身份信息
```

### `auth.ts` 中间件示例

```ts
import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';

export interface AuthPayload {
  userId: number;
  role: string;
}

export interface AuthedRequest extends Request {
  auth?: AuthPayload;
}

export function authMiddleware(
  req: AuthedRequest,
  res: Response,
  next: NextFunction,
): void {
  const authHeader = req.headers.authorization ?? '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7)
    : '';

  if (!token) {
    res.status(401).json({ message: 'missing token' });
    return;
  }

  try {
    req.auth = jwt.verify(token, env.jwtSecret) as AuthPayload;
    next();
  } catch {
    res.status(401).json({ message: 'invalid token' });
  }
}
```

## 文件上传在这个项目里怎么落地

### 目标

- 用户给文章上传封面图
- 文件落本地 `uploads/` 目录
- 数据库记录 `cover_url`

### 为什么这里能把前面很多知识点串起来

因为它同时涉及：

- multipart 解析
- 文件系统
- 路径处理
- 权限判断
- 数据库存储
- 响应结果返回

### 一个最小上传接口示例

```ts
app.post(
  '/posts/:id/cover',
  authMiddleware,
  upload.single('file'),
  async (req: AuthedRequest, res: Response) => {
    if (!req.file) {
      res.status(400).json({ message: 'file is required' });
      return;
    }

    const coverUrl = `/uploads/${req.file.filename}`;
    await postsRepository.updateCover(Number(req.params.id), coverUrl, req.auth!.userId);

    res.json({ coverUrl });
  },
);
```

这里你会非常明显地感受到：**上传并不是某个独立功能，而是中间件、权限、文件系统、数据库几层一起协作。**

## 日志和错误处理在综合项目里怎么落地

### 请求日志

至少应该有：

- request id
- 方法
- 路径
- 状态码
- 耗时

### 错误处理中间件

至少应该做到：

- 统一返回格式
- 把内部错误打进日志
- 不把敏感堆栈直接暴露给客户端

### 一个最小错误处理中间件示例

```ts
app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
  console.error({
    requestId: (req as any).requestId,
    error: err,
  });

  res.status(500).json({
    message: 'internal server error',
    requestId: (req as any).requestId,
  });
});
```

## 部署前最少要检查什么

对于这个中小型项目，至少要确认这些点：

- 环境变量齐全
- `/health` 可正常返回
- 数据库连接可用
- 上传目录可写
- JWT Secret 没有写死成默认值上线
- 错误日志能被看到
- 服务支持优雅停机

这不是“上线 checklist 的全部”，但已经足够说明：**真实项目最终是系统协作，而不只是业务功能集合。**

## 一个更完整的系统示意图

```text
浏览器 / App
   ↓
Node.js API 服务
   ├─ auth 中间件
   ├─ posts 模块
   ├─ uploads 模块
   ├─ users 模块
   └─ 日志 / 错误治理
   ↓
PostgreSQL
   ↓
uploads 目录（或对象存储）
```

这张图的价值在于帮你看清：项目一旦完整起来，前面学过的内容并不是分散知识点，而是一张相互协作的图。

## 为什么这个项目足以作为“从教程到实战”的桥梁

因为它已经覆盖了服务开发里的最核心组合：

- HTTP 接口
- 鉴权
- 数据库
- 文件上传
- 中间件
- 错误治理
- 配置和部署意识

如果你能真正把这个项目做出来，并且不是只把代码拼出来，而是知道每一层在做什么，那你对 Node.js 的掌握就已经从“入门”真正走向“可实战”。

## 前端开发者特别提醒

**不要一开始就把项目拆成过度复杂的架构。**  
中小型服务更重要的是分层清楚，而不是名词很多。

**不要把 controller 写成全能文件。**  
路由、业务规则、SQL、文件处理都堆进去，项目会很快失控。

**不要因为是 demo 就完全忽略安全和日志。**  
哪怕是最小项目，也值得把认证、参数校验和错误治理链条搭起来。

**不要只追求“功能都有了”，不回头看边界是否清楚。**  
可维护性往往体现在边界，而不是体现在文件数量。

## Bun 兼容性提醒

这个综合项目里的很多能力，Bun 也能承接，但这一篇的重点不是运行时切换，而是把 Node.js 生态里最典型的一套服务能力链真正串起来。只要这个项目结构和思维模式稳了，未来迁移或比较不同运行时都会容易得多。

## 常见坑

### 把所有逻辑写进一个 `server.ts`

项目初期快，后面会迅速变得难维护。

### 数据库访问、权限判断、文件上传全混在路由里

边界一乱，后续每次加功能都会变慢。

### 上传成功了却不记录资源地址或权限边界

后面文件管理会变得混乱。

### 有鉴权却没有角色或资源归属判断

“已登录”并不等于“有权操作所有数据”。

## 小结

这一篇最重要的收获，是你已经把这套 Node.js 教程真正落成了一个中小型项目视角。

你现在应该已经能看清：一个完整服务不是“接口 + 数据库”这么简单，而是由配置、路由、服务、数据访问、认证、上传、日志、错误治理和部署协作一起组成的系统。前面学过的每一块知识，到这里都不再是单点，而是变成了同一张工程地图上的不同节点。

下一篇我们会把这整套路线收束到继续进阶方向：**NestJS、大型应用分层、微服务边界与 Node.js 生态地图。**

## 练习题与思考题

- 按本文目录结构自己搭一个最小项目骨架，不必一次写完全部业务
- 先只实现登录、文章列表、文章创建、文章封面上传四个功能，把最关键链路跑通
- 思考一个问题：为什么中小型服务最重要的是“边界清楚”，而不是“目录特别多”
- 再思考一个问题：如果未来要把这个项目继续做大，哪些模块最可能先需要独立得更清晰
