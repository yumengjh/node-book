# 原生 Node.js HTTP 服务：从零写一个小型 API 服务

上一篇我们把 HTTP 作为协议先讲清楚了。现在终于可以进入 Node.js 服务开发里非常关键的一步：**直接用原生 `node:http` 模块写服务。**

这一篇很重要，因为它会帮你把“HTTP 基础”和“Node.js 运行时能力”真正接上。

如果你只会用 Express、Hono 或其他框架，很容易形成一种错觉：好像服务端开发天生就该有路由、中间件、JSON 解析、参数解析、错误处理这些现成能力。但其实这些高层体验，都是建立在更底层的 HTTP 服务能力之上的。

所以这篇不是要你以后永远拒绝框架，而是要你看清：**框架到底在替你做什么。**

## 本篇目标

读完这篇，你应该能做到这些事：知道 Node.js 原生 HTTP 服务是怎么启动和监听端口的，理解请求对象和响应对象的核心能力，能自己处理路由、query、params、body、JSON 响应和基础错误返回，也能写出一个小型但结构清晰的原生 API 服务。

## 本篇核心知识

本篇重点围绕这些内容展开：**`http.createServer`、`IncomingMessage`、`ServerResponse`、URL 解析、路由分发、query、params、body 解析、JSON 响应、状态码、Header、基础错误处理。**

## 为什么必须认真学一遍原生 `http`

因为你以后用任何 HTTP 框架，本质上都逃不开这些问题：

- 请求是怎么进来的
- 路由是怎么匹配的
- body 是怎么被读出来的
- 响应是怎么写回去的
- Header 和状态码在哪里设置
- 错误最终是怎么变成响应的

框架能让这些事更方便，但**方便不等于可以跳过理解**。

对前端开发者来说，这一步特别像：

- 学前端时，先理解浏览器、DOM、事件、网络，再学 React/Vue
- 学 Node 服务时，先理解原生 `http`，再学 Express/Hono

## 一个最小 HTTP 服务长什么样

### JavaScript 版本

```js
const http = require('node:http');

const server = http.createServer((req, res) => {
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.end('hello from Node.js');
});

server.listen(3000, () => {
  console.log('server is running at http://127.0.0.1:3000');
});
```

### TypeScript 版本

```ts
import http from 'node:http';

const server = http.createServer((req, res) => {
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.end('hello from Node.js');
});

server.listen(3000, () => {
  console.log('server is running at http://127.0.0.1:3000');
});
```

这个例子看起来很小，但它已经体现了原生 HTTP 服务的核心结构：

- 创建 server
- 收到请求后处理 `req` 和 `res`
- 设置响应状态码和 Header
- 调用 `res.end()` 结束响应
- 监听端口

## `req` 和 `res` 到底分别是什么

### `req`

`req` 是请求对象，常见要关注的内容包括：

- `req.method`：请求方法
- `req.url`：请求 URL
- `req.headers`：请求头
- 请求体数据流

### `res`

`res` 是响应对象，常见要关注的内容包括：

- `res.statusCode`：状态码
- `res.setHeader()`：设置响应头
- `res.write()`：写入响应片段
- `res.end()`：结束响应

你可以先用一个图理解：

```text
请求进来
  req.method / req.url / req.headers / body
            ↓
      你的业务处理逻辑
            ↓
响应回去
  res.statusCode / headers / body
```

## 先把最常见的返回 JSON 做规范

因为现代接口服务里，JSON 是最常见的响应格式。

### JavaScript 版本：封装一个 JSON 响应函数

```js
function sendJson(res, statusCode, data) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}
```

### TypeScript 版本：封装一个 JSON 响应函数

```ts
import type { ServerResponse } from 'node:http';

function sendJson(
  res: ServerResponse,
  statusCode: number,
  data: unknown,
): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}
```

这一步看似普通，但其实很重要。因为服务一旦开始变复杂，你很快就会发现：**统一响应格式和响应头，是组织服务代码的第一步。**

## 原生服务里怎么做最基础的路由分发

原生 `http` 不会自动给你路由系统，所以你需要自己根据方法和路径分支。

### 一个最基础的做法

```js
const server = http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/health') {
    return sendJson(res, 200, { ok: true });
  }

  if (req.method === 'GET' && req.url === '/users') {
    return sendJson(res, 200, [{ id: 1, name: 'Alice' }]);
  }

  return sendJson(res, 404, { message: 'Not Found' });
});
```

这个写法当然不适合变大的项目，但它能让你非常直观地理解：**路由本质上就是“根据方法和路径决定要执行哪段处理逻辑”。**

## URL 解析为什么不能只靠字符串判断

因为一旦请求里带上 query，你就不能简单拿 `req.url === '/users'` 这么判断了。

### 正确做法：使用 URL 解析

JavaScript 版本：

```js
const baseUrl = `http://${req.headers.host ?? 'localhost'}`;
const url = new URL(req.url ?? '/', baseUrl);

console.log(url.pathname);
console.log(url.searchParams.get('page'));
```

TypeScript 版本：

```ts
const baseUrl = `http://${req.headers.host ?? 'localhost'}`;
const url = new URL(req.url ?? '/', baseUrl);

console.log(url.pathname);
console.log(url.searchParams.get('page'));
```

### 为什么这样更稳

因为它能把：

- 路径 `pathname`
- query 参数 `searchParams`

清晰拆开，而不是让你自己拿字符串切来切去。

## 原生服务里怎么拿 query 参数

```js
if (req.method === 'GET') {
  const baseUrl = `http://${req.headers.host ?? 'localhost'}`;
  const url = new URL(req.url ?? '/', baseUrl);

  if (url.pathname === '/users') {
    const page = Number(url.searchParams.get('page') ?? '1');
    const pageSize = Number(url.searchParams.get('pageSize') ?? '10');

    return sendJson(res, 200, { page, pageSize });
  }
}
```

这里最值得你记住的不是 API 本身，而是：**query 在原生 Node.js 里不会自动帮你变成对象。** 这正是框架常常替你做掉的事情之一。

## 原生服务里怎么处理路径参数 params

原生 `http` 不会自动帮你做 `/users/:id` 这样的路由匹配，所以你得自己写匹配逻辑。

### 一个简单但很直观的示例

```js
const baseUrl = `http://${req.headers.host ?? 'localhost'}`;
const url = new URL(req.url ?? '/', baseUrl);

if (req.method === 'GET' && url.pathname.startsWith('/users/')) {
  const id = url.pathname.split('/')[2];
  return sendJson(res, 200, { id });
}
```

这当然不是成熟路由系统，但它已经足够说明：**params 本质上也是你根据路径模式自己解析出来的。**

## 请求体 body 为什么在原生 `http` 里更值得你亲手做一遍

因为这一步最能说明框架到底替你省了什么。

在原生 Node.js HTTP 里，请求体不是现成对象，而是一个**流**。你要自己收集数据块，再决定如何解析。

### JavaScript 版本：解析 JSON body

```js
function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];

    req.on('data', (chunk) => {
      chunks.push(chunk);
    });

    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf-8');
        const data = raw ? JSON.parse(raw) : {};
        resolve(data);
      } catch (error) {
        reject(error);
      }
    });

    req.on('error', reject);
  });
}
```

### TypeScript 版本：解析 JSON body

```ts
import type { IncomingMessage } from 'node:http';

function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];

    req.on('data', (chunk: Buffer) => {
      chunks.push(chunk);
    });

    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf-8');
        const data = raw ? JSON.parse(raw) : {};
        resolve(data);
      } catch (error) {
        reject(error);
      }
    });

    req.on('error', reject);
  });
}
```

### 这一段为什么非常关键

因为它把前面 `Buffer` 和 `Stream` 那章的知识直接用起来了：

- 请求体是一段持续到来的数据流
- 你先收集 chunk
- 再拼成完整 Buffer
- 再按 UTF-8 转字符串
- 再按 JSON 解析

很多框架的 `req.body` 本质上就是在底层替你做了这件事。

## 案例：写一个原生 Node.js 小型用户 API

这次我们不只写碎片代码，而是做一个小但完整的原生 API 服务。

### 目标

提供三个接口：

- `GET /health`：健康检查
- `GET /users?page=1&pageSize=10`：获取用户列表
- `POST /users`：创建用户

### 项目结构

```text
native-api-demo/
  src/
    server.js
    server.ts
```

### JavaScript 版本

```js
const http = require('node:http');

const users = [
  { id: 1, name: 'Alice' },
  { id: 2, name: 'Bob' },
];

function sendJson(res, statusCode, data) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];

    req.on('data', (chunk) => {
      chunks.push(chunk);
    });

    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf-8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch (error) {
        reject(error);
      }
    });

    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const baseUrl = `http://${req.headers.host ?? 'localhost'}`;
  const url = new URL(req.url ?? '/', baseUrl);

  try {
    if (req.method === 'GET' && url.pathname === '/health') {
      return sendJson(res, 200, { ok: true, timestamp: Date.now() });
    }

    if (req.method === 'GET' && url.pathname === '/users') {
      const page = Number(url.searchParams.get('page') ?? '1');
      const pageSize = Number(url.searchParams.get('pageSize') ?? '10');
      const start = (page - 1) * pageSize;
      const end = start + pageSize;

      return sendJson(res, 200, {
        items: users.slice(start, end),
        page,
        pageSize,
        total: users.length,
      });
    }

    if (req.method === 'POST' && url.pathname === '/users') {
      const body = await readJsonBody(req);
      const name = typeof body.name === 'string' ? body.name.trim() : '';

      if (!name) {
        return sendJson(res, 400, { message: 'name is required' });
      }

      const newUser = {
        id: users.length + 1,
        name,
      };

      users.push(newUser);
      return sendJson(res, 201, newUser);
    }

    return sendJson(res, 404, { message: 'route not found' });
  } catch (error) {
    console.error(error);
    return sendJson(res, 500, { message: 'internal server error' });
  }
});

server.listen(3000, () => {
  console.log('server running at http://127.0.0.1:3000');
});
```

### TypeScript 版本

```ts
import http, { IncomingMessage, ServerResponse } from 'node:http';

interface User {
  id: number;
  name: string;
}

const users: User[] = [
  { id: 1, name: 'Alice' },
  { id: 2, name: 'Bob' },
];

function sendJson(
  res: ServerResponse,
  statusCode: number,
  data: unknown,
): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];

    req.on('data', (chunk: Buffer) => {
      chunks.push(chunk);
    });

    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf-8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch (error) {
        reject(error);
      }
    });

    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const baseUrl = `http://${req.headers.host ?? 'localhost'}`;
  const url = new URL(req.url ?? '/', baseUrl);

  try {
    if (req.method === 'GET' && url.pathname === '/health') {
      return sendJson(res, 200, { ok: true, timestamp: Date.now() });
    }

    if (req.method === 'GET' && url.pathname === '/users') {
      const page = Number(url.searchParams.get('page') ?? '1');
      const pageSize = Number(url.searchParams.get('pageSize') ?? '10');
      const start = (page - 1) * pageSize;
      const end = start + pageSize;

      return sendJson(res, 200, {
        items: users.slice(start, end),
        page,
        pageSize,
        total: users.length,
      });
    }

    if (req.method === 'POST' && url.pathname === '/users') {
      const body = await readJsonBody(req);
      const name = typeof body.name === 'string' ? body.name.trim() : '';

      if (!name) {
        return sendJson(res, 400, { message: 'name is required' });
      }

      const newUser: User = {
        id: users.length + 1,
        name,
      };

      users.push(newUser);
      return sendJson(res, 201, newUser);
    }

    return sendJson(res, 404, { message: 'route not found' });
  } catch (error) {
    console.error(error);
    return sendJson(res, 500, { message: 'internal server error' });
  }
});

server.listen(3000, () => {
  console.log('server running at http://127.0.0.1:3000');
});
```

### 这个案例到底让你看到了什么

它没有中间件、没有装饰器、没有 body parser、没有自动路由，但它已经完整体现了一个服务的核心链路：

```text
请求进来
   ↓
解析 method / url / query / body
   ↓
进入业务分支
   ↓
组织状态码、响应头、响应体
   ↓
返回响应
```

很多框架做的事情，本质上都是把这条链路变得更可组合、更可维护、更舒服。

## 原生服务为什么很适合学习，但不一定适合一路硬写到底

因为它的优点和代价都非常明显。

### 优点

- 非常接近底层，能看清本质
- 没有太多黑盒
- 适合小工具、小服务、教学示例

### 代价

- 路由、参数解析、body 解析都要自己写
- 代码一多就容易出现重复逻辑
- 横切逻辑，例如日志、鉴权、错误处理，不容易优雅复用

这也是为什么实际项目中，大家很快就会引入框架和中间件机制。

## 前端开发者特别提醒

**不要把原生 `http` 看成“过时知识”。**  
它不是过时，而是地基。

**不要忽略请求体是流。**  
`req.body` 这种体验在原生 Node.js 里并不存在。

**不要只顾业务分支，不统一响应格式。**  
服务一旦长大，没有统一响应和错误处理会很痛苦。

**不要把所有 if/else 路由判断无限堆下去。**  
小示例可以，项目一大就要开始考虑路由组织方式。

## Bun 兼容性提醒

Bun 也提供 HTTP 服务能力，而且有自己更现代、更偏 Web 风格的接口体验。但这套教程这里仍然坚持先讲 Node.js 原生 `http`，因为大量 Node 生态、历史项目和底层框架理解都建立在它之上。你先把这层看明白，再看其他运行时会轻松很多。

## 常见坑

### 忘记调用 `res.end()`

结果请求一直挂着，客户端迟迟收不到完整响应。

### body 解析时没处理 JSON 异常

客户端一传错格式，服务直接崩。

### 没区分 query、params、body

三者语义不同，混在一起会让接口设计越来越乱。

### 所有错误都返回同一个模糊 500

短期省事，长期排查和协作成本会很高。

## 小结

这一篇最重要的收获，是你已经真正用 Node.js 原生能力把一个 HTTP 服务跑起来了。

你现在应该能理解：`http.createServer` 提供的是非常基础但非常核心的服务能力；`req` 里有方法、URL、Headers 和 body 流；`res` 里有状态码、响应头和响应体输出；路由、query、body 解析、错误处理这些高层体验，在原生层都需要你自己明确组织。

下一篇我们就会顺着这个认知自然过渡到框架：**Express 和 Hono 到底帮你省掉了什么，它们各自的取舍又是什么。**

## 练习题与思考题

- 给上面的原生 API 服务再加一个 `GET /users/:id` 路由，自己解析路径参数
- 给 `POST /users` 增加更严格的 body 校验，比如名字最短长度
- 想想如果把日志、鉴权、错误处理都继续往这个原生服务里堆，会遇到什么维护问题
- 思考一个问题：为什么说理解原生 `http` 能帮助你更好地理解任何上层 Web 框架
