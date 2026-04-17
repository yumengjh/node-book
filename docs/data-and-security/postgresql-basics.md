# PostgreSQL 快速上手：表、字段、约束、索引、增删改查、分页、聚合、事务

前面的服务开发章节里，我们已经能把请求接进来、解析参数、返回 JSON 了。但如果服务没有稳定的数据存储能力，它很快就会停留在“内存里的 demo”。

所以这一篇开始，我们正式进入数据库主线，而且会优先选择一个非常值得前端开发者系统掌握的关系型数据库：**PostgreSQL**。

这不是因为它是唯一选择，而是因为它在真实项目里足够常见、能力强、生态成熟，而且特别适合作为“理解关系型数据库和服务端数据建模”的主线。

## 本篇目标

读完这篇，你应该能做到这些事：知道关系型数据库最核心的几个概念，理解表、字段、约束、索引、关系分别在解决什么问题，会写基本的增删改查、分页、聚合和连接查询，也能对事务为什么重要建立一个稳定认知。

## 本篇核心知识

本篇重点围绕这些内容展开：**数据库、表、行、列、主键、唯一约束、非空约束、默认值、外键、索引、CRUD、JOIN、分页、聚合、事务。**

## 为什么前端开发者值得认真学一门关系型数据库

因为真实业务数据并不是“接口里返回一个 JSON 对象”这么简单。

你很快就会碰到这些问题：

- 用户、文章、评论之间怎么关联
- 一条数据怎么保证唯一
- 为什么有些字段不能为空
- 如何按时间排序和分页
- 为什么同一批写操作必须要么都成功、要么都失败
- 为什么某个列表查询突然越来越慢

这些问题如果只站在前端视角，会觉得像“后端实现细节”；但一旦你开始做 Node.js 服务，就会发现这是服务质量和系统可维护性的核心。

## 为什么这一章选 PostgreSQL

你可以先把 PostgreSQL 理解成：**一个能力很全面、非常适合长期项目的关系型数据库。**

它常见的优势包括：

- SQL 能力强
- 事务可靠
- 约束和索引体系成熟
- 生态完善
- 对中小型到大型项目都比较友好

对初学者来说，更重要的是：**它能很好地帮助你建立关系型数据库思维。**

## 先把数据库里最核心的几个概念讲清楚

### 表 Table

表可以先理解成：**一类数据的结构化集合。**

例如：

- `users` 表存用户
- `posts` 表存文章
- `comments` 表存评论

### 行 Row

一行就是一条具体记录。

### 列 Column

列定义这类数据里有哪些字段，例如：

- 用户的 `id`
- 用户的 `email`
- 用户的 `created_at`

### 一个最小直觉图

```text
users 表

| id | email             | nickname | created_at          |
|----|-------------------|----------|---------------------|
| 1  | alice@test.com    | Alice    | 2026-04-16 10:00:00 |
| 2  | bob@test.com      | Bob      | 2026-04-16 10:03:00 |
```

这张图最重要的意义，不是让你记住表格长相，而是建立一个稳定认知：**关系型数据库是在用结构化方式管理数据。**

## 字段类型为什么不能随便写

因为字段类型本质上是在表达：**这个字段应该承载什么样的数据。**

PostgreSQL 里你会常见这些类型：

| 类型 | 常见用途 |
| --- | --- |
| `integer` / `bigint` | 数字 id、计数 |
| `text` | 文本内容 |
| `varchar(n)` | 有长度限制的文本 |
| `boolean` | true / false |
| `timestamp` | 时间 |
| `date` | 日期 |
| `numeric` | 精确小数，例如金额 |
| `jsonb` | 半结构化 JSON 数据 |

初学阶段你不用追求记住所有类型，先知道：**字段类型不是装饰，它会影响校验、比较、排序、索引和查询行为。**

## 约束为什么非常重要

约束可以先理解成：**数据库层面对数据合法性的硬规则。**

这和“前端表单做了校验”不是一回事。

前端校验是用户体验层；数据库约束是最终数据质量保障层。

### 最常见的几个约束

| 约束 | 作用 |
| --- | --- |
| `PRIMARY KEY` | 主键，唯一标识一行数据 |
| `NOT NULL` | 不能为空 |
| `UNIQUE` | 值必须唯一 |
| `DEFAULT` | 默认值 |
| `FOREIGN KEY` | 建立表与表之间的引用关系 |
| `CHECK` | 自定义规则检查 |

### 一个最小建表示例

```sql
create table users (
  id bigint generated always as identity primary key,
  email text not null unique,
  nickname text not null,
  is_active boolean not null default true,
  created_at timestamp not null default now()
);
```

这张表已经表达了很多信息：

- `id` 是主键
- `email` 不能为空且不能重复
- `nickname` 不能为空
- `is_active` 默认是 `true`
- `created_at` 默认写入当前时间

这说明数据库表设计本身就在承载业务规则。

## 表与表之间为什么会有关系

真实项目里，数据很少是孤立的。

例如：

- 一篇文章属于一个作者
- 一条评论属于一篇文章
- 一个订单属于一个用户

这就是关系型数据库里的“关系”来源。

### 例子：用户、文章、评论

```sql
create table posts (
  id bigint generated always as identity primary key,
  author_id bigint not null references users(id),
  title text not null,
  content text not null,
  created_at timestamp not null default now()
);

create table comments (
  id bigint generated always as identity primary key,
  post_id bigint not null references posts(id),
  author_id bigint not null references users(id),
  content text not null,
  created_at timestamp not null default now()
);
```

关系示意图：

```text
users
  └─ posts
       └─ comments

comments 也同时指向 users（评论作者）
```

这就是为什么关系型数据库很适合业务系统：它擅长表达数据之间的结构关系。

## 增删改查为什么是数据库最基础但不能只停留在表面的能力

### 插入 INSERT

```sql
insert into users (email, nickname)
values ('alice@test.com', 'Alice');
```

### 查询 SELECT

```sql
select id, email, nickname, created_at
from users;
```

### 更新 UPDATE

```sql
update users
set nickname = 'Alice Cooper'
where id = 1;
```

### 删除 DELETE

```sql
delete from users
where id = 1;
```

这些语句你当然要会写，但更重要的是理解：**数据库操作不是只看语法，而要看条件、范围和副作用。**

尤其是 `update` 和 `delete`，如果没有 `where`，影响面会非常大。

## 查询为什么通常才是真正的重点

实际项目里，数据库最常见的复杂度往往不在“插入一条数据”，而在“我怎么把我真正需要的那组数据查出来”。

### 条件查询

```sql
select id, email, nickname
from users
where is_active = true;
```

### 排序

```sql
select id, title, created_at
from posts
order by created_at desc;
```

### 分页

```sql
select id, title, created_at
from posts
order by created_at desc
limit 10 offset 0;
```

前端开发者对分页通常很熟，但这里要特别意识到：**分页不是前端自己切数组，而是数据库查询层面就要明确只拿一部分数据。**

## JOIN 为什么是关系型数据库的关键能力

因为你经常需要把多张有关联的表一起查出来。

例如：查文章时，希望同时拿到作者昵称。

```sql
select
  posts.id,
  posts.title,
  users.nickname as author_name
from posts
join users on posts.author_id = users.id
order by posts.created_at desc;
```

这就是关系型数据库最核心的价值之一：**它不仅存数据，还能按关系把数据重新组织出来。**

### 一个更直观的理解

```text
posts 里只有 author_id
users 里有 nickname
        ↓
通过 join 把“文章”和“作者信息”连起来
```

这和前端里“拿两份数据后自己再拼”是不同层次的事。数据库天生就在做这种关联能力。

## 聚合为什么在列表统计、后台面板里特别常见

聚合可以先理解成：**对一组数据做统计计算。**

最常见的聚合函数包括：

- `count`
- `sum`
- `avg`
- `max`
- `min`

### 例子：统计文章总数

```sql
select count(*) as total_posts
from posts;
```

### 例子：统计每个作者的文章数

```sql
select
  author_id,
  count(*) as post_count
from posts
group by author_id;
```

### 例子：把作者昵称也一起查出来

```sql
select
  users.nickname,
  count(posts.id) as post_count
from users
left join posts on posts.author_id = users.id
group by users.id, users.nickname
order by post_count desc;
```

这类查询在后台统计面板、榜单、仪表盘里非常常见。

## 索引为什么不是“数据库后期再优化”的冷知识

索引可以先理解成：**帮助数据库更快定位数据的一种结构。**

没有索引时，数据库很多时候更像在整张表里一条条找。

有索引时，更像给某些常查字段建立了更高效的查找入口。

### 最常见的理解方式

```text
没索引：像翻一本没有目录的大书
有索引：像先查目录再去对应页码
```

### 一个最小索引示例

```sql
create index idx_posts_author_id on posts(author_id);
create index idx_posts_created_at on posts(created_at);
```

### 什么时候值得考虑索引

- 某个字段经常出现在 `where` 条件里
- 某个字段经常用来排序
- 某些 join 条件很常见

但也不要走到另一个极端：**不是所有字段都值得加索引。** 索引会提高查询效率，但也会增加写入和维护成本。

## 事务为什么在真实业务里特别重要

事务要解决的是：**一组操作必须作为一个整体成功或失败。**

最经典的例子就是转账。

```text
A 扣钱
B 加钱
```

如果 A 扣成功了，B 加失败了，系统就出问题了。

所以这两个动作不能彼此独立，而要放在一个事务里。

### 一个最小事务示例

```sql
begin;

update accounts
set balance = balance - 100
where id = 1;

update accounts
set balance = balance + 100
where id = 2;

commit;
```

如果中间出错，就应该：

```sql
rollback;
```

### 事务最重要的直觉

你不用一开始就背大量隔离级别细节，但至少要先建立一个非常稳的认知：

**真实业务里，很多写操作不是单句 SQL，而是一组必须一起成功的步骤。**

## 一个更像真实项目的小型建模例子

假设你要做一个内容平台，最基础的数据模型可能像这样：

```text
users
  ├─ id
  ├─ email
  └─ nickname

posts
  ├─ id
  ├─ author_id -> users.id
  ├─ title
  └─ content

comments
  ├─ id
  ├─ post_id -> posts.id
  ├─ author_id -> users.id
  └─ content
```

这里你已经能很自然地推导出很多常见查询：

- 查某个用户写过的文章
- 查某篇文章下的评论
- 查每篇文章的评论数
- 查最近发布的文章列表并带作者昵称

这说明：**表结构设计本身就在决定后续查询是否顺手。**

## 前端开发者特别提醒

**不要把数据库表当成“后端内部 JSON 存储区”。**  
关系型数据库最重要的是结构和关系，不是“能存东西”这么简单。

**不要把前端校验当成最终数据约束。**  
数据库约束仍然必须存在。

**不要把 SQL 只理解成“会写几句 select”。**  
真正的重点往往在关系、条件、分页、聚合和事务。

**不要觉得索引和事务太后端。**  
它们直接影响接口性能和业务正确性。

## Bun 兼容性提醒

这一篇讲的是 PostgreSQL 和 SQL 本身，不依赖某个运行时特性。后面真正进入 Node.js 连接数据库时，再会涉及具体驱动和运行时兼容问题。所以这里更重要的是先把数据库思维打稳。

## 常见坑

### 表结构没有主键或唯一约束

后面很容易出现重复数据、定位困难和更新歧义。

### 所有字段都用 `text`

短期省事，长期会让校验、查询和索引都变得混乱。

### `update` / `delete` 忘记写 `where`

这是非常典型、而且代价可能很大的错误。

### 需要原子性的多步写操作却不用事务

这会直接埋下业务一致性问题。

## 小结

这一篇最重要的收获，是你已经开始真正用关系型数据库的视角看业务数据了。

你现在应该已经建立这样的认知：表、字段、类型、约束是在定义数据结构；外键和 JOIN 在表达数据关系；增删改查只是起点，分页、聚合和事务才是业务系统里更常见的核心能力；索引则会直接影响查询效率。

下一篇我们会把这些数据库认知真正接到 Node.js 里：**服务端到底怎么连接 PostgreSQL，怎么组织查询，为什么参数化查询和连接池如此重要。**

## 练习题与思考题

- 设计一组 `users`、`posts`、`comments` 表，并思考哪些字段应该加 `NOT NULL`、`UNIQUE`、外键
- 写出“查询最近 10 篇文章，并带作者昵称”的 SQL
- 写出“统计每个用户发表了多少篇文章”的 SQL
- 思考一个问题：为什么“数据库约束 + 服务端校验 + 前端校验”是三层不同职责，而不是有一层就够了
