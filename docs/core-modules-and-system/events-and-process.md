# 事件驱动与进程能力：EventEmitter、定时器、nextTick、process、stdin/stdout、child_process

前面我们已经把路径、文件系统、Buffer 和 Stream 串起来了。到这里，Node.js 作为“系统级 JavaScript 运行时”的轮廓已经越来越清楚。

这一篇要继续补上最后一块非常关键的能力：**事件驱动与进程能力。**

很多前端开发者一开始觉得 Node.js 的事件好像和浏览器里的事件机制差不多，但真正进入 Node.js 世界后你会发现，这里的“事件”远不止点击、输入、冒泡那套语义，它常常和这些东西绑定在一起：

- 文件流来了一个数据块
- 某个子进程有输出了
- 某个命令执行完了
- 当前进程收到中断信号了
- 命令行输入了一行内容

也就是说，Node.js 的事件驱动，更偏向**运行时协作与系统交互**。

## 本篇目标

读完这篇，你应该能做到这些事：理解 Node.js 里的 EventEmitter 模型，知道定时器、`process.nextTick`、`queueMicrotask` 在事件驱动中的位置，能更清楚地使用 `process`、标准输入输出和退出码，也知道什么时候该用 `child_process` 把事情交给子进程去做。

## 本篇核心知识

本篇重点围绕这些内容展开：**EventEmitter、事件监听与触发、定时器、`setImmediate`、`process.nextTick`、`queueMicrotask`、`process.argv`、`process.env`、`stdin/stdout/stderr`、退出码、`child_process.spawn`、`exec`、`execFile`。**

## 为什么 Node.js 天然适合事件驱动

你可以先回忆前面的事件循环章节。Node.js 的很多工作，本来就是围绕 I/O 完成时机来调度的：

- 文件何时读完
- 数据何时到达
- 网络请求何时返回
- 定时器何时到点

所以“当某件事发生时，触发一个回调或通知”，就非常自然。这就是事件驱动的核心直觉。

浏览器里你也有事件，比如点击、滚动、输入，但 Node.js 里的事件常常更偏运行时和系统协作。

## EventEmitter 到底是什么

一句话先说结论：**EventEmitter 是 Node.js 中非常基础的事件发布/订阅模型。**

你可以先把它理解成这样：

```text
某个对象说：
“当某件事发生时，我会发出一个事件”
        ↓
其他代码可以提前订阅：
“发生时通知我，我来处理”
```

这和前端里的自定义事件、发布订阅模式有亲缘关系，但 Node.js 里它更加普遍，很多核心模块都建立在这套模型之上。

## EventEmitter 的最小示例

### JavaScript 版本

```js
const EventEmitter = require('node:events');

const bus = new EventEmitter();

bus.on('build:done', (fileName) => {
  console.log('build finished:', fileName);
});

bus.emit('build:done', 'summary.json');
```

### TypeScript 版本

```ts
import EventEmitter from 'node:events';

const bus = new EventEmitter();

bus.on('build:done', (fileName: string) => {
  console.log('build finished:', fileName);
});

bus.emit('build:done', 'summary.json');
```

这个例子很简单，但它已经体现了事件驱动的基本结构：

- `on`：订阅事件
- `emit`：触发事件

## EventEmitter 为什么在 Node.js 里特别常见

因为很多核心对象本来就带有“持续变化、持续通知”的特征。

例如：

- 流会不断触发 `data`、`end`、`error`
- 子进程会触发 `spawn`、`exit`、`close`
- 某些长连接或服务也会不断发事件

这套模型比“把所有结果都一次性 return 出来”更适合处理持续发生的事情。

可以先用一个图理解：

```text
事件源
  ├─ emit('data')
  ├─ emit('error')
  └─ emit('end')
        ↓
监听者 A / B / C 各自处理
```

## 监听事件时，有哪几个习惯值得早点建立

### `on` 和 `once`

`on` 是持续监听，`once` 是只监听一次。

```js
bus.once('ready', () => {
  console.log('only once');
});
```

如果你只关心第一次触发，例如初始化完成、首次连接成功、第一次加载结束，`once` 非常合适。

### `error` 事件不要轻视

很多 Node.js 事件源对象都可能触发 `error`。如果你完全不处理，问题可能变得更难定位。

例如流和子进程，通常都建议你把错误监听当成默认动作之一。

## 定时器、`setImmediate`、`nextTick`、微任务，应该怎么和事件驱动放在一起理解

前面的事件循环章节已经讲过调度顺序，这一篇我们更强调它们在实际代码组织中的意义。

### 定时器

- `setTimeout(fn, delay)`：延后执行
- `setInterval(fn, delay)`：固定间隔重复执行

适合：轮询、超时控制、延迟任务。

### `setImmediate`

更接近“当前 I/O 轮次之后尽快执行”。它在 Node.js 世界里比浏览器更常被提到。

### `process.nextTick`

优先级很高，适合某些“当前阶段结束前补一个通知”的场景，但**不适合滥用**。

### `queueMicrotask` / Promise 微任务

属于更标准的微任务语义，适合一些轻量的异步整理动作。

你可以先把它们的角色粗略理解成：

```text
同步代码先跑
   ↓
某些高优先级补充任务 nextTick
   ↓
微任务 queueMicrotask / Promise.then
   ↓
后续事件循环阶段里的定时器、I/O、setImmediate
```

这并不是让你死背顺序，而是帮你判断：**某个逻辑是应该“马上补一下”，还是应该“等下一个正常阶段再做”。**

## `process` 为什么是理解 Node.js 进程能力的入口

你在第二篇里已经接触过 `process.argv`、`env`、`cwd`。这一篇我们把它放回更完整的进程语境。

`process` 可以先理解成：**当前 Node.js 进程的运行时控制台。**

常见能力包括：

- 获取命令行参数
- 获取环境变量
- 获取当前进程信息
- 获取标准输入输出流
- 控制退出码
- 监听进程事件，例如退出、中断信号

### 常见属性和方法

| 成员 | 作用 | 常见用途 |
| --- | --- | --- |
| `process.argv` | 命令行参数 | CLI 输入 |
| `process.env` | 环境变量 | 配置、密钥、模式判断 |
| `process.cwd()` | 当前工作目录 | 定位项目路径 |
| `process.pid` | 当前进程 id | 日志、调试 |
| `process.exit(code)` | 主动退出 | CLI 和脚本失败控制 |
| `process.stdin` | 标准输入 | 交互式命令行 |
| `process.stdout` | 标准输出 | 正常输出 |
| `process.stderr` | 标准错误 | 错误输出 |

## 标准输入输出，为什么对 CLI 很重要

浏览器程序的主要输入来源是用户交互和网络；Node.js CLI 程序的输入来源则常常是：

- 命令行参数
- 环境变量
- 标准输入

而输出则常常通过：

- `stdout` 输出结果
- `stderr` 输出错误
- 退出码告诉外部调用方执行是否成功

这三者合起来，才像一个真正可协作的命令行程序。

### JavaScript 版本：读一行输入并回显

```js
process.stdout.write('请输入你的名字：\n');

process.stdin.setEncoding('utf-8');
process.stdin.once('data', (input) => {
  const name = input.trim();
  process.stdout.write(`你好，${name}\n`);
  process.exit(0);
});
```

### TypeScript 版本：读一行输入并回显

```ts
process.stdout.write('请输入你的名字：\n');

process.stdin.setEncoding('utf-8');
process.stdin.once('data', (input: string) => {
  const name = input.trim();
  process.stdout.write(`你好，${name}\n`);
  process.exit(0);
});
```

### 为什么要区分 stdout 和 stderr

因为在真实命令行生态里，正常结果和错误信息经常需要分流。

例如：

- 正常输出可以被别的命令接着处理
- 错误输出应该单独显示或记录

所以你不应该把所有信息都 `console.log` 到一起。

## 退出码为什么比你想象中更重要

前端页面里，“报错”更多是给开发者看；但 CLI 和自动化脚本世界里，**退出码本身就是一种机器可读的协议。**

一般约定：

- `0`：成功
- 非 `0`：失败或异常

很多 CI、发布脚本、自动化任务、Git hooks，都是靠这个来判断任务是否通过。

```js
if (!process.env.APP_MODE) {
  process.stderr.write('缺少 APP_MODE 环境变量\n');
  process.exit(1);
}
```

这比“只是打印一句错误但仍然退出成功”要严谨得多。

## `child_process` 在什么时候有价值

到这里你已经能在当前 Node.js 进程里做很多事了。但有些场景更适合把工作交给外部命令或子进程，例如：

- 调用 git、pnpm、ffmpeg、zip 等现有命令
- 跑构建命令
- 把重任务隔离到另一个进程
- 收集外部程序输出

这就是 `child_process` 的作用。

### 常见几种方式怎么区分

| API | 特点 | 适合场景 |
| --- | --- | --- |
| `spawn` | 流式输出，适合长任务 | 构建、持续日志、大输出 |
| `exec` | 一次性拿完整输出 | 简单命令、小输出 |
| `execFile` | 直接执行文件，不走 shell | 更可控的命令执行 |
| `fork` | 专门启动 Node 子进程 | Node 进程间协作 |

初学阶段最值得先掌握的是 `spawn` 和 `exec`。

## 案例：写一个系统信息 CLI，并用子进程获取 Node 版本

这个例子会把 `process`、`os`、`child_process` 和事件监听串起来。

### 项目结构

```text
system-info-demo/
  src/
    info.js
    info.ts
```

### JavaScript 版本

```js
const os = require('node:os');
const { spawn } = require('node:child_process');

function printSystemInfo() {
  console.log('platform:', os.platform());
  console.log('home:', os.homedir());
  console.log('pid:', process.pid);
}

function printNodeVersion() {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['-v']);

    let output = '';

    child.stdout.on('data', (chunk) => {
      output += chunk.toString();
    });

    child.stderr.on('data', (chunk) => {
      process.stderr.write(chunk);
    });

    child.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`child exited with code ${code}`));
        return;
      }

      resolve(output.trim());
    });

    child.on('error', reject);
  });
}

async function run() {
  printSystemInfo();
  const version = await printNodeVersion();
  console.log('node version from child process:', version);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
```

### TypeScript 版本

```ts
import os from 'node:os';
import { spawn } from 'node:child_process';

function printSystemInfo(): void {
  console.log('platform:', os.platform());
  console.log('home:', os.homedir());
  console.log('pid:', process.pid);
}

function printNodeVersion(): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['-v']);

    let output = '';

    child.stdout.on('data', (chunk: Buffer) => {
      output += chunk.toString();
    });

    child.stderr.on('data', (chunk: Buffer) => {
      process.stderr.write(chunk);
    });

    child.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`child exited with code ${code}`));
        return;
      }

      resolve(output.trim());
    });

    child.on('error', reject);
  });
}

async function run(): Promise<void> {
  printSystemInfo();
  const version = await printNodeVersion();
  console.log('node version from child process:', version);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
```

### 这个例子为什么值得你记住

它把这一篇的几条主线都串起来了：

- `process.pid` 表明你在关注“当前进程”
- `os.platform()` 和 `os.homedir()` 说明脚本在感知当前系统
- `spawn()` 启动了一个子进程
- 子进程输出通过事件流回来
- 最终结果又回到当前进程里处理

这就是很多脚手架、构建工具、自动化脚本的真实工作方式。

## 什么时候该优先考虑 `spawn`

如果你的任务具有这些特征，`spawn` 往往更适合：

- 输出会持续产生
- 输出可能很多
- 想边跑边看日志
- 想把 stdout/stderr 分开处理

而 `exec` 更像是：

```text
帮我执行一个命令
等它全部完成
把整段输出一起给我
```

所以构建流程、打包命令、长时间脚本、日志类任务，通常更偏向 `spawn`。

## 前端开发者特别提醒

**不要把 EventEmitter 简化成“Node 版 DOM 事件”。**  
它的使用场景更多是运行时对象协作，而不是页面交互。

**不要混淆 stdout 和 stderr。**  
这在 CLI、自动化和日志处理中都很重要。

**不要滥用 `process.nextTick`。**  
它优先级太高，不适合用来塞大量任务。

**不要把所有外部命令都用 `exec` 跑。**  
输出很大时，`spawn` 通常更稳。

**不要把用户输入直接拼接成 shell 命令。**  
这不仅脆弱，还可能带来命令注入风险。

## Bun 兼容性提醒

Bun 对 `process`、标准输入输出以及部分子进程能力也有兼容支持，但不同运行时在细节行为、生态兼容和边缘 API 上仍可能存在差异。

如果你的目标是理解 Node.js 工程化、CLI、构建工具和自动化脚本的主流实现，仍然建议先以 Node.js 的 `EventEmitter`、`process` 和 `child_process` 语义为主线来学习。

## 常见坑

### 只监听 `data`，不监听 `error` 或 `close`

在流和子进程场景里，这会让问题很难定位。

### `exec` 跑大输出命令导致内存和缓冲问题

因为它更倾向于收集完整输出，而不是持续流式消费。

### 错误信息只 `console.log`，却不设置退出码

这样外部调用方可能误判任务成功。

### 把命令行交互写成“只能人看懂，机器接不了”的形式

真正可协作的 CLI 往往要同时兼顾人类阅读和机器判断。

## 小结

这一篇把 Node.js 的另一层核心气质补齐了：它不仅能处理文件、路径和流，还能以事件驱动的方式组织运行时对象协作，并把标准输入输出、退出码、子进程这些系统级能力交给 JavaScript 使用。

当你把 EventEmitter、`process`、标准流和 `child_process` 放在一起看时，就会更明白为什么 Node.js 会成为构建工具、脚手架、自动化脚本、CLI、开发服务和代理层的天然土壤。

这也意味着，你已经不只是“会写一点 Node 代码”，而是在开始真正掌握 Node.js 作为运行时的系统能力。

## 练习题与思考题

- 写一个最小 EventEmitter 示例，模拟“任务开始、任务完成、任务失败”三个事件
- 写一个交互式 CLI，读取用户输入后输出一段格式化文本
- 用 `spawn(process.execPath, ['-v'])` 运行子进程，观察 stdout、stderr、close 的行为
- 思考一个问题：为什么脚手架、构建器、发布脚本几乎都会依赖 `process` 和 `child_process`
