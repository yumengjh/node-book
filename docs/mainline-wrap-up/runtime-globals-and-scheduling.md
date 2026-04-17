# 常用全局对象与运行时能力：process、定时器、nextTick、queueMicrotask

前面的章节里，我们其实已经多次接触过这些东西：

- `process.argv`
- `process.env`
- `process.cwd()`
- `setTimeout`
- `process.nextTick`
- `queueMicrotask`

但它们之前更多是散落在“跑起第一个程序”“事件循环”“进程能力”等上下文里。现在我们专门把这条线收口一次，让你对 **Node.js 最常用的全局对象与运行时能力** 建立一个更清晰、更完整的整体认识。

这篇的目标不是把所有全局对象都列成手册，而是帮助你抓住最常见、最实用、最容易影响 Node.js 理解和实战的那几组能力。

## 本篇目标

读完这篇，你应该能做到这些事：清楚理解 `process` 为什么是 Node.js 运行时里最重要的全局对象之一，知道 `env`、`argv`、`cwd`、`exit` 等能力各在什么场景下使用，理解定时器、`process.nextTick`、`queueMicrotask` 分别在调度链里扮演什么角色，也能更稳地写脚本、CLI 和服务端入口代码。

## 本篇核心知识

本篇重点围绕这些内容展开：**`process`、`env`、`argv`、`cwd`、`pid`、`exit`、`stdin/stdout/stderr`、`setTimeout`、`setInterval`、`setImmediate`、`process.nextTick`、`queueMicrotask`。**

## 为什么这篇值得单独讲

因为很多 Node.js 初学者对这些能力都“见过”，但没有把它们组织成一套稳定认知。

最常见的现象是：

- 会用 `process.env.PORT`，但说不清为什么配置要放环境变量
- 会写 `setTimeout`，但不理解它和 `nextTick`、微任务的边界
- 会打印 `process.argv`，但没把它和 CLI 设计真正联系起来
- 会调用 `process.exit(1)`，但没意识到退出码本身就是一种机器可读协议信号

所以这一篇的核心不是“认识几个 API”，而是把它们放回 Node.js 运行时本体里理解。

## `process` 到底是什么

一句话先说结论：**`process` 是当前 Node.js 进程在 JavaScript 世界里的核心运行时入口。**

你可以先把它理解成：

```text
当前 Node.js 进程的控制台 + 说明书 + 状态面板
```

它让你的代码能感知和控制当前进程，例如：

- 我是怎么被启动的
- 我当前在哪个目录执行
- 我有哪些环境变量
- 我应该往哪里输出内容
- 我什么时候该退出

这也是为什么前端开发者一旦从浏览器转到 Node.js，就必须习惯从 `window` / `document` 的世界切换到 `process` 的世界。

## `process.argv`：命令行参数为什么是脚本和 CLI 的基础输入

`process.argv` 是一个数组，表示启动当前 Node.js 进程时带进来的命令行参数。

最常见的结构是：

- `argv[0]`：Node 可执行程序路径
- `argv[1]`：当前执行文件路径
- `argv[2]` 开始：你真正传进来的业务参数

### JavaScript 版本

```js
console.log(process.argv);
```

### TypeScript 版本

```ts
console.log(process.argv);
```

### 一个更有意义的例子

```js
const name = process.argv[2];

if (!name) {
  process.stderr.write('用法：node hello.js <name>\n');
  process.exit(1);
}

process.stdout.write(`你好，${name}\n`);
```

这里最值得你建立的认知是：**CLI 工具和工程脚本最基础的输入来源之一，就是命令行参数。**

## `process.env`：环境变量为什么是配置管理的第一入口

`process.env` 表示当前进程可见的环境变量集合。

### 一个最小例子

```js
const port = Number(process.env.PORT ?? 3000);
console.log(port);
```

### 为什么环境变量这么重要

因为它在做一件非常关键的工程分离：

```text
代码逻辑
  和
运行环境配置
分开
```

这意味着：

- 本地、测试、线上可以用不同配置
- 密钥和凭据不必写死在代码里
- 部署系统可以注入配置，而不是要求你改代码

### 一个非常值得早点记住的点

**环境变量本质上都是字符串。**

也就是说：

```js
process.env.PORT = '3000';
process.env.DEBUG = 'true';
```

看起来像数字和布尔值，本质上仍然是字符串。你在代码里通常要自己做类型转换。

## `process.cwd()`：当前工作目录为什么会引发那么多路径问题

`process.cwd()` 返回的是：**当前进程启动时的工作目录。**

这和“当前代码文件所在目录”不是一回事。

### 一个最小观察示例

```js
console.log('cwd =', process.cwd());
```

如果你从 `F:\yu-node-book` 根目录执行：

```bash
node scripts/demo.js
```

那么 `cwd` 很可能就是 `F:\yu-node-book`，即使 `demo.js` 本身在更深层目录里。

### 为什么这个概念这么关键

因为很多文件路径错误，本质上都是：

- 代码作者以为路径相对当前文件
- 但 Node.js 实际上按当前工作目录在解析

前面我们已经单独讲过 `__dirname`、`import.meta.url` 和 `cwd` 的区别，这里你只需要再次把这个意识钉牢：**运行入口位置和文件物理位置，是两套概念。**

## `process.exit(code)`：退出码为什么不只是“结束程序”

很多前端开发者第一次看到 `process.exit(1)`，只会把它理解成“脚本退出”。

但更重要的是：**退出码是程序向外界报告执行结果的一种协议信号。**

常见约定：

- `0`：成功
- 非 `0`：失败或异常

### 一个常见场景

```js
if (!process.env.JWT_SECRET) {
  process.stderr.write('缺少 JWT_SECRET 环境变量\n');
  process.exit(1);
}
```

这里的价值，不只是把程序停掉，而是让：

- CI
- shell 脚本
- 进程管理系统
- 调用方

都能通过退出码知道这次执行是不是成功。

## `stdin` / `stdout` / `stderr`：为什么它们是 CLI 世界的基础 I/O

在浏览器里，你的输入和输出主要围绕：

- 表单
- DOM
- 网络请求

在 Node.js CLI 世界里，更基础的一组 I/O 通道是：

- `process.stdin`：标准输入
- `process.stdout`：标准输出
- `process.stderr`：标准错误输出

### 一个最小交互示例

```js
process.stdout.write('请输入你的名字：\n');
process.stdin.setEncoding('utf-8');

process.stdin.once('data', (input) => {
  process.stdout.write(`你好，${input.trim()}\n`);
  process.exit(0);
});
```

这段代码的意义，不只是“能交互”，而是让你意识到：**Node.js 程序本身也可以成为命令行里的一个参与者，而不只是被动执行几行脚本。**

## 定时器为什么在 Node.js 里不只是“延迟一下”

最常见的定时器包括：

- `setTimeout`
- `setInterval`
- `setImmediate`

### `setTimeout`

表示“在至少经过这段时间后，安排回调执行”。

```js
setTimeout(() => {
  console.log('timeout');
}, 1000);
```

### `setInterval`

表示“按固定间隔重复执行”。

```js
const timer = setInterval(() => {
  console.log('tick');
}, 1000);

setTimeout(() => {
  clearInterval(timer);
}, 5000);
```

### `setImmediate`

这是 Node.js 里一个很值得注意的能力。你可以先把它粗略理解成：**在当前 I/O 周期结束后尽快执行。**

它和 `setTimeout(fn, 0)` 看起来很像，但调度位置并不完全相同。

## `process.nextTick` 为什么值得单独强调

因为它经常会和定时器、Promise 微任务混在一起被误解。

你可以先把 `process.nextTick` 理解成：**在当前操作完成后、进入下一轮事件循环前，优先插入执行的一小段任务。**

### 一个最小例子

```js
console.log('start');

process.nextTick(() => {
  console.log('nextTick');
});

console.log('end');
```

通常输出是：

```text
start
end
nextTick
```

### 为什么它值得小心

因为它优先级很高。

如果你滥用它，例如递归不断塞 `nextTick`，就可能让事件循环其他部分迟迟得不到执行机会。

所以一个很实用的结论是：**它不是“更快的异步”，而是一种优先级很高、应该谨慎使用的调度工具。**

## `queueMicrotask`：为什么它值得和 Promise 微任务一起理解

`queueMicrotask` 可以先理解成：**把一个回调放进微任务队列。**

```js
queueMicrotask(() => {
  console.log('microtask');
});
```

你可以把它和 `Promise.resolve().then(...)` 放在一起理解，它们都属于更接近“当前同步代码执行完后尽快清空”的那类任务。

### 一个对比例子

```js
console.log('start');

setTimeout(() => {
  console.log('timeout');
}, 0);

queueMicrotask(() => {
  console.log('microtask');
});

process.nextTick(() => {
  console.log('nextTick');
});

console.log('end');
```

这里最关键的不是死背顺序，而是建立一个足够稳的模型：

- 同步代码先跑
- `nextTick` 非常靠前
- 微任务也会在后续阶段前优先清空
- 定时器则要等后续事件循环阶段

## 这几种调度能力，到底该怎么选

你可以先建立一个“够用决策感”：

- **普通延迟 / 轮询**：优先想 `setTimeout` / `setInterval`
- **希望在当前阶段结束后尽快补一个轻量任务**：考虑 `queueMicrotask`
- **Node 特有且更高优先级的补位机制**：谨慎使用 `process.nextTick`
- **某些 I/O 相关后的尽快执行**：`setImmediate`

它们不是谁“更高级”，而是所处调度位置不同。

## 一个更像真实工程的例子：启动前配置校验

这类例子非常适合把 `process.env`、`stderr`、退出码串起来。

### JavaScript 版本

```js
function requireEnv(name) {
  const value = process.env[name];

  if (!value) {
    process.stderr.write(`缺少环境变量：${name}\n`);
    process.exit(1);
  }

  return value;
}

const jwtSecret = requireEnv('JWT_SECRET');
const port = Number(process.env.PORT ?? 3000);

console.log({ jwtSecretLength: jwtSecret.length, port });
```

### TypeScript 版本

```ts
function requireEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    process.stderr.write(`缺少环境变量：${name}\n`);
    process.exit(1);
  }

  return value;
}

const jwtSecret = requireEnv('JWT_SECRET');
const port = Number(process.env.PORT ?? 3000);

console.log({ jwtSecretLength: jwtSecret.length, port });
```

这个例子说明：**很多 Node.js 服务在真正启动业务逻辑前，往往先要做一轮运行时环境校验。**

## 前端开发者特别提醒

**不要把 `process` 只理解成“拿环境变量的对象”。**  
它是当前 Node.js 进程最核心的运行时入口之一。

**不要把 `cwd` 和当前文件目录混为一谈。**  
路径问题里这仍然是最高频的误区之一。

**不要随手滥用 `process.nextTick`。**  
它优先级高，但不是常规异步任务的默认工具。

**不要忽略 stdout / stderr / 退出码。**  
脚本和 CLI 世界里，它们就是程序对外沟通的基础协议。

## Bun 兼容性提醒

Bun 同样提供很多类似的运行时能力，例如环境变量、命令行参数、定时器等。但这篇的重点仍然是帮助你建立 Node.js 语境下最稳定的运行时认知。只要这层认知稳了，比较不同运行时会变得很自然，而不是重新适应一套思维。

## 常见坑

### 把环境变量当成数字或布尔值直接使用

它们默认都是字符串，通常需要自己转换。

### 在脚本里到处直接 `process.exit()`

一旦结构复杂起来，过于随意地退出会让清理逻辑和测试变得麻烦。

### 误把 `setTimeout(fn, 0)` 当成“立刻执行”

它只是尽快安排到后续阶段，不会抢在同步代码前执行。

### 用 `console.log` 打所有东西，不区分 `stdout` 和 `stderr`

对 CLI 和脚本协作来说，这会降低可组合性和可维护性。

## 小结

这一篇最重要的收获，是把 Node.js 最常用的运行时全局能力真正收口成了一套整体认知。

`process` 帮你感知和控制当前进程，`argv`、`env`、`cwd`、`exit` 共同构成了脚本和服务端入口代码最常见的运行时基础；而定时器、`process.nextTick`、`queueMicrotask` 则让你更清楚地理解 Node.js 调度链里不同任务的相对位置。

有了这层收口之后，你对 Node.js 运行时本体的理解会更完整，不再只是“哪里见过就用哪里”，而是更清楚每一类能力为什么存在、适合放在什么场景里。

## 练习题与思考题

- 写一个最小 CLI，要求必须从命令行读取一个名字，没有参数就通过 `stderr` 输出错误并返回非 0 退出码
- 写一个启动前环境变量校验函数，要求缺失关键配置时直接终止启动
- 思考一个问题：为什么 `process.nextTick` 不适合作为日常“普通异步延后执行”的默认选择
- 再思考一个问题：为什么脚本世界里 stdout / stderr / 退出码本身就像一套协作协议
