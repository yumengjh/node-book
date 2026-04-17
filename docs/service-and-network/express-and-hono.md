# Express 与 Hono：框架帮你做了什么，代价又是什么

上一篇我们已经亲手用原生 Node.js 写出了一个小型 HTTP API 服务。到这里，你应该已经非常直观地感受到一件事：**原生能力很清楚，但一旦接口变多，重复劳动也会迅速增加。**

这时候框架就自然登场了。

但这一篇不会把框架写成“背 API 教程”。我们更关心的是：

- 为什么框架会出现
- 它到底替你省掉了什么
- 它为了这些便利付出了什么代价
- Express 和 Hono 各自更适合什么场景

你要建立的不是“我会用两个框架”，而是“我知道框架在整个 Node.js 服务开发链里处在哪一层”。

## 本篇目标

读完这篇，你应该能做到这些事：知道 Express 和 Hono 分别在解决什么问题，理解它们和原生 `http` 的关系，能写出基础路由、query、params、body、JSON 响应示例，也能判断它们各自的优点、限制和适用边界。

## 本篇核心知识

本篇重点围绕这些内容展开：**框架定位、原生 `http` 与框架关系、路由、params、query、body、响应辅助方法、中间件能力、Express 的传统 Node 风格、Hono 的现代 Web 风格。**

## 为什么有了原生 `http` 还会需要框架

你可以先回忆原生服务里你自己写过的东西：

- 路由匹配
- URL 解析
- body 解析
- JSON 响应封装
- 各种 if/else 分支

如果接口继续变多，很快就会出现几个问题：

- 路由组织越来越乱
- 重复逻辑越来越多
- 错误处理分散
- 日志、鉴权、校验这类横切逻辑无处安放

框架的价值，本质上就是：**给 HTTP 服务开发提供一套更可组合、更可维护的组织方式。**

所以你可以把框架理解成：

```text
原生 HTTP 能力
      ↓
框架把常见服务开发问题抽象出来
  ├─ 路由
  ├─ 请求解析
  ├─ 响应辅助
  ├─ 中间件
  └─ 错误处理组织
```

## Express 的定位可以怎么理解

Express 是 Node.js 世界里非常经典、非常有代表性的 Web 框架。

它的特点可以先概括成：

- 历史久，生态成熟
- API 直观，学习门槛低
- 中间件机制非常经典
- 很多 Node.js Web 框架和工具链都受它影响

对前端开发者来说，Express 很适合作为“**从原生 http 过渡到框架化服务开发**”的第一站。

## Hono 的定位可以怎么理解

Hono 是近几年很受关注的轻量 Web 框架。

它的特点可以先概括成：

- API 更现代
- 更贴近 Web 标准 Request/Response 语义
- 对多运行时更友好，例如 Edge、Bun、Cloudflare Workers 等
- 小巧、快、类型体验好

如果你已经熟悉现代前端和 Web 标准接口，Hono 往往会给你一种“语义很顺手”的感觉。

## Express 和 Hono 最重要的区别，不只是“老”和“新”

你可以先用一个表建立整体印象：

| 维度 | Express | Hono |
| --- | --- | --- |
| 风格 | 传统 Node/中间件风格 | 更现代、更接近 Web 标准 |
| 请求响应对象 | `req` / `res` 扩展很多 | `Context` 包装 Request/Response |
| 生态成熟度 | 非常成熟 | 新但发展快 |
| 多运行时支持 | 主要偏 Node.js | 更强调跨运行时 |
| 上手感受 | 直观、资料多 | 现代、简洁、类型友好 |

这张表不是让你马上选边站，而是帮助你理解：**不同框架并不是“功能谁更多”的简单比较，而是设计取向不同。**

## Express 和原生 `http` 的关系是什么

你可以先粗略理解成：**Express 跑在 Node.js 原生 HTTP 能力之上，并对请求处理流程做了更高层封装。**

原生里你自己做的那些事，例如：

- 路由判断
- body 解析
- query 读取
- JSON 返回
- 中间件串联

Express 都帮你提供了更舒服的接口。

## Express 最小示例

### JavaScript 版本

```js
const express = require('express');

const app = express();
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ ok: true, timestamp: Date.now() });
});

app.get('/users/:id', (req, res) => {
  res.json({
    id: req.params.id,
    tab: req.query.tab ?? null,
  });
});

app.post('/users', (req, res) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';

  if (!name) {
    return res.status(400).json({ message: 'name is required' });
  }

  return res.status(201).json({ id: 1, name });
});

app.listen(3000, () => {
  console.log('express server running at http://127.0.0.1:3000');
});
```

### TypeScript 版本

```ts
import express, { Request, Response } from 'express';

const app = express();
app.use(express.json());

app.get('/health', (_req: Request, res: Response) => {
  res.json({ ok: true, timestamp: Date.now() });
});

app.get('/users/:id', (req: Request, res: Response) => {
  res.json({
    id: req.params.id,
    tab: req.query.tab ?? null,
  });
});

app.post('/users', (req: Request, res: Response) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';

  if (!name) {
    return res.status(400).json({ message: 'name is required' });
  }

  return res.status(201).json({ id: 1, name });
});

app.listen(3000, () => {
  console.log('express server running at http://127.0.0.1:3000');
});
```

### 这个例子说明了什么

和原生 `http` 对比，你会明显感受到这些便利：

- 路由按方法和路径直接声明
- `req.params`、`req.query` 已经帮你整理好了
- `express.json()` 帮你做了 JSON body 解析
- `res.status(...).json(...)` 这种响应写法更自然

也就是说，Express 并没有“创造 HTTP”，它是在帮你把 HTTP 服务开发变得可维护。

## Hono 和原生 / Express 的关系是什么

Hono 也在做服务开发抽象，但它的设计语义更偏现代 Web 标准。

如果你接触过 `Request`、`Response`、`fetch` 这一套，你会觉得它的风格更顺。下面的示例以 **Node.js 运行环境** 为前提，所以会补上 `@hono/node-server` 适配器来启动服务。

## Hono 最小示例

### JavaScript 版本

```js
import { Hono } from 'hono';
import { serve } from '@hono/node-server';

const app = new Hono();

app.get('/health', (c) => {
  return c.json({ ok: true, timestamp: Date.now() });
});

app.get('/users/:id', (c) => {
  return c.json({
    id: c.req.param('id'),
    tab: c.req.query('tab') ?? null,
  });
});

app.post('/users', async (c) => {
  const body = await c.req.json();
  const name = typeof body.name === 'string' ? body.name.trim() : '';

  if (!name) {
    return c.json({ message: 'name is required' }, 400);
  }

  return c.json({ id: 1, name }, 201);
});

serve({
  fetch: app.fetch,
  port: 3000,
}, () => {
  console.log('hono server running at http://127.0.0.1:3000');
});
```

### TypeScript 版本

```ts
import { Hono } from 'hono';
import { serve } from '@hono/node-server';

const app = new Hono();

app.get('/health', (c) => {
  return c.json({ ok: true, timestamp: Date.now() });
});

app.get('/users/:id', (c) => {
  return c.json({
    id: c.req.param('id'),
    tab: c.req.query('tab') ?? null,
  });
});

app.post('/users', async (c) => {
  const body = await c.req.json<{ name?: string }>();
  const name = typeof body.name === 'string' ? body.name.trim() : '';

  if (!name) {
    return c.json({ message: 'name is required' }, 400);
  }

  return c.json({ id: 1, name }, 201);
});

serve({
  fetch: app.fetch,
  port: 3000,
}, () => {
  console.log('hono server running at http://127.0.0.1:3000');
});
```

### Hono 给人的核心感受是什么

你会发现它的表达更像：

- 拿到上下文 `c`
- 从 `c.req` 读取请求信息
- 返回一个标准化响应

这和 Express 那种偏 Node 老牌生态的 `req` / `res` 风格是两种味道。

## 框架到底替你做了什么

把 Express 和 Hono 放到一起看，你会更容易总结出“框架的公共价值”。

### 第一层：路由能力

你不再需要自己拿大量 `if/else` 去判断方法和路径。

### 第二层：请求解析能力

query、params、body 这些信息，会以更易用的形式给你。

### 第三层：响应辅助能力

你不用每次都手动设置 JSON Header、自己 `JSON.stringify`。

### 第四层：中间件与组织能力

日志、鉴权、错误处理、校验、上下文增强，这些都能被更规范地串起来。

也就是说，框架让你从“**我该怎么手搓 HTTP 流程**”转向“**我该怎么组织服务逻辑**”。

## 但框架也不是没有代价

### 抽象层越高，离底层越远

如果你没学过原生 `http`，就很容易把框架 API 当成“理所当然”。一旦出问题，排查就会比较痛。

### 框架有自己的风格和约束

你会开始按照它的路由机制、请求对象、响应对象、中间件系统来组织代码。

### 生态便利也可能带来依赖惯性

例如很多人一开始什么都靠 Express 中间件解决，后来换场景、换运行时、换部署环境时才发现自己对底层理解不够。

所以正确姿势不是“拒绝框架”，而是：**在理解底层之后，有意识地使用框架。**

## Express 更适合什么场景

你可以优先考虑 Express，如果你满足这些情况：

- 需要快速搭建一个 Node.js API 服务
- 团队里 Node 传统生态较多
- 希望资料多、社区成熟、问题容易搜到
- 对运行时主要聚焦 Node.js 本身

## Hono 更适合什么场景

你可以优先考虑 Hono，如果你满足这些情况：

- 喜欢更现代、更贴近 Web 标准的接口风格
- 想兼顾多运行时能力
- 看重简洁和类型体验
- 对 Edge / Worker / Bun 这类环境也有兴趣

## 一个更接近真实项目的问题：框架选型到底该看什么

不要只看“谁更火”或“谁 benchmark 更快”，更重要的是看这些问题：

- 团队是否熟悉它
- 你的部署环境主要在哪里
- 你是否需要大量成熟中间件
- 你是否更依赖传统 Node 工具链还是更偏现代多运行时能力
- 你的项目是中小型 API，还是未来会长成大型分层系统

也就是说，框架选型本质上是**工程选择**，不是“押宝信仰”。

## 前端开发者特别提醒

**不要把框架当成 Node.js 本体。**  
框架是建立在 Node 运行时和 HTTP 能力之上的抽象层。

**不要只学“怎么写路由”，不学“为什么这样组织”。**  
路由只是服务开发的最外层入口。

**不要因为框架方便，就忘了 body、query、params、状态码、Header 的原理。**  
这些协议和运行时基础仍然存在。

**不要把“现代”误解成“永远更适合所有项目”。**  
不同团队、不同生态背景，选择会不同。

## Bun 兼容性提醒

这一篇里提到的 Hono 在多运行时场景下通常会更顺手，Bun 也常是它的天然舞台之一。而 Express 则更强地根植于 Node.js 传统生态。如果你的目标是建立 Node.js 服务开发主线，先把两者的定位差异看清，会比单纯追求“谁更潮”更有价值。

## 常见坑

### 把框架响应辅助方法当成“协议层全部真相”

例如 `res.json()` 很方便，但它只是帮你做了 JSON Header 和序列化，不代表 HTTP 本质被改变了。

### 不了解原生 `http` 就直接堆框架中间件

短期能跑，长期排查问题会很被动。

### 框架选型只看性能宣传，不看团队现实

很多真实项目的瓶颈根本不在框架本身。

### 觉得学会一个框架就等于学会服务端开发

框架很重要，但服务端思维远不止路由写法。

## 小结

这一篇最重要的收获，是你已经把“原生 HTTP 服务”自然过渡到了“框架化服务开发”。

你现在应该能理解：Express 和 Hono 都在帮助你更高效地组织 HTTP 服务开发，但它们的设计取向不同。Express 更偏传统 Node.js Web 生态，中间件和社区成熟度极高；Hono 更偏现代 Web 标准风格，轻量、简洁、对多运行时更友好。

更重要的是，你应该已经建立一个稳定认知：**框架不是魔法，它是在底层 HTTP 能力之上，帮你组织路由、请求解析、响应输出和中间件链路。**

下一篇我们就会把这个“链路组织能力”单独拆开，正式讲清一个服务开发里极其重要的抽象：**中间件。**

## 练习题与思考题

- 分别用 Express 和 Hono 写一个包含 `GET /health`、`GET /users/:id`、`POST /users` 的最小服务
- 比较一下你在两个框架里获取 params、query、body 的方式
- 思考一个问题：如果团队里大量现有服务和中间件都基于 Express，新项目为什么不一定适合强行全部改成另一套风格
- 想想框架到底帮你节省的是“写代码量”，还是“组织复杂度”，还是两者都有

