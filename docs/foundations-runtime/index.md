# 基础认知与运行时阶段

这一大章节的目标，是帮前端开发者把 Node.js 的地基真正踩稳。

很多人学 Node.js 时，最大的障碍并不是不会写几行代码，而是**缺少一套稳定的运行时认知**。一旦这种认知没有建立起来，后面无论是学文件系统、原生 HTTP、Express、数据库、CLI、SSR，都会觉得知识点像散落的零件。

这一章节会把最关键的五篇内容串起来：

- [先把 Node.js 看明白：它到底是什么，为什么前端也要学它](/nodejs-series-overview-and-article-1)
- [真正跑起第一个 Node.js 程序](/nodejs-article-2-running-your-first-program)
- [包管理不是“会装包”就够了：npm、pnpm、npx、bun、package.json、scripts、锁文件](./package-management)
- [模块系统拆解：CommonJS、ESM、模块缓存、循环依赖与迁移问题](./module-system)
- [Node.js 为什么快，但又不是“全靠单线程”：事件循环、I/O、libuv、微任务、宏任务](./event-loop)

如果你把这一大章节完整读完，应该能建立起这些能力：

- 知道 Node.js 到底是什么，也知道它和浏览器 JavaScript 的边界
- 能自己初始化一个 Node.js 项目，理解包管理、依赖、脚本和锁文件
- 能分清 CommonJS 和 ESM，不再被 `require`、`import`、`type: module`、路径解析绕晕
- 能用“调用栈、事件循环、I/O、libuv”的视角解释 Node.js 的异步行为
- 为后续学习 `fs`、`path`、`stream`、`http`、数据库、CLI、SSR 打下稳定基础

建议阅读顺序就是上面的文章顺序。原因很简单：

```text
先知道 Node.js 是什么
        ↓
再知道 Node.js 程序怎么启动、怎么接收外部输入
        ↓
再理解项目依赖和包管理到底在管理什么
        ↓
再理解代码文件之间是怎么组织和加载的
        ↓
最后理解异步、I/O、事件循环为什么会这样运行
```

这一章学完之后，你会明显感觉到一件事：**Node.js 不再像一堆杂乱 API，而更像一个逻辑完整的运行时系统。**

接下来，请继续阅读本章后半部分的三篇内容：

- [包管理不是“会装包”就够了](./package-management)
- [模块系统拆解](./module-system)
- [Node.js 为什么快，但又不是“全靠单线程”](./event-loop)
