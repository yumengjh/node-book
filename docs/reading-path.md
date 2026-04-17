# 推荐阅读顺序

这套教程已经形成完整主线，但不同读者的目标不一样，所以阅读顺序也可以稍微有区别。

如果你不知道该怎么开始，**最推荐的顺序仍然是按主线从头到尾读。**

## 最推荐的主线顺序

如果你希望系统、稳扎稳打地学会 Node.js，推荐按下面的顺序读：

### 起步阶段

- [系列总览与第一篇：先把 Node.js 看明白](/nodejs-series-overview-and-article-1)
- [第二篇：真正跑起第一个 Node.js 程序](/nodejs-article-2-running-your-first-program)
- [基础认知与运行时阶段导读](/foundations-runtime/)
- [包管理不是“会装包”就够了](/foundations-runtime/package-management)
- [模块系统拆解](/foundations-runtime/module-system)
- [Node.js 为什么快，但又不是“全靠单线程”](/foundations-runtime/event-loop)

### 核心能力阶段

- [核心模块与系统能力阶段导读](/core-modules-and-system/)
- [路径、URL、平台差异](/core-modules-and-system/path-url-os)
- [文件系统实战](/core-modules-and-system/file-system)
- [Buffer 与 Stream](/core-modules-and-system/buffer-and-stream)
- [事件驱动与进程能力](/core-modules-and-system/events-and-process)

### 服务开发阶段

- [服务开发与网络阶段导读](/service-and-network/)
- [HTTP 基础](/service-and-network/http-basics)
- [原生 Node.js HTTP 服务](/service-and-network/native-node-http)
- [Express 与 Hono](/service-and-network/express-and-hono)
- [中间件到底是什么](/service-and-network/middleware)
- [文件上传与下载](/service-and-network/upload-download)
- [WebSocket 与实时通信](/service-and-network/websocket)

### 数据与安全阶段

- [数据与安全阶段导读](/data-and-security/)
- [PostgreSQL 快速上手](/data-and-security/postgresql-basics)
- [Node.js 连接 PostgreSQL](/data-and-security/node-and-postgresql)
- [ORM 和查询构建器的本质](/data-and-security/orm-and-query-builders)
- [认证与授权](/data-and-security/auth-and-authorization)
- [安全基础](/data-and-security/security-basics)

### 工程化与实战阶段

- [工程化、协作与实战阶段导读](/engineering-and-practice/)
- [CLI 工具开发](/engineering-and-practice/cli-tools)
- [Node.js 在前端工程里的角色](/engineering-and-practice/node-in-frontend-tooling)
- [SSR 与 BFF](/engineering-and-practice/ssr-and-bff)
- [测试、日志、错误治理与可观测性](/engineering-and-practice/testing-logging-observability)
- [部署与性能优化](/engineering-and-practice/deployment-and-performance)
- [中小型综合实战](/engineering-and-practice/full-project)
- [如何继续进阶](/engineering-and-practice/next-steps)

### 主线补完阶段

- [主线补完与生态地图导读](/mainline-wrap-up/)
- [常用全局对象与运行时能力](/mainline-wrap-up/runtime-globals-and-scheduling)
- [核心模块补遗：crypto、https 与安全通信基础](/mainline-wrap-up/crypto-and-https)
- [Node.js 生态地图与常见选型](/mainline-wrap-up/ecosystem-map)

## 主线读完之后，推荐进入高级专题

如果你的目标不只是“会写 Node.js 服务”，而是进一步成长为 **Node 高级工程师**，那么主线读完之后，建议进入高级专题目录：

- [高级专题阶段总览](/advanced-topics/)

### 推荐的高级专题顺序

#### 先补运行时与性能底层

- [Node 运行时深入：V8、libuv、启动流程](/advanced-topics/runtime-internals-v8-libuv)
- [Worker Threads、Cluster 与并发模型](/advanced-topics/worker-threads-cluster-and-concurrency)
- [诊断、Profiling 与内存问题](/advanced-topics/diagnostics-profiling-and-memory)

#### 再补架构与生产工程

- [中间件与框架内核](/advanced-topics/middleware-and-framework-internals)
- [高级 HTTP、TLS、HTTP/2 与 undici](/advanced-topics/advanced-http-tls-http2-and-undici)
- [数据库迁移、扩容与连接治理](/advanced-topics/database-migrations-and-scaling)
- [Redis、缓存、队列与幂等性](/advanced-topics/redis-cache-queue-and-idempotency)
- [可观测性、OpenTelemetry 与 SRE 基础](/advanced-topics/observability-opentelemetry-and-sre-basics)
- [模块化单体、边界与微服务](/advanced-topics/architecture-boundaries-and-microservices)
- [Docker、Kubernetes 与 CI/CD](/advanced-topics/docker-k8s-and-ci-cd)
- [供应链安全与服务加固](/advanced-topics/supply-chain-security-and-hardening)

#### 再进入原生扩展与跨语言方向

- [Node-API、node-gyp 与 C++ Addon](/advanced-topics/native-addon-node-api-and-cpp)
- [WASM in Node.js](/advanced-topics/wasm-in-nodejs)
- [Rust 嫁接 Node.js](/advanced-topics/rust-with-nodejs)

#### 最后扩展跨运行时与包工程视野

- [包工程、Monorepo 与 exports](/advanced-topics/package-engineering-monorepo-and-exports)
- [高级测试、契约测试与压测](/advanced-topics/advanced-testing-contracts-and-load)
- [Bun、Deno 与跨运行时策略](/advanced-topics/bun-deno-and-cross-runtime-strategy)

## 如果你的目标更明确，可以这样读

### 目标一：先学会写接口服务

如果你想尽快具备写接口和中小型服务的能力，建议这样读：

- 第一篇、第二篇
- 基础认知与运行时阶段
- 核心模块与系统能力阶段
- 服务开发与网络阶段
- 数据与安全阶段里的 PostgreSQL、Node 连接数据库、认证与授权、安全基础

### 目标二：先补前端工程化与 CLI 能力

如果你更偏前端工程化，想先把 Node.js 用到脚手架、自动化脚本和构建协作里，建议这样读：

- 第一篇、第二篇
- 基础认知与运行时阶段
- 核心模块与系统能力阶段里的路径、文件系统、进程能力
- [CLI 工具开发](/engineering-and-practice/cli-tools)
- [Node.js 在前端工程里的角色](/engineering-and-practice/node-in-frontend-tooling)
- [SSR 与 BFF](/engineering-and-practice/ssr-and-bff)

### 目标三：先补数据库、鉴权和安全

如果你已经会写一些接口，但数据和安全部分比较弱，建议这样读：

- 第一篇、第二篇
- 服务开发与网络阶段里的 HTTP、原生服务、框架、中间件
- 整个数据与安全阶段
- 再补主线补完里的 crypto / https 和生态地图

### 目标四：直接冲 Node 高级工程师路线

如果你已经有一定 Node 实战经验，想继续往底层、性能、架构和跨语言方向走，建议这样读：

- 先快速补完主线中自己薄弱的部分
- 再从 [高级专题阶段总览](/advanced-topics/) 开始
- 优先读运行时深入、并发模型、诊断与性能、架构边界、Redis 与队列、Docker / CI/CD
- 最后再进入 C++ Addon、WASM、Rust 嫁接、跨运行时策略

## 一个最实用的建议

如果你不是特别赶时间，还是建议尽量按主线从前往后读。

因为这套教程本来就是按成长顺序设计的：

```text
先建立运行时认知
      ↓
再掌握系统能力
      ↓
再进入服务开发
      ↓
再进入数据与安全
      ↓
最后进入工程化与综合实战
      ↓
主线读完后再进入高级专题
```

这样读的好处是：后面很多看起来“高级”的东西，不会变成纯记忆，而会自然接在前面的理解上。

## 读完主线之后，建议怎么做

如果你已经读完整条主线，最推荐的下一步不是继续看更多名词，而是：

- 自己做一个中小型服务
- 把数据库、鉴权、上传、日志、部署这条链真正串起来
- 回头针对薄弱模块补强
- 再进入高级专题，按方向做进阶

这样整套教程的价值才会真正落到代码和项目里。
