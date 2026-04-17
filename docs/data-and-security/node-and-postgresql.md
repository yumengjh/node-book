# Node.js 连接 PostgreSQL：驱动、连接池、参数化查询与事务组织

上一篇我们已经把 PostgreSQL 的基础认知打起来了：表、字段、约束、索引、JOIN、聚合、事务，已经不再只是“数据库术语”。

现在要把这套数据库能力真正接到 Node.js 服务里。也就是说，这一篇要回答这些现实问题：

- 服务端到底怎么连 PostgreSQL
- 为什么不是每次请求都自己新建一个连接
- SQL 怎么在 Node.js 里执行
- 为什么参数化查询比字符串拼接重要得多
- 事务在 Node.js 代码里该怎么组织

如果上一章是在建立数据库思维，这一章就是把数据库思维真正变成服务端代码能力。

## 本篇目标

读完这篇，你应该能做到这些事：知道 PostgreSQL 驱动在 Node.js 服务里扮演什么角色，理解连接和连接池的区别，会写基础查询和写入代码，知道为什么参数化查询对安全和稳定性非常重要，也能用事务把一组数据库操作组织成一个原子流程。

## 本篇核心知识

本篇重点围绕这些内容展开：**数据库驱动、连接、连接池、`pg`、查询结果、参数化查询、事务、错误处理、环境变量、数据库访问分层。**

## Node.js 服务和 PostgreSQL 之间，到底靠什么沟通

中间需要一个数据库驱动。

你可以先把驱动理解成：**Node.js 和 PostgreSQL 之间的翻译层与通信层。**

它要做的事情包括：

- 建立连接
- 发送 SQL
- 接收结果
- 把结果转成 JavaScript 可用的数据结构
- 处理连接生命周期和异常情况

在 Node.js 里，非常常见的 PostgreSQL 驱动就是 `pg`。

## 为什么数据库连接不是“每次请求现连一下”这么简单

因为建立数据库连接本身是有成本的。

如果你的每个请求都：

```text
收到请求
   ↓
新建数据库连接
   ↓
查一条数据
   ↓
立刻断开
```

那在高并发下会非常低效，而且对数据库本身也是压力。

这就是连接池存在的意义。

## 连接池到底在解决什么问题

你可以先把连接池理解成：**预先维护一组可复用的数据库连接，谁需要查询时就借一个，用完再归还。**

示意图如下：

```text
HTTP 请求 A ─┐
HTTP 请求 B ─┼─> 连接池 ─> PostgreSQL
HTTP 请求 C ─┘
```

连接池的核心价值：

- 避免频繁创建和销毁连接
- 控制总连接数
- 提高整体查询效率和稳定性

所以对长期运行的服务来说，**连接池通常比“裸连接”更像默认选择。**

## 用 `pg` 的最小连接池示例

### JavaScript 版本

```js
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.PGHOST ?? '127.0.0.1',
  port: Number(process.env.PGPORT ?? 5432),
  user: process.env.PGUSER ?? 'postgres',
  password: process.env.PGPASSWORD ?? 'postgres',
  database: process.env.PGDATABASE ?? 'node_book_demo',
});

async function run() {
  const result = await pool.query('select now() as current_time');
  console.log(result.rows[0]);
}

run().catch(console.error);
```

### TypeScript 版本

```ts
import { Pool } from 'pg';

const pool = new Pool({
  host: process.env.PGHOST ?? '127.0.0.1',
  port: Number(process.env.PGPORT ?? 5432),
  user: process.env.PGUSER ?? 'postgres',
  password: process.env.PGPASSWORD ?? 'postgres',
  database: process.env.PGDATABASE ?? 'node_book_demo',
});

async function run(): Promise<void> {
  const result = await pool.query('select now() as current_time');
  console.log(result.rows[0]);
}

run().catch(console.error);
```

### 这个例子最重要的是看什么

不是记配置字段，而是理解三件事：

- 连接信息通常来自环境变量
- 服务端常见入口是 `Pool`
- 查询结果通常可以从 `result.rows` 里拿到

## 查询结果在 JavaScript 里通常长什么样

以 `pg` 为例，`pool.query(...)` 常见返回结构里最常用的是：

- `rows`：结果行数组
- `rowCount`：影响行数或结果数量

例如：

```js
const result = await pool.query('select id, email from users');
console.log(result.rows);
console.log(result.rowCount);
```

如果你查的是列表，常用 `rows`；如果你在做更新或删除，`rowCount` 往往也很重要。

## 为什么参数化查询是必须建立的习惯

这是 Node.js 连接数据库时最重要的习惯之一。

错误示范：

```js
const email = req.query.email;
const sql = `select * from users where email = '${email}'`;
```

这类字符串拼接写法，不仅脆弱，而且非常容易埋下 SQL 注入风险。

更稳的写法是参数化查询。

### JavaScript 版本

```js
const email = 'alice@test.com';
const result = await pool.query(
  'select id, email, nickname from users where email = $1',
  [email],
);
```

### TypeScript 版本

```ts
const email = 'alice@test.com';
const result = await pool.query(
  'select id, email, nickname from users where email = $1',
  [email],
);
```

这里最重要的不是 `$1` 这个写法本身，而是它代表一种核心原则：**数据和 SQL 结构要分开。**

## 为什么参数化查询不仅更安全，也更稳定

因为它能带来两层好处：

- 避免拼接字符串带来的注入风险
- 避免很多类型、转义、引号处理的混乱问题

你可以把它理解成：

```text
SQL 模板先固定
参数再单独传给驱动
驱动负责安全地绑定参数
```

这比你自己拼字符串可靠得多。

## 一个更像真实项目的最小数据库访问分层

真实项目里，最好不要在每个路由里直接到处写数据库连接配置和 SQL。更自然的方式是做最小分层。

### 项目结构

```text
db-demo/
  src/
    db/
      pool.js
      user-repository.js
    routes/
      user-routes.js
    server.js
```

### JavaScript 版本：`db/pool.js`

```js
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.PGHOST ?? '127.0.0.1',
  port: Number(process.env.PGPORT ?? 5432),
  user: process.env.PGUSER ?? 'postgres',
  password: process.env.PGPASSWORD ?? 'postgres',
  database: process.env.PGDATABASE ?? 'node_book_demo',
});

module.exports = {
  pool,
};
```

### JavaScript 版本：`db/user-repository.js`

```js
const { pool } = require('./pool');

async function findUserByEmail(email) {
  const result = await pool.query(
    'select id, email, nickname from users where email = $1 limit 1',
    [email],
  );

  return result.rows[0] ?? null;
}

async function createUser(email, nickname) {
  const result = await pool.query(
    `insert into users (email, nickname)
     values ($1, $2)
     returning id, email, nickname, created_at`,
    [email, nickname],
  );

  return result.rows[0];
}

module.exports = {
  findUserByEmail,
  createUser,
};
```

### TypeScript 版本：`db/pool.ts`

```ts
import { Pool } from 'pg';

export const pool = new Pool({
  host: process.env.PGHOST ?? '127.0.0.1',
  port: Number(process.env.PGPORT ?? 5432),
  user: process.env.PGUSER ?? 'postgres',
  password: process.env.PGPASSWORD ?? 'postgres',
  database: process.env.PGDATABASE ?? 'node_book_demo',
});
```

### TypeScript 版本：`db/user-repository.ts`

```ts
import { pool } from './pool';

export interface UserRow {
  id: number;
  email: string;
  nickname: string;
  created_at?: string;
}

export async function findUserByEmail(email: string): Promise<UserRow | null> {
  const result = await pool.query<UserRow>(
    'select id, email, nickname from users where email = $1 limit 1',
    [email],
  );

  return result.rows[0] ?? null;
}

export async function createUser(
  email: string,
  nickname: string,
): Promise<UserRow> {
  const result = await pool.query<UserRow>(
    `insert into users (email, nickname)
     values ($1, $2)
     returning id, email, nickname, created_at`,
    [email, nickname],
  );

  return result.rows[0];
}
```

### 为什么这样拆更合理

因为它在做一件非常重要的事：**把“数据库访问细节”和“HTTP 路由细节”分开。**

路由层更关心：

- 请求参数是否合法
- 返回什么响应格式

数据访问层更关心：

- SQL 怎么写
- 查询结果怎么映射
- 数据库错误怎么处理

这不是“为了高级感而分层”，而是为了降低混乱。

## 插入、更新、删除时为什么常常要 `returning`

PostgreSQL 很好的一点是支持 `returning`。

例如：

```sql
insert into users (email, nickname)
values ($1, $2)
returning id, email, nickname, created_at;
```

这会让你在一次写入后直接拿到新数据，而不用再额外查一遍。

同样适用于：

- 更新后返回最新结果
- 删除前或删除时返回被删除的记录

这在 API 开发里特别实用。

## 事务在 Node.js 代码里该怎么组织

如果只是单条 `pool.query(...)`，连接池帮你做很多事没问题；但**事务必须在同一个数据库连接上执行**。

所以事务里通常要：

- 从连接池拿一个 client
- `begin`
- 执行多条 SQL
- 成功则 `commit`
- 出错则 `rollback`
- 最后释放连接

### JavaScript 版本：事务示例

```js
async function transferBalance(fromId, toId, amount) {
  const client = await pool.connect();

  try {
    await client.query('begin');

    await client.query(
      'update accounts set balance = balance - $1 where id = $2',
      [amount, fromId],
    );

    await client.query(
      'update accounts set balance = balance + $1 where id = $2',
      [amount, toId],
    );

    await client.query('commit');
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    client.release();
  }
}
```

### TypeScript 版本：事务示例

```ts
async function transferBalance(
  fromId: number,
  toId: number,
  amount: number,
): Promise<void> {
  const client = await pool.connect();

  try {
    await client.query('begin');

    await client.query(
      'update accounts set balance = balance - $1 where id = $2',
      [amount, fromId],
    );

    await client.query(
      'update accounts set balance = balance + $1 where id = $2',
      [amount, toId],
    );

    await client.query('commit');
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    client.release();
  }
}
```

### 这一段最重要的认知是什么

不是背 `begin/commit/rollback`，而是理解：**事务的关键不只是多条 SQL，而是同一组操作必须绑在同一个连接上下文里。**

## 查询层为什么要特别注意错误边界

数据库访问失败的原因可能很多，例如：

- 连接失败
- 约束冲突
- SQL 语法错
- 类型不匹配
- 事务中途报错

所以在服务端代码里，你通常要区分：

- 是不是客户端输入导致的业务错误，例如重复邮箱
- 还是系统级数据库错误，例如连接异常

这会直接影响你最终返回 400、409 还是 500。

## 一个常见但很值得早点建立的习惯：配置不要写死在代码里

数据库连接配置几乎都应该来自环境变量，而不是直接写死。

例如：

- `PGHOST`
- `PGPORT`
- `PGUSER`
- `PGPASSWORD`
- `PGDATABASE`

原因很简单：

- 本地环境和线上环境不同
- 凭据不适合硬编码进仓库
- 部署系统通常本来就会注入环境变量

## 前端开发者特别提醒

**不要在每个请求里临时 new 一个数据库连接。**  
长期运行服务通常更适合用连接池。

**不要再用字符串拼 SQL。**  
参数化查询应该尽早变成默认习惯。

**不要把 SQL 和 HTTP 路由逻辑全堆在同一个函数里。**  
最小分层会让项目明显更稳。

**不要以为事务就是“多执行几条 SQL”。**  
事务的关键是原子性和同连接上下文。

## Bun 兼容性提醒

后续如果你把服务迁移到 Bun，一些 PostgreSQL 驱动和 ORM 也可能有兼容性差异。但这篇真正要你学会的，是连接池、参数化查询、事务和分层组织这些稳定能力。只要这些认知稳了，运行时变化带来的主要就是接口适配，而不是思维重建。

## 常见坑

### 每条 SQL 都拼接字符串

不只是安全问题，也会导致很多引号和类型细节混乱。

### 使用连接池却忘了事务要拿独立 client

结果事务里的几条 SQL 可能并不在同一个连接上下文中。

### 把数据库访问异常全部吞掉

最后只剩一个模糊“查不到”，排查非常困难。

### 路由层直接塞满 SQL

短期快，长期维护性会明显下降。

## 小结

这一篇最重要的收获，是你已经把 PostgreSQL 从“数据库概念”真正接到了 Node.js 服务代码里。

你现在应该已经建立这样的认知：数据库驱动负责沟通，连接池负责复用连接，参数化查询负责把 SQL 结构和输入数据分开，事务负责保证多步写操作的一致性，而最小分层则能让 HTTP 逻辑和数据访问逻辑不至于越写越乱。

下一篇我们会继续往前走，讨论一个很多项目都会遇到的抽象层问题：**既然可以直接写 SQL，为什么还会有查询构建器和 ORM？它们到底在帮什么忙，又遮住了什么。**

## 练习题与思考题

- 用 `pg` 写一个最小脚本，查询 `users` 表里的所有用户
- 写一个 `findUserByEmail(email)` 函数，并使用参数化查询
- 把“创建用户”和“写一条审计日志”组织成一个事务
- 思考一个问题：为什么连接池和事务并不冲突，反而是长期服务里必须一起理解的两层能力
