# 路径、URL、平台差异：path、url、os 与跨平台处理

前一个大章节里，我们已经把 Node.js 的运行时认知、包管理、模块系统和事件循环打稳了。现在开始进入真正的系统能力。

这一篇要解决的是一个非常典型、也非常容易被低估的问题：**路径和平台差异。**

很多前端开发者第一次写 Node.js 脚本时，最容易犯的错，不是什么复杂算法问题，而是这些看起来“不高级”的细节：

- 路径用字符串手拼，结果在 Windows 下出错
- 以为文件路径和 URL 是一回事
- 搞不清 `process.cwd()`、`__dirname`、`import.meta.url` 的边界
- 只在自己机器上能跑，换到别人的系统就不行

这些问题一旦在 CLI、构建脚本、脚手架、文档生成器、开发服务里出现，通常都非常烦。

## 本篇目标

读完这篇，你应该能做到这些事：知道 `path`、`url`、`os` 分别解决什么问题，理解文件路径和 URL 的边界，能正确处理 `cwd`、当前文件目录、`import.meta.url` 的关系，也能写出更稳的跨平台 Node.js 脚本。

## 本篇核心知识

本篇重点围绕这些内容展开：**`path.join`、`path.resolve`、`dirname`、`basename`、`extname`、`parse`、`format`、`new URL()`、`fileURLToPath`、`pathToFileURL`、`process.cwd()`、`os.platform()`、`os.homedir()`、`os.tmpdir()`、`os.EOL`、跨平台路径与命令差异。**

## 为什么路径问题在前端转 Node.js 时特别高频

因为浏览器世界里，很多资源路径都是 URL 语义主导的，例如：

- 页面 URL
- 图片 URL
- 接口地址
- 静态资源 public path

但 Node.js 里，你会频繁面对另一类东西：

- 文件系统路径
- 当前工作目录
- 系统临时目录
- 环境变量里的路径列表
- 子进程执行命令时的路径

这两套概念有关联，但**不是一回事**。

可以先看一个简化对比：

| 场景 | 更接近 URL 思维 | 更接近文件路径思维 |
| --- | --- | --- |
| 浏览器页面地址 | 是 | 否 |
| Node.js 本地文件 | 否 | 是 |
| `import.meta.url` | 是 | 否，先是 URL |
| `fs.readFile()` 参数 | 可以接 URL，但更多是路径 | 是 |
| 构建工具资源地址 | 很多时候是 | 取决于实现 |

所以这一篇的关键，不是只背几个 API，而是建立一个稳定认知：**文件路径、URL、运行目录、当前文件位置、平台差异，是 Node.js 脚本可靠性的基础。**

## `path` 模块到底在解决什么问题

`path` 模块的核心价值，可以概括成一句话：**让你用“路径语义”而不是“字符串拼接”来处理文件路径。**

错误示范：

```js
const fullPath = dir + '/' + fileName;
```

这段代码在很多时候“看起来能跑”，但它存在几个问题：

- 分隔符写死了
- 容易出现重复斜杠或漏斜杠
- 不利于跨平台
- 可读性也一般

更稳的写法是：

```js
const path = require('node:path');

const fullPath = path.join(dir, fileName);
```

这就是 `path` 的意义：它帮你处理路径语义，而不是让你手搓字符串。

## 最常用的 `path` API，要先理解什么

### `path.join()`

它的作用是：**把多个路径片段按平台规则拼成一条正常路径。**

JavaScript 版本：

```js
const path = require('node:path');

console.log(path.join('src', 'posts', 'hello.md'));
```

TypeScript 版本：

```ts
import path from 'node:path';

console.log(path.join('src', 'posts', 'hello.md'));
```

这比直接写 `'src/posts/hello.md'` 更稳，尤其当路径片段来自变量时。

### `path.resolve()`

它的作用是：**从右到左解析路径片段，得到一条绝对路径。**

```js
const path = require('node:path');

console.log(path.resolve('docs'));
console.log(path.resolve('docs', 'guide', 'intro.md'));
```

对前端开发者来说，你可以把 `join` 和 `resolve` 的区别先粗略记成这样：

- `join` 更像“正常拼路径”
- `resolve` 更像“算出最终绝对路径”

很多配置文件里，比如 Vite、ESLint、脚手架、构建器、文档生成脚本，都很爱用 `resolve`，因为它能明确得到“最终位置”。

### `dirname()`、`basename()`、`extname()`

这几个 API 用来拆路径很常用。

```js
const path = require('node:path');

const filePath = '/project/docs/intro.md';

console.log(path.dirname(filePath));
console.log(path.basename(filePath));
console.log(path.extname(filePath));
```

输出大致是：

```text
/project/docs
intro.md
.md
```

它们特别适合用于：

- 文件分类
- 批量处理脚本
- 根据扩展名过滤文件
- 自动生成输出文件名

### `parse()` 和 `format()`

如果你不只是想“拆一块”，而是想更结构化地处理路径，可以用 `parse()`。

```js
const path = require('node:path');

const parsed = path.parse('/project/docs/intro.md');
console.log(parsed);
```

它会给你一组结构化信息，例如目录、文件名、扩展名、基础文件名。

而 `format()` 则可以把结构对象重新拼回路径。

这对写代码生成器、批量重命名器、脚手架时特别有用。

## `process.cwd()`、`__dirname`、`import.meta.url`，到底怎么分

这是 Node.js 路径问题里最容易混乱的一组概念。

### `process.cwd()`

表示：**当前工作目录**，也就是你从哪个目录启动命令。

### `__dirname`

表示：**当前文件所在目录**，但它只在 CommonJS 里直接可用。

### `import.meta.url`

表示：**当前 ESM 模块的 URL**。注意，这里先是 URL，不是普通文件路径。

可以先用一张图理解：

```text
你在 F:\project 根目录执行命令
        ↓
node scripts/build.js
        ↓
process.cwd()       => F:\project
当前文件在 scripts 目录
        ↓
__dirname           => F:\project\scripts   （CommonJS）
import.meta.url     => file:///F:/project/scripts/build.mjs （ESM）
```

### CommonJS 示例

```js
const path = require('node:path');

console.log('cwd =', process.cwd());
console.log('__dirname =', __dirname);
console.log('config path =', path.join(__dirname, 'config.json'));
```

### ESM / TypeScript 示例

```ts
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('cwd =', process.cwd());
console.log('__dirname =', __dirname);
console.log('config path =', path.join(__dirname, 'config.json'));
```

这里最重要的结论是：**不要把当前工作目录和当前文件目录混为一谈。**

很多“为什么找不到文件”的问题，本质上都是这两者混了。

## 文件路径和 URL 为什么不能直接混着想

Node.js 中，URL 和文件路径有交集，但不是同一种东西。

例如：

```js
const url = new URL('https://example.com/posts?id=1');
console.log(url.pathname);
```

这里处理的是网络地址语义。

但文件路径更多是这样：

```js
const path = require('node:path');

console.log(path.join('docs', 'posts', 'hello.md'));
```

这是本地文件系统语义。

它们有时会相遇，最典型的就是 ESM 模块中的 `import.meta.url`。

### `fileURLToPath()` 和 `pathToFileURL()`

这两个 API 的作用就是帮你在 **file URL** 和 **文件路径**之间做转换。

JavaScript 版本：

```js
const { fileURLToPath, pathToFileURL } = require('node:url');

const fileUrl = new URL('file:///Users/demo/project/docs/intro.md');
console.log(fileURLToPath(fileUrl));

console.log(pathToFileURL('/Users/demo/project/docs/intro.md').href);
```

TypeScript 版本：

```ts
import { fileURLToPath, pathToFileURL } from 'node:url';

const fileUrl = new URL('file:///Users/demo/project/docs/intro.md');
console.log(fileURLToPath(fileUrl));

console.log(pathToFileURL('/Users/demo/project/docs/intro.md').href);
```

对前端开发者来说，这里最值得记的是：**ESM 世界里，当前模块位置经常先以 URL 形态出现；想拿去给 `fs` 或 `path` 用，往往要先转成真正文件路径。**

## `os` 模块在什么时候有用

如果说 `path` 在解决“路径怎么处理”，那么 `os` 模块更多是在回答：**当前系统环境长什么样。**

它常见的用途包括：

- 获取当前平台
- 获取用户主目录
- 获取系统临时目录
- 获取换行符约定
- 获取 CPU、内存等系统信息

### 常用 API 示例

```js
const os = require('node:os');

console.log('platform =', os.platform());
console.log('home =', os.homedir());
console.log('tmp =', os.tmpdir());
console.log('eol =', JSON.stringify(os.EOL));
```

对初学阶段来说，最值得先记住的是下面几个：

| API | 作用 | 常见用途 |
| --- | --- | --- |
| `os.platform()` | 当前平台 | 条件分支、调试输出 |
| `os.homedir()` | 用户主目录 | CLI 配置文件 |
| `os.tmpdir()` | 临时目录 | 缓存文件、临时导出 |
| `os.EOL` | 当前系统换行符 | 文本拼接、跨平台输出 |

### 为什么 `os.EOL` 值得注意

很多前端开发者会默认换行就是 `\n`，但在跨平台文本处理里，事情没那么简单。

如果你在脚本里生成文本文件、日志文件、配置文件，`os.EOL` 可以让你更贴近当前系统习惯。

当然，现代很多工具也会统一使用 `\n`。这里不是说你一定要到处用 `os.EOL`，而是要知道：**换行也是平台差异的一部分。**

## 跨平台最常见的几个坑

### 不要手写路径分隔符

错误示范：

```js
const output = baseDir + '\\dist\\app.js';
```

或者：

```js
const output = baseDir + '/dist/app.js';
```

更稳的写法：

```js
const output = path.join(baseDir, 'dist', 'app.js');
```

### 不要把 PATH 环境变量当成普通路径

有些环境变量里存的不是“单条路径”，而是“路径列表”。

例如 PATH 在不同平台上的分隔规则不一样，这时你不该用 `path.sep`，而应该关注 `path.delimiter`。

```js
const path = require('node:path');

const segments = process.env.PATH?.split(path.delimiter) ?? [];
console.log(segments);
```

这里很容易混淆：

- `path.sep` 是路径内部的分隔符，例如 `/` 或 `\`
- `path.delimiter` 是路径列表项之间的分隔符，例如 `:` 或 `;`

### 不要把“我的系统能跑”当成“脚本是跨平台的”

很多脚本只在作者自己的终端环境里验证过，换到 Windows、CI、容器、别人机器上就暴露问题。

跨平台不是一句口号，而是很多小细节加起来的结果。

## 案例：写一个跨平台的 Markdown 文件扫描器

这个例子很适合前端开发者，因为它和文档站、博客、脚本工具、构建生成器的需求都很接近。

### 目标

扫描某个目录下的所有 `.md` 文件，并输出它们的绝对路径和文件名。

### 项目结构

```text
scanner-demo/
  src/
    scan.js
    scan.ts
  content/
    intro.md
    guide/
      path.md
```

### JavaScript 版本

```js
const fs = require('node:fs');
const path = require('node:path');

function walk(dir, result = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      walk(fullPath, result);
      continue;
    }

    if (path.extname(entry.name) === '.md') {
      result.push({
        name: path.basename(entry.name, '.md'),
        fullPath: path.resolve(fullPath),
      });
    }
  }

  return result;
}

const targetDir = path.resolve(process.cwd(), 'content');
console.log(walk(targetDir));
```

### TypeScript 版本

```ts
import fs from 'node:fs';
import path from 'node:path';

interface MarkdownFile {
  name: string;
  fullPath: string;
}

function walk(dir: string, result: MarkdownFile[] = []): MarkdownFile[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      walk(fullPath, result);
      continue;
    }

    if (path.extname(entry.name) === '.md') {
      result.push({
        name: path.basename(entry.name, '.md'),
        fullPath: path.resolve(fullPath),
      });
    }
  }

  return result;
}

const targetDir = path.resolve(process.cwd(), 'content');
console.log(walk(targetDir));
```

### 这个例子为什么值得你注意

它把几个最常见的路径能力都串起来了：

- 用 `process.cwd()` 确定当前运行入口
- 用 `path.resolve()` 算绝对路径
- 用 `path.join()` 拼子路径
- 用 `path.extname()` 过滤扩展名
- 用 `path.basename()` 生成人类可读名称

很多构建工具、文档生成器、脚手架，本质上做的就是更复杂版本的这种事。

## 前端开发者特别提醒

**不要再靠字符串硬拼路径。**  
短期看快，长期看坑很多。

**不要混淆 URL 和文件路径。**  
`import.meta.url` 看起来像路径，实际上首先是 URL。

**不要忽略 `cwd` 和当前文件目录的差别。**  
这是 Node.js 文件读取错误里最常见的根源之一。

**不要把跨平台当成“以后再说”。**  
如果你的代码目标是脚本、CLI、构建工具、开发服务，那跨平台从第一版就值得注意。

## Bun 兼容性提醒

Bun 也支持很多 Node.js 风格的路径和 URL 处理能力，尤其是在 `path`、`url` 等核心模块兼容上已经相当不错。

但如果你希望建立长期稳定的 Node.js 认知，还是先按 Node.js 的标准能力边界理解这些概念。因为真实项目里遇到的很多路径、模块、运行目录问题，本质都发生在 Node.js 语境里。

## 常见坑

### 把 `join` 和 `resolve` 当成完全一样的东西

它们都能“拼路径”，但语义不同。配置和脚本里很多时候更需要明确绝对路径，这时 `resolve` 更常见。

### 在 ESM 里还想直接用 `__dirname`

默认不行，需要从 `import.meta.url` 转换出来。

### 路径列表分隔符和路径内部分隔符搞混

`path.delimiter` 和 `path.sep` 用途不同。

### 文本生成时忽略平台换行差异

在一些文本对比、脚本生成、测试环境中，这会变成微妙问题。

## 小结

这一篇最重要的收获，是把 Node.js 中几个最常见但也最容易混乱的“位置概念”理顺了：路径、URL、当前工作目录、当前文件目录、平台差异。

`path` 解决的是文件路径语义，`url` 解决的是 URL 与 file URL 语义，`os` 帮你感知当前系统环境。只要这几个概念稳下来，后面学习 `fs`、`stream`、CLI、脚手架、构建工具和原生 HTTP 时，你会少踩很多本不该踩的坑。

## 练习题与思考题

- 分别用 `path.join()` 和字符串拼接实现同一个文件路径，思考哪种方式更稳
- 在一个 ESM 文件里，自己写出 `import.meta.url -> __dirname` 的转换过程
- 读取并打印 `process.env.PATH`，再用 `path.delimiter` 拆成数组，观察不同系统的表现
- 思考一个问题：为什么脚手架、打包工具、文档生成器都特别依赖 `path.resolve()` 这类 API
