# 包管理不是“会装包”就够了

上一篇我们已经把 Node.js 程序真正跑起来了，也看到了 `process`、命令行参数、环境变量和工作目录这些最基础的运行时概念。

接下来要补上的，是很多前端开发者最熟悉、但也最容易“熟悉得很表面”的部分：**包管理。**

很多人每天都在执行 `npm install`、`pnpm dev`、`npx xxx`，但一旦项目依赖冲突、锁文件变化、模块类型不一致、脚本命令过多、发布失败，就很容易陷入“知道怎么用，但说不清为什么”的状态。

这一篇我们要做的，就是把这些零散动作背后的逻辑串起来。

## 本篇目标

读完这篇，你应该能做到这些事：知道包管理到底在管理什么，理解 npm、pnpm、npx、bun 的定位差异，看懂 `package.json` 的核心字段，知道锁文件为什么重要，也知道依赖应该怎么分层、脚本为什么是项目协作的重要入口。

## 本篇核心知识

本篇重点围绕这些内容展开：**包、依赖、注册表、package.json、scripts、锁文件、npm/pnpm/npx/bun 的定位与差异、安装与发布基础认知。**

## 为什么很多前端会“每天用包管理”，却依然容易踩坑

原因很简单：我们平时看到的往往只是命令，而不是背后的结构。

比如很多人会这样理解：

- `npm install`：装包
- `pnpm dev`：启动项目
- `npx create-xxx`：跑脚手架

这些理解不能说错，但都太“动作化”了。真正更本质的理解应该是：

- **包管理器在帮你解析依赖关系**
- **`package.json` 在描述你的项目意图**
- **锁文件在固定依赖图，保证团队和 CI 安装结果尽量一致**
- **scripts 在把一组可重复命令标准化，降低协作成本**

换句话说，包管理不是“下载几个第三方库”这么简单，而是在管理一个 Node.js 项目的**依赖图、执行入口、协作约定和发布边界**。

## 先建立整体图：一个 Node.js 项目到底在由什么组成

你可以先用下面这个简化图理解。

```text
你的项目目录

package.json        -> 描述项目是什么、依赖什么、能执行什么
lock 文件           -> 固定本次解析后的依赖版本结果
node_modules        -> 当前安装出来的依赖结果
源代码              -> 你的业务代码和脚本
包管理器            -> npm / pnpm / bun 等，负责安装、解析、执行
远程仓库            -> npm registry 或私有仓库，提供包来源
```

如果再往“依赖关系”这个角度看，它又像这样：

```text
你的项目
  ├─ 依赖 A
  │   ├─ 依赖 C
  │   └─ 依赖 D
  └─ 依赖 B
      └─ 依赖 D
```

包管理器不仅要把这些包“下载下来”，还要决定：

- 版本怎么解析
- 重复依赖怎么复用
- 命令怎么执行
- 团队里每个人和 CI 怎么尽量装出一样的结果

这就是为什么真正的包管理从来不只是“会装包”。

## 什么是包，什么是依赖

在 Node.js 生态里，一个“包”可以先粗略理解为：**一份可以被安装、复用、发布的代码单元。**

它通常至少有这些东西：

- 一份 `package.json`
- 一组源码文件
- 可能对外暴露的入口文件
- 可能附带的可执行命令

而“依赖”则表示：**你的项目运行或开发时，需要借助哪些外部包。**

比如：

- 你用 `chalk` 给命令行输出加颜色，它就是依赖
- 你用 `typescript` 做类型检查，它也是依赖
- 你用 `vitepress` 生成文档站，它同样是依赖

区别只是：这些依赖在项目里扮演的角色不一样。

## `package.json` 到底是什么

`package.json` 可以先理解成项目的“说明书 + 合同 + 启动面板”。

它至少承担三类职责：

- 描述项目身份，例如名称、版本、模块类型
- 描述依赖关系，例如生产依赖、开发依赖
- 描述可执行入口，例如 scripts、bin、导出配置

先看一个适合初学者理解的 JavaScript 版本示例。

```json
{
  "name": "node-book-demo-js",
  "private": true,
  "type": "commonjs",
  "scripts": {
    "dev": "node src/index.js",
    "check": "node src/check-env.js"
  },
  "dependencies": {
    "dayjs": "^1.11.0"
  },
  "devDependencies": {
    "eslint": "^9.0.0"
  }
}
```

再看一个 TypeScript 版本示例。

```json
{
  "name": "node-book-demo-ts",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "tsx src/index.ts",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "dayjs": "^1.11.0"
  },
  "devDependencies": {
    "tsx": "^4.0.0",
    "typescript": "^5.0.0"
  }
}
```

这两个版本最值得你关注的，不是每个字段怎么背，而是它们在表达什么：

- 这是一个什么项目
- 它默认采用 CommonJS 还是 ESM
- 它平时怎么启动
- 它运行时依赖什么
- 它开发时依赖什么

### 几个最常见字段的作用

| 字段 | 作用 | 初学阶段怎么理解 |
| --- | --- | --- |
| `name` | 包名 | 项目或包的名字 |
| `version` | 版本号 | 发布包时很重要，纯应用项目也建议维护 |
| `private` | 是否私有 | `true` 可防止误发布 |
| `type` | 模块类型默认值 | 决定 `.js` 更偏向 CommonJS 还是 ESM |
| `scripts` | 可执行命令 | 团队协作最常用入口 |
| `dependencies` | 运行时依赖 | 业务代码真正要用到的包 |
| `devDependencies` | 开发依赖 | 构建、测试、类型检查、文档等工具包 |
| `engines` | 运行环境要求 | 用来声明 Node 版本范围 |


## 依赖为什么要分层

很多初学者最容易忽略的一点是：**并不是所有依赖都应该放进 `dependencies`。**

最基础的区分是这样：

- `dependencies`：项目运行时真的需要
- `devDependencies`：开发阶段需要，运行产物本身未必需要

比如：

- Web 服务里用到的 `express`、`pg`，通常属于 `dependencies`
- `typescript`、`eslint`、`vitepress`、测试框架，通常属于 `devDependencies`

你还会遇到另外两类依赖：

| 类型 | 作用 | 常见场景 |
| --- | --- | --- |
| `peerDependencies` | 声明“我需要宿主项目自己提供某个依赖” | 插件、组件库、框架扩展 |
| `optionalDependencies` | 可选依赖，装不上也不一定阻塞 | 某些平台相关能力 |

前端开发者对 `peerDependencies` 很容易在 React 组件库里见到，例如组件库要求宿主项目自己安装 `react`。在 Node.js 生态里，这种模式同样常见，尤其在插件系统里。

## 版本号为什么不是随便写

你会经常看到这些写法：

- `1.2.3`
- `^1.2.3`
- `~1.2.3`

它们不是装饰，而是在表达**版本更新边界**。

你现在只需要先建立一个够用的理解：

| 写法 | 含义 | 初学建议 |
| --- | --- | --- |
| `1.2.3` | 固定精确版本 | 最稳，但更新最保守 |
| `^1.2.3` | 允许同主版本内升级 | 最常见 |
| `~1.2.3` | 允许补丁级升级 | 比 `^` 更保守 |

如果你觉得这个规则一时记不住，也没关系。你至少要知道两件事：

- **依赖版本范围会影响安装结果**
- **锁文件会进一步固定实际安装结果**

## 锁文件为什么重要

很多新手第一次看到 `package-lock.json` 或 `pnpm-lock.yaml` 时，第一反应是：这文件好大，好像也看不懂，能不能别提交。

**不建议。**

锁文件存在的主要目的，是让“这次依赖解析的结果”被记录下来。这样团队成员、CI、部署环境在安装依赖时，才更容易拿到一致的版本组合。

如果没有锁文件，可能会发生这样的事：

```text
同样的 package.json
    ↓
你今天安装，装到 A 版本
同事明天安装，装到 A' 版本
CI 后天安装，装到 A'' 版本
    ↓
结果：明明代码没变，行为却可能变了
```

常见锁文件大致如下：

| 包管理器 | 常见锁文件 |
| --- | --- |
| npm | `package-lock.json` |
| pnpm | `pnpm-lock.yaml` |
| Bun | `bun.lock` 或 `bun.lockb`，具体取决于版本 |

这里你不必去手改锁文件，但你必须尊重它。对大多数应用项目来说，**锁文件应该纳入版本控制**。

## scripts 为什么不是“图方便起个别名”而已

`scripts` 是 `package.json` 中非常重要的一个部分，因为它在做一件协作价值很高的事：**把命令标准化。**

比如，不要要求团队成员记住这些细节：

```bash
node ./scripts/check-env.js
node ./node_modules/some-tool/bin/run.js --config ./configs/dev.json
```

而应该把它们收敛成：

```json
{
  "scripts": {
    "check": "node ./scripts/check-env.js",
    "dev": "some-tool --config ./configs/dev.json"
  }
}
```

这样别人只需要执行：

```bash
npm run check
npm run dev
```

或者：

```bash
pnpm check
pnpm dev
```

这件事看起来小，但它会显著降低这些成本：

- 新人接手项目时的理解成本
- 本地、CI、部署脚本之间的命令差异
- 命令行路径太长、太容易写错的问题

### 一个更接近真实项目的 scripts 示例

JavaScript 版本：

```json
{
  "scripts": {
    "dev": "node src/index.js",
    "lint": "eslint src",
    "test": "node --test",
    "docs:dev": "vitepress dev docs"
  }
}
```

TypeScript 版本：

```json
{
  "scripts": {
    "dev": "tsx src/index.ts",
    "typecheck": "tsc --noEmit",
    "lint": "eslint src --ext .ts",
    "docs:dev": "vitepress dev docs"
  }
}
```

注意这两个版本的差异：

- JavaScript 项目常常直接用 `node` 作为开发入口
- TypeScript 项目通常会多出 `tsx`、`ts-node` 或构建步骤
- TypeScript 项目往往还会单独保留 `typecheck` 脚本

## npm、pnpm、npx、bun 到底分别是什么

这一块特别容易混。

### npm

`npm` 一般有两层含义：

- Node.js 官方生态里最常见的包管理器命令
- 默认的公共包注册表生态

你平时执行的：

```bash
npm install
npm run dev
npm publish
```

本质上是在用 npm 这套工具链管理依赖、执行脚本、发布包。

### pnpm

`pnpm` 也是包管理器，但它和 npm 的设计取向不一样。

它的核心特点可以先粗略理解成：**更节省磁盘、更强调依赖结构清晰、更适合多项目或大型仓库协作。**

为什么很多团队喜欢它？因为它不会像早期传统 `node_modules` 展开方式那样，把大量重复依赖复制得到处都是。它会更积极地复用依赖内容，再通过链接机制组织项目中的依赖视图。

你现在不需要背内部细节，只需要知道：

- 小项目用 npm 没问题
- 团队项目、长期项目、monorepo 场景里，pnpm 很常见
- 如果团队已经选了 pnpm，就不要混用 npm 安装，否则锁文件会乱

### npx

`npx` 的核心作用不是“安装依赖”，而是**临时执行某个包暴露出来的命令**。

最经典的例子就是脚手架：

```bash
npx create-vite@latest
```

你可以把它先理解成：

```text
我不一定要先把这个工具永久装到项目里
我现在只是想调用它一次
```

在现代 npm 里，`npx` 和 `npm exec` 的关系已经更近了。很多场景下你也会看到：

```bash
npm exec tsc -- --version
```

但在日常口语和文档里，大家还是经常说 `npx`。

### Bun

Bun 不只是包管理器，它首先还是**JavaScript 运行时**，同时也带有包管理、脚本执行、测试等工具链能力。

也就是说，它的定位更接近：

```text
Node.js + npm/pnpm 的一部分职责 + 一些内置工具能力
```

它的优势通常体现在：

- 启动和安装体验很快
- TypeScript 支持更直接
- 一些工具链能力集成度更高

但如果你现在是在系统学 Node.js，建议仍然先以 Node.js 为主线。因为你后面会遇到的很多真实问题，比如模块兼容、生态差异、历史包袱、部署习惯，往往还是 Node.js 世界里更典型。

### 一个简洁对比表

| 工具 | 主要定位 | 你最该先记住什么 |
| --- | --- | --- |
| npm | 官方常用包管理器 | 通用、默认、生态最广 |
| pnpm | 更强调效率和依赖结构的包管理器 | 团队项目里很常见 |
| npx | 临时执行包命令 | 常用于脚手架和一次性命令 |
| Bun | 运行时 + 包管理 + 工具链 | 快，但这套教程仍以 Node.js 为基线 |

## 案例：从零初始化一个最小教程项目

这一节不只是给命令，而是想让你感受“项目约定”是怎么建立起来的。

### JavaScript 版本

项目结构：

```text
package-demo-js/
  package.json
  src/
    index.js
    check-env.js
```

初始化：

```bash
npm init -y
npm install dayjs
npm install -D eslint
```

`src/index.js`：

```js
const dayjs = require('dayjs');

console.log('Node.js package demo is running at', dayjs().format('YYYY-MM-DD HH:mm:ss'));
```

`src/check-env.js`：

```js
if (!process.env.APP_MODE) {
  console.error('缺少 APP_MODE 环境变量');
  process.exit(1);
}

console.log('当前模式：', process.env.APP_MODE);
```

`package.json`：

```json
{
  "name": "package-demo-js",
  "private": true,
  "type": "commonjs",
  "scripts": {
    "dev": "node src/index.js",
    "check": "node src/check-env.js"
  },
  "dependencies": {
    "dayjs": "^1.11.0"
  },
  "devDependencies": {
    "eslint": "^9.0.0"
  }
}
```

### TypeScript 版本

项目结构：

```text
package-demo-ts/
  package.json
  tsconfig.json
  src/
    index.ts
    check-env.ts
```

初始化：

```bash
npm init -y
npm install dayjs
npm install -D typescript tsx
```

`src/index.ts`：

```ts
import dayjs from 'dayjs';

console.log('Node.js package demo is running at', dayjs().format('YYYY-MM-DD HH:mm:ss'));
```

`src/check-env.ts`：

```ts
const mode = process.env.APP_MODE;

if (!mode) {
  console.error('缺少 APP_MODE 环境变量');
  process.exit(1);
}

console.log('当前模式：', mode);
```

`package.json`：

```json
{
  "name": "package-demo-ts",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "tsx src/index.ts",
    "check": "tsx src/check-env.ts",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "dayjs": "^1.11.0"
  },
  "devDependencies": {
    "tsx": "^4.0.0",
    "typescript": "^5.0.0"
  }
}
```

这两个例子想让你观察的是：**包管理并不是孤立命令，而是在把项目的运行方式、依赖关系、开发流程一起描述出来。**

## 安装和发布，初学阶段要先建立哪些基本认知

### 安装依赖时，你到底在做什么

当你执行：

```bash
npm install express
```

你可以把它粗略理解成：

```text
读取 package.json
   ↓
把 express 记入 dependencies
   ↓
解析 express 及其依赖树
   ↓
从注册表下载对应包
   ↓
写入 node_modules
   ↓
更新锁文件
```

如果你执行的是开发依赖安装：

```bash
npm install -D typescript
```

那只是依赖记录位置不同，本质流程类似。

### 发布包时，最基础该知道什么

不是每个 Node.js 项目都会发布到 npm，但你应该至少知道发布机制的基本概念。

- 应用型项目通常不会发布，更多是自己部署
- 工具库、组件库、CLI、SDK 更常见发布为包
- `private: true` 可以防止误发布
- 真正发布时，`name`、`version`、入口文件、导出配置都会变得重要

也就是说，初学阶段你不一定要立刻发布包，但至少要知道：**`package.json` 不是只给本地安装看的，它同时也是对外分发契约的一部分。**

## 前端开发者特别提醒

**不要混用包管理器。**  
如果项目已经在用 pnpm，就尽量统一用 pnpm；不要一会儿 `npm install`、一会儿 `pnpm install`，否则锁文件和依赖结构很容易混乱。

**不要把所有依赖都扔进 `dependencies`。**  
运行时依赖和开发依赖分层清楚，后面维护和部署会轻松很多。

**不要忽视 scripts。**  
它不是可有可无的小糖衣，而是把团队命令入口统一起来的重要机制。

**不要随手删除锁文件。**  
锁文件不是缓存垃圾，而是依赖结果的记录。

## Bun 兼容性提醒

Bun 在安装依赖、执行脚本和直接运行 TypeScript 方面体验通常很好，比如很多场景下你可以直接执行：

```bash
bun install
bun run dev
```

但你要注意两点：

- Bun 和 Node.js 的生态兼容性已经很不错，但不是所有边角行为都完全一样
- 如果教程主线是为了建立 Node.js 的稳定认知，就先按 Node.js 的项目规则理解，再把 Bun 当成效率更高的替代运行环境来比较

## 常见坑

### 只会执行命令，不知道命令改了什么

比如装了一个包，却不知道它被写进了哪里；锁文件改了，却不知道为什么也要提交。

### 把全局安装当成默认方案

很多工具其实更适合项目内安装，再通过 scripts 或 `npx` 使用。这样团队协作更稳定，也更不容易出现“我本地能跑，你那边不行”。

### 对 `npx` 的理解停留在“它会自动装东西”

更准确地说，`npx` 关注的是“帮你执行包命令”，而不是长期管理项目依赖。

### 把 pnpm 只理解成“更快的 npm”

它不只是速度问题，还涉及依赖组织方式和团队协作习惯。

## 小结

这一篇你最需要带走的，不是几十条命令，而是一套更稳的理解：

包管理的本质，是管理项目的**依赖图、执行入口、协作约定和发布边界**。`package.json` 是项目说明书，锁文件是依赖结果记录，scripts 是命令标准化机制，npm、pnpm、npx、bun 则分别在不同层面上承担工具链职责。

当你能从这个角度看项目时，后面再去学模块系统、构建工具、CLI、部署，思路会顺很多。

## 练习题与思考题

- 自己新建一个 `package-demo` 项目，分别做一个 JavaScript 版本和 TypeScript 版本
- 给项目加上 `dev`、`check`、`typecheck` 这几个脚本，体会 scripts 在协作上的价值
- 分别用 npm 和 pnpm 新建一个小项目，观察锁文件名字和目录结果有什么区别
- 思考一个问题：为什么团队项目通常会要求你提交锁文件，而不是只提交 `package.json`

