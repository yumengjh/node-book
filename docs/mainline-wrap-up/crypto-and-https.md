# 核心模块补遗：crypto、https 与安全通信基础

前面的章节里，我们已经重点讲了 `path`、`fs`、`url`、`os`、`buffer`、`stream`、`http`、`events`、`process` 等核心能力。但如果回头对照 Node.js 常见核心模块地图，你会发现还有两块很值得补齐：**`crypto` 和 `https`。**

它们都不是“日常每行代码都在写”的模块，却都非常关键：

- `crypto` 让你真正接触到哈希、随机值、签名、密码学安全基础
- `https` 则把 HTTP 从“能通信”推进到“更安全地通信”

这篇不会把你训练成密码学专家或网络安全工程师，但会帮助你建立一套非常实用的基础认知：在 Node.js 里，这两个核心模块到底在解决什么问题。

## 本篇目标

读完这篇，你应该能做到这些事：知道 `crypto` 最常见在什么场景下使用，理解哈希、随机值、密码哈希和签名是不同问题；也知道 `https` 在 HTTP 之上增加了什么能力，理解为什么现代服务几乎都离不开 HTTPS，以及在 Node.js 里它与普通 `http` 服务的关系。

## 本篇核心知识

本篇重点围绕这些内容展开：**`crypto.createHash`、`randomBytes`、`randomUUID`、密码哈希与通用哈希的区别、HMAC / 签名直觉、`https`、TLS 基础认知、Node.js HTTPS 服务与客户端请求。**

## 为什么 `crypto` 值得前端转 Node.js 的开发者单独补一篇

因为很多前端开发者会在服务端代码里第一次遇到这些场景：

- 生成安全随机字符串
- 计算文件或内容摘要
- 比较密码哈希
- 生成签名
- 校验 webhook 签名

如果没有一套基本认知，就很容易把这些问题混成一团。例如：

- 把普通哈希误当密码存储方案
- 把“随机字符串”写成不安全实现
- 不清楚摘要、签名、密码哈希其实不是同一类问题

所以这篇的目标，不是把密码学讲深，而是把 **Node.js 服务里最常遇到的 crypto 场景讲清楚。**

## `crypto` 模块最常见在解决哪些问题

可以先按问题类型来理解。

### 哈希 Digest / Hash

回答的是：**我怎样把一段输入映射成固定长度摘要。**

常见用途：

- 计算文件摘要
- 内容去重
- 快速比较内容是否一致

### 安全随机值 Random

回答的是：**我怎样生成足够不可预测的随机数据。**

常见用途：

- 重置密码 token
- 验证码 / 一次性令牌
- session id / 随机标识

### 签名 / HMAC

回答的是：**我怎样验证一段消息没有被篡改，并且确实来自某个共享密钥持有方。**

常见用途：

- webhook 校验
- 请求签名
- 某些系统间安全校验

### 密码哈希 Password Hash

回答的是：**我怎样安全保存用户密码，而不是明文存储。**

这和普通哈希不是同一层问题。

## 普通哈希为什么不能直接拿来存密码

这是一个非常重要的边界。

例如：

```js
const crypto = require('node:crypto');

const digest = crypto.createHash('sha256').update('123456').digest('hex');
console.log(digest);
```

这当然能产生一个哈希值，但**不意味着它就适合直接当密码存储方案**。

原因很简单：

- 通用哈希太快
- 对密码场景不够“抗暴力尝试”
- 不具备密码存储场景需要的慢哈希设计

所以密码存储通常更适合：

- `bcrypt`
- `argon2`

Node.js 的 `crypto` 模块当然很重要，但你必须知道：**不是所有“哈希”都适合拿来做密码哈希。**

## 最基础的 `crypto` 哈希示例

### JavaScript 版本

```js
const crypto = require('node:crypto');

const content = 'hello node';
const digest = crypto
  .createHash('sha256')
  .update(content)
  .digest('hex');

console.log(digest);
```

### TypeScript 版本

```ts
import crypto from 'node:crypto';

const content = 'hello node';
const digest = crypto
  .createHash('sha256')
  .update(content)
  .digest('hex');

console.log(digest);
```

### 这个例子最适合什么场景

- 文件内容摘要
- 简单去重 key
- 比较内容是否变化

而不是密码存储。

## `randomBytes` 和 `randomUUID` 为什么很有用

很多服务端场景都需要“足够难猜”的随机值。

### `randomBytes`

### JavaScript 版本

```js
const crypto = require('node:crypto');

const token = crypto.randomBytes(16).toString('hex');
console.log(token);
```

### TypeScript 版本

```ts
import crypto from 'node:crypto';

const token = crypto.randomBytes(16).toString('hex');
console.log(token);
```

这个特别适合：

- 一次性 token
- 邮件验证 token
- 密码找回 token

### `randomUUID`

```js
const crypto = require('node:crypto');
console.log(crypto.randomUUID());
```

它很适合用来生成：

- 请求 id
- 资源 id（如果你就是想要 UUID 形式）
- 临时会话标识

这里最重要的不是 API 名字，而是：**安全相关随机值不要自己手搓。**

## HMAC / 签名直觉应该怎么理解

你可以先把 HMAC 理解成：**基于共享密钥，对消息做摘要签名，用来校验消息没有被篡改。**

### 一个最小示意

### JavaScript 版本

```js
const crypto = require('node:crypto');

const secret = 'demo-secret';
const payload = 'order=123&amount=99';

const signature = crypto
  .createHmac('sha256', secret)
  .update(payload)
  .digest('hex');

console.log(signature);
```

### TypeScript 版本

```ts
import crypto from 'node:crypto';

const secret = 'demo-secret';
const payload = 'order=123&amount=99';

const signature = crypto
  .createHmac('sha256', secret)
  .update(payload)
  .digest('hex');

console.log(signature);
```

### 它通常用在哪里

- webhook 校验
- 系统间约定的签名接口
- 某些外部平台回调验证

这里最值得你先记住的不是公式，而是：**它的目标不是保密内容，而是验证内容和来源。**

## `https` 在 Node.js 里到底比 `http` 多了什么

一句话先说结论：**HTTPS = HTTP + TLS 安全传输层。**

也就是说：

- 还是 HTTP 语义
- 还是请求、响应、状态码、Header、Body
- 但传输链路更安全，能提供加密和身份校验能力

所以你可以把它先理解成：

```text
http：能通信
https：能更安全地通信
```

## 为什么现代 Web 服务几乎都离不开 HTTPS

因为它在解决非常现实的问题：

- 传输内容不被轻易窃听
- 客户端更能确认自己连的是正确服务器
- Cookie 的某些安全属性依赖 HTTPS
- 浏览器和现代 Web 平台对 HTTPS 越来越“默认偏好”

也就是说，HTTPS 不是“安全锦上添花”，而是现代线上服务的基础能力。

## Node.js 里最小 HTTPS 服务示例应该怎么看

注意：真正跑 HTTPS 服务需要证书和私钥文件。这里我们先只看最小结构，重点是理解它和 `http.createServer` 的关系。

### JavaScript 版本

```js
const fs = require('node:fs');
const https = require('node:https');

const server = https.createServer(
  {
    key: fs.readFileSync('./certs/server.key'),
    cert: fs.readFileSync('./certs/server.crt'),
  },
  (req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('hello from https server');
  },
);

server.listen(3443, () => {
  console.log('https server running at https://127.0.0.1:3443');
});
```

### TypeScript 版本

```ts
import fs from 'node:fs';
import https from 'node:https';

const server = https.createServer(
  {
    key: fs.readFileSync('./certs/server.key'),
    cert: fs.readFileSync('./certs/server.crt'),
  },
  (_req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('hello from https server');
  },
);

server.listen(3443, () => {
  console.log('https server running at https://127.0.0.1:3443');
});
```

### 这个示例最重要的认知是什么

不是立刻让你自己维护证书，而是帮助你理解：**在 Node.js 中，HTTPS 服务本质上仍然是 HTTP 服务模型，只是创建 server 时多了 TLS 配置。**

## 为什么很多真实项目里 Node.js 不一定直接终止 HTTPS

因为线上常见链路往往是：

```text
浏览器
   ↓
Nginx / 负载均衡 / 网关（处理 HTTPS）
   ↓
Node.js 服务（内网中仍可能是 http）
```

也就是说，很多时候 HTTPS 的证书管理和 TLS 终止不一定直接放在 Node.js 进程里，而是交给更靠前的代理层处理。

所以你要建立一个很重要的现实认知：**Node.js 当然能直接起 HTTPS 服务，但真实部署里，HTTPS 终止常常是基础设施层在做。**

## Node.js 里发 HTTPS 请求和普通 HTTP 请求，有什么直觉差别

现代 Node.js 里，很多场景会直接使用 `fetch`，它会自然处理 `https://` 链接。

例如：

```js
const res = await fetch('https://example.com/api/posts');
const data = await res.json();
```

如果你从更底层模块视角去看，也有 `https.request` 这类方式，但对多数应用开发来说，**先从“协议是 https://，传输更安全”这个角度建立认知就足够了。**

## `crypto` 和 `https` 这两块，为什么常常在真实项目里一起出现

因为很多安全相关场景都会同时牵涉：

- 安全随机值
- Token / 签名 / 哈希
- HTTPS 传输
- Cookie / Session / JWT 安全传递

可以先用一个简单链路理解：

```text
用户登录
   ↓
服务端验证密码哈希
   ↓
服务端生成安全 token 或 session 标识
   ↓
通过 HTTPS 返回给浏览器
   ↓
后续请求在 HTTPS 通道中继续携带身份信息
```

这就说明：**安全从来不是单点能力，而是一条链。**

## 前端开发者特别提醒

**不要把普通哈希误当成密码存储方案。**  
密码哈希和通用内容摘要不是一回事。

**不要自己手搓安全随机值。**  
需要随机 token 时，优先用 `crypto.randomBytes` 或 `randomUUID` 这类能力。

**不要把 HTTPS 理解成“只是把 http 改成 https”。**  
它背后是安全传输链路能力。

**不要误以为 Node.js 线上一定自己直接处理证书。**  
很多时候 HTTPS 终止会交给反向代理或网关。

## Bun 兼容性提醒

Bun 也兼容了很多 Node.js 的 `crypto` 能力，并且对 HTTPS 与 `fetch` 支持也不错。但这一篇最重要的不是某个运行时的 API 是否更顺手，而是你是否真的分清了：哈希、密码哈希、随机值、签名、HTTPS 传输，这些是在解决不同层次的问题。

## 常见坑

### 用 `sha256(password)` 直接存密码

这是非常典型但不够安全的做法。

### 自己拼“随机字符串”做重置密码 token

如果随机性不足，会带来明显风险。

### 把签名、加密、哈希混成一个概念

这会导致选错方案，甚至看似“做了安全”，其实没做对。

### 以为 HTTPS 全靠应用代码自己解决

真实部署里往往还要结合代理层和证书管理体系一起看。

## 小结

这一篇最重要的收获，是你已经把 Node.js 核心模块里两块非常关键但容易被跳过的能力补齐了。

`crypto` 让你真正接触到哈希、随机值、签名这些安全基础能力，也帮助你分清了通用哈希和密码哈希不是同一个问题；`https` 则让你看清了 HTTP 从“能通信”到“更安全地通信”的差别，并理解了它在现代线上服务里的实际位置。

补完这两块之后，你对 Node.js 核心模块地图的理解就更完整了，不再只停留在最常见的文件和网络层 API 上。

## 练习题与思考题

- 用 `crypto.createHash('sha256')` 给一段文本生成摘要，并思考它适合哪些场景、不适合哪些场景
- 用 `randomBytes` 生成一个重置密码 token，并把它保存为十六进制字符串
- 思考一个问题：为什么“哈希”“密码哈希”“签名”明明都和 `crypto` 有关，却不是同一类问题
- 再思考一个问题：为什么真实线上系统里，HTTPS 很多时候会在反向代理层终止，而不是总由 Node.js 应用自己直接处理证书
