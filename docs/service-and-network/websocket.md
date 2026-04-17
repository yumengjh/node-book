# WebSocket 与实时通信：什么时候该用，什么时候不该用

前面几篇我们已经把 HTTP 基础、原生 Node.js 服务、框架、中间件、上传下载都串起来了。现在来补这一大章节的最后一块能力：**实时通信。**

很多前端开发者一提到“实时”，第一反应就是 WebSocket。但真实项目里，最容易出现的误区恰恰是：**还没想清楚需求是否真的需要实时双向连接，就先把 WebSocket 当默认答案。**

所以这一篇不只是教你怎么用，更重要的是帮你建立判断力：

- WebSocket 到底解决什么问题
- 它和普通 HTTP 有什么本质区别
- 哪些场景适合它
- 哪些场景其实轮询、短轮询、SSE 或普通 HTTP 已经够了

## 本篇目标

读完这篇，你应该能做到这些事：理解 WebSocket 和普通 HTTP 请求/响应模型的差异，知道它为什么适合低延迟实时通信，理解连接、消息、广播这些基础概念，也能判断它的适用边界，并写出一个最小可运行的实时消息示例。

## 本篇核心知识

本篇重点围绕这些内容展开：**实时通信、长连接、握手、消息推送、广播、心跳、连接管理、HTTP 与 WebSocket 边界、聊天室类场景、何时不该用 WebSocket。**

## 为什么普通 HTTP 不天然等于实时通信

普通 HTTP 最典型的模型是：

```text
客户端发起请求
      ↓
服务端处理
      ↓
服务端返回响应
      ↓
这次交互结束
```

这个模型非常适合：

- 页面加载数据
- 提交表单
- 创建和查询资源
- 一次性接口响应

但如果你的需求变成：

- 服务端一有新消息就立刻推给客户端
- 多个客户端之间要低延迟同步状态
- 用户在线状态要实时变化
- 聊天室消息要即时广播

那普通 HTTP 的“请求一次，响应一次”就不那么自然了。

## WebSocket 到底解决什么问题

一句话先说结论：**WebSocket 让客户端和服务端之间可以建立一条持续存在的双向通信连接。**

你可以先这样理解：

```text
HTTP 更像“发一封信，收一封回信”
WebSocket 更像“打通一条持续在线的通话线路”
```

这条线路一旦建立起来：

- 客户端可以随时发消息给服务端
- 服务端也可以随时主动推消息给客户端

这就是它最核心的价值。

## WebSocket 和 HTTP 的关系是什么

WebSocket 不是“完全和 HTTP 无关的另一套世界”。它通常会先通过 HTTP 发起握手，再升级到 WebSocket 连接。

你现在不需要深入底层握手报文细节，但至少要知道：

- 它通常从 HTTP 开始
- 建立后不再是普通的一问一答请求模型
- 它更适合持续连接和双向消息流

## 哪些场景真的适合 WebSocket

### 聊天和即时消息

这是最经典的场景。

### 在线协作

例如：

- 共享白板
- 多人编辑
- 实时协作文档中的状态同步

### 游戏和低延迟状态同步

尤其是对状态变化非常频繁、延迟敏感的场景。

### 实时监控面板

例如日志面板、在线指标看板、任务状态实时推送。

## 哪些场景其实不一定需要 WebSocket

这部分特别重要。

### 普通列表刷新

如果只是用户偶尔点开页面，希望拿到最新列表，普通 HTTP 足够。

### 很低频的状态变化

如果状态几分钟才变一次，轮询有时已经够用。

### 只有服务端单向通知且频率不高

某些场景用 SSE 也可能更简单。

### 业务核心根本不依赖低延迟

如果不是“实时”真的会影响体验，就没必要先上 WebSocket。

所以判断标准不是“听起来高级”，而是：**实时性是不是核心需求。**

## 可以先把 WebSocket 服务理解成什么

它和传统 HTTP 服务最大的不同，在于你不再只处理“一个请求 -> 一个响应”，而是开始处理这些问题：

- 谁连上来了
- 这个连接现在还活着吗
- 它发来了一条什么消息
- 我要回给它，还是广播给所有人
- 用户断开时怎么清理状态

也就是说，WebSocket 服务天然更像“管理一组持续在线的会话”。

## 最小 WebSocket 示例要看什么

这里用 `ws` 这个常见库做示例。重点不是背库，而是看清连接和消息模型。

### JavaScript 版本

```js
const { WebSocketServer } = require('ws');

const wss = new WebSocketServer({ port: 8080 });

wss.on('connection', (socket) => {
  console.log('client connected');

  socket.send(JSON.stringify({
    type: 'welcome',
    message: 'connected to server',
  }));

  socket.on('message', (raw) => {
    const text = raw.toString();
    console.log('received:', text);

    socket.send(JSON.stringify({
      type: 'echo',
      message: text,
    }));
  });

  socket.on('close', () => {
    console.log('client disconnected');
  });
});

console.log('websocket server running at ws://127.0.0.1:8080');
```

### TypeScript 版本

```ts
import { WebSocketServer } from 'ws';

const wss = new WebSocketServer({ port: 8080 });

wss.on('connection', (socket) => {
  console.log('client connected');

  socket.send(JSON.stringify({
    type: 'welcome',
    message: 'connected to server',
  }));

  socket.on('message', (raw: Buffer) => {
    const text = raw.toString();
    console.log('received:', text);

    socket.send(JSON.stringify({
      type: 'echo',
      message: text,
    }));
  });

  socket.on('close', () => {
    console.log('client disconnected');
  });
});

console.log('websocket server running at ws://127.0.0.1:8080');
```

### 这个例子想让你先抓住什么

不是某个库的 API，而是 WebSocket 服务的基本生命周期：

```text
客户端连接
   ↓
服务端建立 socket 会话
   ↓
双方持续收发消息
   ↓
连接关闭
```

这和普通 HTTP 接口那种“一次请求处理完就结束”的感觉完全不同。

## 广播为什么是 WebSocket 里很常见的需求

因为很多实时场景不是“服务端只回给当前请求者”，而是：**一条消息需要同步给多个在线客户端。**

例如聊天室：

- A 发送一条消息
- 服务端收到后
- 广播给当前在线的 B、C、D

### 一个最小广播示意

```js
socket.on('message', (raw) => {
  const text = raw.toString();

  for (const client of wss.clients) {
    if (client.readyState === 1) {
      client.send(JSON.stringify({
        type: 'chat',
        message: text,
      }));
    }
  }
});
```

这里最值得你注意的是：**服务端在管理的是连接集合，而不只是单次请求。**

## 案例：写一个最小聊天室服务

### 目标

- 客户端连接后收到欢迎消息
- 任一客户端发来的消息，会广播给所有在线客户端
- 服务端打印连接和断开日志

### JavaScript 版本

```js
const { WebSocketServer } = require('ws');

const wss = new WebSocketServer({ port: 8080 });

wss.on('connection', (socket) => {
  socket.send(JSON.stringify({
    type: 'system',
    message: '欢迎进入聊天室',
  }));

  socket.on('message', (raw) => {
    const text = raw.toString().trim();

    if (!text) {
      return;
    }

    for (const client of wss.clients) {
      if (client.readyState === 1) {
        client.send(JSON.stringify({
          type: 'chat',
          message: text,
        }));
      }
    }
  });

  socket.on('close', () => {
    console.log('one client left');
  });
});

console.log('chat server running at ws://127.0.0.1:8080');
```

### TypeScript 版本

```ts
import { WebSocketServer } from 'ws';

const wss = new WebSocketServer({ port: 8080 });

wss.on('connection', (socket) => {
  socket.send(JSON.stringify({
    type: 'system',
    message: '欢迎进入聊天室',
  }));

  socket.on('message', (raw: Buffer) => {
    const text = raw.toString().trim();

    if (!text) {
      return;
    }

    for (const client of wss.clients) {
      if (client.readyState === 1) {
        client.send(JSON.stringify({
          type: 'chat',
          message: text,
        }));
      }
    }
  });

  socket.on('close', () => {
    console.log('one client left');
  });
});

console.log('chat server running at ws://127.0.0.1:8080');
```

### 这个例子为什么很有代表性

因为它已经体现了 WebSocket 场景里最典型的几件事：

- 持续连接
- 接收消息
- 遍历在线连接
- 广播消息
- 断开清理

也就是说，WebSocket 服务写着写着，思维就会更像“在线会话管理”。

## 实时通信里为什么还要关心心跳和断线重连

因为 WebSocket 不是“连上就永远稳定”。真实网络环境里会有：

- 客户端掉线
- 网络抖动
- 连接空闲过久
- 代理或网关超时断开

所以真实项目里，你往往还需要考虑：

- 心跳机制：判断连接是否还活着
- 重连机制：连接断了怎么恢复
- 在线状态同步：断线后如何清理用户状态

这也是为什么很多实时系统比普通 HTTP 接口更难维护。它不是“多一个 API”这么简单，而是多了一整套连接生命周期管理问题。

## WebSocket 和 HTTP 在架构上怎么搭配

WebSocket 不会完全替代 HTTP。更多真实项目里，它们是配合关系。

例如：

- HTTP 负责登录、列表查询、历史消息拉取
- WebSocket 负责新消息实时推送、在线状态同步

可以先看一个常见组合：

```text
HTTP
  ├─ 登录
  ├─ 获取历史消息
  ├─ 获取联系人列表
  └─ 获取房间详情

WebSocket
  ├─ 新消息推送
  ├─ 在线状态变化
  └─ 实时房间事件同步
```

这说明一个很重要的现实：**WebSocket 通常不是“替代所有接口”，而是补充 HTTP 做实时部分。**

## 什么时候不该为了“高级感”强上 WebSocket

如果你的业务只是：

- 用户打开页面时拉一次数据
- 偶尔提交一个操作
- 状态更新不频繁
- 实时性不是核心体验

那普通 HTTP 往往更简单、更稳定、更容易维护。

判断标准可以先简单记成：

- **是否真的需要服务端主动推送**
- **是否真的需要低延迟同步**
- **连接管理成本是否值得**

如果答案都不强烈，那就别为了“看起来厉害”强上。

## 前端开发者特别提醒

**不要把 WebSocket 当成所有“实时感”需求的默认答案。**  
很多场景普通 HTTP 或轻量轮询已经够了。

**不要忘了连接是需要管理的。**  
连上之后，还有断开、重连、心跳、广播、清理等一整套问题。

**不要让 WebSocket 承担所有业务。**  
HTTP 仍然很适合处理登录、初始化数据和普通资源接口。

**不要忽略消息协议本身。**  
就算连的是 WebSocket，消息格式、类型字段、错误处理、鉴权也仍然需要设计。

## Bun 兼容性提醒

Bun 对 WebSocket 能力也有不错支持，某些现代实时场景体验很好。但这篇的重点不是某个运行时 API 写法，而是你是否理解“持续连接 + 双向消息 + 连接生命周期管理”这套模型。一旦模型理解了，换运行时只是接口差异，不是认知重建。

## 常见坑

### 没想清楚场景就直接上 WebSocket

最后只是把原本简单的请求/响应问题复杂化了。

### 只处理 `message`，不处理断线和错误

真实环境里连接管理问题会很快暴露。

### 广播时不检查连接状态

很容易对已关闭连接继续发送，导致错误。

### 把所有业务都塞进一个消息类型里

消息协议很快会变得混乱、不可维护。

## 小结

这一篇最重要的收获，是把“实时通信”从一个听起来很酷的词，落回到清晰的工程判断上。

WebSocket 的核心价值，是建立一条持续存在的双向通信连接，让客户端和服务端能低延迟、持续地互相发消息。它非常适合聊天、在线协作、低延迟同步和实时监控，但也带来了连接管理、断线恢复、广播和心跳等额外复杂度。

更重要的是，你应该已经建立一个很稳的判断：**WebSocket 通常是 HTTP 的补充，而不是替代。** 什么时候该上，什么时候不该上，取决于实时性是否真的是业务核心需求。

## 练习题与思考题

- 用 `ws` 写一个最小聊天室服务，并让多个客户端互相收到消息
- 给你的 WebSocket 服务增加一个 `type` 字段，区分系统消息和聊天消息
- 思考一个问题：为什么聊天系统通常不会只靠 HTTP，而库存管理后台不一定需要 WebSocket
- 如果一个功能“每 30 秒更新一次状态”，你会优先考虑 WebSocket 还是别的方案，为什么
