# 高级专题阶段

这一目录是整套教程的 **高级专题阶段**。

它和前面的主线教程不是对立关系，而是承接关系：

- 前面的主线，目标是让前端开发者系统掌握 Node.js，从入门到服务端实战、工程化与综合项目
- 这一目录，目标是继续把能力往 **Node 高级工程师** 所需要的方向推进，包括底层运行时、性能诊断、原生扩展、跨语言集成、生产工程、架构边界和跨运行时视角

## 这一目录当前的状态

这次先做的是：**全面占位，先把高级专题地图完整搭出来。**

也就是说：

- 目录和主题会先完整铺开
- 每篇专题先给出定位、前置知识、未来覆盖点和能力目标
- 后续再逐篇补齐完整正文、图示、案例和实验

这样做的好处是，你现在就可以先看到“继续往上走”的全貌，而不会等到以后再临时拼接高级话题。

## 这一阶段会覆盖什么

### 运行时与性能底层

- [Node 运行时深入：V8、libuv、启动流程](./runtime-internals-v8-libuv)
- [Worker Threads、Cluster 与并发模型](./worker-threads-cluster-and-concurrency)
- [诊断、Profiling 与内存问题](./diagnostics-profiling-and-memory)

### 框架、中间件与网络内核

- [中间件与框架内核](./middleware-and-framework-internals)
- [高级 HTTP、TLS、HTTP/2 与 undici](./advanced-http-tls-http2-and-undici)

### 数据、缓存与异步系统

- [数据库迁移、扩容与连接治理](./database-migrations-and-scaling)
- [Redis、缓存、队列与幂等性](./redis-cache-queue-and-idempotency)

### 包工程与大型项目治理

- [包工程、Monorepo 与 exports](./package-engineering-monorepo-and-exports)
- [模块化单体、边界与微服务](./architecture-boundaries-and-microservices)
- [Docker、Kubernetes 与 CI/CD](./docker-k8s-and-ci-cd)

### 原生扩展与跨语言集成

- [Node-API、node-gyp 与 C++ Addon](./native-addon-node-api-and-cpp)
- [WASM in Node.js](./wasm-in-nodejs)
- [Rust 嫁接 Node.js](./rust-with-nodejs)

### 质量、可观测性与生产稳定性

- [高级测试、契约测试与压测](./advanced-testing-contracts-and-load)
- [可观测性、OpenTelemetry 与 SRE 基础](./observability-opentelemetry-and-sre-basics)
- [供应链安全与服务加固](./supply-chain-security-and-hardening)

### 跨运行时视角

- [Bun、Deno 与跨运行时策略](./bun-deno-and-cross-runtime-strategy)

## 建议怎么读

如果你已经读完主线，建议按下面顺序读：

```text
先补运行时深入、并发与诊断
      ↓
再补网络内核、缓存、数据库迁移与可观测性
      ↓
再进入架构边界、包工程、Docker / CI/CD
      ↓
最后进入 C++ Addon、WASM、Rust、Bun、Deno 等更偏底层和跨运行时的话题
```

这样读的原因很简单：

- 运行时、并发、性能和诊断，是很多高级问题的底层基础
- 架构、缓存、数据库迁移、可观测性，是高级工程实践的中层能力
- C++ / WASM / Rust / 跨运行时，更适合作为建立在前两层之上的深入扩展

## 这一阶段适合谁

更适合这些读者：

- 已经完成主线，想继续进阶
- 已经做过一些 Node 项目，开始碰到性能、架构、原生扩展、队列、缓存、部署等问题
- 希望未来具备 Node 高级工程师视角，而不只是“会用框架”

如果你现在还在主线前半段，建议先不要急着把注意力全部放到这里。因为很多高级专题如果没有前面的运行时、服务端和工程化主线做支撑，很容易变成“看过很多名词，但难以真正落地”。

## 一个重要提醒

这一目录虽然会适当扩展到 Bun、Deno、WASM、Rust、C++ Addon、SRE、Docker、Kubernetes 等内容，但主线仍然是：

**这些内容要么直接扩展 Node.js 本体能力，要么直接影响 Node.js 高级工程实践。**

也就是说，它不是“什么热门就写什么”，而是始终围绕“如何成长为更完整的 Node 高级工程师”来组织。
