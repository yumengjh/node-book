# 测试、日志、错误治理与可观测性：让服务真的能维护

如果说前面的章节解决的是“服务怎么写出来”，那么这一篇要解决的是一个非常现实的问题：**服务写出来之后，怎么证明它可靠、怎么定位问题、怎么长期维护。**

很多 Node.js 初学项目都有一个共同特征：本地能跑，接口能通，页面能调。但只要一进入团队协作、持续迭代和线上环境，就会立刻暴露另一类问题：

- 改了一个地方，别的地方是不是被悄悄改坏了
- 报错了，日志里到底能不能看清发生了什么
- 线上问题出现时，怎么知道是哪个环节慢了、错了、挂了
- 服务有没有健康检查、有没有请求 id、有没有结构化日志

这些问题都属于“可维护性”范畴，而测试、日志、错误治理和可观测性，就是这条主线的基础能力。

## 本篇目标

读完这篇，你应该能做到这些事：理解为什么服务端代码必须建立测试、日志和错误治理习惯，知道单元测试、集成测试在 Node.js 服务里分别在解决什么问题，理解结构化日志和请求级错误治理的价值，也能对健康检查、请求 id、基本可观测性建立稳定认知。

## 本篇核心知识

本篇重点围绕这些内容展开：**单元测试、集成测试、`node:test`、断言、结构化日志、请求 id、统一错误格式、健康检查、可观测性、问题定位链路。**

## 为什么“本地能跑”不等于“服务可维护”

因为真实服务的难点，不只在功能正确，还在这些问题：

- 改动能不能被快速验证
- 出问题时能不能快速定位
- 接口错误和系统错误能不能清楚区分
- 日志是不是足够支持排障
- 团队里其他人接手时能不能理解系统状态

所以服务端开发到一定阶段，重心就一定会从“写功能”逐渐转向“如何让功能持续可控”。

## 测试到底在服务端里解决什么问题

一句话先说结论：**测试是在帮助你验证行为是否符合预期，并降低迭代时引入隐蔽回归的概率。**

你可以先粗略把服务端测试分成两层。

### 单元测试

更关注某个函数、模块、小逻辑是否正确。

例如：

- 参数校验函数
- 权限判断函数
- 格式转换函数

### 集成测试

更关注几个模块连起来后是否正常工作。

例如：

- 一个路由 + 中间件 + repository 是否协同正常
- 某个接口在接近真实请求场景下是否返回正确响应

## 为什么前端开发者在 Node 服务里更应该建立测试习惯

因为服务端很多错误不像页面那样“肉眼一看就知道”。

例如：

- 某个接口权限放宽了
- 某个数据校验逻辑悄悄失效了
- 某个错误响应从 400 变成了 500
- 某个查询条件少了一项

这些问题如果没有测试，通常得等到真实调用或线上日志里才发现。

## 用 Node 内置 `node:test` 做一个最小测试示例

为了不把主线带偏，我们先用 Node 自带测试能力做示例。

### JavaScript 版本

`validate-user.js`：

```js
function validateUserInput(body) {
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const nickname = typeof body.nickname === 'string' ? body.nickname.trim() : '';

  if (!email.includes('@')) {
    return { ok: false, message: 'invalid email' };
  }

  if (nickname.length < 2) {
    return { ok: false, message: 'nickname is too short' };
  }

  return { ok: true, data: { email, nickname } };
}

module.exports = { validateUserInput };
```

`validate-user.test.js`：

```js
const test = require('node:test');
const assert = require('node:assert/strict');
const { validateUserInput } = require('./validate-user');

test('should reject invalid email', () => {
  const result = validateUserInput({ email: 'abc', nickname: 'Tom' });
  assert.equal(result.ok, false);
  assert.equal(result.message, 'invalid email');
});

test('should accept valid input', () => {
  const result = validateUserInput({ email: 'tom@test.com', nickname: 'Tom' });
  assert.equal(result.ok, true);
  assert.deepEqual(result.data, {
    email: 'tom@test.com',
    nickname: 'Tom',
  });
});
```

### TypeScript 版本

`validate-user.ts`：

```ts
export function validateUserInput(body: { email?: unknown; nickname?: unknown }) {
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const nickname = typeof body.nickname === 'string' ? body.nickname.trim() : '';

  if (!email.includes('@')) {
    return { ok: false as const, message: 'invalid email' };
  }

  if (nickname.length < 2) {
    return { ok: false as const, message: 'nickname is too short' };
  }

  return {
    ok: true as const,
    data: { email, nickname },
  };
}
```

`validate-user.test.ts`：

```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { validateUserInput } from './validate-user';

test('should reject invalid email', () => {
  const result = validateUserInput({ email: 'abc', nickname: 'Tom' });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.message, 'invalid email');
  }
});

test('should accept valid input', () => {
  const result = validateUserInput({ email: 'tom@test.com', nickname: 'Tom' });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.deepEqual(result.data, {
      email: 'tom@test.com',
      nickname: 'Tom',
    });
  }
});
```

### 这个例子最重要的意义

不是某个测试框架名字，而是让你看到：**服务端很多核心行为，其实很适合先从小函数、小模块测试开始建立保护网。**

## 日志为什么比你想象中更重要

因为服务端不像页面那样有肉眼可见 UI。很多时候，你对服务内部状态的理解都要依赖日志。

日志至少在做这些事：

- 记录请求进出
- 记录错误上下文
- 记录关键业务动作
- 帮助排查线上问题

但日志不是“多打一点 console.log”就行。真正有价值的日志更强调：

- 结构化
- 可筛选
- 可关联
- 不泄露敏感信息

## 结构化日志为什么值得早点建立

因为一旦服务进入团队协作和线上环境，纯文本碎片化日志会很难检索和聚合。

你可以先理解结构化日志的价值：

```text
不是只打印一句字符串
而是打印一条可解析的事件记录
```

例如：

```js
console.log(JSON.stringify({
  level: 'info',
  event: 'user_login',
  userId: 42,
  requestId: 'req_123',
}));
```

真实项目里很多团队会进一步用 `pino` 这类库，但你现在先建立“结构化日志意识”比背库名更重要。

## 请求 id 为什么很有用

因为一个请求在服务里常常会经过：

- 路由
- 中间件
- 数据库访问
- 外部服务调用

如果日志里没有一个统一的请求 id，把这些碎片串起来会很难。

### 一个最小请求 id 中间件示例

### JavaScript 版本

```js
const { randomUUID } = require('node:crypto');

function requestIdMiddleware(req, res, next) {
  req.requestId = randomUUID();
  res.setHeader('X-Request-Id', req.requestId);
  next();
}
```

### TypeScript 版本

```ts
import { randomUUID } from 'node:crypto';
import { NextFunction, Request, Response } from 'express';

export interface RequestWithId extends Request {
  requestId?: string;
}

export function requestIdMiddleware(
  req: RequestWithId,
  res: Response,
  next: NextFunction,
): void {
  req.requestId = randomUUID();
  res.setHeader('X-Request-Id', req.requestId);
  next();
}
```

它的价值很直接：同一个请求链上的日志都可以带上同一个 id。

## 统一错误治理为什么不能靠“哪里出错哪里打印”

因为如果每个地方都各自处理错误，很快就会出现这些问题：

- 错误格式不统一
- 有的错误进日志，有的没进
- 有的地方把内部异常直接暴露给客户端
- 很难区分业务错误和系统错误

更稳的做法通常是：

- 业务层明确区分可预期错误和不可预期错误
- 中间件层统一兜底错误响应
- 日志层记录足够上下文

### 一个最小统一错误处理中间件示例

```js
app.use((err, req, res, next) => {
  console.error(JSON.stringify({
    level: 'error',
    requestId: req.requestId,
    message: err.message,
    stack: err.stack,
  }));

  res.status(500).json({
    message: 'internal server error',
    requestId: req.requestId,
  });
});
```

这就比“随便 catch 一下然后 console.log”更像真正可维护的服务。

## 可观测性可以先粗略理解成什么

你可以先把可观测性理解成：**当服务出问题时，你有没有足够的信息知道它出了什么问题、为什么出问题、问题大概在哪一层。**

初学阶段先不用把它理解成一大堆监控平台名词。你先记住三个最基础支点就够了：

- 日志 Logs
- 指标 Metrics
- 链路追踪 Traces

现在这篇主要帮助你把日志和基础健康检查打稳。

## 健康检查为什么很重要

很多服务都至少应该有一个健康检查接口，例如：

```js
app.get('/health', (_req, res) => {
  res.json({ ok: true, uptime: process.uptime() });
});
```

它的作用包括：

- 给部署系统探测服务是否活着
- 给你快速判断服务基本状态
- 给反向代理或容器编排系统做探针

更进一步，你还会见到：

- liveness：我活着吗
- readiness：我准备好接流量了吗

初学阶段先知道“健康检查不是装饰接口，而是运维协作接口”就够了。

## 前端开发者特别提醒

**不要觉得测试是上线后才需要的东西。**  
很多最值得测的，其实是你最核心的业务规则和边界判断。

**不要把日志等同于调试输出。**  
日志是服务可维护性的基础设施之一。

**不要把所有错误都原样返回给客户端。**  
内部堆栈和异常细节通常不该直接暴露出去。

**不要忽略请求级上下文。**  
请求 id 这种小机制，在排障时价值非常大。

## Bun 兼容性提醒

Bun 也支持测试、日志和服务运行能力，但这一篇讲的重点是工程习惯而不是某个运行时 API。真正决定服务是否可维护的，是你有没有建立测试保护网、结构化日志、错误治理和最小可观测性，而不是具体用哪个命令执行它们。

## 常见坑

### 只有手工点点接口，没有自动化测试

一旦回归问题变多，团队效率会明显下降。

### 日志全靠散乱的 `console.log`

本地调试能凑合，线上排障会很痛苦。

### 错误处理四处分散，没有统一出口

很快就会变成“每个接口都长得不一样”。

### 健康检查缺失

部署和运维协作时会很被动。

## 小结

这一篇最重要的收获，是你已经开始把 Node.js 服务从“能跑”推进到“能维护”。

测试在帮你保护行为边界，日志在帮你理解运行状态，错误治理在帮你统一问题出口，而健康检查和请求 id 则让服务更像真正可运维、可排障的系统。它们都不是华丽附加项，而是服务长期演进时极其基础的工程能力。

下一篇我们会继续往前走，把服务真正放到线上语境里讨论：**部署与性能优化。** 到那时，Node.js 的运行时边界、连接池、缓存、反向代理、优雅停机这些问题会真正串到一起。

## 练习题与思考题

- 给你已经写过的某个参数校验函数补一个最小单元测试
- 给一个 Express 服务加上请求 id 和结构化日志输出
- 思考一个问题：为什么“本地用 console 看一眼”不能替代长期的日志治理
- 再思考一个问题：为什么健康检查接口本质上也是服务对部署系统暴露的一种协作契约
