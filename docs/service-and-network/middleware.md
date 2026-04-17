# 中间件到底是什么：请求链、错误处理、日志、校验、权限控制

上一篇我们已经看到了框架为什么会出现，也看到了 Express 和 Hono 怎么让服务开发更可维护。现在要继续拆开一个几乎所有现代 Web 服务都会用到的核心抽象：**中间件。**

很多前端开发者第一次听到中间件时，会把它理解成“某种插件”或者“某个库”。这不算完全错，但太模糊了。更准确地说，中间件是：**把请求处理过程拆成一条可组合的流水线**。

这个抽象非常重要，因为真实项目里有很多逻辑并不只属于某一个接口，例如：

- 记录请求日志
- 统一解析请求体
- 校验身份
- 校验参数
- 统一错误处理
- 设置响应头
- 统计耗时

这些逻辑如果全部散落在每个路由里，很快就会变得难维护。中间件就是解决这件事的核心工具。

## 本篇目标

读完这篇，你应该能做到这些事：知道中间件为什么存在，理解它在请求处理链中的位置，能区分全局中间件、路由级中间件和错误处理中间件，知道日志、校验、鉴权、错误处理为什么适合做成中间件，也能写出一个基础但结构清晰的中间件链示例。

## 本篇核心知识

本篇重点围绕这些内容展开：**请求处理链、中间件函数、`next`、前置逻辑、后置逻辑、错误处理中间件、日志、参数校验、认证授权、上下文增强、中间件顺序。**

## 为什么中间件会成为服务开发里的核心抽象

因为真实服务开发不是只有“路由函数里查数据库再返回 JSON”这么简单。

很多需求是“横切”的，也就是会出现在很多接口里：

- 每个请求都要打日志
- 有些接口都要先登录
- 某些路由都要先做权限检查
- 所有接口都要统一错误格式
- 所有响应都想补一些公共 Header

如果你把这些逻辑都写进每个路由函数，会发生什么？

```text
每个路由都在重复：
  打日志
  try/catch
  权限判断
  参数校验
  设置响应头
  处理业务
```

很快，业务逻辑就会被各种“外围逻辑”淹没。

中间件的价值，就是把这类逻辑从路由函数里抽出去，重新组织成一条链。

## 可以先把中间件理解成什么

你可以先用一个非常直观的模型理解：

```text
请求进来
   ↓
中间件 A：记录日志
   ↓
中间件 B：鉴权
   ↓
中间件 C：校验参数
   ↓
路由处理函数
   ↓
中间件 D：统一错误或收尾处理
   ↓
响应返回
```

也就是说，中间件不是单独悬浮的一段逻辑，而是**服务请求生命周期中的一个处理节点**。

## Express 风格里，中间件长什么样

Express 的经典中间件签名通常是：

```js
(req, res, next) => {
  // 做点事
  next();
}
```

这里最关键的是 `next()`，它表示：**当前中间件处理完了，请把控制权交给下一个中间件或路由处理。**

### 一个最小 Express 中间件示例

```js
app.use((req, res, next) => {
  console.log(req.method, req.url);
  next();
});
```

这段代码的作用是：

- 每个请求进来都先打日志
- 然后继续交给后续处理链

## 中间件为什么不只是“前置钩子”

因为很多中间件不仅能在进入路由前做事，也能在“后面处理完之后”继续收尾。

例如你可以这样统计耗时：

```js
app.use((req, res, next) => {
  const start = Date.now();

  res.on('finish', () => {
    console.log(req.method, req.url, Date.now() - start, 'ms');
  });

  next();
});
```

这说明中间件不是只能“先做一点事”，而是可以围绕整条请求链组织前置和后置逻辑。

## 中间件链为什么很像洋葱模型

很多文章会把中间件描述成“洋葱模型”，尤其在 Koa、Hono 这类框架语境里更常见。

你可以先用一个简化图理解：

```text
进入：
中间件 A -> 中间件 B -> 路由处理

返回：
路由处理 -> 中间件 B -> 中间件 A
```

如果某个框架支持 `await next()` 这种形式，你就会更清楚地看到这件事：

- 进入前做点事
- 放行到下一层
- 下一层执行完后再回来做收尾

这对日志、耗时统计、事务边界、统一响应包装都很有帮助。

## Hono / 更现代风格里，中间件是什么感觉

以 Hono 为例，中间件更常见写法是：

```ts
app.use('*', async (c, next) => {
  console.log('before');
  await next();
  console.log('after');
});
```

这种写法特别适合帮助你理解“洋葱模型”的进入和返回。

## 中间件最常见的几类职责

### 日志中间件

几乎所有服务都需要。

它通常负责：

- 记录请求方法和路径
- 记录耗时
- 记录状态码
- 必要时记录请求 id、用户 id

### 认证中间件

它负责回答：**当前请求是不是来自合法身份。**

例如：

- 有没有带 Token
- Cookie 里的 Session 是否有效
- 用户是否已登录

### 权限中间件

它负责回答：**这个已登录的人，有没有权力做这件事。**

很多人会把认证和权限混在一起，但其实不一样：

- 认证：你是谁
- 权限：你能做什么

### 参数校验中间件

它负责把“输入是否合法”这件事，从业务逻辑里提前抽出来。

例如：

- `page` 是否是正整数
- `name` 是否为空
- `email` 格式是否合法

### 错误处理中间件

它负责统一处理链路中抛出的错误，避免每个路由都写一堆重复 `try/catch`。

## 案例：用 Express 写一个包含日志、鉴权、校验的中间件链

### JavaScript 版本

```js
const express = require('express');

const app = express();
app.use(express.json());

app.use((req, res, next) => {
  const start = Date.now();

  res.on('finish', () => {
    console.log(req.method, req.url, res.statusCode, `${Date.now() - start}ms`);
  });

  next();
});

function authMiddleware(req, res, next) {
  const token = req.headers.authorization;

  if (token !== 'Bearer demo-token') {
    return res.status(401).json({ message: 'unauthorized' });
  }

  req.user = { id: 1, role: 'admin' };
  next();
}

function validateCreateUser(req, res, next) {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';

  if (!name) {
    return res.status(400).json({ message: 'name is required' });
  }

  req.body.name = name;
  next();
}

app.post('/users', authMiddleware, validateCreateUser, (req, res) => {
  res.status(201).json({
    id: 1,
    name: req.body.name,
    createdBy: req.user.id,
  });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'internal server error' });
});

app.listen(3000, () => {
  console.log('server running at http://127.0.0.1:3000');
});
```

### TypeScript 版本

```ts
import express, { NextFunction, Request, Response } from 'express';

interface UserInfo {
  id: number;
  role: string;
}

interface AuthedRequest extends Request {
  user?: UserInfo;
}

const app = express();
app.use(express.json());

app.use((req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();

  res.on('finish', () => {
    console.log(req.method, req.url, res.statusCode, `${Date.now() - start}ms`);
  });

  next();
});

function authMiddleware(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = req.headers.authorization;

  if (token !== 'Bearer demo-token') {
    res.status(401).json({ message: 'unauthorized' });
    return;
  }

  req.user = { id: 1, role: 'admin' };
  next();
}

function validateCreateUser(req: Request, res: Response, next: NextFunction): void {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';

  if (!name) {
    res.status(400).json({ message: 'name is required' });
    return;
  }

  req.body.name = name;
  next();
}

app.post('/users', authMiddleware, validateCreateUser, (req: AuthedRequest, res: Response) => {
  res.status(201).json({
    id: 1,
    name: req.body.name,
    createdBy: req.user?.id,
  });
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({ message: 'internal server error' });
});

app.listen(3000, () => {
  console.log('server running at http://127.0.0.1:3000');
});
```

### 这个例子为什么很像真实项目

因为它已经体现了服务开发里最典型的分层思路：

- 入口层：先统一解析和打日志
- 安全层：先判断有没有权限进入业务逻辑
- 校验层：先保证输入数据可用
- 业务层：真正执行创建用户
- 错误层：统一兜底

这比“把所有判断都堆进一个路由函数”清晰得多。

## 中间件顺序为什么至关重要

这是很多新手特别容易踩坑的地方。

因为中间件不是“平铺执行的一组工具”，而是**有顺序的请求处理链**。

例如：

```text
先解析 JSON body
   ↓
再做参数校验
   ↓
再进入业务逻辑
```

如果顺序反了，例如你先校验 `req.body`，但 body 解析中间件还没跑，那自然就会出问题。

所以使用中间件时，你必须时刻想清楚：

- 这个中间件依赖前面谁先做完
- 它做完之后，后面哪些逻辑才能正常工作

## 错误处理中间件为什么特别重要

真实项目里最不想看到的情况是：

- 每个路由都自己 try/catch
- 错误格式五花八门
- 日志和响应散落在各处

错误处理中间件的价值是把这些事收敛起来。

在 Express 里，错误处理中间件通常有一个特殊签名：

```js
(err, req, res, next) => {
  // 统一处理错误
}
```

这意味着一旦链路里有错误，就可以尽量汇总到这里来处理，而不是让每个路由各写各的。

## 中间件是不是越多越好

不是。

中间件的价值在于让横切逻辑复用和分层清晰，但如果你把所有很小的逻辑都拆成无数层，也会带来：

- 跳转阅读成本高
- 调试链路变长
- 顺序依赖更难看清

所以中间件设计的关键不是“越细越专业”，而是：**抽得刚好。**

一个常用判断标准是：

- 它是不是很多路由都要用
- 它是不是明显属于业务外围能力
- 抽出来之后是否更容易复用和维护

## 前端开发者特别提醒

**不要把中间件简单理解成“插件”。**  
更准确地说，它是请求处理链上的一个处理节点。

**不要把认证和权限混在一起。**  
登录了不代表一定有权限。

**不要忽略中间件顺序。**  
顺序错误会让链路逻辑完全跑偏。

**不要在每个路由里重复写日志、try/catch、校验。**  
这正是中间件存在的意义。

## Bun 兼容性提醒

这一篇讲的是服务开发里的组织模式，中间件思想并不局限于 Node.js。无论你在 Node、Bun 还是其他运行时上，框架都可能提供某种“请求处理链”机制。但 Node.js 传统 Web 开发里，中间件是一个尤其核心的抽象，所以这里先用 Node 生态最常见的语境讲透。

## 常见坑

### 忘记调用 `next()`

结果请求链卡住，后续逻辑根本不执行。

### 在中间件里已经返回响应了，后面还继续放行

这会造成重复响应或逻辑混乱。

### 错误处理中间件位置不当

导致一些错误根本没有被统一捕获到。

### 中间件职责划分模糊

最后变成“一个中间件里又做日志、又做鉴权、又改响应格式、又查数据库”。

## 小结

这一篇最重要的收获，是把“服务开发的组织能力”真正看明白了。

中间件的本质，不是某个具体库，而是一种把请求处理拆成链路节点的方式。它特别适合承载日志、认证、权限、校验、错误处理这类横切逻辑。中间件的顺序、职责边界和错误处理方式，会直接影响服务代码是否可维护。

下一篇我们会把这条链路再推进到更贴近真实业务的场景：**文件上传与下载。** 到那里，你会更清楚地看到为什么请求处理链、Stream、Header 和文件系统能力会真正连在一起。

## 练习题与思考题

- 给你的服务加一个请求日志中间件，输出方法、路径、状态码和耗时
- 写一个认证中间件，要求请求头里必须带特定 Bearer Token
- 想一想：参数校验为什么适合放在业务逻辑之前，而不是写在数据库操作之后
- 如果一个中间件既修改了 `req.body`，又依赖另一个中间件先补充 `req.user`，你该怎么安排顺序
