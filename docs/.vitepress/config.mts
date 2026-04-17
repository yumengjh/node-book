import { defineConfig } from 'vitepress'

export default defineConfig({
  lang: 'zh-CN',
  title: '给前端开发者的 Node.js 系统课',
  description: 'Node.js 从入门到进阶再到实战的系统教程',
  lastUpdated: true,
  themeConfig: {
    nav: [
      { text: '首页', link: '/' },
      { text: '阅读顺序', link: '/reading-path' },
      { text: '开始阅读', link: '/nodejs-series-overview-and-article-1' },
      { text: '基础认知', link: '/foundations-runtime/' },
      { text: '服务开发', link: '/service-and-network/' },
      { text: '高级专题', link: '/advanced-topics/' }
    ],
    sidebar: {
      '/': [
        {
          text: '开始这里',
          items: [
            {
              text: '系列总览与第一篇',
              link: '/nodejs-series-overview-and-article-1'
            },
            {
              text: '第二篇：真正跑起第一个 Node.js 程序',
              link: '/nodejs-article-2-running-your-first-program'
            },
            {
              text: '推荐阅读顺序',
              link: '/reading-path'
            }
          ]
        },
        {
          text: '基础认知与运行时阶段',
          items: [
            { text: '章节导读', link: '/foundations-runtime/' },
            { text: '包管理不是“会装包”就够了', link: '/foundations-runtime/package-management' },
            { text: '模块系统拆解', link: '/foundations-runtime/module-system' },
            { text: 'Node.js 为什么快，但又不是“全靠单线程”', link: '/foundations-runtime/event-loop' }
          ]
        },
        {
          text: '核心模块与系统能力阶段',
          items: [
            { text: '章节导读', link: '/core-modules-and-system/' },
            { text: '路径、URL、平台差异', link: '/core-modules-and-system/path-url-os' },
            { text: '文件系统实战', link: '/core-modules-and-system/file-system' },
            { text: 'Buffer 与 Stream', link: '/core-modules-and-system/buffer-and-stream' },
            { text: '事件驱动与进程能力', link: '/core-modules-and-system/events-and-process' }
          ]
        },
        {
          text: '服务开发与网络阶段',
          items: [
            { text: '章节导读', link: '/service-and-network/' },
            { text: 'HTTP 基础', link: '/service-and-network/http-basics' },
            { text: '原生 Node.js HTTP 服务', link: '/service-and-network/native-node-http' },
            { text: 'Express 与 Hono', link: '/service-and-network/express-and-hono' },
            { text: '中间件到底是什么', link: '/service-and-network/middleware' },
            { text: '文件上传与下载', link: '/service-and-network/upload-download' },
            { text: 'WebSocket 与实时通信', link: '/service-and-network/websocket' }
          ]
        },
        {
          text: '数据与安全阶段',
          items: [
            { text: '章节导读', link: '/data-and-security/' },
            { text: 'PostgreSQL 快速上手', link: '/data-and-security/postgresql-basics' },
            { text: 'Node.js 连接 PostgreSQL', link: '/data-and-security/node-and-postgresql' },
            { text: 'ORM 和查询构建器的本质', link: '/data-and-security/orm-and-query-builders' },
            { text: '认证与授权', link: '/data-and-security/auth-and-authorization' },
            { text: '安全基础', link: '/data-and-security/security-basics' }
          ]
        },
        {
          text: '工程化、协作与实战阶段',
          items: [
            { text: '章节导读', link: '/engineering-and-practice/' },
            { text: 'CLI 工具开发', link: '/engineering-and-practice/cli-tools' },
            { text: 'Node.js 在前端工程里的角色', link: '/engineering-and-practice/node-in-frontend-tooling' },
            { text: 'SSR 与 BFF', link: '/engineering-and-practice/ssr-and-bff' },
            { text: '测试、日志、错误治理与可观测性', link: '/engineering-and-practice/testing-logging-observability' },
            { text: '部署与性能优化', link: '/engineering-and-practice/deployment-and-performance' },
            { text: '中小型综合实战', link: '/engineering-and-practice/full-project' },
            { text: '如何继续进阶', link: '/engineering-and-practice/next-steps' }
          ]
        },
        {
          text: '主线补完与生态地图',
          items: [
            { text: '章节导读', link: '/mainline-wrap-up/' },
            { text: '常用全局对象与运行时能力', link: '/mainline-wrap-up/runtime-globals-and-scheduling' },
            { text: '核心模块补遗：crypto、https', link: '/mainline-wrap-up/crypto-and-https' },
            { text: 'Node.js 生态地图与常见选型', link: '/mainline-wrap-up/ecosystem-map' }
          ]
        },
        {
          text: '高级专题阶段',
          items: [
            { text: '章节总览', link: '/advanced-topics/' },
            { text: 'Node 运行时深入：V8、libuv、启动流程', link: '/advanced-topics/runtime-internals-v8-libuv' },
            { text: '中间件与框架内核', link: '/advanced-topics/middleware-and-framework-internals' },
            { text: 'Worker Threads、Cluster 与并发模型', link: '/advanced-topics/worker-threads-cluster-and-concurrency' },
            { text: '诊断、Profiling 与内存问题', link: '/advanced-topics/diagnostics-profiling-and-memory' },
            { text: '高级 HTTP、TLS、HTTP/2 与 undici', link: '/advanced-topics/advanced-http-tls-http2-and-undici' },
            { text: '数据库迁移、扩容与连接治理', link: '/advanced-topics/database-migrations-and-scaling' },
            { text: 'Redis、缓存、队列与幂等性', link: '/advanced-topics/redis-cache-queue-and-idempotency' },
            { text: '包工程、Monorepo 与 exports', link: '/advanced-topics/package-engineering-monorepo-and-exports' },
            { text: 'Node-API、node-gyp 与 C++ Addon', link: '/advanced-topics/native-addon-node-api-and-cpp' },
            { text: 'WASM in Node.js', link: '/advanced-topics/wasm-in-nodejs' },
            { text: 'Rust 嫁接 Node.js', link: '/advanced-topics/rust-with-nodejs' },
            { text: '高级测试、契约测试与压测', link: '/advanced-topics/advanced-testing-contracts-and-load' },
            { text: '可观测性、OpenTelemetry 与 SRE 基础', link: '/advanced-topics/observability-opentelemetry-and-sre-basics' },
            { text: '模块化单体、边界与微服务', link: '/advanced-topics/architecture-boundaries-and-microservices' },
            { text: 'Bun、Deno 与跨运行时策略', link: '/advanced-topics/bun-deno-and-cross-runtime-strategy' },
            { text: '供应链安全与服务加固', link: '/advanced-topics/supply-chain-security-and-hardening' },
            { text: 'Docker、Kubernetes 与 CI/CD', link: '/advanced-topics/docker-k8s-and-ci-cd' }
          ]
        }
      ]
    },
    outline: {
      label: '本页目录'
    },
    docFooter: {
      prev: '上一页',
      next: '下一页'
    },
    search: {
      provider: 'local'
    }
  }
})
