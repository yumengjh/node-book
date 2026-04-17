# 文件上传与下载：multipart、流式传输、静态资源、对象存储基础

上一篇我们已经把中间件这条请求处理链讲清楚了。现在开始进入一个真实项目里非常高频、也最能体现 Node.js 系统能力的场景：**文件上传与下载。**

对前端开发者来说，这一块表面上看像是在“表单里传一个文件”，但真正到服务端，会一下牵出很多你之前已经学过的东西：

- HTTP Header 和 Content-Type
- 请求体和响应体
- Buffer 与 Stream
- 文件系统
- 中间件
- 权限控制
- 对象存储

也就是说，上传下载不是某个孤立 API，而是一整条能力链。

## 本篇目标

读完这篇，你应该能做到这些事：知道文件上传和下载在 HTTP 层大致怎么表达，理解 `multipart/form-data` 的角色，知道为什么上传下载经常需要流式处理，理解静态资源和下载响应的基本组织方式，也能对本地存储和对象存储的区别建立基础认知。

## 本篇核心知识

本篇重点围绕这些内容展开：**`multipart/form-data`、上传请求、文件字段、下载响应、`Content-Disposition`、静态资源服务、文件流、对象存储、本地磁盘存储、安全校验、大小限制。**

## 为什么上传下载是一个很适合检验 Node.js 能力的场景

因为它几乎会同时考察这些问题：

- 请求体是不是文本，而是文件数据
- 响应是不是 JSON，而可能是二进制流
- 文件落地是写本地磁盘，还是传对象存储
- 文件名和路径如何安全处理
- 文件大小能不能直接整块读进内存
- 下载时浏览器应该是在线预览还是直接保存

所以一旦你能把上传下载看明白，你对 Node.js 服务端能力的理解通常会一下扎实很多。

## 文件上传在 HTTP 层大概是什么样

当浏览器提交一个包含文件的表单时，常见请求体类型是：

```http
Content-Type: multipart/form-data; boundary=----xxx
```

这里最重要的不是去背底层格式细节，而是先理解：**上传文件时，请求体往往不是普通 JSON，而是按 multipart 这种分段结构传输。**

你可以粗略理解成：

```text
请求体里有多个部分
  ├─ 一个部分是普通字段
  ├─ 一个部分是文件 1
  └─ 一个部分是文件 2
```

这也是为什么上传场景通常需要专门的解析中间件，而不是直接 `express.json()` 就够了。

## 为什么 JSON 不适合直接承担文件上传主体

你当然可以把小文件做 base64 再塞进 JSON，但大多数真实上传场景不这么做。原因很简单：

- 冗余更高
- 体积会膨胀
- 解析和传输都不划算
- 不符合常见上传生态

所以前端和服务端在文件上传这件事上，最常见的协作方式仍然是 `multipart/form-data`。

## 文件下载在 HTTP 层大概是什么样

下载的本质，是服务端把文件内容作为响应体返回给客户端。

最常见还要配合两个 Header：

- `Content-Type`：文件类型
- `Content-Disposition`：告诉浏览器这是附件下载，还是尽量内联显示

例如：

```http
Content-Type: application/pdf
Content-Disposition: attachment; filename="report.pdf"
```

这里 `attachment` 的意思可以粗略理解成：**更偏向让浏览器当成下载文件处理。**

## 静态资源和“下载接口”是什么关系

它们有交集，但不完全一样。

### 静态资源服务

更常见于：

- 图片
- CSS
- JS
- 文档文件
- 公开访问的文件

它往往强调：

- 路径直达
- 缓存友好
- 公开访问

### 下载接口

更常见于：

- 需要鉴权的文件
- 需要动态生成的导出文件
- 需要记录下载行为的文件
- 需要做权限控制的资源

它往往强调：

- 先过业务逻辑
- 再返回文件流

所以不是所有文件都适合“直接暴露静态目录”。

## 为什么上传下载经常离不开 Stream

前面 Buffer 和 Stream 那章已经讲过，上传下载就是最典型的实战场景。

### 上传时

文件数据是持续到来的请求体，不一定适合一次性全读到内存再处理。

### 下载时

文件也往往更适合边读边写到响应，而不是先整块读完再返回。

可以先用一个很直观的图理解：

```text
上传
浏览器文件 -> HTTP 请求体流 -> 服务端 -> 磁盘 / 对象存储
```

```text
下载
磁盘 / 对象存储 -> 服务端可读流 -> HTTP 响应 -> 浏览器
```

这就是为什么 Node.js 在上传下载这类场景里很自然：它对流式 I/O 处理很擅长。

## 用原生 Node.js 处理上传为什么不太舒服

因为 `multipart/form-data` 的解析本身就不简单。如果你完全手写，会遇到：

- boundary 解析
- 字段分段处理
- 文件内容提取
- 文件名和类型处理
- 大小限制

所以真实项目里，文件上传通常会借助成熟中间件或库，而不是从零手撕协议。

这不是偷懒，而是工程上合理。

## 案例：用 Express + Multer 做一个最小上传服务

这里用 Multer 不是为了“背某个库”，而是因为它很适合让你看清上传链路。

### 目标

实现两个接口：

- `POST /upload`：上传单个文件
- `GET /files/:name`：下载已上传文件

### 项目结构

```text
upload-demo/
  uploads/
  src/
    server.js
    server.ts
```

### JavaScript 版本

```js
const express = require('express');
const multer = require('multer');
const path = require('node:path');
const fs = require('node:fs');

const app = express();
const uploadDir = path.resolve(process.cwd(), 'uploads');

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const safeName = `${Date.now()}-${file.originalname}`;
    cb(null, safeName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
});

app.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'file is required' });
  }

  return res.status(201).json({
    fileName: req.file.filename,
    originalName: req.file.originalname,
    size: req.file.size,
  });
});

app.get('/files/:name', (req, res) => {
  const filePath = path.join(uploadDir, req.params.name);

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ message: 'file not found' });
  }

  return res.download(filePath);
});

app.listen(3000, () => {
  console.log('upload server running at http://127.0.0.1:3000');
});
```

### TypeScript 版本

```ts
import express, { Request, Response } from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';

const app = express();
const uploadDir = path.resolve(process.cwd(), 'uploads');

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const safeName = `${Date.now()}-${file.originalname}`;
    cb(null, safeName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
});

app.post('/upload', upload.single('file'), (req: Request, res: Response) => {
  if (!req.file) {
    return res.status(400).json({ message: 'file is required' });
  }

  return res.status(201).json({
    fileName: req.file.filename,
    originalName: req.file.originalname,
    size: req.file.size,
  });
});

app.get('/files/:name', (req: Request, res: Response) => {
  const filePath = path.join(uploadDir, req.params.name);

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ message: 'file not found' });
  }

  return res.download(filePath);
});

app.listen(3000, () => {
  console.log('upload server running at http://127.0.0.1:3000');
});
```

### 这个例子为什么值得你看清楚

它虽然用了库，但核心链路其实非常清晰：

```text
浏览器 multipart 上传
        ↓
Multer 解析请求体
        ↓
文件写入 uploads 目录
        ↓
服务端返回文件元信息
```

下载时则是：

```text
请求 /files/:name
        ↓
服务端定位文件路径
        ↓
检查是否存在
        ↓
以下载响应方式返回
```

## 为什么 `res.download()` 背后也离不开文件流

尽管框架方法看起来很高级，但底层本质仍然是：

- 设置合适的响应头
- 打开文件读取流
- 把流输送到 HTTP 响应

这再次说明：**框架是在封装，而不是在替换底层原理。**

## 本地磁盘存储和对象存储，有什么本质区别

很多初学者一开始会把“上传成功”理解成“文件已经在服务器磁盘里了”。但真实项目里不一定这样。

### 本地磁盘存储

优点：

- 简单直观
- 本地开发方便
- 小项目成本低

限制：

- 服务实例扩缩容时不方便共享
- 容器化和多实例部署容易出问题
- 备份、CDN、权限控制能力有限

### 对象存储

例如常见云对象存储服务。

优点：

- 更适合海量文件和多实例部署
- 更容易和 CDN、权限策略、生命周期管理配合
- 服务端无需长期直接持有全部文件数据

限制：

- 接入比本地磁盘复杂一些
- 需要额外的云服务依赖和权限管理

所以很多真实项目里，上传链路更像这样：

```text
浏览器上传
   ↓
Node.js 服务校验和转发
   ↓
对象存储
   ↓
数据库只记录文件元信息和访问地址
```

## 下载接口里为什么常常还要做权限判断

因为文件并不总是公开资源。

例如：

- 用户自己的发票
- 仅某团队可见的导出报表
- 登录后才能访问的附件
- 私有媒体资源

这时下载不能只是“给一个静态 URL”，而往往要变成：

```text
先校验登录
   ↓
再校验权限
   ↓
再读取或转发文件流
   ↓
最后返回响应
```

所以文件下载在很多项目里其实更接近“受保护的业务接口”。

## 上传下载里最容易忽略的安全问题

### 文件名不要直接信任

用户上传的原始文件名不一定安全，也不一定适合直接落盘。常见做法是：

- 重新生成文件名
- 限制字符
- 记录原始文件名但不直接作为最终路径名

### 限制大小

不限制文件大小，很容易带来资源滥用问题。

### 限制类型

不要只看扩展名，至少要建立最基本的类型校验意识。

### 不要把上传目录随意暴露为可执行或可遍历目录

这在安全上很危险。

## 前端开发者特别提醒

**不要把文件上传理解成“就是一个大一点的表单字段”。**  
它在协议、解析、存储、权限上都更复杂。

**不要默认上传文件一定要进服务内存。**  
很多成熟方案都会边接收边落地或边转发。

**不要默认下载就是返回一个链接。**  
很多下载其实需要业务鉴权和动态响应头控制。

**不要直接拿用户文件名拼路径。**  
路径安全是非常基础但非常重要的事情。

## Bun 兼容性提醒

Bun 在文件处理和 HTTP 能力上也有不错体验，但本篇讲的上传下载主线本质还是 HTTP + Stream + 存储这套通用逻辑。真正决定你能不能把上传下载做好 的，不是运行时名字，而是你是否理解 multipart、文件流、权限边界和存储方式。

## 常见坑

### 用 JSON 直接传大文件

能做，但往往既低效又不符合常见上传生态。

### 下载时把整块大文件先读入内存再返回

小文件没问题，大文件会很不经济。

### 上传后直接信任原始文件名和类型

这会带来路径、安全和内容风险。

### 把需要鉴权的文件放进公开静态目录

很容易造成权限绕过。

## 小结

这一篇最重要的收获，是把文件上传下载这件事从“会用一个上传控件”提升到“理解整条服务端链路”。

你现在应该已经建立起这些认知：上传常见依赖 `multipart/form-data`；下载常见依赖 `Content-Type` 和 `Content-Disposition`；上传下载都非常适合用流式方式处理；文件可以落本地磁盘，也可以进对象存储；静态资源服务和受保护下载接口并不是一回事。

下一篇我们会把这一章最后一块能力补上：**WebSocket 与实时通信。** 到那时你会看到，普通 HTTP 的请求/响应模型和实时双向通信模型到底差在哪，什么时候该上 WebSocket，什么时候其实不必。

## 练习题与思考题

- 自己实现一个单文件上传接口，并限制文件大小
- 给下载接口增加“只有带正确 Token 才允许下载”的逻辑
- 思考一个问题：为什么很多云项目会把文件真正存到对象存储，而不是一直留在应用服务器本地磁盘
- 想想上传下载场景里，为什么 Stream 比 `readFile` / `writeFile` 这类整块处理方式更常见
