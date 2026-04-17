# Buffer 与 Stream：为什么需要它们，大文件、管道与背压怎么理解

上一篇我们讲了 `fs` 的读写、目录操作和文本文件处理。到这里，很多前端开发者通常会自然地产生一个想法：

“文件不就是读出来一个字符串、改一下、再写回去吗？”

对一部分小文件场景，这么理解可以先跑起来。但 Node.js 真正进入工程和服务端世界后，你很快会遇到两个事实：

- 数据不总是文本，也可能是图片、压缩包、音频、视频、PDF、二进制协议
- 数据不总是适合一次性整块读完，尤其是大文件、网络传输、上传下载、日志管道、压缩处理

这就是 Buffer 与 Stream 出场的原因。

## 本篇目标

读完这篇，你应该能做到这些事：知道 Buffer 为什么存在，理解“字节”和“字符串”的区别，知道 Stream 为什么能解决大文件和持续数据处理问题，理解可读流、可写流、转换流和背压的大致含义，也能写出更稳的流式文件处理示例。

## 本篇核心知识

本篇重点围绕这些内容展开：**Buffer、字节、编码、`Buffer.from`、`alloc`、`concat`、Readable、Writable、Transform、`pipe`、`pipeline`、背压、大文件处理、上传下载中的流式思维。**

## 为什么前端开发者在这里容易突然“卡一下”

因为在浏览器开发里，我们大量接触的是：

- 字符串
- JSON
- DOM 文本
- 前端状态数据

即使你也会遇到 `ArrayBuffer`、`Blob`、`File`，但日常业务代码里，很多人还是以“文本和对象”为主。

而 Node.js 一旦进入文件系统、网络、压缩、上传下载、日志、代理、媒体处理，就必须更底层地思考：**这是一串字节，还是一段文本？是一次性读完，还是边到边处理？**

## Buffer 到底是什么

一句话先说结论：**Buffer 是 Node.js 用来表示二进制数据的一种核心结构。**

你可以先把它理解成：

```text
一段原始字节内存
       ↓
Node.js 用 Buffer 提供给 JavaScript 操作
```

当你从文件系统、网络、流里拿到“原始数据块”时，常常会遇到 Buffer。

### 为什么字符串不够用

因为字符串已经是“解释后的文本结果”了，而很多数据在进入程序时，还没到那一步。

例如：

- 一张 PNG 图片不是字符串
- 一个 ZIP 压缩包不是字符串
- 一个视频切片不是字符串
- 一个 TCP 数据片段也未必先天就是字符串

即使是文本文件，它在磁盘上本质也先是字节，只是你用 UTF-8 或其他编码去解释它。

## 先建立“字符”和“字节”不是一回事的认知

这件事非常重要。

例如下面这段文本：

```text
A
中
```

它们看起来都是“一个字符”，但占用的字节数可能不一样。比如在 UTF-8 编码下，英文字符通常更少，中文字符通常更多。

Node.js 里可以这样观察：

```js
console.log(Buffer.byteLength('A', 'utf-8'));
console.log(Buffer.byteLength('中', 'utf-8'));
```

这个例子想说明的是：**文本长度和字节长度不是同一回事。**

后面你处理文件大小、网络传输、流分块、编码转换时，这个认知非常关键。

## Buffer 的几个最常见用法

### `Buffer.from()`

把字符串、数组等数据转成 Buffer。

JavaScript 版本：

```js
const buf = Buffer.from('hello', 'utf-8');
console.log(buf);
console.log(buf.toString('utf-8'));
```

TypeScript 版本：

```ts
const buf = Buffer.from('hello', 'utf-8');
console.log(buf);
console.log(buf.toString('utf-8'));
```

### `Buffer.alloc()`

分配一段指定长度的 Buffer。

```js
const buf = Buffer.alloc(8);
console.log(buf);
```

它适合你明确知道要准备一段指定大小缓冲区时使用。

### `Buffer.concat()`

当你收到多个数据块，想把它们拼成一个完整 Buffer 时很常见。

```js
const a = Buffer.from('hello ');
const b = Buffer.from('world');

const merged = Buffer.concat([a, b]);
console.log(merged.toString('utf-8'));
```

这在自己拼接网络数据、流式收集结果时非常常见。

## 为什么 Stream 会成为 Node.js 里的高频能力

如果 Buffer 解决的是“怎么表示二进制数据”，那么 Stream 解决的是：**怎么以一段一段的方式处理持续到来的数据，而不是一次性全读完。**

这件事的意义非常大。

比如你要处理一个 2GB 文件，如果直接：

```js
await fs.readFile('./big-file.zip');
```

那意味着你可能要把整块内容一次性装进内存。

但很多场景并不需要这样，你更想要的是：

```text
来一块，处理一块
来一块，写一块
来一块，转一块
```

这就是流式思维。

## Stream 可以先粗略分成哪几类

### 可读流 Readable

数据从这里“流出来”。例如：

- 文件读取流
- HTTP 请求体
- 某些子进程输出

### 可写流 Writable

数据往这里“流进去”。例如：

- 文件写入流
- HTTP 响应体
- 某些日志输出

### 转换流 Transform

既能读也能写，中间还会做转换。例如：

- 压缩
- 解压
- 文本加工
- 加密解密

### 双工流 Duplex

既可读又可写，但不一定强制做转换。网络套接字是典型例子。

你可以先用一个图理解：

```text
Readable -----> Transform -----> Writable
   读出来         做加工           写进去
```

## `pipe()` 到底在做什么

`pipe()` 的核心价值是：**把一个可读流的输出，直接接到另一个可写流或转换流的输入。**

例如文件复制：

```js
const fs = require('node:fs');

const readStream = fs.createReadStream('./input.txt');
const writeStream = fs.createWriteStream('./output.txt');

readStream.pipe(writeStream);
```

这比“先整块读进内存，再整块写出去”更适合大文件和持续数据处理场景。

## 背压为什么是 Stream 里一个非常关键的概念

“背压”听起来有点抽象，但它的本质其实不复杂。

你可以先想一个现实类比：

```text
上游像水龙头
下游像水桶
如果水龙头放得太快，桶装不下
就需要某种节流机制
```

在流里也是一样：

- 上游生产数据太快
- 下游消费数据太慢
- 如果没有调节机制，内存就可能越堆越多

而 Stream 的设计里，就包含这种“上游不要无限猛灌，下游来不及就先缓一缓”的能力。这就是背压机制的价值。

这也是为什么流式处理不只是“更优雅”，而是真的更适合大数据量场景。

## `pipe()` 和 `pipeline()`，该怎么理解

`pipe()` 非常常用，但现代 Node.js 里你还应该知道 `pipeline()`。

因为 `pipeline()` 更适合把多个流串起来，并更稳地处理错误和结束状态。

### JavaScript 版本：用 `pipeline` 复制文件

```js
const fs = require('node:fs');
const { pipeline } = require('node:stream/promises');

async function copyFile() {
  await pipeline(
    fs.createReadStream('./input.txt'),
    fs.createWriteStream('./output.txt'),
  );

  console.log('copy finished');
}

copyFile();
```

### TypeScript 版本：用 `pipeline` 复制文件

```ts
import fs from 'node:fs';
import { pipeline } from 'node:stream/promises';

async function copyFile(): Promise<void> {
  await pipeline(
    fs.createReadStream('./input.txt'),
    fs.createWriteStream('./output.txt'),
  );

  console.log('copy finished');
}

copyFile();
```

这段代码虽然简单，但已经体现了很重要的流式思维：

- 输入文件不需要一次性全部读入
- 输出文件也不是等全部准备好才写
- 数据是一块一块流过去的

## 案例：写一个大文件行数统计器

这个例子特别适合理解“为什么流比整块读取更合理”。

### 目标

统计一个大文本文件里有多少行。

### 项目结构

```text
line-counter-demo/
  src/
    count-lines.js
    count-lines.ts
  logs/
    app.log
```

### JavaScript 版本

```js
const fs = require('node:fs');
const readline = require('node:readline');

async function countLines(filePath) {
  const stream = fs.createReadStream(filePath, { encoding: 'utf-8' });
  const rl = readline.createInterface({
    input: stream,
    crlfDelay: Infinity,
  });

  let count = 0;

  for await (const _line of rl) {
    count += 1;
  }

  return count;
}

countLines('./logs/app.log').then((count) => {
  console.log('line count =', count);
});
```

### TypeScript 版本

```ts
import fs from 'node:fs';
import readline from 'node:readline';

async function countLines(filePath: string): Promise<number> {
  const stream = fs.createReadStream(filePath, { encoding: 'utf-8' });
  const rl = readline.createInterface({
    input: stream,
    crlfDelay: Infinity,
  });

  let count = 0;

  for await (const _line of rl) {
    count += 1;
  }

  return count;
}

countLines('./logs/app.log').then((count) => {
  console.log('line count =', count);
});
```

### 为什么这个例子值得你特别注意

因为如果你用 `readFile` 去做同样的事，大文件时可能会：

- 占用大量内存
- 让 GC 压力更大
- 对服务或脚本整体响应产生影响

而流式处理的思路是：

```text
读一部分
  ↓
交给 readline 按行消费
  ↓
继续读下一部分
```

这就更符合“数据持续流入、程序持续消费”的模型。

## Stream 在 HTTP 上传下载里为什么那么重要

后面讲原生 HTTP 和文件上传下载时，这里会变得非常关键。你现在先记住一个核心认知：

- 文件下载，本质上常常是把文件可读流接到 HTTP 响应可写流
- 文件上传，本质上常常是把请求体数据持续接收，再写入目标存储

示意图如下：

```text
磁盘文件 -----> 可读流 -----> HTTP 响应 -----> 浏览器下载
```

```text
浏览器上传 -----> HTTP 请求体 -----> 可写流 -----> 磁盘或对象存储
```

所以 Stream 不是只存在于“文件工具”里，它和服务端开发是强绑定的。

## Buffer 和 Stream 的关系可以怎么理解

你可以把它们理解成两个层面：

- **Buffer**：一块具体的数据块
- **Stream**：数据块持续流动的机制

也就是说：

```text
流不是神秘能量
流里流动的，往往就是一块一块 Buffer 或文本块
```

很多时候，流的 `data` 事件收到的就是一块 Buffer。

## 前端开发者特别提醒

**不要默认文件内容一定是字符串。**  
文本只是数据的一种解释方式。

**不要默认 chunk 边界就等于逻辑边界。**  
一块流数据不一定刚好是一行、一个 JSON、一个完整字符块。

**不要一上来就用 `readFile` 处理所有文件。**  
小文件可以，大文件和持续传输场景常常不合适。

**不要轻视背压。**  
它不是底层玄学，而是流在高数据量场景下能保持稳定的重要原因。

## Bun 兼容性提醒

Bun 对 Buffer、Stream 和很多 Node.js 核心模块也在持续加强兼容，很多简单示例可以顺利运行。

但你仍然应该先理解 Node.js 自己的 Buffer 与 Stream 语义，因为上传下载、中间件、压缩、代理、文件处理等大量生态实践，最先描述的通常还是 Node.js 语境。

## 常见坑

### 以为 `chunk` 一定对应完整文本行或完整对象

不是。chunk 只是当前拿到的一段数据块。

### 用 `readFile` 直接处理超大文件

能写出来，不代表在真实环境里合适。

### 流错误处理意识不足

多个流串起来时，如果错误和结束状态处理不好，问题会非常隐蔽。

### 把字符长度和字节长度混为一谈

这在编码、文件大小、网络传输里都可能造成误判。

## 小结

这一篇最重要的收获，是建立一套更底层但非常关键的数据观：文件和网络里的数据，本质上先是字节，而不是天然字符串；Buffer 是 Node.js 表达这类数据块的核心结构，Stream 则让程序可以用持续、分块、可控的方式处理大文件和持续数据流。

理解了 Buffer 与 Stream，你后面再看上传下载、压缩、日志处理、HTTP 响应、代理转发、WebSocket、对象存储时，会发现很多原本看起来“神秘”的能力，其实都只是流式处理的不同应用场景。

## 练习题与思考题

- 用 `Buffer.byteLength()` 比较几段中英文文本在 UTF-8 下的字节长度
- 写一个脚本，用 `pipeline()` 复制一个较大的文件
- 写一个按行统计日志数量的小工具，体验流式读取和整块读取的差别
- 思考一个问题：为什么上传下载、大文件处理、代理转发这些场景几乎都离不开 Stream
