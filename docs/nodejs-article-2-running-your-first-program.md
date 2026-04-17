# 真正跑起第一个 Node.js 程序

上一篇我们先建立了整体认知：**Node.js 是运行时，不是框架；它的价值来自文件、网络、进程和系统能力。**

这一篇开始，我们把抽象认知落到最具体的一步：**让一个 Node.js 程序真正跑起来，并看清它运行时手里到底有什么东西。**

## 本篇目标

读完这篇，你应该能做到这些事：知道 Node.js 程序是怎么被执行的，理解 `process` 这个核心运行时对象，分清 `argv`、`env`、`cwd` 的作用，能写出一个最小可用的命令行脚本，并避开几个最常见的入门坑。

## 本篇核心知识

本篇重点围绕五个关键词展开：**命令行执行、process、命令行参数、环境变量、当前工作目录。**

这些概念看上去都不“炫”，但它们是后面学脚本工具、CLI、服务启动、配置管理、部署、日志和工程化的基础。

## 从命令行执行一个文件开始

很多前端开发者第一次接触 Node.js，是从这样的命令开始的：

```bash
node app.js
```

看起来只是执行了一个文件，但它背后其实完成了这样一条链路：

```text
终端输入命令
   ↓
Node.js 进程启动
   ↓
读取并执行目标文件
   ↓
创建运行时上下文
   ↓
提供 process、Buffer、定时器、模块加载等能力
   ↓
你的代码开始与文件、网络、系统发生交互
```

如果你从浏览器视角理解，这相当于：

- 浏览器里，是“打开页面后执行脚本”
- Node.js 里，是“启动进程后执行脚本”

浏览器脚本围绕页面生命周期展开，Node.js 脚本围绕**进程生命周期**展开。

## 先写一个最小可运行的程序

项目结构先不要复杂：

```text
runtime-demo/
  hello.js
  hello.ts
```

JavaScript 版本：

```js
console.log('Hello from Node.js');
console.log('当前平台：', process.platform);
console.log('当前工作目录：', process.cwd());
```

运行：

```bash
node hello.js
```

TypeScript 版本：

```ts
console.log('Hello from Node.js');
console.log('当前平台：', process.platform);
console.log('当前工作目录：', process.cwd());
```

运行 TypeScript 版本，需要先准备一个最基础的本地开发环境：

```bash
npm init -y
npm install -D typescript tsx
npx tsx hello.ts
```

这里先不展开 `npm`、`npx`、`package.json`、`tsx` 的细节，下一篇会系统讲。你现在只需要知道：**Node.js 默认执行的是 JavaScript 文件，TypeScript 需要额外工具做转换或即时执行。**

### 为什么这个例子有意义

这段代码虽然简单，但它已经暴露出了 Node.js 和浏览器的一个根本差异：

- 浏览器里你更常用 `window.location`、`document.title`
- Node.js 里你更常用 `process.platform`、`process.cwd()`

这说明脚本真正关心的对象不再是页面，而是**当前进程和当前执行环境**。

## process 是什么

如果说浏览器环境里 `window` 很重要，那 Node.js 运行时里一个非常重要的对象就是 `process`。

你可以先把它理解成：**当前 Node.js 进程的说明书和控制面板。**

它身上有很多后续会频繁用到的信息和能力：

| 属性或方法 | 作用 |
| --- | --- |
| `process.argv` | 获取命令行参数 |
| `process.env` | 获取环境变量 |
| `process.cwd()` | 获取当前工作目录 |
| `process.exit(code)` | 主动结束进程 |
| `process.platform` | 获取当前操作系统平台 |
| `process.pid` | 当前进程 id |
| `process.stdin/stdout/stderr` | 标准输入输出错误流 |

先别急着背全，最重要的是记住一句话：**很多 Node.js 程序的“外部输入”，并不是来自浏览器表单，而是来自命令行参数、环境变量和文件系统。**

## 案例：做一个最小命令行问候工具

这个例子很适合前端开发者，因为它能同时让你理解 `argv`、`env` 和退出码。

项目结构：

```text
runtime-demo/
  greet.js
  greet.ts
```

JavaScript 版本：

```js
const name = process.argv[2];
const mode = process.env.APP_MODE ?? 'development';

if (!name) {
  console.error('用法：node greet.js <name>');
  process.exit(1);
}

console.log(`[${mode}] 你好，${name}`);
```

运行：

```bash
node greet.js Alice
```

如果你想带上环境变量，Git Bash 和 PowerShell 写法不同：

| 场景 | Git Bash | PowerShell |
| --- | --- | --- |
| 带环境变量运行 | `APP_MODE=production node greet.js Alice` | `$env:APP_MODE='production'; node greet.js Alice` |

TypeScript 版本：

```ts
const name = process.argv[2];
const mode = process.env.APP_MODE ?? 'development';

if (!name) {
  console.error('用法：npx tsx greet.ts <name>');
  process.exit(1);
}

console.log(`[${mode}] 你好，${name}`);
```

运行：

```bash
npx tsx greet.ts Alice
```

### 这个例子到底在帮你理解什么

#### `process.argv`

它是一个数组，表示启动当前进程时传入的命令行参数。

通常前两项是：

- `process.argv[0]`：Node 可执行程序路径
- `process.argv[1]`：当前执行文件路径

所以你真正传入的第一个业务参数，常常从 `process.argv[2]` 开始取。

#### `process.env`

它是环境变量集合。这里要特别注意一个容易踩坑的点：**环境变量的值本质上都是字符串。**

也就是说：

```js
process.env.PORT = '3000';
process.env.DEBUG = 'true';
```

即使你觉得它们“看起来像数字和布尔值”，本质仍然是字符串。后面做配置解析时，必须自己转换类型。

#### `process.exit(1)`

退出码非常重要。很多自动化脚本、CI 流程、发布脚本、脚手架都会依赖退出码判断任务是否成功。

一般来说：

- `0` 表示正常结束
- 非 `0` 表示异常或失败

这和前端页面里“抛个错看看控制台”很不一样。Node.js 脚本经常是被其他工具调用的，所以**退出状态本身就是一种协议**。

## 当前工作目录和当前文件目录，不是一回事

这是前端开发者非常容易踩的一个坑。

很多人会自然地以为：我在 `demo/hello.js` 里执行代码，那么相对路径就是相对于 `hello.js` 这个文件。

**其实不一定。**

Node.js 里很多相对路径，是相对于**当前工作目录**，也就是 `process.cwd()` 返回的目录，而不是相对于当前文件所在目录。

先看一个观察例子。

JavaScript 版本：

```js
console.log('cwd =', process.cwd());
console.log('__dirname =', __dirname);
```

如果你在 `F:\yu-node-book` 根目录执行：

```bash
node docs-demo/path-check.js
```

那么很可能出现这样的现象：

```text
cwd = F:\yu-node-book
__dirname = F:\yu-node-book\docs-demo
```

这两个值不一样，说明：

- `process.cwd()` 是你**从哪里执行命令**
- `__dirname` 是当前文件**放在哪个目录**

### 为什么这个区别重要

因为很多文件读取错误，本质上就是把这两个概念混了。

比如你写了：

```js
const fs = require('node:fs');

const text = fs.readFileSync('./data/message.txt', 'utf-8');
console.log(text);
```

如果你的命令不是在预期目录下执行，就可能报“找不到文件”。这并不是 `fs` 有问题，而是你的相对路径基准错了。

### TypeScript 或 ESM 里为什么没有 `__dirname`

这背后和模块系统有关，下一篇会专门展开。这里你先知道一个现象就行：在 ESM 语法下，通常要通过 `import.meta.url` 再配合 `fileURLToPath` 推导当前文件路径。

示例：

```ts
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const currentDir = dirname(__filename);

console.log('cwd =', process.cwd());
console.log('currentDir =', currentDir);
```

如果你现在还觉得这段写法有点别扭，完全正常。先把现象记住，下一篇讲 CommonJS 和 ESM 时，你就会一下看明白。

## 案例：提前感受一下 Node.js 的调度差异

事件循环我们会在后文完整展开，但这里先通过一个很小的例子建立“现象感”。

```js
console.log('start');

setTimeout(() => {
  console.log('timer');
}, 0);

queueMicrotask(() => {
  console.log('microtask');
});

process.nextTick(() => {
  console.log('nextTick');
});

console.log('end');
```

在 Node.js 中，你通常会看到类似这样的输出顺序：

```text
start
end
nextTick
microtask
timer
```

这个顺序先不用死背，但你要意识到一件事：**Node.js 虽然也有“异步”和“任务队列”，但它的调度细节和浏览器并不完全一样。**

后面讲事件循环时，我们会把这条链路拆开讲透。你现在只需要先对 `process.nextTick`、微任务、定时器之间的优先关系有一个初步印象。

## 一个更像真实项目的最小目录

从这一篇开始，建议你逐渐养成“即使是小脚本，也稍微讲清结构”的习惯。

```text
runtime-demo/
  package.json
  src/
    hello.js
    greet.js
    hello.ts
    greet.ts
```

这样的目录虽然简单，但已经比“把所有东西都堆在根目录”更利于继续扩展。

等后面进入 CLI、原生 HTTP 服务、数据库和综合项目时，你会越来越明显地感受到：**目录结构本身也是一种设计。**

## 前端开发者特别提醒

**不要把 TypeScript 当成 Node.js 自动理解的语言。**  
Node.js 的主执行对象还是 JavaScript。TypeScript 能跑起来，通常需要预编译或借助 `tsx`、`ts-node` 这类工具。

**不要把 `process.cwd()` 当成当前文件夹。**  
它表示你从哪里启动命令，不表示当前代码文件在哪里。

**不要忽略退出码。**  
脚本世界里，退出码很像接口里的 HTTP 状态码。别人不一定看你的控制台输出，但会看你的任务是否成功结束。

## Bun 兼容性提醒

在 Bun 中，很多这篇里的 TypeScript 例子可以更直接地运行，例如：

```bash
bun greet.ts Alice
```

这确实是 Bun 的一个体验优势。

但如果你想建立更稳固的 Node.js 基础，请先按 Node 的规则理解这套东西，尤其是 `process`、脚本启动方式、模块差异、路径和运行时边界。这样你之后切换到 Bun，反而会更轻松。

## 常见坑

### 以为 `cwd` 就是脚本文件所在目录

这是最常见的路径类错误来源。

### 以为环境变量有数字和布尔类型

没有，默认都是字符串。需要你自己解析。

### 以为 TypeScript 文件能直接被 `node xxx.ts` 执行

默认不行，除非引入额外运行工具或构建流程。

### 以为 `argv[0]` 就是你的第一个业务参数

不是。前两个位置通常已经被 Node 路径和脚本路径占用了。

## 小结

这一篇我们没有急着学框架，也没有堆很多 API，而是先把 Node.js 程序“跑起来”这件事拆清楚了。

你现在应该已经知道：Node.js 脚本的起点是进程，不是页面；`process` 是理解运行时上下文的关键对象；`argv`、`env`、`cwd` 是脚本最常见的外部输入；退出码和路径基准是写脚本时绕不开的两个基础概念。

下一篇我们会继续往前走，把这一切放进一个更完整的项目上下文里，系统讲清 **npm、pnpm、npx、bun、package.json、scripts、锁文件** 到底分别解决什么问题。到那时，你会发现“会装包”和“真正会管理 Node 项目”之间，差得还挺远。

## 练习题与思考题

- 写一个 `sum.js`，从命令行读取两个数字并输出它们的和；如果参数缺失，就打印用法并返回非 0 退出码
- 试着打印 `process.argv` 的完整内容，观察不同位置分别是什么
- 分别在两个不同目录里执行同一个脚本，观察 `process.cwd()` 是否变化
- 思考一个问题：为什么很多脚手架、构建工具、CI 脚本都非常依赖环境变量和退出码
