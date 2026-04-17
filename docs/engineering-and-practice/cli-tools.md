# CLI 工具开发：从命令行工具到简单脚手架

前面我们已经学会了文件系统、路径、进程、子进程、包管理和模块系统。现在开始进入一个特别适合前端开发者建立“Node.js 工具化能力”的方向：**CLI 工具开发。**

很多前端开发者第一次真正感受到 Node.js 的独特价值，往往不是来自某个接口服务，而是来自这些时刻：

- 写了一个一键生成组件文件的脚本
- 做了一个项目初始化脚手架
- 写了一个批量重命名和内容替换工具
- 做了一个可以 `npx xxx` 直接执行的小命令

这类能力之所以重要，是因为它能让你把很多重复劳动变成工具，而不是手工操作。

## 本篇目标

读完这篇，你应该能做到这些事：知道 CLI 工具和普通脚本的区别，理解命令行参数、标准输入输出和退出码在 CLI 中的作用，能写出一个最小可用的命令行工具，并继续往“简单脚手架”迈一步。

## 本篇核心知识

本篇重点围绕这些内容展开：**命令行参数、标准输入输出、退出码、bin 入口、脚本与 CLI 的区别、命令式交互、模板生成、脚手架基础。**

## CLI 工具和普通脚本，有什么区别

你可以先这样区分。

### 普通脚本

更像“我自己运行的一段自动化代码”。

例如：

- 扫目录
- 批量改文件
- 本地生成报告

### CLI 工具

更像“对使用者暴露一个稳定命令入口的程序”。

例如：

- `create-app`
- `my-tool init`
- `node-book generate route`

也就是说，CLI 工具比普通脚本更强调：

- 输入方式清晰
- 输出方式规范
- 使用方式稳定
- 适合复用和分发

## 为什么前端开发者特别适合学 CLI

因为前端日常工作里有大量“重复但有规则”的事情，例如：

- 新建页面、组件、hooks、store 文件
- 生成路由清单
- 生成接口类型
- 检查项目结构
- 迁移目录或配置
- 批量格式化资源文件

这些事如果每次靠手工做，不仅慢，还容易出错。而 CLI 正好适合把这些规则工具化。

## 一个最小 CLI 工具，最少要具备什么

你可以先用一个最小模型理解：

```text
用户在终端输入命令
        ↓
CLI 读取参数
        ↓
CLI 校验输入
        ↓
CLI 执行文件系统 / 网络 / 模板逻辑
        ↓
CLI 输出结果并给出退出码
```

所以 CLI 的本质，不只是“终端里能跑一段代码”，而是**把输入、处理、输出组织成一个可重复调用的工具。**

## 最小 CLI 示例：根据参数生成问候语

### JavaScript 版本

```js
const name = process.argv[2];

if (!name) {
  process.stderr.write('用法：node greet.js <name>\n');
  process.exit(1);
}

process.stdout.write(`你好，${name}\n`);
```

### TypeScript 版本

```ts
const name = process.argv[2];

if (!name) {
  process.stderr.write('用法：npx tsx greet.ts <name>\n');
  process.exit(1);
}

process.stdout.write(`你好，${name}\n`);
```

这个例子很小，但已经体现了 CLI 的几个关键元素：

- 参数从命令行来
- 错误输出走 `stderr`
- 成功输出走 `stdout`
- 参数缺失时返回非 0 退出码

## 为什么 stdout / stderr / 退出码在 CLI 里特别重要

因为 CLI 很多时候不是只给人用，也会被别的工具、CI、脚本调用。

这意味着：

- `stdout` 更适合正常结果
- `stderr` 更适合错误和告警
- 退出码本身是机器可读结果

这和前端页面里“弹一个报错提示”完全不是一个层级的问题。

## 怎么把一个脚本变成真正可执行的命令

这里就会涉及 `package.json` 里的 `bin` 字段。

例如：

```json
{
  "name": "node-book-cli",
  "version": "1.0.0",
  "bin": {
    "node-book": "./bin/index.js"
  }
}
```

然后 `bin/index.js` 顶部通常会带上 shebang：

```js
#!/usr/bin/env node
console.log('hello cli');
```

这里你先不用马上进入发布流程，只需要知道：**CLI 工具之所以能像命令一样执行，通常要有明确的 bin 入口。**

## 一个更像真实项目的例子：生成页面目录

### 目标

输入页面名，自动生成一个最小页面目录：

```text
src/pages/UserProfile/
  index.tsx
  style.css
```

### 项目结构

```text
page-gen-cli/
  bin/
    index.js
    index.ts
```

### JavaScript 版本

```js
#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');

const pageName = process.argv[2];

if (!pageName) {
  process.stderr.write('用法：node-book-page <PageName>\n');
  process.exit(1);
}

const targetDir = path.resolve(process.cwd(), 'src', 'pages', pageName);

if (fs.existsSync(targetDir)) {
  process.stderr.write('页面目录已存在\n');
  process.exit(1);
}

fs.mkdirSync(targetDir, { recursive: true });

fs.writeFileSync(
  path.join(targetDir, 'index.tsx'),
  `export default function ${pageName}() {\n  return <div>${pageName}</div>;\n}\n`,
  'utf-8',
);

fs.writeFileSync(path.join(targetDir, 'style.css'), '', 'utf-8');

process.stdout.write(`页面已生成：${targetDir}\n`);
```

### TypeScript 版本

```ts
#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const pageName = process.argv[2];

if (!pageName) {
  process.stderr.write('用法：node-book-page <PageName>\n');
  process.exit(1);
}

const targetDir = path.resolve(process.cwd(), 'src', 'pages', pageName);

if (fs.existsSync(targetDir)) {
  process.stderr.write('页面目录已存在\n');
  process.exit(1);
}

fs.mkdirSync(targetDir, { recursive: true });

fs.writeFileSync(
  path.join(targetDir, 'index.tsx'),
  `export default function ${pageName}() {\n  return <div>${pageName}</div>;\n}\n`,
  'utf-8',
);

fs.writeFileSync(path.join(targetDir, 'style.css'), '', 'utf-8');

process.stdout.write(`页面已生成：${targetDir}\n`);
```

### 这个例子为什么很典型

因为它把 Node.js 的好几类能力串起来了：

- 从命令行读参数
- 用路径能力定位目标目录
- 用文件系统创建目录和文件
- 用退出码表达执行是否成功

这就是很多前端脚手架最小雏形的样子。

## 从 CLI 到脚手架，真正多出来的是什么

很多人会觉得“脚手架”好像是一个特别高级的东西。其实它往往只是 CLI 的进一步发展。

脚手架通常会比普通 CLI 多这些能力：

- 模板选择
- 交互提问
- 批量生成多个文件
- 初始化依赖或 git 仓库
- 根据参数替换模板变量

也就是说：

```text
CLI 是命令入口
脚手架是更完整的项目生成流程
```

## 一个最小脚手架应该怎么想

你可以先用这样的流程图理解：

```text
用户输入 create-demo my-app
        ↓
CLI 解析项目名
        ↓
可选：询问是否使用 TypeScript
        ↓
复制模板目录
        ↓
替换 package.json / README / 变量占位符
        ↓
输出下一步提示
```

这背后最核心的能力，仍然是你前面已经学过的：

- 文件系统
- 路径处理
- 进程和子进程
- 包管理器调用

## 前端工程里常见的 CLI 工具类型

你可以先建立一个版图感：

| 类型 | 常见用途 |
| --- | --- |
| 初始化脚手架 | 新建项目、模块、组件 |
| 代码生成器 | 生成接口类型、路由、模板文件 |
| 检查工具 | 校验目录结构、环境变量、依赖版本 |
| 迁移工具 | 批量修改配置、替换旧写法 |
| 构建辅助工具 | 清理文件、整理产物、合并资源 |

这也是为什么 Node.js 对前端工程如此重要：它不仅能做服务，还能把“工程重复劳动”变成命令。

## 前端开发者特别提醒

**不要把 CLI 工具写成“只有你自己知道怎么用”的脚本。**  
真正可复用的 CLI 应该有明确输入、输出和错误提示。

**不要忽略退出码。**  
它不仅给人看，也给脚本和 CI 看。

**不要一开始就把 CLI 做得特别重。**  
很多好工具都从一个很小、很明确的问题开始。

**不要把模板生成逻辑和终端交互逻辑全揉在一起。**  
适当拆分会更容易维护。

## Bun 兼容性提醒

Bun 在运行 CLI、直接执行 TypeScript、安装依赖这些方面体验通常很好，所以很多 CLI 场景在 Bun 下会非常顺手。但这篇真正想让你掌握的，不是某个命令速度更快，而是：CLI 的本质是把输入、处理、输出组织成稳定工具，这套思维在 Node.js 里尤其成熟。

## 常见坑

### 只用 `console.log`，不区分正常输出和错误输出

这样会让工具更难被其他程序接入。

### 路径处理直接靠字符串拼接

一旦做成可复用工具，跨平台问题很快就会出现。

### 没有输入校验，直接写文件

结果很容易生成错误目录、覆盖已有内容。

### 一上来就做成超复杂脚手架

功能太多，反而不容易验证核心价值。

## 小结

这一篇最重要的收获，是你已经把 Node.js 的系统能力真正变成了“工具能力”。

CLI 的价值，不只是终端里能跑点代码，而是把重复劳动组织成稳定的命令入口。参数、stdout、stderr、退出码、bin 入口、模板生成、文件系统操作，这些能力合在一起，就构成了从小脚本走向脚手架的主线。

下一篇我们会继续往前走，看 Node.js 为什么不只是“能给前端做个脚手架”，而是整个前端工程体系的底座之一：**构建、开发服务、代理、自动化脚本，背后为什么几乎都能看到 Node.js。**

## 练习题与思考题

- 写一个最小 CLI，根据命令行参数生成一个组件目录
- 给你的 CLI 增加输入校验和错误退出码
- 思考一个问题：为什么“脚手架”本质上仍然是一种 CLI，只是流程更完整
- 想一想你当前前端项目里，有哪些重复劳动最适合被做成一个 Node.js 命令
