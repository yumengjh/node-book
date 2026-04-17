# 文件系统实战：fs 读写、目录操作、编码、批处理脚本与常见坑

上一篇我们先把路径、URL 和平台差异讲清楚了。现在可以正式进入 Node.js 最有代表性的能力之一：**文件系统操作。**

对前端开发者来说，这一步通常会带来非常明显的“能力边界扩大”感。因为在浏览器里，你对本地文件系统的直接控制能力很有限；但在 Node.js 里，JavaScript 可以直接读取文件、写入文件、创建目录、扫描目录、处理 JSON、加工 Markdown、生成代码、批量改名、落日志、做构建产物整理。

很多工程化工具、脚手架、文档站、代码生成器、自动化脚本，本质上都是在高频使用 `fs`。

## 本篇目标

读完这篇，你应该能做到这些事：知道 `fs` 同步、回调、Promise 三种常见使用方式分别适合什么场景，能完成文本文件和 JSON 文件的读写，能处理目录扫描和批量操作，理解编码和二进制的边界，也能避开几个最常见的文件系统坑。

## 本篇核心知识

本篇重点围绕这些内容展开：**`fs`、`fs/promises`、同步与异步、`readFile`、`writeFile`、`appendFile`、`readdir`、`mkdir`、`stat`、`rename`、`copyFile`、编码、文本与二进制、相对路径基准、目录递归处理。**

## 为什么 `fs` 是 Node.js 里非常核心的一层能力

你可以把它理解成：**Node.js 把“处理文件”这件事交还给了 JavaScript。**

这意味着很多原本你只能靠 shell 脚本、编辑器插件、手动处理的事，都可以直接写成 Node.js 程序，例如：

- 批量扫描 Markdown 文件生成目录
- 自动读取配置文件
- 批量替换文案或重命名文件
- 导出日志和报告
- 生成代码模板
- 做构建前后的文件整理

所以 `fs` 不是“只有后端才用”的模块，它同样是前端工程化和自动化的重要基础。

## `fs` 的三种常见风格，要怎么理解

Node.js 文件系统能力常见有三种写法：

- 同步 API，例如 `readFileSync`
- 回调风格 API，例如 `fs.readFile(path, callback)`
- Promise 风格 API，例如 `fs/promises`

### 同步风格

```js
const fs = require('node:fs');

const content = fs.readFileSync('./README.md', 'utf-8');
console.log(content);
```

它的特点是：**代码顺序直观，但会阻塞当前线程。**

适合场景：

- 启动阶段读取少量配置
- 一次性脚本
- CLI 初始化流程
- 简单教学示例

不太适合场景：

- 高并发 Web 请求主链路
- 大量文件处理且要求高吞吐

### 回调风格

```js
const fs = require('node:fs');

fs.readFile('./README.md', 'utf-8', (err, content) => {
  if (err) {
    console.error(err);
    return;
  }

  console.log(content);
});
```

这是 Node.js 生态历史上非常经典的一种写法。现在你仍然会在大量旧项目、旧库和底层代码里见到它。

### Promise 风格

```js
const fs = require('node:fs/promises');

async function run() {
  const content = await fs.readFile('./README.md', 'utf-8');
  console.log(content);
}

run();
```

或者 TypeScript / ESM 风格：

```ts
import fs from 'node:fs/promises';

async function run(): Promise<void> {
  const content = await fs.readFile('./README.md', 'utf-8');
  console.log(content);
}

run();
```

对现代项目来说，**Promise 风格通常是默认更舒服的选择**，因为它更容易和 `async/await` 配合，也更适合组织复杂流程。

## 文本文件读写，最先要注意什么

### 读取文本时要明确编码

如果你读的是文本文件，通常应该显式指定编码：

```js
const fs = require('node:fs/promises');

const content = await fs.readFile('./note.txt', 'utf-8');
console.log(content);
```

如果你不指定编码，拿到的通常是 `Buffer`，不是字符串。

这一点非常重要，因为很多新手会以为“读文件默认就是字符串”。不是。**文件本质是字节，字符串只是解释方式之一。**

### 写文件时要想清楚：覆盖还是追加

覆盖写：

```js
await fs.writeFile('./output.txt', '新的内容', 'utf-8');
```

追加写：

```js
await fs.appendFile('./output.txt', '\n追加一行', 'utf-8');
```

这两个动作看起来只差一个 API，但语义完全不同。日志、报告、导出文件、脚本输出里很容易用到追加写。

## JSON 文件处理，为什么这么常见

因为 Node.js 项目中太多配置和中间结果都适合用 JSON 存。

例如：

- 工具配置
- 缓存数据
- 任务结果
- 生成的元数据

### JavaScript 版本：读取并修改 JSON 配置

```js
const fs = require('node:fs/promises');
const path = require('node:path');

async function updateConfig() {
  const filePath = path.resolve(process.cwd(), 'config.json');
  const raw = await fs.readFile(filePath, 'utf-8');
  const config = JSON.parse(raw);

  config.updatedAt = new Date().toISOString();
  config.mode = 'production';

  await fs.writeFile(filePath, JSON.stringify(config, null, 2), 'utf-8');
}

updateConfig();
```

### TypeScript 版本：读取并修改 JSON 配置

```ts
import fs from 'node:fs/promises';
import path from 'node:path';

interface AppConfig {
  mode: string;
  updatedAt?: string;
}

async function updateConfig(): Promise<void> {
  const filePath = path.resolve(process.cwd(), 'config.json');
  const raw = await fs.readFile(filePath, 'utf-8');
  const config = JSON.parse(raw) as AppConfig;

  config.updatedAt = new Date().toISOString();
  config.mode = 'production';

  await fs.writeFile(filePath, JSON.stringify(config, null, 2), 'utf-8');
}

updateConfig();
```

### 为什么这个例子很典型

因为它把真实项目里最常见的一条文件处理链路完整串起来了：

```text
定位文件路径
   ↓
读取文本
   ↓
解析 JSON
   ↓
修改对象
   ↓
序列化回字符串
   ↓
写回文件
```

很多工具配置更新器、脚手架、代码生成器、自动化脚本，本质上都在做这件事。

## 目录操作，为什么在工程化里特别重要

你很少只处理“一个文件”。更多时候，你是在处理：

- 一整个内容目录
- 一个模板目录
- 一组构建产物
- 一个组件或页面集合

所以目录操作非常常见。

### 创建目录

```js
const fs = require('node:fs/promises');

await fs.mkdir('./output/reports', { recursive: true });
```

`recursive: true` 很重要，它表示父目录不存在时也能一起创建。

### 读取目录

```js
const fs = require('node:fs/promises');

const entries = await fs.readdir('./docs', { withFileTypes: true });

for (const entry of entries) {
  console.log(entry.name, entry.isDirectory(), entry.isFile());
}
```

`withFileTypes: true` 很值得记，因为它能直接给你 `Dirent` 信息，让你区分目录和文件，而不必每次都额外 `stat`。

### 判断文件信息

```js
const fs = require('node:fs/promises');

const stat = await fs.stat('./README.md');
console.log(stat.isFile());
console.log(stat.size);
console.log(stat.mtime);
```

这在做文件过滤、同步工具、缓存判断、增量构建时非常常见。

## 案例：写一个 Markdown 目录汇总器

这个例子比单纯读一个文件更接近真实工程工具。

### 目标

扫描 `content` 目录，收集所有 Markdown 文件的标题和路径，最后生成一个 `summary.json`。

### 项目结构

```text
summary-demo/
  content/
    intro.md
    guide/
      fs.md
  src/
    build-summary.js
    build-summary.ts
```

### JavaScript 版本

```js
const fs = require('node:fs/promises');
const path = require('node:path');

async function collectMarkdownFiles(dir, result = []) {
  const entries = await fs.readdir(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      await collectMarkdownFiles(fullPath, result);
      continue;
    }

    if (path.extname(entry.name) !== '.md') {
      continue;
    }

    const content = await fs.readFile(fullPath, 'utf-8');
    const firstLine = content.split(/\r?\n/)[0] ?? '';

    result.push({
      title: firstLine.replace(/^#\s+/, '').trim(),
      relativePath: path.relative(process.cwd(), fullPath),
    });
  }

  return result;
}

async function run() {
  const contentDir = path.resolve(process.cwd(), 'content');
  const outputFile = path.resolve(process.cwd(), 'summary.json');
  const files = await collectMarkdownFiles(contentDir);

  await fs.writeFile(outputFile, JSON.stringify(files, null, 2), 'utf-8');
  console.log('summary generated:', outputFile);
}

run();
```

### TypeScript 版本

```ts
import fs from 'node:fs/promises';
import path from 'node:path';

interface SummaryItem {
  title: string;
  relativePath: string;
}

async function collectMarkdownFiles(
  dir: string,
  result: SummaryItem[] = [],
): Promise<SummaryItem[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      await collectMarkdownFiles(fullPath, result);
      continue;
    }

    if (path.extname(entry.name) !== '.md') {
      continue;
    }

    const content = await fs.readFile(fullPath, 'utf-8');
    const firstLine = content.split(/\r?\n/)[0] ?? '';

    result.push({
      title: firstLine.replace(/^#\s+/, '').trim(),
      relativePath: path.relative(process.cwd(), fullPath),
    });
  }

  return result;
}

async function run(): Promise<void> {
  const contentDir = path.resolve(process.cwd(), 'content');
  const outputFile = path.resolve(process.cwd(), 'summary.json');
  const files = await collectMarkdownFiles(contentDir);

  await fs.writeFile(outputFile, JSON.stringify(files, null, 2), 'utf-8');
  console.log('summary generated:', outputFile);
}

run();
```

### 这个例子为什么很像真实项目

因为它同时涵盖了：

- 目录递归扫描
- 文件类型过滤
- 文本读取
- 行拆分与简单解析
- 结构化结果输出为 JSON

这类流程在文档工具、静态站点生成、构建脚本、内容系统里非常常见。

## 文件编码，为什么不能想当然

你在前端写字符串时，很容易默认“就是文本”。但文件系统里，事情更底层。

### 一个关键认知

**文件本质是字节序列。**

当你说“这是字符串”，其实已经做了一层解释：我打算按某种编码规则把这串字节解释成人类可读文本。

最常见的文本编码是 UTF-8，所以很多例子里我们都写：

```js
await fs.readFile('./note.txt', 'utf-8');
```

如果你处理图片、压缩包、PDF、音频这类文件，就不应该把它们当普通文本读写。

## 文件上传下载基础，为什么和 `fs` 有关系

后面讲 HTTP 和上传下载时会展开，但你现在先知道一个基本事实：**文件上传下载的落地，本质上往往离不开文件系统与流式处理。**

例如：

- 上传一个文件，服务端最终可能要把它写入磁盘或对象存储
- 下载一个文件，服务端可能要从磁盘读取后返回给客户端

所以 `fs` 是理解上传下载的一个基础层，而不是孤立知识点。

## 什么时候可以用同步 API，什么时候不建议

你可以先记一个非常实用的经验法则。

### 可以考虑同步 API 的场景

- 项目启动前读取少量配置
- 一次性本地脚本
- 教学或很小的工具程序

### 应尽量避免同步 API 的场景

- HTTP 请求处理函数内部
- 长时间运行的服务主链路
- 大量文件并发处理流程

原因很简单：同步 API 会阻塞主线程。前面事件循环章节里我们已经讲过，这会直接影响整个程序的响应能力。

## 前端开发者特别提醒

**不要默认相对路径就是相对于当前文件。**  
很多 `fs` 错误，本质上都是路径基准错了。

**不要忘了指定文本编码。**  
不指定时，拿到的可能是 `Buffer`，不是字符串。

**不要在服务请求里随手用 `readFileSync`。**  
脚本里方便，服务里可能就成瓶颈。

**不要一上来就把大文件整块读进内存。**  
后面讲 `stream` 时你会更明白，这种做法在大文件场景里风险很高。

## Bun 兼容性提醒

Bun 对不少 `fs` 能力也有较好的兼容支持，很多简单文件读写脚本不需要大改就能运行。

但 Node.js 的 `fs` 生态、老项目写法、回调风格 API、和 `stream`、`http`、`child_process` 配合的方式，仍然是理解真实工程的主语境。所以这套教程还是先以 Node.js 的行为和思路为准。

## 常见坑

### `readFile` 读出来不是字符串

因为你没指定编码，拿到的是 `Buffer`。

### 误把同步 API 用进服务请求处理里

功能能跑，但吞吐和响应性很容易变差。

### 直接 `JSON.parse` 外部文件却不做错误边界考虑

配置文件一旦格式错，脚本或服务就会直接崩。

### 扫目录时忽略目录和文件类型区分

结果对目录也去读文件，导致报错。

## 小结

这一篇的核心，是把 Node.js 的文件系统能力从“会读会写”提升到“知道它在工程里怎么用”。

你现在应该已经建立这样的认知：`fs` 不是一个零散 API 集合，而是 Node.js 工具化、脚本化、自动化、文档化、服务端化能力的重要基础。同步、回调、Promise 三种风格各有场景；文本、JSON、目录、元数据处理是最常见的基础动作；路径、编码、是否阻塞主线程，是文件系统操作里最常见的几个判断点。

下一篇我们会继续往前走，解决一个很多前端开发者在这里才真正意识到的问题：**为什么文件和网络里的数据，不总是“字符串”，为什么大文件处理不能总靠 `readFile`。** 这就会进入 Buffer 与 Stream。

## 练习题与思考题

- 写一个脚本，读取某个目录下所有 `.json` 文件并打印它们的文件名和大小
- 把一个简单配置文件读取出来，修改字段后再写回去
- 用 `readdir` + `withFileTypes` 写一个递归目录扫描器
- 思考一个问题：为什么在接口服务里直接 `readFileSync` 大文件通常不是个好主意
