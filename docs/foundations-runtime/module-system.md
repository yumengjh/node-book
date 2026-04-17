# 模块系统拆解：CommonJS、ESM、模块缓存、循环依赖与迁移问题

上一篇我们把 Node.js 项目里的包管理讲清楚了。现在要继续往前走，进入另一个让很多前端开发者又熟悉又容易迷糊的领域：**模块系统。**

如果说包管理是在回答“项目依赖什么”，那么模块系统回答的就是：**代码文件之间如何拆分、导入、执行与复用。**

你在前端项目里也天天写 `import`、`export`，但一进 Node.js 语境，很多人就会开始混乱：为什么这里能用 `require`，那里必须用 `import`；为什么有时 `__dirname` 能用，有时不能；为什么 `type: module` 一加，很多旧代码就报错；为什么构建工具里能省略扩展名，Node.js 里却不一定行。

这篇就来把这件事彻底理顺。

## 本篇目标

读完这篇，你应该能做到这些事：知道 CommonJS 和 ESM 分别是什么，理解 Node.js 如何判定模块类型，知道两种模块系统的语法和运行差异，理解模块缓存和循环依赖的本质，也能更稳地判断一个项目到底该怎么迁移或选型。

## 本篇核心知识

本篇会重点讲这些内容：**CommonJS、ESM、`require`、`import`、`module.exports`、`export`、`type` 字段、`.cjs` / `.mjs`、模块缓存、循环依赖、Node.js 与构建工具的差异。**

## 为什么模块系统会成为 Node.js 初学者的高频痛点

原因通常有三个。

第一，**前端熟悉的是“经过构建工具处理后的模块体验”**。你在 Vite、Webpack、Next.js、Vue CLI、React 工程里写的很多导入语法，其实都已经被工具帮你处理过了。

第二，**Node.js 生态有历史包袱**。它不是从第一天就用 ESM，而是先长期使用 CommonJS，后来再逐步正式支持 ESM。所以现在的 Node.js 项目里，两种模块系统会长期共存。

第三，**模块系统不只是语法差异，还涉及执行时机、缓存行为、路径解析、兼容边界。**

所以这一篇不能只讲 `import` 和 `require` 长什么样，而要把背后的运行逻辑一起讲清楚。

## 模块系统到底在解决什么问题

你可以先把模块系统理解成：**把大程序拆成多个文件，并定义这些文件如何导出能力、如何被其他文件使用。**

如果没有模块系统，代码会变成这样：

```text
一个超长文件
  ├─ 所有工具函数都堆在一起
  ├─ 所有配置都堆在一起
  ├─ 所有业务逻辑都堆在一起
  └─ 谁依赖谁也不清晰
```

有了模块系统后，结构会更像这样：

```text
src/
  config/
    env.js
  utils/
    format.js
  services/
    user.js
  index.js
```

依赖关系大致是：

```text
index.js
  ├─ config/env.js
  ├─ utils/format.js
  └─ services/user.js
```

模块系统真正解决的是三件事：

- 文件之间如何导出能力
- 文件之间如何导入能力
- 运行时如何加载、缓存和复用这些模块

## CommonJS 是什么

CommonJS 是 Node.js 早期最核心的模块规范。它的典型语法你一定见过：

```js
const fs = require('node:fs');
const { join } = require('node:path');

function readConfig(fileName) {
  return fs.readFileSync(join(__dirname, fileName), 'utf-8');
}

module.exports = {
  readConfig,
};
```

它的关键特点可以先记住这几个：

- 使用 `require()` 导入
- 使用 `module.exports` 或 `exports.xxx` 导出
- 加载方式更偏向同步
- 在 Node.js 旧生态里非常常见
- 默认有 `__dirname`、`__filename` 这样的变量

### CommonJS 的最小示例

`math.cjs`：

```js
function add(a, b) {
  return a + b;
}

module.exports = {
  add,
};
```

`index.cjs`：

```js
const { add } = require('./math.cjs');

console.log(add(1, 2));
```

这个模型对很多人来说很直观，因为它非常像“运行时执行一段代码，然后拿到导出结果”。

## ESM 是什么

ESM 指的是 ECMAScript Modules，也就是 JavaScript 标准层面的模块系统。

它的典型语法是：

```js
import { readFile } from 'node:fs/promises';

export function add(a, b) {
  return a + b;
}
```

它的关键特点可以先记住这些：

- 使用 `import` / `export`
- 是语言标准的一部分，不只是 Node.js 私有方案
- 更适合静态分析
- 和现代前端工程、浏览器模块语义更接近
- 在 Node.js 中有自己的一套路径与兼容规则

### ESM 的最小示例

`math.mjs`：

```js
export function add(a, b) {
  return a + b;
}
```

`index.mjs`：

```js
import { add } from './math.mjs';

console.log(add(1, 2));
```

### TypeScript 版本示例

`math.ts`：

```ts
export function add(a: number, b: number): number {
  return a + b;
}
```

`index.ts`：

```ts
import { add } from './math.js';

console.log(add(1, 2));
```

这里很多前端开发者第一次看到 TypeScript 示例会愣一下：**为什么明明源文件是 `math.ts`，导入时却写 `./math.js`？**

因为在很多遵循 Node.js ESM 规则的 TypeScript 项目里，导入路径会按照“最终输出到运行时的文件扩展名”来写，也就是写成 `.js`。这一点和很多前端打包环境里的体验很不一样。

## Node.js 怎么判断一个文件是 CommonJS 还是 ESM

这是最关键的规则之一。

你可以先这样记：

- `.cjs` 文件，明确是 CommonJS
- `.mjs` 文件，明确是 ESM
- `.js` 文件，取决于最近的 `package.json` 里的 `type`

如果 `package.json` 里写了：

```json
{
  "type": "module"
}
```

那么这个包里的 `.js` 通常按 ESM 处理。

如果没有写，或者明确是：

```json
{
  "type": "commonjs"
}
```

那么 `.js` 通常按 CommonJS 处理。

可以用一个表快速记住：

| 文件或配置 | 默认模块类型 |
| --- | --- |
| `file.cjs` | CommonJS |
| `file.mjs` | ESM |
| `.js` + `type: module` | ESM |
| `.js` + 无 `type` / `type: commonjs` | CommonJS |

## CommonJS 和 ESM 的核心差异，不只是语法不同

### 导出和导入写法不同

这是最表层的区别。

CommonJS：

```js
const tool = require('./tool.cjs');
module.exports = { tool };
```

ESM：

```js
import { tool } from './tool.js';
export { tool };
```

### 加载时机和分析方式不同

你可以先做一个够用的理解：

- CommonJS 更像“执行到这里时，再去 `require` 一个模块”
- ESM 更强调“在模块开始执行前，先把导入关系分析清楚”

这也是为什么 ESM 更利于静态分析，而 CommonJS 在运行时写法上更灵活。

### 一些运行时变量是否可用也不同

CommonJS 里，你常常可以直接使用：

```js
console.log(__dirname);
console.log(__filename);
```

但在 ESM 里，它们默认并不存在。

如果你需要当前文件路径，通常会这样写：

```js
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
```

这不是“Node.js 故意刁难你”，而是两种模块系统的历史与设计不同。

## Node.js 里为什么经常要求你把路径写得更明确

前端构建工具往往帮你做了很多事，例如：

- 自动补全扩展名
- 自动处理路径别名
- 自动把 TS、JSX、Vue、TSX 等文件编译掉
- 自动做目录入口解析

而 Node.js 运行时的原则通常更直接：**它希望你更明确地告诉它要加载哪个文件。**

这意味着在 Node.js ESM 里，你更经常需要显式写出扩展名和正确路径。

前端开发者特别容易在这里踩坑，因为在 bundler 世界里太多事都被“帮你猜出来了”。

## Node.js 与构建工具中的模块体验，差别到底在哪

| 对比点 | 构建工具里的常见体验 | Node.js 运行时里的常见体验 |
| --- | --- | --- |
| 扩展名处理 | 经常可省略 | 更建议明确书写 |
| 路径别名 | 常见且方便 | 需要额外配置或工具支持 |
| 非 JS 资源导入 | 常见，例如 css、svg | 默认不是 Node.js 模块能力核心 |
| TS 文件执行 | 构建工具自动处理 | 需要编译或运行工具支持 |
| 模块转换 | 工具常帮你做兼容 | 运行时规则更直接、更严格 |

理解这张表后，你就会更明白：**不是 Node.js“特别麻烦”，而是你在前端工程里已经被工具照顾得太好了。**

## 模块缓存是什么

Node.js 加载过一个模块之后，通常不会每次都重新从头执行，而是会把模块结果缓存起来。

这件事非常重要，因为它会直接影响：

- 模块初始化是否重复执行
- 单例对象是否共享
- 调试时为什么同一个模块状态会被复用

### CommonJS 缓存示例

`counter.cjs`：

```js
let count = 0;

count += 1;
console.log('counter module initialized');

module.exports = {
  count,
};
```

`index.cjs`：

```js
const counter1 = require('./counter.cjs');
const counter2 = require('./counter.cjs');

console.log(counter1.count);
console.log(counter2.count);
```

你通常会看到：

```text
counter module initialized
1
1
```

这里最关键的现象是：**初始化日志只打印了一次。**

这说明模块不是每 `require` 一次就重新执行一次，而是第一次执行后缓存了结果。

### 模块缓存为什么既有用也容易误导

有用，是因为它提高了效率，也让配置对象、数据库连接、工具实例更容易被复用。

容易误导，是因为你可能会误以为“我每次导入都是一份新数据”。实际上很多时候你拿到的是**同一个模块实例的共享状态**。

## 循环依赖为什么危险

循环依赖指的是：模块 A 依赖模块 B，而模块 B 又依赖模块 A。

示意图如下：

```text
a.js  --->  b.js
 ^          |
 |          v
 +----------+
```

它危险的原因，不是“绝对不能用”，而是模块在加载过程中可能拿到的是**尚未初始化完成的半成品导出**。

### CommonJS 循环依赖示例

`a.cjs`：

```js
console.log('a start');

exports.name = 'module a';

const b = require('./b.cjs');
console.log('in a, b.name =', b.name);

console.log('a end');
```

`b.cjs`：

```js
console.log('b start');

exports.name = 'module b';

const a = require('./a.cjs');
console.log('in b, a.name =', a.name);

console.log('b end');
```

`index.cjs`：

```js
require('./a.cjs');
```

这类例子最值得你观察的不是记住具体输出顺序，而是理解现象：**在循环依赖中，模块可能在“还没完全执行完”时就被别的模块拿去用了。**

### 怎么避免循环依赖

最常见的方法不是“硬修语法”，而是改设计。

例如：

- 把公共逻辑提取到第三个模块
- 降低模块之间的双向引用
- 避免在模块顶层做过多副作用初始化

这其实和前端组件、状态模块之间的解耦思路很像。

## CommonJS 和 ESM 如何互相兼容

这是实际项目里很高频的问题。

### ESM 导入 CommonJS

通常可以这样做：

```js
import pkg from './legacy.cjs';

console.log(pkg);
```

这里建议你把 CommonJS 模块当成“默认导出整体对象”来理解，会更稳一些。

### CommonJS 引入 ESM

这通常就没那么直接了。CommonJS 不能总是像过去那样简单 `require()` 一个 ESM 模块。更常见的方式是使用动态 `import()`。

```js
(async () => {
  const mod = await import('./modern.mjs');
  console.log(mod);
})();
```

所以你可以先记一个很实用的经验：

- **ESM 往后兼容 CommonJS 相对更顺一点**
- **CommonJS 往 ESM 迁移时，往往更容易碰到兼容边界**

## 案例：从 CommonJS 稳定迁移到 ESM，可以怎么走

很多老项目不会一夜之间全量改成 ESM，更现实的路径通常是渐进迁移。

### 一个比较稳的迁移思路

```text
先确认项目当前模块类型
      ↓
先减少顶层副作用和混乱路径
      ↓
把新模块优先写成 ESM
      ↓
逐步替换 require/module.exports
      ↓
补上明确扩展名和路径
      ↓
处理 __dirname / __filename / 动态加载问题
      ↓
最后再统一 package.json 的 type 配置
```

### 迁移时最容易漏掉的点

- 相对路径扩展名不明确
- `__dirname` 不再可用
- 某些旧工具链默认仍按 CommonJS 处理
- TypeScript 的模块输出配置和运行时规则没对齐

## 前端开发者特别提醒

**不要把“我在 Vite 里这样写没问题”直接等同于“Node.js 里也一定没问题”。**  
构建工具帮你做了很多额外解析和转换。

**不要在 CommonJS 和 ESM 之间来回混写却不清楚边界。**  
项目越早统一模块策略，后面越轻松。

**不要忽视模块缓存。**  
如果你的模块里存了可变状态，那它很可能会被多个地方共享。

**不要轻视循环依赖。**  
它不是小语法问题，而是设计耦合问题。

## Bun 兼容性提醒

Bun 对 ESM 和现代模块语法的支持体验通常很好，很多 TypeScript/ESM 项目在 Bun 下也能很顺地启动。

但你依然要先把 Node.js 规则理解透，因为真实项目里碰到的模块兼容问题，大量都来自 Node.js 历史生态。理解了 Node.js 的边界，你再看 Bun，反而会更容易判断哪些行为是“运行时增强”，哪些是“标准语义”。

## 常见坑

### `type: module` 一加，旧代码全炸了

因为原本按 CommonJS 写的文件，突然被按 ESM 解析了。

### 在 TypeScript 里写 ESM，却沿用前端构建工具式的路径习惯

这会导致编译、运行或解析阶段出现路径问题。

### 误以为每次导入模块都会重新执行

模块缓存会让很多模块只初始化一次。

### 循环依赖一开始看起来“能跑”，后面却出现奇怪状态

因为很多循环依赖问题不是立刻报错，而是以“导出对象不完整”或“初始化时机异常”的方式出现。

## 小结

这一篇最重要的结论是：**模块系统不是语法糖，而是 Node.js 代码组织和运行机制的一部分。**

CommonJS 和 ESM 都是现实项目中会长期共存的方案。你不仅要会写 `require` 或 `import`，还要知道 Node.js 怎么判断模块类型、为什么路径规则会更严格、模块为什么会缓存、循环依赖为什么危险，以及 Node.js 与构建工具中的模块体验到底有什么不同。

把这些问题想清楚之后，后面再学文件系统、原生 HTTP、CLI、工程化时，你会少踩很多“明明语法没错，但运行就是不对”的坑。

## 练习题与思考题

- 用 `.cjs` 和 `.mjs` 各写一组 `math` + `index` 模块，比较两种写法差异
- 新建一个 `type: module` 的项目，尝试在 ESM 环境中获取当前目录路径
- 写一个简单的模块缓存示例，观察同一个模块被导入多次时是否会重复初始化
- 试着制造一个最小循环依赖例子，然后思考：如果把公共逻辑提取到第三个模块，依赖图会不会更健康

