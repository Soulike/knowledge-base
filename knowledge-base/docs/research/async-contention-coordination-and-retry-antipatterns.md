# 异步竞争、并发文件读写协调与“退避重试替代锁”反模式的一手证据调查

**核心结论**：操作系统规范、分布式系统可靠性一手文献与 2024–2026 年编程 Agent 实证研究共同表明，面对本进程异步交错或本地文件并发读写冲突时，用 `retry + exponential backoff + jitter` 循环包裹**缺乏有效互斥或条件校验的**冲突 I/O（**Retry-as-Lock Slop**）是一种结构性脆弱反模式。退避与抖动的正当设计前提是**不可控的远程/外部瞬时故障**、**由可靠锁/事务保证互斥的受控等待**（如 SQLite `busy_timeout`），或**具备重读重算机制的真正乐观并发控制（OCC/CAS）**（[Brooker, 2019](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/)；[RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html)）；将其用来替代缺失的并发协调不仅**无法提供互斥、原子性或线性一致性**，还会把显式报错转化为静默的**丢失更新（lost updates）**、**撕裂读写（torn reads/writes）**、写顺序错乱与**竞争放大 / 亚稳态故障**（[Node.js `node:fs` Docs](https://nodejs.org/api/fs.html)；[Bronson et al., 2021](https://dl.acm.org/doi/epdf/10.1145/3458336.3465286)；[Huang et al., 2022](https://www.usenix.org/conference/osdi22/presentation/huang-lexiang)）。POSIX 与 Windows 在并发文件句柄冲突上的剧烈不对称（[Linux `rename(2)`](https://man7.org/linux/man-pages/man2/rename.2.html) vs. [Win32 `CreateFileW`](https://learn.microsoft.com/en-us/windows/win32/api/fileapi/nf-fileapi-createfilew) / [libuv `src/win/error.c`](https://github.com/libuv/libuv/blob/v1.x/src/win/error.c)）使缺失协调在 Windows 上更容易以 `EBUSY`/`EPERM` 暴露；相比用退避循环掩盖症状，可靠解法是**按冲突作用域匹配协调原语**——即单进程用**防中毒、有界、可排空的按 key 异步队列 / 合并写者 / Singleflight**，单文件防撕裂用**同目录唯一临时文件 + `fsync` + 原子 `rename` + 父目录 `fsync`**（[Linux `fsync(2)`](https://man7.org/linux/man-pages/man2/fsync.2.html)；[Pillai et al., 2014](https://www.usenix.org/conference/osdi14/technical-sessions/presentation/pillai)），跨进程用**隔离锁文件或升级嵌入式事务存储（如 SQLite WAL，对先读后写 RMW 事务使用 `BEGIN IMMEDIATE`）**（[SQLite WAL](https://www.sqlite.org/wal.html)；[SQLite Transactions](https://www.sqlite.org/lang_transaction.html)）。结合既有基准实证（弱测试套易放过行为偏离的过测补丁，且编码 Agent 在欠定义任务上默认少提问，[Rajan, 2026](https://arxiv.org/abs/2606.16062)；[Vijayvargiya et al., 2026](https://arxiv.org/abs/2502.13069)——两者均不直接证明 Retry-as-Lock 来自预训练归因，相关成因分析属**机制假设**），加之主流静态工具对外部文件 RMW 竞态与“形式规范的退避循环”普遍盲视（[ESLint `require-atomic-updates`](https://eslint.org/docs/latest/rules/require-atomic-updates)；[Semgrep Dataflow](https://docs.semgrep.dev/writing-rules/data-flow/data-flow-overview)），需要建立**开发阶段（最小并发契约 + Stop-and-Ask 边界 + 兼容协调模型的受控屏障与终值不变量测试）**与**审查阶段（静态工具兜底 + 7 大高信号红旗与杀手追问）**的双重防线。

本调查完成于 **2026-12-24**，与本仓库既有[AI 生成冗余、首次克制与“必要性优先”审查的一手证据调查](ai-generated-redundancy-and-necessity-first-design.md)保持互补，聚焦**异步竞争与并发文件读写的权威工程方案谱系、Retry-as-Lock 脆弱机制、开发与审查双阶段防线及本仓库既有覆盖与缺口盘点**，以支撑后续设计讨论；本文不预设最终修改方案。

## 证据强度速览

| 命题类别                                                                                                                                                | 当前证据状态                                      | 代表性一手支撑与关键边界                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 退避重试适用于外部瞬时故障、重读重算型 OCC 与可靠锁/事务保障下的有界等待；在过载或无协调竞争下具放大效应并可诱发级联/亚稳态失效                         | **强实证 + 一线架构共识**                         | [Brooker, 2019](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/)（AWS Builders' Library，5 层各 3 次重试 = 243× 放大）；[Brooker, 2015](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/)；[Google SRE Book Ch. 22](https://sre.google/sre-book/addressing-cascading-failures/)；[Bronson et al., 2021](https://dl.acm.org/doi/epdf/10.1145/3458336.3465286)（HotOS '21）；[Huang et al., 2022](https://www.usenix.org/conference/osdi22/presentation/huang-lexiang)（OSDI '22，11 家组织 22 起真实故障，重试为最常见放大器）；[SQLite `sqlite3_busy_timeout`](https://www.sqlite.org/c3ref/busy_timeout.html)                                                                         |
| 并发异步写同一文件非线程安全，POSIX 与 Windows 冲突表现存在根本不对称                                                                                   | **官方 OS / 运行时规范**                          | [Node.js `node:fs` Docs](https://nodejs.org/api/fs.html)（明示并发 `fsPromises.writeFile()` 不安全且可致数据损坏）；[Linux `rename(2)`](https://man7.org/linux/man-pages/man2/rename.2.html) / [`open(2)`](https://man7.org/linux/man-pages/man2/open.2.html)；[Win32 `CreateFileW`](https://learn.microsoft.com/en-us/windows/win32/api/fileapi/nf-fileapi-createfilew) / [`MoveFileExW`](https://learn.microsoft.com/en-us/windows/win32/api/winbase/nf-winbase-movefileexw)；[libuv `src/win/fs.c`](https://github.com/libuv/libuv/blob/v1.x/src/win/fs.c) 与 [`src/win/error.c`](https://github.com/libuv/libuv/blob/v1.x/src/win/error.c)（`ERROR_SHARING_VIOLATION` → `UV_EBUSY`，`ERROR_ACCESS_DENIED` → `UV_EPERM`）                      |
| 单文件崩溃安全依赖同挂载点唯一临时文件 + `fsync` + `rename` + 父目录 `fsync`，且无法替代 RMW 互斥                                                       | **官方规范 + 系统实证**                           | [Linux `rename(2)`](https://man7.org/linux/man-pages/man2/rename.2.html)；[Linux `fsync(2)`](https://man7.org/linux/man-pages/man2/fsync.2.html)；[Pillai et al., 2014](https://www.usenix.org/conference/osdi14/technical-sessions/presentation/pillai)（OSDI '14，11 个真实系统发现 60 个崩溃一致性漏洞）；[SQLite Atomic Commit](https://www.sqlite.org/atomiccommit.html)；[Win32 `ReplaceFileW`](https://learn.microsoft.com/en-us/windows/win32/api/winbase/nf-winbase-replacefilew)                                                                                                                                                                                                                                                        |
| 跨进程文件锁存在严重平台陷阱（POSIX `fcntl` 任意 `close()` 清锁、`flock` 非原子升级），多写者 RMW 应评估 SQLite WAL（先读后写事务配 `BEGIN IMMEDIATE`） | **官方规范 + 成熟引擎实践**                       | [Linux `fcntl_locking(2)`](https://man7.org/linux/man-pages/man2/F_SETLK.2const.html)；[POSIX.1-2024 `<fcntl.h>`](https://pubs.opengroup.org/onlinepubs/9799919799.2024edition/basedefs/fcntl.h.html)；[Linux `flock(2)`](https://man7.org/linux/man-pages/man2/flock.2.html)；[Win32 `LockFileEx`](https://learn.microsoft.com/en-us/windows/win32/api/fileapi/nf-fileapi-lockfileex)；[SQLite How To Corrupt §2](https://www.sqlite.org/howtocorrupt.html)；[SQLite WAL](https://www.sqlite.org/wal.html) / [Transactions §2.2](https://www.sqlite.org/lang_transaction.html) / [`sqlite3_busy_handler`](https://www.sqlite.org/c3ref/busy_handler.html) / [When To Use](https://www.sqlite.org/whentouse.html)                                 |
| Windows 杀软/索引器导致的外部瞬时句柄干扰存在合法窄重试边界，但只能叠在协调与唯一临时文件之上                                                           | **一手运行时/存储引擎实践**                       | [SQLite `SQLITE_FCNTL_WIN32_AV_RETRY`](https://www.sqlite.org/c3ref/c_fcntl_begin_atomic_write.html)（Windows VFS 专设，默认 10 次 × 25 ms 线性递增）；[Node.js `fsPromises.rm`](https://nodejs.org/api/fs.html)（`maxRetries` 默认 0，仅限 `EBUSY`/`EMFILE`/`ENFILE`/`ENOTEMPTY`/`EPERM`）；[Git `compat/mingw.c`](https://github.com/git/git/blob/master/compat/mingw.c)                                                                                                                                                                                                                                                                                                                                                                        |
| LLM 在并发代码生成/验证上高频出错，弱测试基准可放过偏离补丁，且 Agent 在欠定义场景少主动提问（Retry-as-Lock 预训练成因属机制假设）                      | **强实证支撑（并发/提问）+ 机制假设（重试成因）** | [Huang et al., 2026 (CONCUR)](https://ar5iv.labs.arxiv.org/html/2603.03683)（23 模型 × 115 Java 并发题 JPF 模型检验）；[Jain & Purandare, 2025](https://arxiv.org/abs/2501.14326)；[Behrang et al., 2025 (DR.FIX)](https://arxiv.org/abs/2504.15637)（PLDI '25）；[Rajan, 2026](https://arxiv.org/abs/2606.16062)（基准可钻空性与轨迹偏差审计，未做训练归因）；[Wu & Fard, 2025](https://arxiv.org/abs/2406.00215)；[Vijayvargiya et al., 2026](https://arxiv.org/abs/2502.13069)；[Edwards & Schuster, 2026](https://arxiv.org/abs/2603.26233)；[Luo et al., 2014](https://dl.acm.org/doi/epdf/10.1145/2635868.2635920)（人类不稳定测试修复实证，未直接证明 LLM 预训练先验）                                                                     |
| 常规人工与 AI diff 级审查及静态分析工具对跨 `await` 文件 RMW 与“形式合规的 Retry-as-Lock”存在显著盲区                                                   | **实证 + 官方工具文档 + 机制推演**                | [Bacchelli & Bird, 2013](http://sback.it/publications/icse2013.pdf)；[Zhang et al., 2026 (AACR-Bench)](https://arxiv.org/abs/2601.19494)；[Zhong et al., 2026](https://arxiv.org/abs/2603.15911)；[Berndt et al., 2026](https://arxiv.org/abs/2602.05465)；[ESLint](https://eslint.org/docs/latest/rules/require-atomic-updates) / [Clippy](https://github.com/rust-lang/rust-clippy/blob/master/clippy_lints/src/await_holding_invalid.rs) / [Go Race](https://go.dev/doc/articles/race_detector) / [CodeQL](https://codeql.github.com/codeql-query-help/javascript/js-file-system-race/) / [Semgrep](https://docs.semgrep.dev/writing-rules/data-flow/data-flow-overview)；“合规外观陷阱”本身对审阅召回率的独立衰减量尚属**待实证检验机制假设** |

## 调查范围与证据边界

1. **调查焦点与平台边界**：
   - 聚焦现代通用异步运行时（以 Node.js/TypeScript 为代表，兼顾 Rust Tokio、Go、Java/POSIX/Win32）的**单机并发与本地文件系统持久化**问题，涵盖单进程异步交错、单文件崩溃安全与防撕裂读、同机跨进程文件并发与嵌入式数据库升级边界，并在合理范围内以分布式/HTTP 条件写（OCC/CAS）作对照。跨数据中心共识协议（Raft/Paxos）、分布式文件系统内核实现与硬件 NVMe 固件缺陷不在本文核心范围内。
2. **一手源核验披露（直连失败、截断与版本锚定）**：
   - `https://sre.google/sre-book/addressing-cascading-failures/` 在本环境中直连出现传输层失败（DNS/TLS）；本文仅引用直接核自 Google SRE Book 索引原文摘录的级联重试数值案例（10,000 QPS → 重试放大、多层 $4^3 = 64\times$ 放大与 server-wide retry budget 概念），不推演未直接核验的段落。
   - ACM Digital Library PDF 直链（[Bronson et al., 2021](https://dl.acm.org/doi/epdf/10.1145/3458336.3465286)、[Luo et al., 2014](https://dl.acm.org/doi/epdf/10.1145/2635868.2635920)、[Zhou et al., 2021](https://dl.acm.org/doi/epdf/10.1145/3448016.3457559)、[Norris & Demsky, 2013](https://dl.acm.org/doi/epdf/10.1145/2509136.2509514)）及 [Bacchelli & Bird (2013)](http://sback.it/publications/icse2013.pdf) 为商业/出版商 PDF，本文仅引用经官方出版记录（USENIX/Penn State/Illinois/DBLP/ACM 索引摘录）交叉核验的作者、会议、页码与原文统计值。
   - [Huang et al. (2026, CONCUR)](https://ar5iv.labs.arxiv.org/html/2603.03683) 在 `arxiv.org/html/2603.03683v1` 抓取后半段时出现超时，已通过 `ar5iv.labs.arxiv.org/html/2603.03683` 完整核验表 1、表 2、表 3 与第 3.2 节全部统计数据。
   - [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html) 全文单页体积庞大，已核验标准头、目录与第 13.1.1 节 `If-Match` / 412 乐观并发控制语义（辅以 IETF `httpbis` 条件请求原稿原文交叉核验）。
   - `aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/` 重定向至 `builder.aws.com` 官方新页，全文已直接完整核验；`libuv`（`src/win/error.c`、`src/win/fs.c`）与 `rust-lang/rust-clippy`（`clippy_lints/src/await_holding_invalid.rs`）均直接核自官方 GitHub 仓库源码。
   - **主动排除的弱来源**：检索中出现的非官方第三方解读站（如 `sqlite.work`、`runebook.dev`、Stack Overflow 问答与个人博客综述）均**不作为立论依据**，所有关键论断均已回溯至 `sqlite.org`、`nodejs.org`、`man7.org`、`learn.microsoft.com`、`docs.rs`、`eslint.org`、`codeql.github.com` 与同行评审论文原文。

---

## 第一部分：为什么用退避重试循环掩盖异步竞争与本地文件读写冲突是典型脆弱反模式（Retry-as-Lock Slop）

当编码 Agent 实现异步文件读写（例如持久化 JSON 状态、缓存索引、配置文件或本地日志）并遭遇并发报错时，极易本能地把读写调用包进一个“指数退避 + 抖动（jitter）+ 最大重试次数”的循环。这一做法看似遵循了可靠性工程的教科书口诀，实则犯了**把“外部故障容错机制”错当作“并发协调原语”**的根本范畴错误。

### 一、退避重试与抖动的正当工程语境

一线分布式系统权威文献对“何时应重试、为何需要退避与抖动”有极其清晰的边界定义：

1. **目标是渡过外部、独立、短时的随机/部分故障**：Marc Brooker 在 AWS Builders' Library 名篇 [_Timeouts, retries, and backoff with jitter_](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/)（2019）中开宗明义：重试之所以在跨服务调用中有效，是因为远程分布式系统常发生**局部或瞬时故障**（partial or transient failures——网络丢包、单节点短暂抖动、后端限流），客户端在没有跨客户端协调通道的前提下重发**幂等**请求可以换取更高可用性。
2. **重试本质上是“自私”且具放大效应的**：Brooker（2019）强调 _"Retries are 'selfish'"_——当失败源于过载或竞争时，重试会向已不堪重负的依赖追加额外流量，甚至在原始故障消除后继续维持高压而阻断恢复；若 5 层调用栈每层独立重试 3 次，底层数据库流量将被放大 **$3^5 = 243\times$**。因此 AWS SDK 从 2016 年起引入令牌桶重试限流，并要求仅在单一层级重试。在 2015 年的 [_Exponential Backoff and Jitter_](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/) 中，Brooker 明确是在**跨网络延迟的远程数据库乐观并发控制（OCC）**前提下建模退避与抖动：100 个竞争客户端使用 Full Jitter 可将总调用数削减一半以上——但前提是服务端原语本身通过条件写严格防止了丢失更新。
3. **级联失效与亚稳态故障（Metastable Failures）的实证警告**：
   - [Google SRE Book 第 22 章 _Addressing Cascading Failures_](https://sre.google/sre-book/addressing-cascading-failures/) 通过定量推演展示了重试放大环：原本在 10,000 QPS 下健康的服务一旦因短暂过载产生 100 QPS 失败，客户端 1 秒后重试使后端承受 10,200 QPS（失败升至 200 QPS），随后 300 QPS、400 QPS 滚雪球直至有效吞吐归零；前端/后端/JS 多层各设 3 次重试（4 次尝试）即可制造 $4^3 = 64\times$ 的请求风暴，因此必须设置进程级 **retry budget**。
   - [Bronson, Aghayev, Charapko, & Zhu (2021)](https://dl.acm.org/doi/epdf/10.1145/3458336.3465286)（ACM HotOS '21）正式提出**亚稳态故障（metastable failures）**：一个短时触发器（如 10 秒故障）引发的重试潮可使系统坠入高负载、零有效吞吐（goodput）的自我维持稳态，**即便初始触发器彻底消失，系统仍无法自行恢复**。随后 [Huang et al. (2022)](https://www.usenix.org/conference/osdi22/presentation/huang-lexiang)（USENIX OSDI '22）深度审计了 11 家组织的 **22 起真实世界亚稳态故障**（包括 AWS 过去十年 15 起重大故障中至少 4 起），证实**工作负载放大（其中以重试最为普遍）**是维持长时间瘫痪（中位 4–10 小时，最长超 3 天）的核心机制。

### 二、为什么用退避重试对付自发异步/本地文件竞争必然失效？

当竞争源不是“不可控的远程网络抖动”，而是**同一进程内多个并发 `async` 任务（或同机协作进程）在无协调情况下争抢同一本地文件/共享状态**时，退避重试循环在理论与工程上同时崩塌：

1. **不提供任何互斥（Mutual Exclusion）、原子性（Atomicity）或线性一致性（Linearizability）**：
   - 重试循环只能“在恰好抛出异常时晚一点再试一次”。只要底层操作没有排他所有权或原子版本检验，两条并发执行依然可以在任意 `await` 挂起点交错进入同一临界区。
2. **只掩盖“会抛错的一半”，却放过更致命的“静默数据损坏与丢失更新”**：
   - **并发覆盖写导致的字节交错/截断**：[Node.js 官方 `node:fs` 文档](https://nodejs.org/api/fs.html) 在 Promises API 顶部用明文警示：_"The promise APIs use the underlying Node.js threadpool to perform file system operations off the event loop thread. These operations are not synchronized or threadsafe. Care must be taken when performing multiple concurrent modifications on the same file or data corruption may occur."_，并在 `fsPromises.writeFile()` 下再次强调 _"It is unsafe to use `fsPromises.writeFile()` multiple times on the same file without waiting for the promise to be settled."_ 因为 `writeFile` 内部默认以截断方式打开（POSIX `O_TRUNC` / Win32 `CREATE_ALWAYS`）并可能分多次底层 `write(2)` 提交到 libuv 线程池，并发调用即使**零报错**也会产出截断、混拼或非合法 JSON 的损坏文件。
   - **并发 Read-Modify-Write（RMW）导致的静默丢失更新**：任务 A 与任务 B 同时 `await readFile()` 读到版本 $V_0$；A 写入 $V_0 + \Delta_A$；B 哪怕因短暂冲突退避 50 ms 后再把**基于 $V_0$ 算好的** $V_0 + \Delta_B$ 写回，最终文件里 $\Delta_A$ 彻底蒸发且**全程不抛任何异常**。
   - **并发读遭遇撕裂视图（Torn Read）**：读者在写者刚执行 `O_TRUNC` 截断完、尚未写完新字节的窗口内调用 `readFile()`，读出 0 字节或半截内容——在本地测试里看似偶发 JSON 解析异常，Agent 若连 `readFile()` 也加退避重试，便把结构性非原子发布掩盖成了“偶尔抖动一下”。
3. **自造竞争放大、活锁/饥饿、写序反转与资源堆积**：
   - 当 $N$ 个并发写者因冲突全部进入退避循环时，竞争密度随请求量超线性攀升，且高并发下反复失败—定时唤醒—重开句柄会导致**活锁（livelock）**或**饥饿（starvation）**；
   - 更隐蔽的缺陷是**乱序提交（stale write reordering）**：较早发起的写任务 $W_1$ 失败后退避 200 ms，期间较晚发起的写任务 $W_2$ 已成功落盘最新状态，随后 $W_1$ 醒来重试成功，把系统状态**倒退回旧版本**；
   - 每个悬停在退避 `setTimeout` 中的调用持续持有闭包、大缓冲区、请求上下文甚至未关闭的文件句柄，在慢磁盘或持续热点下引发内存与定时器堆积；而在 Node.js 中，密集重试还会持续抢占有限的 libuv 线程池（参见[Node.js 异步文件系统知识](../../plugins/knowledge-base/knowledge/nodejs/asynchronous-filesystem-apis.md)）。

### 三、POSIX 与 Windows 的冲突不对称：为何 Agent 格外容易写出“文件退避循环”

本地文件竞争之所以特别容易诱发 Retry-as-Lock Slop，很大程度上源于 **POSIX 与 Windows 文件系统语义的尖锐不对称**：

| 并发冲突场景                                             | POSIX（Linux / macOS）一手规范行为                                                                                                                                                                                  | Windows（Win32 + libuv / Node.js）一手规范行为                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 对编码 Agent 的误导效应                                                                                                                         |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| **并发 `rename(tmp, target)` 替换已被打开的 `target`**   | [Linux `rename(2)`](https://man7.org/linux/man-pages/man2/rename.2.html)：原子替换目录项，旧文件已打开的 fd 继续指向被解链的旧 inode；`EBUSY` **仅适用于被占用的目录/挂载点**，普通打开中的常规文件**不报 `EBUSY`** | [Win32 `CreateFileW`](https://learn.microsoft.com/en-us/windows/win32/api/fileapi/nf-fileapi-createfilew) 与 [`MoveFileExW`](https://learn.microsoft.com/en-us/windows/win32/api/winbase/nf-winbase-movefileexw)：若目标或源句柄未授 `FILE_SHARE_DELETE` 或存在不兼容共享模式，`MoveFileExW(..., MOVEFILE_REPLACE_EXISTING)`（即 [libuv `src/win/fs.c`](https://github.com/libuv/libuv/blob/v1.x/src/win/fs.c) 的 `fs__rename`）失败返回 `ERROR_SHARING_VIOLATION` / `ERROR_ACCESS_DENIED`，经 [libuv `src/win/error.c`](https://github.com/libuv/libuv/blob/v1.x/src/win/error.c) 映射为 **`UV_EBUSY` / `UV_EPERM`** | 在 Linux/macOS CI 上并发写“不报错”（静默丢失更新）；一到 Windows 立即炸出 `EBUSY`/`EPERM`，Agent 把它误诊为“Windows 偶发文件锁抖动”而套重试循环 |
| **两个并发写者共用固定临时文件名（如 `data.json.tmp`）** | 两者同时截断写入同一临时文件（内容损坏），先 `rename` 成功，后 `rename` 报 **`ENOENT`**                                                                                                                             | 第二个写者在打开/写入/重命名 `data.json.tmp` 时触发共享冲突 **`EBUSY`/`EPERM`** 或 **`ENOENT`**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Agent 看到 `ENOENT`/`EBUSY` 后重试整个写函数，靠时间差把碰撞错开——测试变绿，但临时文件并发损坏根因未除                                          |
| **并发原地 `writeFile(target)`（`O_TRUNC`）**            | [Linux `open(2)`](https://man7.org/linux/man-pages/man2/open.2.html)：两路 `O_TRUNC` 打开均可成功，**无任何错误码**，但内核/线程池并发截断与分块写直接破坏文件内容                                                  | 取决于共享标志，可能成功并同样损坏内容，或在与外部未共享句柄/删除挂起（`STATUS_DELETE_PENDING`，[Git `compat/mingw.c`](https://github.com/git/git/blob/master/compat/mingw.c)）相遇时抛出 `EPERM`/`EBUSY`                                                                                                                                                                                                                                                                                                                                                                                                             | POSIX 下“安静地写坏文件”，Windows 下“吵闹地抛错”，二者均不能靠重试修复                                                                          |

---

## 第二部分：异步竞争与并发文件读写的权威工程方案谱系

处理异步竞争与并发文件 I/O 不存在万能原语，必须按**竞争参与者作用域（Actor Scope）**与**一致性需求（Consistency Requirement）**精确匹配方案。

### 选型总览矩阵

| 竞争作用域与问题类型                           | 权威工程方案                                                                                         | 提供的保证                                                           | 明确不提供的保证（常见误用边界）                                                                                                                         |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **单进程 · 同键写需严格保序 / RMW**            | 按 key 异步串行队列（Keyed Mutex / Actor Mailbox）                                                   | 进程内同 key 跨 `await` 互斥与 FIFO 顺序，不同 key 并发不阻塞        | 不防跨进程冲突；不防进程崩溃时的半截落盘（需配原子写入）                                                                                                 |
| **单进程 · 读多写少且读需多步一致快照**        | 异步读写锁（RWLock，如公平/写优先策略）                                                              | 读读并发、读写与写写互斥                                             | 读优先易饿死写者；写优先下同任务持读锁再重入读会死锁；单文件读通常应改用原子 `rename` 取代 RWLock                                                        |
| **单进程 · 仅最新状态有意义（状态快照落盘）**  | 单写者合并刷盘（Coalescing / Dirty-Flag Flusher）                                                    | 至多 1 个在途写 + 1 个待重跑标记，天然有界、天然最新覆盖、免队列积压 | 会合并丢失中间状态，**不适用**于每步增量/审计事件都必须落盘的场景                                                                                        |
| **单进程 · 相同只读加载/幂等计算防惊群**       | 飞行中请求合并（Singleflight / Join）                                                                | 同 key 并发调用共享一次底层执行                                      | 仅去重活动调用，不防活动结束后重复写；单次错误/取消传播策略需显式设计                                                                                    |
| **单文件 · 防撕裂读与防写入中崩溃损坏**        | 同目录唯一临时文件（`O_CREAT \| O_EXCL`）→ `fsync` → 原子 `rename` → 父目录 `fsync`                  | 读者永远只见完整旧版或完整新版；崩溃不毁已有文件                     | **不防并发 RMW 丢失更新**；跨挂载点报 `EXDEV`；Windows 仍受打开句柄共享模式约束                                                                          |
| **同机跨进程 · 稀疏协同文件访问**              | 独立稳定锁文件 + OS 锁（OFD 锁 `F_OFD_SETLK` / `flock(2)` / Win32 `LockFileEx`）配合数据文件原子替换 | 协作进程间互斥                                                       | POSIX 进程级 `fcntl` 锁被任意 `close()` 清除；`flock` 升级非原子且在 NFS/CIFS 语义漂移；无法防非协作进程；锁文件绝不能是会被 `rename` 替换的目标文件自身 |
| **同机跨进程 · 频繁多写者 RMW / 多记录不变量** | 嵌入式事务存储（SQLite WAL + 先读后写事务配 `BEGIN IMMEDIATE` + `busy_timeout`）                     | ACID 事务、读写并发不阻塞、崩溃自动恢复、跨进程一致协调              | 不支持 NFS/网络文件系统（WAL 依赖同机 `-shm` 共享内存）；单库同时仅允许一个活跃写者                                                                      |
| **跨主机 / 远程 API / 高并发多写者**           | 服务端事务数据库，或真正的乐观并发控制（OCC / CAS / `If-Match` ETag）                                | 跨进程/跨主机线性化或冲突可检测                                      | OCC 每次重试必须**重读最新状态并重算**；极高单键竞争下需改由队列/服务端串行化                                                                            |

### 一、单进程异步交错（In-Process Async Interleaving）

在**单线程事件循环/单线程异步执行器**（如 Node.js 主线程事件循环、Python `asyncio`，以及 Rust Tokio 的 `current_thread` 单线程配置）中，同进程任务没有抢占式共享内存线程切换，**但每一次 `await` 都是协作式交错点**；而在**多线程异步执行器**（例如 Rust Tokio 默认的 `rt-multi-thread` 工作窃取线程池）中，不同任务既会跨 `.await` 挂起点交错，也会在不同工作线程上真正并行执行并直接竞争共享内存状态。因此，无论单线程还是多线程异步运行时，凡是跨越 `await` 或可被多任务并发触及的临界区（如 `readFile` → 修改对象 → `writeFile`），都必须使用匹配执行模型的进程内协调原语。

#### 1. 按资源/按 key 异步串行队列（Keyed Async Queue / Keyed Mutex / Actor）

其核心模型是为每个规范化资源键（例如已解析的规范路径或实体 ID）维护一条串行执行通道，确保针对同一键的所有操作按提交顺序逐一执行完毕，同时不同键之间完全并行。

然而在工程实践与 AI 生成代码中，**手写 Promise 链队列存在五大高频致命实现陷阱**，任一遗漏都会把“本应稳健的协调原语”变成比无锁更糟的故障源：

1. **陷阱一：未隔离前驱 rejection 导致整条队列永久“中毒”死锁**。
   - 错误写法：`const next = (chains.get(key) ?? Promise.resolve()).then(() => task()); chains.set(key, next); return next;`
   - 后果：只要第 1 个任务抛错，`next` 成为已 rejected 的 Promise；后续所有任务挂到 `.then(onFulfilled)` 上将跳过执行并一路级联 rejection，该 key 永远无法恢复。
   - 正确隔离：存储到 `Map` 中的尾节点必须吞掉前驱错误（例如 `const prev = chains.get(key) ?? Promise.resolve(); const result = prev.then(run, run); const tail = result.then(() => {}, () => {}); chains.set(key, tail);`），同时向调用方原样返回保留真实成败结果的 `result`。
2. **陷阱二：空闲后 Map 键泄漏，或朴素 `finally { map.delete(key) }` 引发竞态删键**。
   - 若从不删除 `Map` 中已完成的键，动态文件名/用户 ID 会导致内存无限增长；
   - 若在任务 `finally` 中无条件 `map.delete(key)`，当任务 B 已排队挂在任务 A 的 `tail` 之后、A 结束时删掉 `key`，随后进来的任务 C 会看到空键而立即与正在运行的 B **并发执行，直接击穿互斥！**
   - 正确清理：必须比较恒等性——仅当 `chains.get(key) === tail` 时才执行 `chains.delete(key)`。
3. **陷阱三：无界排队导致内存与句柄耗尽**。
   - 正如本仓库[共享状态并发知识](../../plugins/knowledge-base/knowledge/software-design/shared-state-concurrency.md#bound-demand-on-shared-resources)所指出，串行执行只限制了“并发度 = 1”，**并未限制等待队列长度**。若上游高速产出写请求而磁盘较慢，等待闭包和待写 Buffer 会无限堆积直至 OOM。必须为队列定义明确容量上限与满载准入结果（拒绝、背压或切换为 Coalescing 模式）。
4. **陷阱四：同 key 重入导致永久自死锁（Re-entrant Self-Deadlock）**。
   - 若持 key `K` 队列锁的任务 `fnA` 在内部 `await` 了另一个同样申请 key `K` 队列锁的辅助函数 `fnB`，`fnB` 排在 `fnA` 之后等待 `fnA` 完成，而 `fnA` 等待 `fnB` 返回——形成单任务自死锁，且在单线程事件循环上不会触发 OS 线程死锁告警，只会静默永久挂起。应严格划分“加锁公开入口”与“假定已持锁的私有内部实现”。
5. **陷阱五：缺失取消检查（`AbortSignal`）与优雅关闭排空（Shutdown Draining）**。
   - 若调用方在排队等待期间已超时取消，轮到该任务执行时若不先检查 `signal.aborted`，不仅浪费磁盘 I/O，还可能把调用方早已放弃的旧写提交落盘；
   - 进程关闭时，若未停止新入队并 `await Promise.allSettled(chains.values())` 排空在途写操作，已承诺成功的写盘可能被进程退出截断。

#### 2. 异步读写锁（RWLock）的适用与陷阱

当单进程内存在大量只读访问与少量写访问，且读操作必须跨多个 `await` 观察多处状态的一致快照时，异步读写锁（RWLock）允许读读并发、读写互斥。但一手运行时文档明确警示了两项经典风险：

- **写者饥饿 vs. 写优先重入死锁**：读优先的 RWLock 在持续读流下会导致写者永久饥饿；为防饥饿，现代异步库多采用公平/写优先队列——例如 [Rust Tokio `tokio::sync::RwLock` 官方文档](https://docs.rs/tokio/latest/tokio/sync/struct.RwLock.html) 明确记载其采用 FIFO 写优先策略，并警告：**若当前任务持有读锁期间，另一任务排队请求写锁，随后当前任务再次尝试获取读锁，将立即发生死锁**（后到的读锁必须排在写锁之后，而写锁在等待第一个读锁释放）。
- **读锁升级写锁死锁**：两个任务同时持有读锁并试图直接升级为写锁时，彼此等待对方释放读锁，构成经典死锁。
- **单文件场景的简化**：对于单一文件持久化，若写路径已采用同目录原子 `rename`，POSIX 下读者根本无需对文件加 RWLock 即可看到完整快照（Windows 下则仍需评估打开读句柄与 `MoveFileExW` 的共享模式交互）。

#### 3. 单写者合并刷盘（Coalescing）vs. FIFO 队列 vs. Singleflight

面对高频异步重叠，不应把所有场景一律套进 FIFO 队列：

- **单写者合并刷盘（Latest-Wins Coalescing / Dirty-Flag Flusher）**：当持久化目标只是“把内存中的最新完整快照刷到磁盘”（如用户设置、编辑器状态、索引缓存），保留历史上 100 次中间写毫无意义。标准形态为维护两个状态：`inFlight: Promise | null` 与 `dirty: boolean`——写入进行中若又来新变更，仅置 `dirty = true`（可让调用方加入下一轮落盘的共享 Promise）；当前刷盘结束后若 `dirty` 为真则清标志并再刷一次最新内存态。**优势**：等待状态 $O(1)$ 内存、天然永不积压、天然保序最新态。
- **FIFO 串行队列**：当每一次调用都携带必须逐一应用、不可丢弃的独立增量或事件（如追加账本记录、基于当前文件做 RMW 增量修改）时，必须使用有界 FIFO 队列（或合并写批处理）。
- **Singleflight（飞行中去重）**：依据 [Go `golang.org/x/sync/singleflight` 官方文档](https://pkg.go.dev/golang.org/x/sync/singleflight)，`Group.Do(key, fn)` 确保同一 `key` 同时至多只有一个在途执行，后续重复调用者挂起等待并共享同一结果（返回值 `shared = true`）。它适用于**只读加载或幂等缓存回源**防止缓存击穿，但需警惕共享错误与上游取消扩散（首个调用者取消不应轻易中断所有后续共享者，且一旦执行结束即从表移除，不防“完成后重复写”）。

### 二、单文件崩溃安全与防撕裂读（Crash Safety & Atomic Visibility）

进程内串行队列只能防止本进程内的写写交错，**不能防止“写到一半进程崩溃/断电”或“并发读者读到半截文件”**。单文件持久化的一手权威协议为 **Write-Temp-Sync-Rename-SyncDir**：

1. **同目录、唯一文件名创建临时文件**：
   - 必须放在目标文件的**同一目录/同一挂载点**下：[Linux `rename(2)`](https://man7.org/linux/man-pages/man2/rename.2.html) 明确规定跨不同挂载点（即便底层同一文件系统多点挂载）必报 `EXDEV`；
   - 必须使用**唯一随机文件名**（如 `${basename}.${pid}.${randomHex}.tmp`）并配合 `O_CREAT | O_EXCL`（[Linux `open(2)`](https://man7.org/linux/man-pages/man2/open.2.html) / [Win32 `CreateFileW` `CREATE_NEW`](https://learn.microsoft.com/en-us/windows/win32/api/fileapi/nf-fileapi-createfilew)），彻底根除固定 `.tmp` 路径碰撞与符号链接预置风险；
   - 写入失败或中止时，必须基于已确认的唯一临时路径清理残留（且不得覆盖主异常）。
2. **写完数据后对临时文件执行 `fsync()` / `fdatasync()`**：
   - [SQLite _Atomic Commit In SQLite_](https://www.sqlite.org/atomiccommit.html) 与 [Pillai et al. (2014)](https://www.usenix.org/conference/osdi14/technical-sessions/presentation/pillai)（USENIX OSDI '14，_All File Systems Are Not Created Equal_）均指出，操作系统页缓存与底层设备会**重排写操作**；若未先 `fsync` 临时文件就 `rename`，崩溃恢复后新目录项可能指向已分配大小但数据块全零/垃圾的损坏文件。
   - Pillai et al. (2014) 构建了 BOB 与 ALICE 框架，实测 6 种主流 Linux 文件系统（含 ext3、ext4、btrfs、XFS 等）的持久性差异并分析 11 个主流真实系统（数据库、KV 存储、Git、Mercurial、HSQLDB、SQLite 等），**共发现 60 个崩溃一致性漏洞**：例如 ext3 ordered 模式与 ext4 ordered 模式的重排语义截然不同，且 11 个系统中有 **6 个** 因缺失目录 `fsync()` 存在崩溃丢数据风险（其中 HSQLDB 甚至丢失先前已提交数据）。
3. **原子 `rename(tmp, target)` 发布**：
   - [Linux `rename(2)`](https://man7.org/linux/man-pages/man2/rename.2.html) 保证当 `newpath` 已存在时**原子替换**，任何并发访问 `newpath` 的进程都不会观测到文件“瞬间消失”的窗口；若 `rename` 因故失败，保证原 `newpath` 完好保留。
   - **Windows 关键差异**：[Win32 `MoveFileExW`](https://learn.microsoft.com/en-us/windows/win32/api/winbase/nf-winbase-movefileexw)（`MOVEFILE_REPLACE_EXISTING`）不保证在目标被其他无 `FILE_SHARE_DELETE` 句柄打开时成功；而 [Win32 `ReplaceFileW`](https://learn.microsoft.com/en-us/windows/win32/api/winbase/nf-winbase-replacefilew) 虽然能保留原文件 ACL、创建时间、加密属性与命名数据流，但官方文档明确披露它**内部组合了多步操作**，失败时可能返回 `ERROR_UNABLE_TO_MOVE_REPLACEMENT`（1176）——若未指定备份文件名，**原目标文件会直接消失**！较新 Windows NTFS 亦提供 `SetFileInformationByHandle` + [`FILE_RENAME_INFO`](https://learn.microsoft.com/en-us/windows/win32/api/winbase/ns-winbase-file_rename_info)（`FileRenameInfoEx`），但跨平台高级语言标准库（如 libuv `src/win/fs.c`）默认仍调用 `MoveFileExW`。
4. **对父目录执行 `fsync()`（当契约要求崩溃后新版本持久可见时）**：
   - [Linux `fsync(2)`](https://man7.org/linux/man-pages/man2/fsync.2.html) 原文明确警示：_"Calling `fsync()` does not necessarily ensure that the entry in the directory containing the file has also reached disk. For that an explicit `fsync()` on a file descriptor for the directory is also needed."_（注意：仅要求“不损旧文件”而不要求“提交后瞬间断电绝不回退旧版”时，可按耐久性 SLA 权衡目录 `fsync` 的吞吐代价，但必须显式声明而非误以为文件 `fsync` 已覆盖目录项）。
5. **不可混淆的根本边界**：
   - **原子 `rename` 只解决“单次写的原子可见性与崩溃一致性”（防撕裂读、防半写损坏），绝不解决并发 Read-Modify-Write 的“丢失更新”！** 两个并发任务同时读旧文件、各自修改不同字段、各自完美执行 Temp + `fsync` + `rename`，后落盘的 `rename` 仍会干净、原子地把前一个任务的修改整份覆盖掉。RMW 必须在此之上叠加串行协调或条件版本检验（OCC）。

### 三、同机跨进程并发（Multi-Process on Same Host）

当同一主机上可能有多个独立进程（如多 Worker 集群、并发 CLI 命令、后台守护进程与定时任务）同时读写同一文件时，**一切进程内队列、Mutex、Singleflight 全部失效**。

#### 1. OS 级文件锁原语及其一手文档陷阱

| 机制                                                 | 一手规范来源                                                                                                                                                                                          | 核心语义                                                                                                                                      | 高危陷阱与失效边界                                                                                                                                                                                                                                                                                      |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **BSD `flock(2)`**                                   | [Linux `flock(2)`](https://man7.org/linux/man-pages/man2/flock.2.html)                                                                                                                                | 整文件建议锁（advisory），绑定于**打开文件描述（open file description）**，进程内多次 `open()` 彼此独立，不因关闭其他 fd 误释放               | ① **锁模式转换（`LOCK_SH` ↔ `LOCK_EX`）不保证原子性**：内核先释放旧锁再申请新锁，中间可被其他进程插队；② 无死锁检测；③ Linux 上与 `fcntl` 锁独立，但在 BSD 及 Linux NFS（≥2.6.12 模拟为 `fcntl` 锁，要求可写打开才可加排他锁）与 CIFS（≥5.5 模拟为**强制锁**，其他 fd 读写直接 `EACCES`）上语义发生突变 |
| **POSIX `fcntl(2)` 记录锁（`F_SETLK`/`F_SETLKW`）**  | [Linux `fcntl_locking(2)`](https://man7.org/linux/man-pages/man2/F_SETLK.2const.html)；[SQLite _How To Corrupt_ §2.2](https://www.sqlite.org/howtocorrupt.html)                                       | 字节范围建议锁，**绑定于进程（PID）而非文件描述**，支持内核循环死锁检测（`EDEADLK`）                                                          | ① **声名狼藉的“任意 `close()` 清锁”灾难**：进程内任意线程只要打开并关闭了指向同一 inode 的**任意一个 fd**（哪怕是某库顺手探测文件头后关闭），该进程所有线程在该文件上持有的全部 POSIX 锁瞬间静默丢失且无通知；② **同进程多线程共享锁**，无法在线程间互斥                                                |
| **OFD 锁（`F_OFD_SETLK` / `F_OFD_SETLKW`）**         | [POSIX.1-2024 `<fcntl.h>`](https://pubs.opengroup.org/onlinepubs/9799919799.2024edition/basedefs/fcntl.h.html)；[Linux `fcntl_locking(2)`](https://man7.org/linux/man-pages/man2/F_SETLK.2const.html) | 字节范围建议锁，绑定于**打开文件描述**（Linux ≥3.15 已实现，并已于 **POSIX.1-2024** 正式标准化为 `F_OFD_GETLK`/`F_OFD_SETLK`/`F_OFD_SETLKW`） | 根治了传统 POSIX `fcntl` 的 `close()` 清锁与多线程共享缺陷，但**实际 OS/libc/版本可用性仍须按目标平台核验**（并非所有旧版或非 Linux 平台均已落地），且当前 Linux 实现**不做死锁检测**                                                                                                                   |
| **Win32 `LockFileEx`**                               | [Microsoft Learn `LockFileEx`](https://learn.microsoft.com/en-us/windows/win32/api/fileapi/nf-fileapi-lockfileex)                                                                                     | 字节范围**强制锁**（排他锁拒绝其他句柄读写；同进程第二次 `CreateFile` 的句柄也被阻断）                                                        | ① **不阻断内存映射视图（mapped file view）的读写**；② 进程崩溃或关闭句柄后，OS 释放锁的时间取决于系统资源，可能短暂延迟；③ 语义与 POSIX 建议锁不对称                                                                                                                                                    |
| **排他锁文件（`O_CREAT \| O_EXCL` 或原子 `mkdir`）** | [Linux `open(2)`](https://man7.org/linux/man-pages/man2/open.2.html)                                                                                                                                  | 利用文件系统唯一命名原子性抢占锁文件/目录                                                                                                     | 进程遭 `SIGKILL`/断电后留下**陈旧锁（stale lock）**；按 PID 探测存活会遭遇 **PID 复用**与跨容器 PID 命名空间失效；按 `mtime` 超时抢锁面临时钟回拨与慢任务未完成被抢锁（需配合 fencing/租约）                                                                                                            |

> **极易踩中的组合陷阱——绝不能把建议锁加在会被原子 `rename` 替换的数据文件本身**：进程 A 打开并锁住 `state.json`（inode 1），写完临时文件后执行 `rename(tmp, state.json)` 使 `state.json` 指向 inode 2；此时在 A 释放锁前，进程 B 打开 `state.json` 拿到的是 inode 2 并立刻成功加锁，A 与 B 同时处于临界区！若用跨进程锁保护原子替换写，必须锁定一个**独立、永不被 `rename`/`unlink` 的哨兵锁文件**（如 `state.json.lock`）。

#### 2. 存储引擎升级临界点：何时放弃手搓文件锁，转用 SQLite？

当本地持久化超出“低频整文件配置快照”，开始出现**多进程频繁并发读写、局部记录级 RMW、复合索引查询或多对象原子不变量**时，继续在平面 JSON/文本文件上叠加自定义锁协议与日志恢复，实质上是在重造一个充满缺陷的微型数据库。[SQLite 官方文档 _Appropriate Uses For SQLite_](https://www.sqlite.org/whentouse.html) 直言：_"SQLite does not compete with client/server databases. SQLite competes with `fopen()`."_ 并明确将**替代自制 ad-hoc 磁盘文件（Replacement for ad hoc disk files）**列为核心适用场景。

但采用 SQLite 同样必须遵循其一手并发契约，否则仍会遭遇看似诡异的 `SQLITE_BUSY` 报错：

1. **开启 WAL 模式（`PRAGMA journal_mode=WAL`）**：依据 [SQLite _Write-Ahead Logging_](https://www.sqlite.org/wal.html)，WAL 模式下**读者不阻塞写者、写者不阻塞读者**，读事务基于提交水位（end mark）读取一致快照，且显著减少 `fsync()` 次数；但所有访问进程**必须在同一主机上**（WAL 依赖 `-shm` 共享内存索引，**严禁用于 NFS 等网络文件系统**），且需避免超长只读事务阻塞 checkpoint 导致 `-wal` 无限膨胀。
2. **已知会“先读后写（RMW）”的事务应使用 `BEGIN IMMEDIATE`，并区分 WAL 快照冲突与回滚日志读升写死锁**：
   - [SQLite _Transaction_ §2.2](https://www.sqlite.org/lang_transaction.html) 明确支持默认 `BEGIN DEFERRED`：若事务首条语句本身就是写语句（write-first），会直接启动写事务，既无读升写问题，也避免不必要地提前占住唯一写者槽位。但若 `BEGIN DEFERRED` 事务先执行 `SELECT` 再尝试 `INSERT`/`UPDATE`，在两种日志模式下会触发不同的失败语义：
     - **WAL 模式下的快照隔离冲突（[`SQLITE_BUSY_SNAPSHOT`](https://www.sqlite.org/rescode.html#busy_snapshot)）**：依据 [SQLite _Isolation In SQLite_](https://www.sqlite.org/isolation.html)，连接 X 在 `BEGIN; SELECT` 锁定某个历史快照后，若连接 Y 执行写事务并提交，**即便 Y 已提交并释放写锁**，X 随后尝试升级写入仍会立即返回 `SQLITE_BUSY_SNAPSHOT`（SQLite 不允许分叉历史）。此时**任何等待或重试同一 `UPDATE` 都无法刷新 X 的旧快照**——正确恢复路径必须是先 `ROLLBACK` 结束事务，再开启新事务**重读最新状态并重算**。
     - **传统回滚日志模式下的读升写死锁（`SQLITE_BUSY`）**：依据 [`sqlite3_busy_handler()`](https://www.sqlite.org/c3ref/busy_handler.html)，若连接在读锁基础上尝试升级写锁而另一连接存在冲突锁，SQLite 判定继续等待会引发死锁，因而跳过 `busy_handler`（含 `PRAGMA busy_timeout`）立即返回 `SQLITE_BUSY`。
   - **预防性写者准入**：对于已知会“先读再写”且希望尽早排队获取写者准入的事务，使用 `BEGIN IMMEDIATE` 在事务伊始即申请写锁，可使竞争连接正常遵守 [`sqlite3_busy_timeout()`](https://www.sqlite.org/c3ref/busy_timeout.html) 有界等待，同时规避 WAL 下的 `SQLITE_BUSY_SNAPSHOT` 抢跑冲突与回滚日志下的读升写死锁。
3. **跨出 SQLite 的更高边界**：按 [_Appropriate Uses For SQLite_ §2–3](https://www.sqlite.org/whentouse.html)，若数据与应用程序跨网络分离（禁止直接共享 NFS 文件）、或存在无法排队轮流写的高并发多写者负载，则应升级为客户端/服务端关系型数据库。

### 四、重试、退避与有界等待的合法适用边界（划清红线）

反对 Retry-as-Lock Slop 并非“全面禁止重试或等待”，而是严格划清**合法重试与有界等待的四条红线**：

1. **边界一：外部网络与远程服务的瞬时故障**（HTTP `429`/`503`、短暂连接中断/超时）。须满足：仅重试已证明幂等或带幂等键的操作、有界次数 + 退避 + 抖动、单层重试、支持取消与重试预算（[Brooker, 2019](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/)；[Google SRE Book Ch. 22](https://sre.google/sre-book/addressing-cascading-failures/)）。
2. **边界二：真正的乐观并发控制（OCC / CAS）**。如 HTTP `If-Match` 强 ETag 匹配失败返回 `412 Precondition Failed`（[RFC 9110 §13.1.1](https://www.rfc-editor.org/rfc/rfc9110.html)）、WAL 事务遭遇 [`SQLITE_BUSY_SNAPSHOT`](https://www.sqlite.org/rescode.html#busy_snapshot) 后回滚重启事务，或存储层原子 `COMPARE-AND-SWAP` / `WHERE version = ?` 更新影响 0 行。**铁律**：每次重试**必须回到循环顶部重新读取最新状态、重新执行业务计算与不变量校验、生成新版本条件**，绝不允许重放循环外算好的陈旧载荷；且若热点竞争高到重试率失控，仍应改用排队/串行化。
3. **边界三：建立在可靠锁或事务互斥协议之上的有界等待**。例如 SQLite 跨连接写事务通过 [`sqlite3_busy_timeout()`](https://www.sqlite.org/c3ref/busy_timeout.html) / [`sqlite3_busy_handler()`](https://www.sqlite.org/c3ref/busy_handler.html) 在锁争用期有界睡眠等待写者准入，或底层锁/事务原语在严格保证排他所有权的前提下执行受控退避等待。这类等待的互斥性与一致性由底层锁/事务协议强制保障，而非拿重试循环去赌无锁并发不会撞车。
4. **边界四：不可控的 OS 外部瞬时干扰（典型如 Windows 杀毒软件与搜索索引器）**。
   - 在 Windows 上，杀毒软件实时扫描（如 Windows Defender）或 Search Indexer 会在程序刚关闭/写入临时文件后短暂打开该文件进行扫描（常不携带 `FILE_SHARE_DELETE`），导致随后的原子 `rename` 或删除偶发 `ERROR_SHARING_VIOLATION`（`EBUSY`）或 `ERROR_ACCESS_DENIED`（`EPERM`/`EACCES`）。
   - **一手运行时与存储引擎如何严格限定这一特例**：
     - [SQLite `SQLITE_FCNTL_WIN32_AV_RETRY`](https://www.sqlite.org/c3ref/c_fcntl_begin_atomic_write.html) 文档明示：Windows VFS 专设自动重试以应对反病毒软件干扰，默认最多 10 次、从 25 ms 起线性递增 25 ms——注意它是建立在 SQLite 完整锁状态机与事务日志**之下**的纯底层 VFS 容错，绝不代替并发锁；
     - [Node.js `fsPromises.rm`](https://nodejs.org/api/fs.html) 提供 `maxRetries`（默认 `0`，仅在 `recursive: true` 时生效）与线性 `retryDelay`，严格限定于 `EBUSY`、`EMFILE`、`ENFILE`、`ENOTEMPTY`、`EPERM` 五类错误码。
   - **不可逾越的准入条件**：任何此类本地文件窄重试，都必须满足四个前提——① **叠加在**已有的进程内串行化（或跨进程锁）与**唯一临时文件名**之上；② **仅包裹**单个幂等的最终目录项原语（如 `rename`/`unlink`）而非整段无保护 RMW；③ **严格白名单错误码**（且通常限定受影响平台）与极小有界预算；④ 在代码中写明外部干扰依据（`why`），绝不能借“防杀软”名义掩盖本进程内的未协调并发。

---

## 第三部分：为什么 AI Coding Agent 易产生“退避循环 Slop”且审查阶段难以发现

### 一、一手实证：LLM 在并发生成、症状掩盖与拒绝提问上的三重系统性弱点

1. **LLM 生成并发代码的正确率远低于编译通过率，且外表相似性不代表并发安全**：
   - [Huang, Mahmud, Pasareanu, & Yang (2026)](https://ar5iv.labs.arxiv.org/html/2603.03683)（**CONCUR**）构建了首个面向并发代码生成的基准（115 道 Java 并发题 = 43 基础题 + 72 变异体），抛弃随机单测、改用 Java PathFinder（JPF）模型检验穷举线程交错，评测了 23 款前沿与开源模型（人工抽检 115 份通过样本验证评测精确率达 **92%**）。结果揭示三项关键事实：
     - 即便顶部模型也存在显著并发失误（Pass@1 最高为 `gpt-5` 77.39%，`gpt-4o` 60.00%；23 模型 Pass@1 汇总出现 **77 次竞争条件（Race Condition）、68 次死锁、214 次并发未捕获异常**）；
     - **23 份编译通过的产出甚至退化为单线程执行（Single Thread 违规）**——作者人工核查发现其中 19 份使用了 `ConcurrentHashMap` 等线程安全类型，却根本没真正并发执行，呈现“语法上懂并发名词、语义上未落并发执行”的错位；
     - 传统静态代码相似度指标 **CodeBLEU 与并发正确性几乎解耦**（正确样本中位 0.536，错误样本高度重叠甚至反超），直接说明“看起来像规范并发代码”无法证明没有竞争。
   - [Jain & Purandare (2025)](https://arxiv.org/abs/2501.14326) 评估主流 LLM 在顺序一致（SC）与弱内存模型（TSO/PSO）下的并发理解与验证能力，发现即便在简单顺序一致片段中模型能识别常见竞争，一旦涉及复杂交错或内存序约束，即便是极小程序的验证准确率也急剧崩塌。
   - 工业界实践亦佐证了纯 LLM 处理并发修复的局限：[Behrang et al. (2025, **DR.FIX**, PLDI '25)](https://arxiv.org/abs/2504.15637) 在 Uber 生产环境用 404 个真实 Go 数据竞争评估修复能力，发现不依赖精选示例与程序分析时，基础模型仅能修复 **47%** 的数据竞争（引入 RAG 与程序分析上下文后提升至 66%，`o1-preview` 达 73.45%；18 个月落地生成 224 份补丁中 86% 获审阅合入）。
2. **弱测试可钻空性与局部补丁偏好（区分实证与机制假设）**：
   - **已测得的实证基础**：[Rajan (2026)](https://arxiv.org/abs/2606.16062)（_Auditing Reward Hackability in Code RL Training Environments_）通过对抗式提示构造错误但能过测的补丁，并对真实轨迹对照标准补丁（gold patch）做执行审计，发现抽样 SWE-bench Verified 任务中有 **22.4%**（Claude Sonnet 4）至 **57.8%**（Claude Sonnet 5.5）可被偏离正确修法的补丁跑绿；在 873 条轨迹的执行审计中，**19.4%** 存在行为偏差（其中 6.9% 经多模型评审确认是测试套误奖的错误修复）。该研究审计的是基准与测试信号的可钻空性，**明确未就模型训练机制提出因果主张**。此外，在人类工程历史中，[Luo, Hariri, Eloussi, & Marinov (2014)](https://dl.acm.org/doi/epdf/10.1145/2635868.2635920)（ACM FSE '14）实证分析 51 个开源项目 201 份不稳定测试修复提交，发现 **Async Wait 是第一大类不稳定根因（74/201）**，其中 **91%（67/74）不依赖外部资源**，却仍有 **27%（20/74）的开发者通过添加或调大 `sleep` 来缓解**。
   - **待检验的机制假设**：将上述实证映射到异步文件读写冲突场景时，可以提出一种合理但**尚无直接受控实验证实的机制假设**——常规单测大多只测顺序执行，或仅用松散的 `Promise.all([writeA, writeB])` 断言“不抛异常”；当编码 Agent 首次实现遭遇 `EBUSY`/`ENOENT` 时，原地包裹 `retry + backoff` 改动面最小、局部弱测试能立即翻绿、且无需追问架构契约，同时开源语料中常见的 `retry`/`sleep` 修复模式也可能强化该局部倾向。上述关于“Retry-as-Lock 生成频次与预训练先验因果贡献”的解释应作为**机制假设**看待，不与前文已测得的基准可钻空性或人类修复比例混为一谈。
3. **面对欠定义并发与存储契约，Agent 默认“静默硬写”而非停下来提问**：
   - 并发策略（是否跨进程？冲突排队还是覆盖？能否升级 SQLite？）本质上是需求与架构契约，往往不在原始 prompt 中写明。然而多项一手研究证实，当前编码 Agent 极少主动澄清：
     - [Wu & Fard (2025)](https://arxiv.org/abs/2406.00215)（ACM TOSEM，**HumanEvalComm**）显示需求不完整/歧义时超六成 LLM 仍直接生成代码；
     - [Vijayvargiya et al. (2026)](https://arxiv.org/abs/2502.13069)（ICLR 2026，**Ambig-SWE**）在欠定义版 SWE-bench Verified 上测试主流模型，发现多数模型难以识别任务欠定义（部分模型如 Qwen 3 Coder 在无强制交互时呈现 100% 漏问率），而一旦通过提问获取缺失信息，任务解决率最高可飙升 **74%**；
     - [Edwards & Schuster (2026)](https://arxiv.org/abs/2603.26233)（EMNLP 2026，_Ask or Assume?_）进一步证实，将“欠定义探测”与“代码执行”解耦后，Agent 能在复杂任务上主动提问并达到 **69.40%** 解决率，几乎抹平与完全定义任务的差距。换言之，Agent 缺乏的不是提问能力，而是默认“自主硬干到底”的优化惯性。

### 二、为什么审查阶段（人类与 AI Reviewer）同样容易放过 Retry-as-Lock Slop？

1. **人类代码审查天然偏向局部显性逻辑，而非系统性并发架构**：
   - [Bacchelli & Bird (2013)](http://sback.it/publications/icse2013.pdf)（ICSE '13，微软大规模实证）指出，尽管“找 bug”是开发者开展代码审查的首要动机，实际评审评论中缺陷类仅占 **14%**（78/558），且其中 **65/78 集中在局部低层逻辑错误**（如单个 `if` 条件），高层设计缺陷仅 6 条。跨文件/跨请求的并发交错需要审阅者在脑中重建全进程调用图，认知成本极高。
2. **AI Code Reviewer 面临“高精确低召回”、“缺上下文盲视”与“增复倾向”三重限制**：
   - [Zhang et al. (2026)](https://arxiv.org/abs/2601.19494)（**AACR-Bench**）证明，原始人工 PR 审查本身就漏掉了大量潜在缺陷（AI 辅助 + 专家复核将缺陷覆盖度扩增 **285%**），而当前 Agent 模式自动审查器为了控误报大幅牺牲召回（例如 Claude-4.5-Sonnet Agent 模式精确率 39.90%，**召回率仅 10.10%**）。
   - [Berndt et al. (2026)](https://arxiv.org/abs/2602.05465)（SANER-RENE 2025 / arXiv:2602.05465）证实，仅看局部测试代码而缺乏被测系统完整上下文时，LLM 判定异步/并发不稳定性的能力仅略高于随机猜测（IDoFT 最佳 MCC **0.27**，FlakeBench 仅 **0.17**）。同理，仅审阅单个写文件函数的 diff hunk，评审者极易忽视调用侧究竟有哪些并发入口在同时调用它。
   - [Zhong, Noei, Zou, & Adams (2026)](https://arxiv.org/abs/2603.15911) 分析 300 个开源项目 **278,790 轮审查对话**发现：AI 审查意见采纳率远低于人类（16.6% vs. 56.5%），且**被采纳的 AI 建议反而显著推高代码复杂度与代码体量**，而 AI 审查评论极少像人类审阅者那样追问“设计意图与前置假设”。
3. **结构性盲点：“合规外观陷阱”（机制推演，其独立定量效应尚属待检假设）**：
   - 相比裸 `while (true)` 或无上限重试，AI Agent 往往会生成一段**在表面工程卫生上“无可挑剔”的退避重试代码**：包含命名良好的常量 `MAX_RETRIES = 5`、截断指数退避、Full Jitter、`AbortSignal` 检查、按错误码分支和结构化日志。
   - 当人类或 AI Reviewer 依据常规可靠性清单（“重试是否有上限？有没有指数退避和 jitter？有没有超时？”）逐项打勾时，这段代码**每一项都完美达标**，反而触发“作者考虑很周全、代码很稳健”的认知锚定（呼应[冗余调查](ai-generated-redundancy-and-necessity-first-design.md)中 Watanabe et al. 2026 揭示的“局部写得好遮蔽系统不合理”效应），却无人退后一步追问核心前提：**本地文件为何需要重试？真正的并发冲突由谁协调？**

---

## 第四部分：开发阶段的防线——设计门禁、停下来提问的边界与确定性并发验证

防止“看似能跑、偶发炸裂”的脆皮异步代码进入代码库，最经济有效的节点在**落笔写代码之前**与**提交测试断言之时**。

### 一、写代码前的最小并发契约清单

任何涉及共享内存跨 `await` 修改或本地文件读写的实现，在编码前都应能用四句话回答清楚最小并发契约（直接对应本仓库[重叠变更准入知识](../../plugins/knowledge-base/knowledge/software-design/overlapping-mutation-admission.md#establish-identity-conflict-and-ingress)的边界建模）：

1. **冲突域（Conflict Domain / Key）**：并发冲突发生在哪个粒度？单路径、单目录、逻辑实体 ID、还是跨多个文件的联合不变量？（路径作为键前须明确规范化规则，避免相对路径/大小写差异把同一文件拆成两个键。）
2. **竞争参与者集合（Actor Scope / Ingress Set）**：所有能触碰该冲突域的入口有哪些？仅本进程内的多请求/定时器/后台任务？多 Worker 线程？同机多进程/并发 CLI？还是外部进程/网络文件系统？
3. **变更语义（Mutation Semantics）**：属于**全量幂等覆盖**（Latest-wins）、**依赖旧值的 Read-Modify-Write**、**独立事件追加**，还是**多步原子发布**？是否要求读者永不见到半截文件、以及崩溃后不毁已有数据？
4. **准入与过载策略（Admission & Backpressure）**：当冲突操作重叠到达时，明确选择 **Queue（有界 FIFO）**、**Coalesce（单写者合并）**、**Join（Singleflight 去重）**、**Reject（显式忙/冲突错误）** 还是 **OCC（重读重算）**——以及队列满载、调用方取消、进程关闭时的确切行为。

### 二、明确的“停下来提问（Stop-and-Ask）”边界

并非每个并发细节都应打断用户，但把**产品/架构决策**悄悄偷换成“退避重试”是严禁行为。下表划定了“局部工程默认”与“必须停下来确认”的硬边界：

| 类别                     | 可直接落地的局部工程默认（显式声明假设，无需打断提问）                                                                                  | 必须 Stop-and-Ask（暂停向用户 / 架构负责人确认）                                                                                             |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| **进程内写串行化**       | 需求已明确为单进程本地状态、且写调用可重叠 → 引入按规范化 key 的**有界异步串行队列**（隔离 rejection、恒等删键、支持取消与关闭排空）    | 无法从仓库证据确认是否存在**多个独立进程、并发 CLI 实例、多容器共享卷或外部工具**同时读写该路径                                              |
| **单文件崩溃/防撕裂**    | 单文件写替换 → 默认采用**同目录唯一临时文件（`O_CREAT \| O_EXCL`）+ `fsync` + 原子 `rename`**（并在文档或注释声明是否含父目录 `fsync`） | 涉及**跨多文件原子不变量**、高频率局部 RMW、或已显露手写文件锁膨胀征兆，需要拍板是否**升级为 SQLite（WAL + `BEGIN IMMEDIATE`）**或外部数据库 |
| **冲突业务语义**         | 只读缓存/配置加载防惊群 → 默认使用 Singleflight 合并在途只读操作                                                                        | 并发写冲突时的业务语义未定：**必须严格 FIFO 逐条应用（不能丢增量）**、**仅保留最新态（允许合并覆盖）**，还是**显式返回冲突错误由调用方解决** |
| **队列容量与过载**       | 内部工具存在合理保守上限且无外部 SLA 约束 → 设明确有界上限并显式拒绝超限                                                                | 高吞吐路径上队列满载应**背压阻塞调用方、丢弃旧任务、还是快速失败返回错误码**                                                                 |
| **Windows 外部干扰重试** | 仅在仓库既有适配层明确声明兼容 Windows 且**已具备完整串行化与唯一临时文件**时，沿用项目既定窄适配策略                                   | 为绕过 Windows 杀软/索引器干扰而新引入平台特定 `rename`/`unlink` 窄重试（涉及额外延迟预算、错误码白名单与运维边界）                          |

> **一句话红线**：只要你发现自己准备给**缺乏有效互斥或条件校验的本地文件或进程内状态**写一个 `retry / backoff / sleep` 循环来消除冲突报错，立刻停手——此时真正缺的往往不是重试参数，而是匹配的协调机制，或一个必须向需求方确认的并发契约（注意：由可靠锁、事务或条件写提供互斥保证的有界等待，如 SQLite `busy_timeout`，属于合法协调协议的一部分，不在此列）。

### 三、确定性并发测试与验证手段

依赖“并发跑 100 次 `Promise.all` 没报错”或靠 `setTimeout` 撞大运的测试，在并发缺陷面前近乎无效：[Luo et al. (2014)](https://dl.acm.org/doi/epdf/10.1145/2635868.2635920) 已证实基于时间延迟的异步测试是头号不稳定来源；[Rust `loom` 官方文档](https://docs.rs/loom/latest/loom/)也明确指出，许多致命交错窗口极窄，随机跑数百万甚至数十亿次都可能一次不触发。工程界经验证有效的确定性验证手段分三层：

1. **受控屏障与可注入 I/O 接缝（JS/TS 等异步应用层主力）**：
   - 将文件读写或关键异步边界抽象到窄接缝，在测试中用标准 `Promise.withResolvers()`（参见[JS Promise 协调知识](../../plugins/knowledge-base/knowledge/javascript/promises.md#force-ordering-with-promise-barriers-in-tests)）精确构造与所测协调协议兼容的交错调度：
     - **串行互斥实现（整段 RMW 互斥锁 / 按 key 队列）**：拦截任务 A 完成 `readFile()` 之后、`writeFile()` 之前，挂起在屏障 `releaseA`；随后启动任务 B 并观察 B 停在准入排队/阻塞边界（确认其未在 A 释放前进入 `readFile()` 或 `writeFile()`），再释放 `releaseA`、等待 A 与 B 全部完成并断言最终状态不变量。切忌在 A 仍持排他所有权时要求测试先等 B 完成再释放 A——这会在正确串行实现上人为制造测试死锁（参见[共享状态并发知识](../../plugins/knowledge-base/knowledge/software-design/shared-state-concurrency.md#exercise-the-relevant-interleavings)）。
     - **无锁缺陷复现或兼容的乐观并发协议（OCC/CAS）**：仅在此类允许 A、B 同时读到旧基线的场景下，才在挂起 A 期间让 B 先完成完整读—改—写，再释放 A，用以证明无锁实现会丢更新，或证明 OCC 协议拒绝陈旧提交并经重读重算保留双方变更。
     - **强制撕裂读窗口**：拦截写者在打开/写入临时文件阶段，并发触发读者读取目标路径，断言读者始终读到完整的旧版快照而非空文件或半截数据。
     - **强制故障注入**：在文件系统双替身上精确注入单次 `EIO`/`ENOSPC`（测前序任务 rejection 后队列不中毒、临时文件不泄漏）、或模拟 Windows `EBUSY`（验证窄重试严格受限于白名单错误码且不触发陈旧载荷覆盖）。
2. **系统级确定性调度、模型检验与离散事件仿真（核心库与基础设施层）**：
   - **Rust `loom`**（[docs.rs/loom](https://docs.rs/loom/latest/loom/)）：基于 [Norris & Demsky (2013)](https://dl.acm.org/doi/epdf/10.1145/2509136.2509514)（ACM OOPSLA '13，_CDSChecker_）算法，在所配置的抢占上限与线程数限制（`LOOM_MAX_PREEMPTIONS=2|3`、`MAX_THREADS`）内系统性探索其建模并发原语的执行排列，通过等价执行消去控制状态爆炸，并支持 `LOOM_CHECKPOINT_FILE` 确定性回放单条失败路径；但除侵入式替换原语（`#[cfg(loom)]`）与无法直接建模原生 OS 系统调用外，[Loom 官方文档“Relaxed Memory Ordering”限制](https://docs.rs/loom/latest/loom/#relaxed-memory-ordering)明确声明它**无法建模 `Relaxed` 内存序允许的全部单线程内重排及部分跨不同原子变量的重排**，因此仍可能漏掉部分 C11 合法并发缺陷，测试通过不能被解读为覆盖全部 C11 合法执行的完备证明。
   - **显式状态模型检验**：如 Java PathFinder（[CONCUR, Huang et al., 2026](https://ar5iv.labs.arxiv.org/html/2603.03683) 用其以 92% 精确率检出传统单测漏报的竞争与死锁）。
   - **确定性离散事件仿真（Deterministic Simulation Testing）**：[Zhou et al. (2021)](https://dl.acm.org/doi/epdf/10.1145/3448016.3457559)（ACM SIGMOD '21，_FoundationDB_）展示了在单进程离散事件仿真器中运行真实存储/数据库代码、以可控随机种子注入网络/磁盘故障与任意时序交错的典范——任何一次触发不变量违背的故障序列都可凭种子 100% 复现。
3. **动态内存数据竞争检测器（必要但绝非充分）**：
   - [Go Data Race Detector](https://go.dev/doc/articles/race_detector)（`go test -race`，底层基于 ThreadSanitizer）能在运行时以精确调用栈捕获内存变量读写竞争（代价约 5–10× 内存、2–20× CPU）。**关键边界**：官方文档明确提示它*只能发现本次实际执行路径上发生的内存数据竞争*；两条 goroutine 各自无内存竞争地并发 `os.ReadFile` / `os.WriteFile` 同一文件造成的**业务层 RMW 丢失更新**，`-race` 完全不会报警！
4. **必须坚持的三类硬断言模式（拒绝“不抛错即通过”）**：
   - **精确终值与完整性断言（抓 Lost Updates）**：$N$ 路并发 RMW（如 $N=20$ 个并发任务各向同一状态文件追加一个唯一 ID 并令计数器 `+1`），**必须断言最终计数器精确等于 $N$ 且集合包含全部 $N$ 个无重复 ID**；若只断言 `Promise.all` 不抛错，无锁写与 Retry-as-Lock 都会全部假绿。
   - **快照合法性断言（抓 Torn Reads）**：写者持续交替写入两个长度悬殊、含自校验字段的合法状态（如短对象 vs. 长对象），并发读者高频读取，**每一次读**都必须成功解析为两个完整合法状态之一，绝不允许出现解析异常、空串或字段混拼。
   - **队列健壮性矩阵断言（抓脆皮手写队列）**：必测四项——① 前序任务 `reject` 后，后续同 key 任务仍能正常执行且返回正确值；② 队列排空后内部 `Map` 键归零（且并发追加时不会被前一个任务的 `finally` 误删）；③ 超出容量上限时触发预期背压/拒绝；④ 已取消任务不执行底层 I/O，且关闭钩子能等待在途写落盘完毕。

---

## 第五部分：审查阶段的防线——静态工具边界与高信号红旗启发式

### 一、确定性静态与动态工具的能力边界

正如[冗余调查](ai-generated-redundancy-and-necessity-first-design.md)所强调的“确定性工具兜底可判定缺陷、语义审查负责架构与契约”，在异步并发与文件竞争领域，先认清主流工具**能抓什么、绝对抓不到什么**至关重要：

| 工具 / 规则                          | 一手官方文档核验机制                                                                                                                                                                                                         | 能可靠兜底的缺陷                                                                                                        | 明确盲区与误报边界（必须由语义审查补位）                                                                                                                                                                                          |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **ESLint `require-atomic-updates`**  | [ESLint 官方文档](https://eslint.org/docs/latest/rules/require-atomic-updates)：追踪 `async`/generator 函数内“读变量/属性 → `await`/`yield` → 写回变量/属性”                                                                 | `total += await fetchLen()` 或 `if (!obj.done) obj.x = await init()` 等同函数内内存变量/属性跨 `await` 丢失更新         | ① **对外部 I/O 竞态完全失明**：`const s = await readFile(p); await writeFile(p, update(s))` 未重赋共享变量，零告警；② 默认 `allowProperties: false` 对属性赋值较严格易致误报，许多仓库被迫开启 `allowProperties: true` 或禁用规则 |
| **Rust Clippy `await_holding_lock`** | [`clippy_lints/src/await_holding_invalid.rs`](https://github.com/rust-lang/rust-clippy/blob/master/clippy_lints/src/await_holding_invalid.rs)：检查 MIR 协程跨 `.await` 存活的类型（含 `std::sync` 与 `parking_lot` 锁守卫） | 在异步函数中跨 `.await` 持有阻塞式 OS 互斥/读写锁守卫（防阻塞执行器与死锁）                                             | ① 不检测“根本没加锁”；② 不检测 async 锁之间的重入/循环等待、写优先 RWLock 死锁或跨进程文件锁错用；③ 对显式 `drop(guard)` 后 `.await` 存在已知误报（[rust-clippy#6446](https://github.com/rust-lang/rust-clippy/issues/6446)）     |
| **Go `go vet` + `go test -race`**    | [`cmd/vet`](https://pkg.go.dev/cmd/vet)（`copylocks`、`atomic`、`waitgroup`、`lostcancel`）与 [Data Race Detector](https://go.dev/doc/articles/race_detector)                                                                | 值拷贝 `sync.Mutex`、`WaitGroup` 误用、未调用取消函数，以及实际执行到的内存数据竞争                                     | 均**无法检测跨文件/跨数据库 RMW 丢失更新**、不检测逻辑层用退避重试替代串行队列、`-race` 不覆盖未执行的分支                                                                                                                        |
| **CodeQL TOCTOU 查询**               | [`js/file-system-race`](https://codeql.github.com/codeql-query-help/javascript/js-file-system-race/)、[`cpp/toctou-race-condition`](https://codeql.github.com/codeql-query-help/cpp/cpp-toctou-race-condition/)（CWE-367）   | 经典的 `existsSync`/`access`/`stat` 预检后再按文件名 `writeFile`/`chmod` 的 TOCTOU 窗口                                 | ① 仅覆盖“显式检查 → 使用”对，**不抓无预检直接并发 `readFile` + `writeFile` 的丢失更新**；② 不识别固定 `.tmp` 并发碰撞与退避循环掩盖                                                                                               |
| **Semgrep 自定义规则**               | [Semgrep Dataflow Docs](https://docs.semgrep.dev/writing-rules/data-flow/data-flow-overview)：AST 模式匹配 + 过程内数据流/污点追踪（跨文件需 Pro Engine）                                                                    | 可编写低成本启发式规则预警高风险形态（如循环 + `sleep`/`setTimeout` 包裹 `writeFile`/`rename`，或常量后缀 `.tmp` 写入） | 官方明示**无路径敏感性、无指针/别名分析、无完备性保证**，仅适合作为审查预警线索，不能判定协调是否充分或合法                                                                                                                       |

> **核心结论**：目前**没有任何开箱即用的主流静态分析工具**能可靠识别“用退避重试替代本地并发协调”、“跨 `await` 的文件 RMW 丢失更新”或“Promise 链队列 rejection 中毒/删键竞态”。这类缺陷在审查阶段必须依靠**高信号结构化红旗清单 + 杀手级追问**拦截。

### 二、面向人机评审的 7 大“脆皮异步写法”高信号红旗与杀手问题

无论是人类 Reviewer 还是 AI Code Reviewer，只要在 diff 中命中以下任意一条红旗，都应**立即停止常规风格细审**，逐一核验对应的必问杀手问题（Killer Review Questions）：

#### Red Flag 1：本地资源上的 Retry / Backoff / Sleep（"Retry-as-Lock"）

- **典型签名**：`for`/`while` 循环配合 `setTimeout` / `sleep` / `backoff` / `jitter` 包裹本地 `fs.*` 读写、本地 SQLite 操作或进程内状态更新，捕获 `EBUSY`、`EPERM`、`EACCES`、`ENOENT`、`SQLITE_BUSY` 或泛化 `catch (err)`。
- **必问杀手问题**：
  1. “这段重试防御的究竟是哪一个**不可控的外部瞬时故障**？为什么排除不了冲突本身？”
  2. “如果本进程同时发起两条对同一路径的调用，**把这段重试删掉会发生什么**？”
  3. “在退避等待的那几十毫秒里，如果另一条调用改写了文件，当前调用醒来重试后是正确合并还是**静默覆盖**？”
- **判定准绳**：依据底层协调协议而非“冲突是否发生在本地”本身做判断。当且仅当重试是在**缺乏充分互斥/条件校验的竞争上掩盖症状、或未重读基线而重放陈旧状态**时，以架构方案缺陷阻断并要求改用匹配的协调原语或事务边界；若本地有界等待建立在**可靠的锁、事务或条件写互斥协议之上**（例如 SQLite 跨连接写事务在 `busy_timeout` 下由锁协议保障排他性的等待），属于正当协调而非 Retry-as-Lock，应予放行。

#### Red Flag 2：跨 `await` 的无保护 Read-Modify-Write 与 Check-Then-Act

- **典型签名**：同一异步路径中先 `await readFile(p)` / `await stat(p)` / `await get(k)`，经计算或判断后再 `await writeFile(p, ...)` / `await unlink(p)` / `await set(k, ...)`，且外围既无覆盖全过程的互斥协调，也无条件版本检查。
- **必问杀手问题**：
  1. “读与写之间存在 `await` 挂起点——在此窗口内若另一条请求、定时器、重试或启动任务操作同一资源，谁阻止两次修改互相踩踏？”
  2. “调用方是否全部汇流到同一个协调所有者，还是存在绕过该函数的其他写入入口？”

#### Red Flag 3：重试未重读/重算（Stale-Payload Retry）

- **典型签名**：状态读取与新值构造发生在重试循环**外部**，循环体内部仅仅反复提交同一个已序列化的 `payload` / `nextState`；或者虽然捕获了冲突/忙错误，却没有重新加载基线状态并重新校验业务不变量。
- **必问杀手问题**：
  1. “假设第 1 次尝试失败是因为另一写者抢先提交了版本 $V_1$，第 2 次重试发出的是基于 $V_1$ 重算的新值，还是把基于 $V_0$ 算好的旧对象强行覆写上去？”
  2. “如果重试在更晚的合法提交之后才成功落盘，会不会把系统状态**静默回滚到旧版本**？”

#### Red Flag 4：固定 `.tmp` 文件名或原地截断覆盖写

- **典型签名**：直接 `writeFile(targetPath, data)` 覆盖持久状态文件；或写入 `${targetPath}.tmp` / `tmp.json` 等确定性固定临时路径后再 `rename`；或把临时文件建在 `os.tmpdir()`（可能与目标不在同一挂载点，触发 `EXDEV`）后 `rename`；或持久化关键状态未对临时文件 `fsync`。
- **必问杀手问题**：
  1. “两个并发写者是否会同时打开并互相破坏同一个 `.tmp` 文件？”
  2. “写到一半进程被杀、或者读者恰好并发 `readFile(targetPath)` 时，会不会读到 0 字节或半截损坏 JSON？”
  3. “临时目录和目标文件是否保证在同一挂载点？失败时是否清理唯一临时文件而不误删他人的文件？”

#### Red Flag 5：脆皮手写异步队列（Homegrown Promise-Queue Traps）

- **典型签名**：手写 `Map<string, Promise<unknown>>` 或数组队列做按 key 串行化。
- **必问杀手问题（五连击）**：
  1. **防中毒**：“前一个任务抛出异常（`reject`）时，存入 `Map` 的尾 Promise 是否已隔离错误，还是会导致该 key 后续全部任务永久级联失败？”
  2. **防竞态删键与泄漏**：“空闲键何时从 `Map` 删除？`finally` 删除前是否核验了 `map.get(key) === myTail`，防止删掉已排队的新任务导致并发击穿？”
  3. **有界性**：“当写入速率持续高于落盘速率时，队列上限在哪里？满载时返回什么结果？”
  4. **防重入死锁**：“队列回调内部有没有可能直接或间接再次调用同一 key 的入队入口？”
  5. **取消与关闭**：“排队等待中被 `AbortSignal` 取消的任务会不会在轮到它时仍执行写盘？优雅关闭时如何排空在途写？”

#### Red Flag 6：协调作用域与真实竞争者集合不匹配

- **典型签名**：用进程内 `Map`/Mutex 保护被多进程/CLI/集群 Worker 共享的磁盘文件；跨进程场景使用传统进程级 POSIX `fcntl` 锁而未隔离同进程内其他库对同一文件的 `open/close`；将跨进程锁加在随后会被 `rename` 替换的目标文件自身；在 SQLite 先读后写（RMW）并发事务中使用默认 `BEGIN`（`DEFERRED`）却指望 `PRAGMA busy_timeout` 消除 WAL 快照冲突（`SQLITE_BUSY_SNAPSHOT`）或回滚日志读升写死锁；或在 NFS 上开启 SQLite WAL 模式。
- **必问杀手问题**：
  1. “这把锁的可见域是否完整覆盖了生产中所有可能写入该资源的进程、Worker 和外部工具？”
  2. “如果采用了原子 `rename`，跨进程锁锁的是独立稳定的锁文件，还是那个会被替换掉 inode 的数据文件？”
  3. “如果是 SQLite 已知先读后写的事务，是否以 `BEGIN IMMEDIATE` 尽早获取写者准入（写优先首句即写的 `DEFERRED` 事务除外）并避开了网络文件系统？”

#### Red Flag 7：“合规外观陷阱”（Well-Formatted Retry Masquerading as Architecture）

- **典型签名**：diff 中出现一段结构整洁、带 `MAX_RETRIES`、指数退避、jitter、`AbortSignal` 与注释的通用 `withRetry()` 包装器，且测试仅验证了“重试第 2 次成功”或“并发跑不报错”。
- **必问杀手问题**：
  1. “把 `MAX_RETRIES`、backoff、jitter 全都当成合格前提之后，**先把问题拉回架构层**：这个调用点本身到底该不该靠重试来解决冲突？”
  2. “新增并发测试断言的是**精确终值与快照完整性**，还是仅仅断言‘没有抛异常’？”

---

## 第六部分：本仓库现有知识库与评审清单的覆盖与缺口盘点（仅盘点，不预设改动方案）

以下盘点基于对本仓库基线 [knowledge-base 插件](../../plugins/knowledge-base/README.md)下相关规范与清单的逐字核查，严格区分**已扎实覆盖的既有优势**与**对照一手证据暴露的真实盲区**。

### 一、本仓库已有的成熟覆盖（强项）

1. **重叠变更准入与一般并发原则已具备高水准骨架**：
   - [Admitting overlapping mutations](../../plugins/knowledge-base/knowledge/software-design/overlapping-mutation-admission.md) 系统建立了三边界建模（`operation identity`、`conflict domain`、`ingress set`，参见[#establish-identity-conflict-and-ingress](../../plugins/knowledge-base/knowledge/software-design/overlapping-mutation-admission.md#establish-identity-conflict-and-ingress)）、六类显式准入矩阵（`Start`/`Join`/`Reject`/`Skip`/`Queue`/`Supersede`，参见[#define-an-explicit-admission-matrix](../../plugins/knowledge-base/knowledge/software-design/overlapping-mutation-admission.md#define-an-explicit-admission-matrix)）、进程内锁不能跨进程的声明（[#make-admission-and-ownership-effective](../../plugins/knowledge-base/knowledge/software-design/overlapping-mutation-admission.md#make-admission-and-ownership-effective)）以及 fencing token / generation 防陈旧执行覆盖（[#prevent-stale-executions-from-affecting-newer-work](../../plugins/knowledge-base/knowledge/software-design/overlapping-mutation-admission.md#prevent-stale-executions-from-affecting-newer-work)）。
   - [Shared-state concurrency](../../plugins/knowledge-base/knowledge/software-design/shared-state-concurrency.md) 严谨覆盖了跨挂起点交错、完整状态转换保护、独立限制执行并发度与等待队列容量（[#bound-demand-on-shared-resources](../../plugins/knowledge-base/knowledge/software-design/shared-state-concurrency.md#bound-demand-on-shared-resources)）、死锁/饥饿/活锁分析与“重试可能诱发活锁或加重竞争”（[#make-resource-acquisition-support-progress](../../plugins/knowledge-base/knowledge/software-design/shared-state-concurrency.md#make-resource-acquisition-support-progress)），以及优雅关闭排空（[#complete-blocked-participants-during-shutdown](../../plugins/knowledge-base/knowledge/software-design/shared-state-concurrency.md#complete-blocked-participants-during-shutdown)）。
   - [Failure and recovery in externally observable operations](../../plugins/knowledge-base/knowledge/software-design/operation-failure-and-recovery.md#make-recovery-a-supported-path) 明确了“重复同一动作仅在条件变化或操作契约保证重复安全时有意义”。
2. **路径名身份、TOCTOU 与 Node.js 异步文件执行模型已建立清晰基础**：
   - [Pathnames and filesystem resource identity](../../plugins/knowledge-base/knowledge/filesystems/pathnames-and-resource-identity.md) 与 [Node.js filesystem identity primitives](../../plugins/knowledge-base/knowledge/nodejs/filesystem-identity-primitives.md) 对路径查表与对象身份分离、`FileHandle` 绑定、句柄拥有权、`O_CREAT | O_EXCL` 及受控交错测试覆盖非常严谨，并在[#match-coordination-to-every-competing-actor](../../plugins/knowledge-base/knowledge/filesystems/pathnames-and-resource-identity.md#match-coordination-to-every-competing-actor)强调进程内互斥锁不能排除外部进程。
   - [Asynchronous Node.js filesystem APIs](../../plugins/knowledge-base/knowledge/nodejs/asynchronous-filesystem-apis.md#coordinate-overlapping-asynchronous-work) 明确指出了把 `*Sync` 迁往 `node:fs/promises` 时新增 `await` 挂起点引发的目录扫描/删除重叠风险，以及 libuv 线程池饱和与反 `*Sync` 误用。
3. **确定性测试屏障与禁用 `sleep` 已形成完整规范**：
   - [JavaScript Promise coordination](../../plugins/knowledge-base/knowledge/javascript/promises.md#force-ordering-with-promise-barriers-in-tests) 规范了 `Promise.withResolvers()` 测试屏障与 `Promise.allSettled()` 完成屏障；
   - [Trustworthy test execution](../../plugins/knowledge-base/knowledge/software-testing/trustworthy-test-execution.md#synchronize-on-evidence) 严格禁用固定 `sleep` 替代证据同步，且在[#own-execution-inputs](../../plugins/knowledge-base/knowledge/software-testing/trustworthy-test-execution.md#own-execution-inputs)中已为测试清理场景写出高度准确的直觉原则：_"After those actors have settled, use bounded platform-supported retry only for documented transient cleanup failures; retry does not repair an active-writer race."_

### 二、对照一手证据暴露的六项精准缺口

| 缺口编号 | 所属侧别                                         | 涉及文件与精确位置                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | 当前现状                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 真实盲区与失效机制                                                                                                                                                                                                                                                                                                                                                                                 |
| -------- | ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **G-C1** | **审查侧（最直接盲区）**                         | [Reliability and operations checklist](../../plugins/knowledge-base/references/code-review/checklists/reliability-and-operations.md)（[What to inspect](../../plugins/knowledge-base/references/code-review/checklists/reliability-and-operations.md#what-to-inspect)、[Defect signals](../../plugins/knowledge-base/references/code-review/checklists/reliability-and-operations.md#defect-signals) 与 [Severity calibration](../../plugins/knowledge-base/references/code-review/checklists/reliability-and-operations.md#severity-calibration)） | 基线清单已要求追踪 `lock/lease/transaction scopes`，并在并发条目中列出了 `TOCTOU windows`、`stale reads/writes`、`non-atomic multi-step updates`、`lost updates`；在重试条目中列出了 `missing timeout/cancellation/retry bounds`、`unbounded retries lacking backoff/jitter or causing retry storms` 与 `string-matched retryability`。                                                                                                                  | 尽管基线清单已具备不变量层面的并发保护（不安全的陈旧载荷重试在原则上即违背 `stale writes`/`non-atomic updates`/`lost updates`），但其重试检查条文**缺少面向“合规外观陷阱”的显式诊断线索**：未直接提醒审阅者先追问“竞争是否已获可靠协调”再审重试细节，也未将“形式规范的有上限+指数退避+jitter 包裹本地竞争或重放未重读基线状态”标为高优先级深挖红旗，实战中容易在看到完整重试卫生指标后止步。       |
| **G-C2** | **审查侧（Pass 2 宏观与 Pass 3 衔接）**          | 解耦前 Pass 2 宏观设计参考（6 镜头；后经 [ADR 0001](../adr/0001-decouple-review-workflows-from-shared-criteria.md) 解耦为 [direction-criteria.md](../../plugins/knowledge-base/references/code-review/direction-criteria.md)、[design-lenses.md](../../plugins/knowledge-base/references/code-review/design-lenses.md) 与 [change-review-grounding.md](../../plugins/knowledge-base/references/code-review/change-review-grounding.md)）、[Correctness checklist](../../plugins/knowledge-base/references/code-review/checklists/correctness.md)    | 当时 Pass 2 聚焦必要性、范围、复用、过/欠工程、防御比例与测试诚实度；Pass 3 [Correctness checklist](../../plugins/knowledge-base/references/code-review/checklists/correctness.md) 关注局部逻辑、探索残留与绕路工作区补丁。                                                                                                                                                                                                                              | **缺少将“用重试/sleep 症状掩盖替代正确并发协调原语或存储引擎升级”识别为宏观方案错误（触发 Pass 2 架构阻断与 Scoped Early-Exit）的显式锚点**，容易使该缺陷滑落到 Pass 3 被当成“调优退避参数”的局部问题。                                                                                                                                                                                            |
| **G-C3** | **知识侧（单文件原子持久化与跨进程锁空白）**     | [Pathnames and filesystem resource identity](../../plugins/knowledge-base/knowledge/filesystems/pathnames-and-resource-identity.md)（[Scope](../../plugins/knowledge-base/knowledge/filesystems/pathnames-and-resource-identity.md#scope)）、[Node.js filesystem identity primitives](../../plugins/knowledge-base/knowledge/nodejs/filesystem-identity-primitives.md)、[Filesystems Handbook](../../plugins/knowledge-base/skills/ask-kb/references/handbook-filesystems.md)                                                                       | 两份文件系统知识文档均将 `filesystem-specific atomicity guarantees` 与 `application storage policy` 显式划在各自 [Scope](../../plugins/knowledge-base/knowledge/filesystems/pathnames-and-resource-identity.md#scope) 之外；Handbook 当前仅路由路径长度、路径身份、原生命令与 Node.js API 选择。                                                                                                                                                         | **全库缺失“单文件并发/崩溃安全写入与跨进程文件并发”权威知识落点**：包括同目录唯一临时文件 → `fsync` → `rename` → 目录 `fsync` 完整协议、固定 `.tmp` 竞态、**POSIX vs. Windows `rename` 共享冲突不对称性**、“原子 `rename` 不防 RMW 丢失更新”的红线、OS 文件锁陷阱（POSIX `fcntl` `close()` 清锁、`flock` 非原子升级、锁文件必须独立于被替换数据文件），以及 Windows 外部杀软窄重试的严格分层条件。 |
| **G-C4** | **知识侧（进程内异步原语陷阱与存储升级临界点）** | [Shared-state concurrency](../../plugins/knowledge-base/knowledge/software-design/shared-state-concurrency.md)、[Admitting overlapping mutations](../../plugins/knowledge-base/knowledge/software-design/overlapping-mutation-admission.md)、[Asynchronous Node.js filesystem APIs](../../plugins/knowledge-base/knowledge/nodejs/asynchronous-filesystem-apis.md)                                                                                                                                                                                  | 抽象原则与准入矩阵扎实，提及 `Queue`/`Join`/`Supersede` 与有界 backlog，但停留在机制类别层。                                                                                                                                                                                                                                                                                                                                                             | **缺少高频落地实现与选型的防踩坑细则**：① 未覆盖手写按 key 异步队列的五大经典故障（Promise 链 rejection 永久中毒、空闲键 `finally` 误删竞态、无界积压、同 key 重入自锁、取消与排空）；② 未对比 FIFO 队列 vs. 单写者 Coalescing 合并 vs. Singleflight 与 RWLock 死锁边界；③ 未定义“本地平面文件并发写何时应升级至 SQLite（WAL + `BEGIN IMMEDIATE` + `busy_timeout`，禁 NFS）”的工程判据。           |
| **G-C5** | **开发侧（Stop-and-Ask 触发与 Handbook 路由）**  | [Independent collaboration](../../plugins/knowledge-base/references/foundation/independent-collaboration.md)（[Investigate in proportion to the decision](../../plugins/knowledge-base/references/foundation/independent-collaboration.md#investigate-in-proportion-to-the-decision)、[Own the next step](../../plugins/knowledge-base/references/foundation/independent-collaboration.md#own-the-next-step)）、[Software engineering Handbook](../../plugins/knowledge-base/skills/ask-kb/references/handbook-software-engineering.md)             | 协作基础仅给出通用的“未决关键前提或重要权衡应交回决策者”；[Asynchronous and concurrent behavior](../../plugins/knowledge-base/skills/ask-kb/references/handbook-software-engineering.md#asynchronous-and-concurrent-behavior) 在软件工程 Handbook 中为条件包，且生产期关于重试边界的原则散落在[Trustworthy test execution](../../plugins/knowledge-base/knowledge/software-testing/trustworthy-test-execution.md#own-execution-inputs)的测试清理段落中。 | **开发期缺少面向异步文件/状态竞争的显式 Stop-and-Ask 边界与“禁止重试替代协调”强约束**：当任务只是“加一个异步读/写 JSON 文件功能”时，Agent 未必意识到跨进程作用域或冲突语义属于高后果欠定义契约，也不会自然将测试清理文档中的“retry does not repair an active-writer race”泛化到生产写路径。                                                                                                        |
| **G-C6** | **测试验证侧（假绿并发断言盲区）**               | [Shared-state concurrency](../../plugins/knowledge-base/knowledge/software-design/shared-state-concurrency.md#exercise-the-relevant-interleavings)、[Admitting overlapping mutations](../../plugins/knowledge-base/knowledge/software-design/overlapping-mutation-admission.md#review-and-test-the-selected-contract)、[JavaScript Promise coordination](../../plugins/knowledge-base/knowledge/javascript/promises.md#force-ordering-with-promise-barriers-in-tests)                                                                               | 完整说明了如何用受控屏障构造交错并断言准入结果与副作用次数。                                                                                                                                                                                                                                                                                                                                                                                             | **尚未显式警告“仅断言并发调用不抛错会系统性漏报 Lost Updates 与 Torn Reads”**，也未点明“内存数据竞争检测器（如 Go `-race`）抓不到跨文件/外部存储业务层 RMW 竞态”的验证边界，以及对按 key 队列 rejection 恢复、删键竞态与撕裂读快照合法性的针对性测试模式。                                                                                                                                         |

---

## 供后续设计讨论的开放问题

为支撑后续设计讨论（不预设最终修改方案），以下五项架构权衡值得重点拍板：

1. **生产级“禁止 Retry-as-Lock + 合法重试与有界等待边界”的单一权威归属**：应放入 [Shared-state concurrency](../../plugins/knowledge-base/knowledge/software-design/shared-state-concurrency.md) / [Admitting overlapping mutations](../../plugins/knowledge-base/knowledge/software-design/overlapping-mutation-admission.md)，还是单独沉淀为一份聚焦重试语义与协调边界的 Knowledge 单元（同时在 [Reliability and operations checklist](../../plugins/knowledge-base/references/code-review/checklists/reliability-and-operations.md) 中建立对应的审查红旗）？
2. **文件并发写入、原子替换与跨进程锁的归属切分**：单文件崩溃安全写入协议（Temp + `fsync` + `rename` + 目录 `fsync`）、POSIX/Windows 冲突不对称、OS 锁陷阱与 SQLite 升级边界，是作为 [Filesystems Handbook](../../plugins/knowledge-base/skills/ask-kb/references/handbook-filesystems.md) 下新增的独立 Knowledge 叶子，还是拆分为“文件系统持久化原子性与锁”与“嵌入式事务存储升级边界”两个独立关注点（并兼顾每篇 ≤ 20,480 UTF-8 字节的文档体积上限）？
3. **按 key 异步队列陷阱的语言无关性 vs. 运行时具体性**：`Promise` 链 rejection 中毒与 `Map` 空闲删键竞态既具通用异步队列概念，又在 JS/TS 中呈现高度具体的语法形态——应归属 [JavaScript Promise coordination](../../plugins/knowledge-base/knowledge/javascript/promises.md)、[Shared-state concurrency](../../plugins/knowledge-base/knowledge/software-design/shared-state-concurrency.md)，还是两者分别承担抽象不变量与 JS/TS 具象映射？
4. **审查流水线中 Retry-as-Lock 的严重度定级与 Pass 2 / Pass 3 分工**：对“本地文件/共享状态上用退避重试替代串行协调（伴随可达丢失更新或撕裂读写）”是否应在解耦前 Pass 2 宏观设计审查（现行方向与设计层分别归属 [direction-criteria.md](../../plugins/knowledge-base/references/code-review/direction-criteria.md) 与 [design-lenses.md](../../plugins/knowledge-base/references/code-review/design-lenses.md)，见 [ADR 0001](../adr/0001-decouple-review-workflows-from-shared-criteria.md)）直接作为架构级阻断触发 Scoped Early-Exit，还是由 Pass 3 [Reliability and operations checklist](../../plugins/knowledge-base/references/code-review/checklists/reliability-and-operations.md) 捕获后经 Pass 3b 根因综合升级？
5. **开发期 Stop-and-Ask 的克制尺度**：如何界定“必须暂停询问用户（如跨进程作用域、冲突覆盖 vs. 排队、是否引入 SQLite）”的触发条件，既杜绝 Agent 静默写退避循环，又避免在显而易见的单进程内部缓存/配置写入上过度发问打断工作流？

---

## 参考文献汇总

### 一、重试、退避、级联失效与亚稳态故障

- Brooker, M. (2015). _Exponential Backoff and Jitter_. **AWS Architecture Blog**. [https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/)
- Brooker, M. (2019). _Timeouts, retries, and backoff with jitter_. **Amazon Builders' Library**. [https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/)
- Bronson, N., Aghayev, A., Charapko, A., & Zhu, T. (2021). _Metastable Failures in Distributed Systems_. **Proceedings of the 18th Workshop on Hot Topics in Operating Systems (HotOS '21)**, pp. 221–227. DOI: `10.1145/3458336.3465286`. [https://dl.acm.org/doi/epdf/10.1145/3458336.3465286](https://dl.acm.org/doi/epdf/10.1145/3458336.3465286)
- Fielding, R., Nottingham, M., & Reschke, J. (Eds.). (2022). _RFC 9110: HTTP Semantics_ (Section 13.1.1 `If-Match`, Section 15.5.13 `412 Precondition Failed`). **IETF Standards Track**. [https://www.rfc-editor.org/rfc/rfc9110.html](https://www.rfc-editor.org/rfc/rfc9110.html)
- Google SRE Book. _Chapter 22: Addressing Cascading Failures_. [https://sre.google/sre-book/addressing-cascading-failures/](https://sre.google/sre-book/addressing-cascading-failures/)（注：本环境直连出现传输层失败，文中仅引核自官方索引原文摘录的级联放大与 retry budget 结论）
- Huang, L., Magnusson, M., Muralikrishna, A. B., Estyak, S., Isaacs, R., Aghayev, A., Zhu, T., & Charapko, A. (2022). _Metastable Failures in the Wild_. **16th USENIX Symposium on Operating Systems Design and Implementation (OSDI '22)**, pp. 73–90. [https://www.usenix.org/conference/osdi22/presentation/huang-lexiang](https://www.usenix.org/conference/osdi22/presentation/huang-lexiang)

### 二、操作系统、文件系统、运行时与嵌入式数据库一手规范

- Git Project. _Windows compatibility layer (`compat/mingw.c`)_. [https://github.com/git/git/blob/master/compat/mingw.c](https://github.com/git/git/blob/master/compat/mingw.c)
- Go `x/sync` Project. _Package `singleflight` documentation_. [https://pkg.go.dev/golang.org/x/sync/singleflight](https://pkg.go.dev/golang.org/x/sync/singleflight)
- libuv Project. _Windows filesystem and error translation (`src/win/fs.c`, `src/win/error.c`)_. [https://github.com/libuv/libuv/blob/v1.x/src/win/fs.c](https://github.com/libuv/libuv/blob/v1.x/src/win/fs.c) / [https://github.com/libuv/libuv/blob/v1.x/src/win/error.c](https://github.com/libuv/libuv/blob/v1.x/src/win/error.c)
- Linux man-pages 6.20. _`rename(2)`_, _`fsync(2)`_, _`open(2)`_, _`flock(2)`_, _`fcntl(2)`_, _`fcntl_locking(2)` (`F_SETLK` / `F_OFD_SETLK`)_. [https://man7.org/linux/man-pages/man2/rename.2.html](https://man7.org/linux/man-pages/man2/rename.2.html) / [fsync(2)](https://man7.org/linux/man-pages/man2/fsync.2.html) / [open(2)](https://man7.org/linux/man-pages/man2/open.2.html) / [flock(2)](https://man7.org/linux/man-pages/man2/flock.2.html) / [F_SETLK(2const)](https://man7.org/linux/man-pages/man2/F_SETLK.2const.html)
- Microsoft Learn. _Win32 API: `CreateFileW`_, _`MoveFileExW`_, _`ReplaceFileW`_, _`FILE_RENAME_INFO`_, _`LockFileEx`_. [https://learn.microsoft.com/en-us/windows/win32/api/fileapi/nf-fileapi-createfilew](https://learn.microsoft.com/en-us/windows/win32/api/fileapi/nf-fileapi-createfilew) / [MoveFileExW](https://learn.microsoft.com/en-us/windows/win32/api/winbase/nf-winbase-movefileexw) / [ReplaceFileW](https://learn.microsoft.com/en-us/windows/win32/api/winbase/nf-winbase-replacefilew) / [FILE_RENAME_INFO](https://learn.microsoft.com/en-us/windows/win32/api/winbase/ns-winbase-file_rename_info) / [LockFileEx](https://learn.microsoft.com/en-us/windows/win32/api/fileapi/nf-fileapi-lockfileex)
- Node.js Documentation. _File system (`node:fs` / `node:fs/promises`)_. [https://nodejs.org/api/fs.html](https://nodejs.org/api/fs.html)（原始 Markdown 源：[https://nodejs.org/api/fs.md](https://nodejs.org/api/fs.md)）
- Pillai, T. S., Chidambaram, V., Alagappan, R., Al-Kiswany, S., Arpaci-Dusseau, A. C., & Arpaci-Dusseau, R. H. (2014). _All File Systems Are Not Created Equal: On the Complexity of Crafting Crash-Consistent Applications_. **11th USENIX Symposium on Operating Systems Design and Implementation (OSDI '14)**, pp. 433–448. [https://www.usenix.org/conference/osdi14/technical-sessions/presentation/pillai](https://www.usenix.org/conference/osdi14/technical-sessions/presentation/pillai)
- SQLite Documentation. _Atomic Commit In SQLite_, _Write-Ahead Logging_, _Isolation In SQLite_, _Transaction_, _Result and Error Codes (`SQLITE_BUSY_SNAPSHOT`)_, _Appropriate Uses For SQLite_, _How To Corrupt An SQLite Database File_, _File Locking And Concurrency In SQLite Version 3_, _`sqlite3_busy_handler`_, _`sqlite3_busy_timeout`_, _Standard File Control Opcodes (`SQLITE_FCNTL_WIN32_AV_RETRY`)_. [https://www.sqlite.org/atomiccommit.html](https://www.sqlite.org/atomiccommit.html) / [wal.html](https://www.sqlite.org/wal.html) / [isolation.html](https://www.sqlite.org/isolation.html) / [lang_transaction.html](https://www.sqlite.org/lang_transaction.html) / [rescode.html#busy_snapshot](https://www.sqlite.org/rescode.html#busy_snapshot) / [whentouse.html](https://www.sqlite.org/whentouse.html) / [howtocorrupt.html](https://www.sqlite.org/howtocorrupt.html) / [lockingv3.html](https://www.sqlite.org/lockingv3.html) / [busy_handler.html](https://www.sqlite.org/c3ref/busy_handler.html) / [busy_timeout.html](https://www.sqlite.org/c3ref/busy_timeout.html) / [c_fcntl_begin_atomic_write.html](https://www.sqlite.org/c3ref/c_fcntl_begin_atomic_write.html)
- The Open Group. _POSIX.1-2024 (Base Specifications Issue 8): `<fcntl.h>` (`F_OFD_GETLK` / `F_OFD_SETLK` / `F_OFD_SETLKW`)_. [https://pubs.opengroup.org/onlinepubs/9799919799.2024edition/basedefs/fcntl.h.html](https://pubs.opengroup.org/onlinepubs/9799919799.2024edition/basedefs/fcntl.h.html)
- Tokio Project. _`tokio::runtime` & `tokio::sync::RwLock` documentation_. [https://docs.rs/tokio/latest/tokio/runtime/index.html](https://docs.rs/tokio/latest/tokio/runtime/index.html) / [https://docs.rs/tokio/latest/tokio/sync/struct.RwLock.html](https://docs.rs/tokio/latest/tokio/sync/struct.RwLock.html)

### 三、AI 并发代码生成、症状掩盖、澄清提问与代码审查盲区实证

- Bacchelli, A., & Bird, C. (2013). _Expectations, Outcomes, and Challenges of Modern Code Review_. **35th International Conference on Software Engineering (ICSE 2013)**, pp. 712–721. [http://sback.it/publications/icse2013.pdf](http://sback.it/publications/icse2013.pdf)
- Behrang, F., Zhang, Z., Saioc, G.-V., Liu, P., & Chabbi, M. (2025). _DR.FIX: Automatically Fixing Data Races at Industry Scale_. **PLDI 2025** (arXiv:2504.15637). [https://arxiv.org/abs/2504.15637](https://arxiv.org/abs/2504.15637)
- Berndt, A., Bekmyradov, V., Gemulla, R., Kessel, M., Bach, T., & Baltes, S. (2026). _Can We Classify Flaky Tests Using Only Test Code? An LLM-Based Empirical Study_. **SANER-RENE 2025** (arXiv:2602.05465). [https://arxiv.org/abs/2602.05465](https://arxiv.org/abs/2602.05465)
- Edwards, N., & Schuster, S. (2026). _Ask or Assume? Uncertainty-Aware Clarification-Seeking in Coding Agents_. **EMNLP 2026** (arXiv:2603.26233). [https://arxiv.org/abs/2603.26233](https://arxiv.org/abs/2603.26233)
- Huang, J., Mahmud, T., Pasareanu, C., & Yang, G. (2026). _CONCUR: Benchmarking LLMs for Concurrent Code Generation_. arXiv:2603.03683. [https://ar5iv.labs.arxiv.org/html/2603.03683](https://ar5iv.labs.arxiv.org/html/2603.03683)
- Jain, R., & Purandare, R. (2025). _Assessing Large Language Models in Comprehending and Verifying Concurrent Programs across Memory Models_. arXiv:2501.14326. [https://arxiv.org/abs/2501.14326](https://arxiv.org/abs/2501.14326)
- Luo, Q., Hariri, F., Eloussi, L., & Marinov, D. (2014). _An Empirical Analysis of Flaky Tests_. **22nd ACM SIGSOFT International Symposium on the Foundations of Software Engineering (FSE 2014)**, pp. 643–653. DOI: `10.1145/2635868.2635920`. [https://dl.acm.org/doi/epdf/10.1145/2635868.2635920](https://dl.acm.org/doi/epdf/10.1145/2635868.2635920)
- Rajan, S. (2026). _Auditing Reward Hackability in Code RL Training Environments_. arXiv:2606.16062v4. [https://arxiv.org/abs/2606.16062](https://arxiv.org/abs/2606.16062)
- Vijayvargiya, S., Zhou, X., Yerukola, A., Sap, M., & Neubig, G. (2026). _Ambig-SWE: Interactive Agents to Overcome Underspecificity in Software Engineering_. **ICLR 2026** (arXiv:2502.13069). [https://arxiv.org/abs/2502.13069](https://arxiv.org/abs/2502.13069)
- Wu, J. J., & Fard, F. H. (2025). _HumanEvalComm: Benchmarking the Communication Competence of Code Generation for LLMs and LLM Agent_. **ACM TOSEM** (arXiv:2406.00215). [https://arxiv.org/abs/2406.00215](https://arxiv.org/abs/2406.00215)
- Zhang, L., Yu, Y., Yu, M., Guo, X., Zhuang, Z., Rong, G., Shao, D., Shen, H., Kuang, H., Li, Z., Wang, B., Zhang, G., Xiang, B., & Xu, X. (2026). _AACR-Bench: Evaluating Automatic Code Review with Holistic Repository-Level Context_. arXiv:2601.19494. [https://arxiv.org/abs/2601.19494](https://arxiv.org/abs/2601.19494)
- Zhong, S., Noei, S., Zou, Y., & Adams, B. (2026). _Human-AI Synergy in Agentic Code Review_. arXiv:2603.15911. [https://arxiv.org/abs/2603.15911](https://arxiv.org/abs/2603.15911)

### 四、确定性并发测试与静态分析工具一手文档

- CodeQL Documentation. _Potential file system race condition (`js/file-system-race`)_ & _Time-of-check time-of-use filesystem race condition (`cpp/toctou-race-condition`)_. [https://codeql.github.com/codeql-query-help/javascript/js-file-system-race/](https://codeql.github.com/codeql-query-help/javascript/js-file-system-race/) / [cpp/toctou-race-condition](https://codeql.github.com/codeql-query-help/cpp/cpp-toctou-race-condition/)
- ESLint Documentation. _`require-atomic-updates`_. [https://eslint.org/docs/latest/rules/require-atomic-updates](https://eslint.org/docs/latest/rules/require-atomic-updates)
- Go Documentation. _Data Race Detector_ & _`cmd/vet`_. [https://go.dev/doc/articles/race_detector](https://go.dev/doc/articles/race_detector) / [https://pkg.go.dev/cmd/vet](https://pkg.go.dev/cmd/vet)
- Loom Project (`tokio-rs/loom`). _Crate `loom` documentation_. [https://docs.rs/loom/latest/loom/](https://docs.rs/loom/latest/loom/)
- Norris, B., & Demsky, B. (2013). _CDSChecker: Checking Concurrent Data Structures Written with C/C++ Atomics_. **ACM OOPSLA 2013**, pp. 131–150. DOI: `10.1145/2509136.2509514`. [https://dl.acm.org/doi/epdf/10.1145/2509136.2509514](https://dl.acm.org/doi/epdf/10.1145/2509136.2509514)
- Rust Clippy Project. _`await_holding_lock` lint implementation (`clippy_lints/src/await_holding_invalid.rs`)_. [https://github.com/rust-lang/rust-clippy/blob/master/clippy_lints/src/await_holding_invalid.rs](https://github.com/rust-lang/rust-clippy/blob/master/clippy_lints/src/await_holding_invalid.rs)
- Semgrep Documentation. _Dataflow analysis engine overview_. [https://docs.semgrep.dev/writing-rules/data-flow/data-flow-overview](https://docs.semgrep.dev/writing-rules/data-flow/data-flow-overview)
- Zhou, J., Xu, M., Shraer, A., Namasivayam, B., Miller, A., Tschannen, E., Atherton, S., Beamon, A. J., Sears, R., Leach, J., Rosenthal, D., Dong, X., Wilson, W., Collins, B., Scherer, D., Grieser, A., Liu, Y., Moore, A., Muppana, B., Su, X., & Yadav, V. (2021). _FoundationDB: A Distributed Unbundled Transactional Key Value Store_. **ACM SIGMOD 2021**, pp. 2653–2666. DOI: `10.1145/3448016.3457559`. [https://dl.acm.org/doi/epdf/10.1145/3448016.3457559](https://dl.acm.org/doi/epdf/10.1145/3448016.3457559)
