# 认证与授权：Cookie、Session、JWT、OAuth 的区别与使用边界

前面两篇我们已经把数据库和数据访问能力接上了。接下来，要进入服务端开发里最容易被混淆、也最容易被“背概念”式学习带偏的一条主线：**认证与授权。**

很多人会把登录、权限、Token、Cookie、Session、OAuth 全部混成一团。但如果你想真正具备服务端思维，就必须把这些概念拆开：

- 认证是在回答：**你是谁**
- 授权是在回答：**你能做什么**

只有先把这两个问题分开，后面再讨论 Cookie、Session、JWT、OAuth，才不会越学越乱。

## 本篇目标

读完这篇，你应该能做到这些事：清楚区分认证和授权，理解 Cookie、Session、JWT、OAuth 各自解决什么问题，知道它们之间的常见组合方式，也能写出一个最小的登录校验和鉴权中间件示例，并判断不同方案的适用边界。

## 本篇核心知识

本篇重点围绕这些内容展开：**认证、授权、Cookie、Session、JWT、OAuth、密码哈希、登录流程、权限校验、中间件、状态管理边界。**

## 为什么认证和授权必须先拆开

很多服务端设计混乱，根源就是这两个问题从一开始没分清。

### 认证 Authentication

认证要回答的是：**当前请求发起者到底是谁。**

例如：

- 你有没有登录
- 你提交的用户名密码是否正确
- 这个 Token 是否对应某个合法用户

### 授权 Authorization

授权要回答的是：**就算你已经被确认身份了，你有没有权限做当前这件事。**

例如：

- 普通用户能不能删除别人的文章
- 运营角色能不能查看后台报表
- 管理员能不能封禁用户

### 一个非常关键的认知

```text
已认证 ≠ 已授权
```

也就是说：你登录成功了，不代表你就有权限做任何事。

## 最常见的认证链路，可以先怎么理解

一个最简化的登录流程大致像这样：

```text
用户提交账号密码
        ↓
服务端查询用户
        ↓
校验密码哈希是否匹配
        ↓
认证成功后生成登录态
  ├─ Session + Cookie
  └─ JWT（可能放 Cookie，也可能由前端持有）
        ↓
后续请求携带身份凭证
        ↓
服务端识别用户身份
```

所以，认证系统的核心不只是“发一个 Token”，而是：**服务端如何在后续请求里持续识别同一个用户。**

## Cookie 到底是什么，它在认证里扮演什么角色

Cookie 本质上是一种浏览器和服务端之间协作保存状态的小机制，它本身**不是认证方案**，但经常是认证链路里非常重要的一环。

最常见模式：

- 服务端通过 `Set-Cookie` 响应头写入一个值
- 浏览器后续请求自动带上这个 Cookie
- 服务端据此识别用户状态

### 一个简化理解

```text
服务端：把这个会话标识记住
        ↓
浏览器：后续请求自动带回来
        ↓
服务端：哦，这是之前那个用户的会话
```

所以 Cookie 更像一种**状态传递媒介**。

## Session 到底是什么

Session 可以先理解成：**服务端保存的一份会话状态。**

最常见模式是：

- 服务端创建一条会话记录，例如 `sessionId -> userId`
- 把 `sessionId` 通过 Cookie 发给浏览器
- 浏览器后续自动带回 `sessionId`
- 服务端再去会话存储里查出对应用户

这条链路画出来是：

```text
浏览器 Cookie
  └─ sessionId=abc123
            ↓
服务端 Session 存储
  └─ abc123 -> userId=42
```

### Session 的优点

- 服务端可控性强
- 失效和注销更直接
- 比较适合传统 Web 登录态

### Session 的代价

- 服务端要维护状态存储
- 多实例部署时要考虑共享会话
- 更依赖服务端会话管理基础设施

## JWT 到底是什么

JWT 可以先粗略理解成：**一种自包含用户身份信息的令牌格式。**

它通常包含：

- 头部信息
- 载荷信息，例如用户 id、角色、过期时间
- 签名

最重要的特点是：**服务端可以通过签名验证它是否可信，而不一定每次都去查一份中心化 Session 存储。**

### 一个常见直觉

```text
Session 更像：
“浏览器拿着一个会话编号，服务端回头查档案”

JWT 更像：
“浏览器拿着一张带签名的身份票据，服务端先验票再决定要不要信”
```

### JWT 的优点

- 无状态感更强
- 适合服务间透传身份信息的某些场景
- 跨系统调用时常见

### JWT 的代价

- 失效控制通常没有 Session 那么直接
- 票据一旦泄露，风险比较直接
- 很多团队误以为“用了 JWT 就万事大吉”

所以 JWT 不是更高级的默认答案，而是有适用边界的方案。

## Session 和 JWT，到底该怎么理解它们的区别

| 维度 | Session | JWT |
| --- | --- | --- |
| 状态存储 | 服务端维护会话状态 | 令牌自身携带部分状态信息 |
| 注销控制 | 更直接 | 通常更依赖过期时间、黑名单或额外机制 |
| 多实例部署 | 需共享会话存储 | 更自然，但不是没成本 |
| 常见场景 | 传统 Web 登录态 | API、服务间认证、某些前后端分离场景 |

这里最重要的不是背表，而是明白：**它们在解决“后续请求如何识别用户身份”这个问题时，采用了不同策略。**

## OAuth 到底又是什么

OAuth 和“自己发 JWT”“自己做 Session”不是一个层级的话题。

你可以先把 OAuth 理解成：**一种授权委托机制，常见于“用第三方账号登录”这类场景。**

例如：

- 用 GitHub 登录
- 用 Google 登录
- 用企业统一身份系统登录

这里它重点解决的是：

```text
用户允许第三方身份提供者参与认证或授权流程
        ↓
你的应用拿到某种授权结果
        ↓
再把它转换成你自己系统里的登录态
```

所以 OAuth 更接近“第三方身份接入方式”，而不是“你系统最终内部怎么维持登录态”的唯一答案。

很多真实项目里，流程其实是：

```text
用户通过 OAuth 完成第三方登录
        ↓
你的服务端识别出内部用户
        ↓
再发你自己的 Session 或 JWT
```

## 密码为什么必须存哈希，而不是明文

这是认证系统里最基础也最不能妥协的一点。

**绝对不要存明文密码。**

服务端保存的，应该是经过专门密码哈希算法处理后的结果。

常见做法是使用：

- `bcrypt`
- `argon2`

它们的意义不是“简单加密一下”，而是为了让密码泄露时更难被直接反推出原文。

### 一个最小密码校验示例

### JavaScript 版本

```js
const bcrypt = require('bcryptjs');

async function verifyPassword(plainPassword, passwordHash) {
  return bcrypt.compare(plainPassword, passwordHash);
}
```

### TypeScript 版本

```ts
import bcrypt from 'bcryptjs';

async function verifyPassword(
  plainPassword: string,
  passwordHash: string,
): Promise<boolean> {
  return bcrypt.compare(plainPassword, passwordHash);
}
```

这里你最该记住的不是 API，而是：**服务端在认证时比对的是“用户输入的原始密码”和“数据库里存的密码哈希”。**

## 案例：最小登录接口 + JWT 鉴权中间件

这里选 JWT 不是因为它永远最好，而是它很适合把“认证链路”的核心动作说明白。

### 项目结构

```text
auth-demo/
  src/
    server.js
    server.ts
```

### JavaScript 版本

```js
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET ?? 'dev-secret';

const users = [
  {
    id: 1,
    email: 'alice@test.com',
    role: 'admin',
    passwordHash: bcrypt.hashSync('123456', 10),
  },
];

app.post('/login', async (req, res) => {
  const email = typeof req.body.email === 'string' ? req.body.email.trim() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  const user = users.find((item) => item.email === email);
  if (!user) {
    return res.status(401).json({ message: 'invalid credentials' });
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    return res.status(401).json({ message: 'invalid credentials' });
  }

  const token = jwt.sign(
    { userId: user.id, role: user.role },
    JWT_SECRET,
    { expiresIn: '1h' },
  );

  return res.json({ token });
});

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization ?? '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7)
    : '';

  if (!token) {
    return res.status(401).json({ message: 'missing token' });
  }

  try {
    req.auth = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ message: 'invalid token' });
  }
}

app.get('/me', authMiddleware, (req, res) => {
  res.json({ user: req.auth });
});

app.listen(3000, () => {
  console.log('auth server running at http://127.0.0.1:3000');
});
```

### TypeScript 版本

```ts
import express, { NextFunction, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

interface AuthPayload {
  userId: number;
  role: string;
  iat?: number;
  exp?: number;
}

interface AuthedRequest extends Request {
  auth?: AuthPayload;
}

const app = express();
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET ?? 'dev-secret';

const users = [
  {
    id: 1,
    email: 'alice@test.com',
    role: 'admin',
    passwordHash: bcrypt.hashSync('123456', 10),
  },
];

app.post('/login', async (req: Request, res: Response) => {
  const email = typeof req.body.email === 'string' ? req.body.email.trim() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  const user = users.find((item) => item.email === email);
  if (!user) {
    return res.status(401).json({ message: 'invalid credentials' });
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    return res.status(401).json({ message: 'invalid credentials' });
  }

  const token = jwt.sign(
    { userId: user.id, role: user.role },
    JWT_SECRET,
    { expiresIn: '1h' },
  );

  return res.json({ token });
});

function authMiddleware(req: AuthedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization ?? '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7)
    : '';

  if (!token) {
    res.status(401).json({ message: 'missing token' });
    return;
  }

  try {
    req.auth = jwt.verify(token, JWT_SECRET) as AuthPayload;
    next();
  } catch {
    res.status(401).json({ message: 'invalid token' });
  }
}

app.get('/me', authMiddleware, (req: AuthedRequest, res: Response) => {
  res.json({ user: req.auth });
});

app.listen(3000, () => {
  console.log('auth server running at http://127.0.0.1:3000');
});
```

### 这个例子最重要的是什么

不是某个库名字，而是认证链路的结构：

```text
登录接口
  ├─ 查用户
  ├─ 验密码
  └─ 生成身份凭证

后续接口
  ├─ 读取凭证
  ├─ 验证凭证
  └─ 识别用户身份
```

## 认证通过了，授权怎么做

授权的核心，不是“能不能读出用户”，而是：**当前用户是否具备某个权限或角色。**

### 一个最小角色判断示例

```js
function requireAdmin(req, res, next) {
  if (req.auth?.role !== 'admin') {
    return res.status(403).json({ message: 'forbidden' });
  }

  next();
}
```

然后组合使用：

```js
app.delete('/users/:id', authMiddleware, requireAdmin, (req, res) => {
  res.status(204).end();
});
```

这说明认证和授权在链路里通常是：

```text
先确认你是谁
      ↓
再判断你能做什么
```

## Cookie + Session、JWT、OAuth，到底怎么选

不要把它理解成“谁最先进”，更应该按场景选。

### Cookie + Session 更常见于

- 传统 Web 登录态
- 服务端对会话控制要求高
- 注销和失效管理希望更直接

### JWT 更常见于

- API 化系统
- 前后端分离较明显的场景
- 服务间身份透传需求

### OAuth 更常见于

- 第三方账号登录
- 企业统一身份接入
- 授权委托场景

更关键的是：**它们不是完全互斥。** 例如 OAuth 负责引入第三方身份，最后你自己的系统内部仍然可以选择 Session 或 JWT 维持登录态。

## Cookie 安全属性为什么要知道

如果你选择基于 Cookie 的登录态，就至少要知道这些属性：

- `HttpOnly`
- `Secure`
- `SameSite`

它们分别在帮助你控制：

- 前端脚本是否可读
- 是否只在 HTTPS 下发送
- 跨站请求时 Cookie 的携带策略

你现在先不用把每个细节背成规范，但要先建立一个意识：**Cookie 不是“写进去就完了”，它本身也有安全策略。**

## 前端开发者特别提醒

**不要把认证和授权混为一谈。**  
登录成功不代表一定能操作所有资源。

**不要存明文密码。**  
永远都不要。

**不要把 JWT 当成“更高级所以默认更好”的答案。**  
它有适用场景，也有代价。

**不要觉得 OAuth 就等于“你们项目有登录功能”。**  
OAuth 更偏第三方授权接入，不是所有内部登录都需要它。

**不要相信前端自己传来的用户角色。**  
权限判断必须由服务端自己基于可信身份信息决定。

## Bun 兼容性提醒

这一篇的核心是认证与授权模型本身，而不是某个运行时独占特性。Bun 也能支持 Cookie、JWT 等常见链路，但真正决定系统是否稳的，是你是否把认证、授权、密码哈希、身份凭证和权限校验的边界想清楚。

## 常见坑

### 把密码直接存明文或可逆加密结果

这是非常严重的安全问题。

### 登录接口只发 token，不设计后续权限校验

这样只能说明“你是谁”，却还没真正完成“你能做什么”的控制。

### JWT 过期、注销、刷新策略完全没想

最后很容易在真实业务里出现状态管理混乱。

### 角色和权限模型完全写死在前端

服务端最终必须自己做可信判断。

## 小结

这一篇最重要的收获，是你已经把认证与授权从一堆混乱名词里真正拆开了。

你现在应该已经建立这样的认知：认证回答“你是谁”，授权回答“你能做什么”；Cookie 是状态传递媒介，Session 是服务端会话方案，JWT 是带签名的身份票据，OAuth 是第三方授权接入机制；无论方案怎么选，密码哈希、身份凭证验证和服务端权限判断都不能缺席。

下一篇我们会把这一章最后一块能力补齐：**安全基础。** 到那时，这条主线会真正完整——你不仅知道怎么存数据、查数据、识别用户，还知道为什么一个服务从第一版开始就必须有最基本的安全意识。

## 练习题与思考题

- 用你自己的话分别解释：认证、授权、Cookie、Session、JWT、OAuth 各自在解决什么问题
- 给一个已认证接口再加一层角色判断，只允许 `admin` 访问
- 思考一个问题：为什么“前端已经做了登录态管理”并不能替代服务端认证
- 再思考一个问题：如果你的系统支持“GitHub 登录”，为什么最后仍然常常要回到你自己系统内部的用户和权限模型上
