# Dockerfile 架构、多镜像构建组织与开发审查最佳实践的一手证据调查

**核心结论**：避免复杂容器构建退化为单体“意大利面条（spaghetti）”`Dockerfile`，不能靠事后用 linter 修补零散语法，而应把构建视作**有向无环图（DAG）与独立变更边界的组合**。在 [BuildKit](https://docs.docker.com/build/buildkit/) 模型下，同一源码树与共享产物衍生的多变体（如 `base` → `deps` → `build` → `dev`/`test`/`prod`）适合放在**单个多阶段 `Dockerfile`** 中，通过命名阶段、`--target` 按需惰性求值与条件阶段分发（`FROM base-${VARIANT}`）消除 `RUN` 内的 `if/else` 分支面条；而生命周期、基础运行时、依赖树或构建上下文独立的服务与镜像，应拆分为**多个 `Dockerfile`**，借助 [Docker Buildx Bake](https://docs.docker.com/build/bake/reference/)（`group`、`inherits`、`matrix`、`contexts = { base = "target:..." }`）、[Named Build Contexts（`--build-context`）](https://github.com/docker/buildx/blob/master/docs/reference/buildx_build.md) 与专属 `<dockerfile>.dockerignore` 共享资产并消除复制粘贴。

**静态检查与架构审查职责分离**：确定性工具（`docker build --check`、Hadolint + ShellCheck、Trivy、Dockle）适合拦截语法、管道吞错、隐式 `root`、包缓存遗留和敏感信息误用；但经验研究表明，仅做单指令异味修补带来的收益远小于阶段提取等结构级重构，且 AI/LLM 在无上下文反馈时生成或重构 `Dockerfile` 的主要失败来源是**构建上下文路径误判、交互试错导致的状态污染与依赖漂移**。因此，面向人类与 Agent 的开发和审查指导应把重点放在**阶段边界与多文件拆分判断、脚本外提与零层挂载、BuildKit 原生机制替换脆弱 hack，以及安全与可复现供应链基线**。

本调查完成于 **2026-12-19**，旨在为后续知识库（KB）编写与审查指导提供一手证据基础，不预设本仓库最终产物形态或目录布局；关于通用代码拆分与审查责任边界，可对照[大文件、内聚性与代码审查调查](large-file-cohesion-and-splitting-in-code-review.md)。

## 证据强度速览

| 命题                                                                                           | 证据状态                                                       | 关键边界与前提                                                                                                                                                                                                                                                         |
| ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| BuildKit 按 `--target` 惰性裁剪并并发求解无依赖阶段，单文件多阶段可承载共享产物变体            | **官方架构文档与前端规范直接支持**                             | 仅适用于 BuildKit（Linux 容器默认）；legacy builder 会顺序执行 `--target` 之前的全部阶段。                                                                                                                                                                             |
| 跨服务 / 独立生命周期的多个 `Dockerfile` 可用 Bake 目标上下文与 `--build-context` 组合去重     | **官方 Buildx / Bake / Compose 规范直接支持**                  | 官方明确建议能合并为单文件多阶段时优先单文件，仅在难以合并时用 `target:` 跨文件串联。                                                                                                                                                                                  |
| 用 `ARG` + 条件阶段分发（`FROM base-${VARIANT}`）替代 `RUN` 内 `if/else` 改善缓存与指令表达力  | **BuildKit 源码实践与维护者说明支持**                          | `ARG` 必须在首个 `FROM` 前的全局作用域声明；若变体组合过多仍可能造成阶段膨胀，应改用 Bake `matrix` 或独立文件。                                                                                                                                                        |
| 复杂 `RUN` 逻辑应在“审阅透明度”与“脚本可测试/可 lint 性”之间按镜像定位权衡                     | **官方最佳实践与 Official Images 评审指南共同确立张力**        | 官方基础镜像反对用黑盒安装脚本隐藏构建细节；应用镜像的复杂构建脚本可用 `RUN --mount=type=bind` 零层执行，运行时入口脚本宜独立并通过 `exec "$@"` 移交 PID 1。                                                                                                           |
| “把所有命令塞进单个超大 `RUN` 以减少层数”在现代 BuildKit/OCI 下已过时或被误用                  | **OCI 规范、OverlayFS 文档与现代 Docker 最佳实践支持**         | `LABEL`/`ENV`/`CMD`/`USER` 仅写入元数据（`empty_layer: true`），而 `WORKDIR` 在目标目录不存在时会创建目录改变文件系统；同时 `apt-get update && install && rm` 仍需同层合并以保证缓存一致性与避免下层残留，且 `overlay2` 存在 128 下层上限及 `copy_up` 整文件复制成本。 |
| BuildKit 挂载（`cache`/`bind`/`secret`/`ssh`）与 `COPY --link`/`--parents` 可消除常见脆弱 hack | **官方 Dockerfile 规范与 BuildKit PR 直接支持**                | `type=cache` 仅存构建器本地而非 `--cache-to`；`COPY --link` 禁止跟随目标符号链接且 `--chown` 须用数字 UID/GID；`COPY --parents` 于 BuildKit `v0.26.0`（2025-11）方自 `labs` 转稳。                                                                                     |
| 最小化运行时镜像、非 `root`、exec 形式 PID 1 与摘要固定可显著降低攻击面与运行时故障            | **官方 Docker/K8s/OCI/Distroless 文档与 NIST SP 800-190 支持** | `HEALTHCHECK` 在 OCI 配置中仅为保留字段且被 Kubernetes 忽略；静态固定过旧标签若无自动更新闭环反而会引发依赖兼容失败。                                                                                                                                                  |
| 结构级重构（如多阶段提取）对镜像体积与可维护性的收益远高于单行异味修补                         | **2025 年实证研究支持（600 个开源 Dockerfile）**               | 同时观察到体积缩小与构建耗时/可读性间存在实证权衡；LLM 零样本重构编译通过率仅 38%，半数以上失败源于构建上下文路径错误。                                                                                                                                                |
| AI Agent 会系统性产出“多镜像单体意大利面条 Dockerfile”                                         | **间接证据与生成失败模式支持；专项受控实证不足**               | 2025–2026 研究证实了 LLM 直接生成 Dockerfile 的上下文错误、试错状态污染与高警告数，但尚无受控基准专门对比 Agent 生成单体多镜像 Dockerfile 与多文件 Bake 架构的长期维护差异。                                                                                           |

## 调查范围与证据边界

1. **一手资料类别**。本调查仅采信四类一手权威来源，排除二次博客与转载汇总：
   - **官方规范与产品文档**：Docker Build / BuildKit / Buildx Bake 文档（`docs.docker.com`）、[BuildKit Dockerfile 前端规范](https://github.com/moby/buildkit/blob/master/frontend/dockerfile/docs/reference.md)及仓库源码、[Buildx CLI 参考](https://github.com/docker/buildx/blob/master/docs/reference/buildx_build.md)、[Compose Build 规范](https://github.com/compose-spec/compose-spec/blob/main/build.md)、[OCI Image Spec](https://github.com/opencontainers/image-spec/blob/main/config.md)、[Kubernetes 官方文档](https://kubernetes.io/docs/concepts/security/pod-security-standards/)、[Distroless](https://github.com/GoogleContainerTools/distroless/blob/main/README.md) 与替代构建器官方规范（Cloud Native Buildpacks Spec、`ko`、`Jib`、`apko`、Nix `pkgs.dockerTools`）。
   - **官方镜像与安全标准**：[Docker Official Images 评审指南](https://github.com/docker-library/official-images/blob/master/README.md)、[NIST SP 800-190](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-190.pdf)（Application Container Security Guide）、[SLSA v1.1](https://slsa.dev/spec/v1.1/levels)。
   - **静态分析工具一手实现与规则清单**：[Docker Build Checks](https://docs.docker.com/reference/build-checks/)、[Hadolint](https://github.com/hadolint/hadolint/blob/master/README.md)、[Trivy Dockerfile Rego 检查集](https://github.com/aquasecurity/trivy-checks/tree/main/checks/docker)、[Dockle](https://github.com/goodwithtech/dockle/blob/master/README.md)。
   - **同行评审论文与作者预印本**：Henkel 等（ICSE 2020）、Eng & Hindle（MSR 2021）、Rosa 等（ICSME 2022 Registered Report）、Shabani 等（2024/2025，FlakiDock）、Ksontini 等（2025）、Hu 等（2025，Repo2Run）、Hösl 等（2026，企业内源 11,470 份 Dockerfile）。
2. **工具文档与实证因果的区分**。官方文档定义构建引擎与运行时的契约行为；经验研究多为观察性挖掘或基准评测，其统计数字受语料库（GitHub OSS vs 单家企业内源、Python 单语言仓库等）与工具规则版本影响，不可不加条件外推。
3. **本轮访问受限与替代记录（未读取页面不推断任何数字）**：
   - `https://www.mdpi.com/2076-3417/16/13/6805`（2026 年 LLM 修复 Docker 异味论文）返回 **HTTP 403**，本报告未引用其中任何数据。
   - `https://sscalabrino.github.io/files/2024/EMSE2024FixingDockerfileSmells.pdf`（Rosa 等 EMSE 2024 正式版 PDF）在 45 秒传输内持续截断未完整下载，本报告不引用该 PDF 中的实验结果，仅引用直接全文读取的 [ICSME 2022 Registered Report](https://ar5iv.labs.arxiv.org/html/2208.09097)。
   - `https://buildpacks.io/docs/for-app-developers/concepts/` 出现传输层连接/TLS 失败，改读官方 [Cloud Native Buildpacks Spec v3](https://github.com/buildpacks/spec/blob/main/README.md)。
   - `https://docs.docker.com/build/release-notes/dockerfile/` 与 `https://docs.docker.com/build/bake/intro/` 返回 **404**，分别改读 [BuildKit PR/参考文档](https://github.com/moby/buildkit/blob/master/frontend/dockerfile/docs/reference.md) 与 [Bake 文件参考](https://docs.docker.com/build/bake/reference/)、[Bake Targets](https://docs.docker.com/build/bake/targets/)。
   - `https://arxiv.org/html/2502.13681v1` 在 `arxiv.org` 超时，改由 [ar5iv 完整版](https://ar5iv.labs.arxiv.org/html/2502.13681)读取。
4. **AI 专项实证缺口**。当前文献已有 LLM 生成与重构单份 `Dockerfile` 的构建成功率、失败归因与异味密度数据，但**缺乏专门针对“AI 生成多镜像单体 spaghetti Dockerfile vs 拆分为多文件 + Bake 编排”的受控实证研究**。下文中的多镜像拆分准则属于对官方 BuildKit/Bake 设计边界与软件模块化原则的综合推论，文中已明确标示其证据来源。

---

## 一、多镜像与复杂构建架构：避免单体“意大利面条” Dockerfile

### 1. 多阶段构建的本质：BuildKit 惰性并发 DAG

[BuildKit 官方概览](https://docs.docker.com/build/buildkit/)明确指出，BuildKit 的核心是将构建定义编译为内容寻址的底层依赖图 **LLB（Low-Level Build）**，并由全并发求解器执行，具备两项直接决定 `Dockerfile` 组织方式的能力：

- **跳过未使用阶段（惰性求值）**：[Docker 多阶段构建文档](https://docs.docker.com/build/building/multi-stage/)用对照实验证实，使用 `docker build --target stage2` 时，BuildKit **仅构建 `stage2` 所依赖的祖先阶段**（如 `base` → `stage2`），直接跳过同文件中不被依赖的兄弟阶段（`stage1`）；而旧版 legacy builder（`DOCKER_BUILDKIT=0`）会顺序执行 `--target` 之前的全部阶段。
- **并发执行独立阶段**：相互无依赖的多个阶段（例如并行编译前端与后端，或并行运行 `test` 与 `lint` 阶段）会被 BuildKit 并发调度，只在下游通过 `COPY --from=<stage>` 或 `RUN --mount=type=bind,from=<stage>` 汇合时同步。

命名阶段（`FROM ... AS <name>`）不仅避免因阶段重排导致数字索引（`COPY --from=0`）失效，还允许共享基础阶段被多个衍生阶段复用（`FROM base AS dev` / `FROM base AS prod`）。此外，[多阶段构建文档](https://docs.docker.com/build/building/multi-stage/#use-the-target-stage-in-a-shared-base)记录了内置 `ARG TARGETSTAGE`：在共享基础阶段声明后，它解析为最终请求构建的 `--target` 名称（未传 `--target` 时为末阶段名，未命名则为 `default`）。需警惕的是：在公共基础阶段把 `TARGETSTAGE` 引入 `RUN` 会使不同 `--target` 的公共阶段缓存分裂，因此仅适合确需按目标差异化且不破坏共享缓存的极少数场景。

### 2. 单文件多阶段 vs 多个 Dockerfile 的拆分边界

[Docker 最佳实践](https://docs.docker.com/build/building/best-practices/#create-reusable-stages)建议对“拥有大量公共部分的多镜像”抽取可复用阶段以减少重复并复用构建缓存与宿主机层共享；同时，[Bake 额外上下文文档](https://docs.docker.com/build/bake/contexts/#using-a-target-as-a-build-context)与 [Bake 文件参考](https://docs.docker.com/build/bake/reference/#targetcontexts)都明确给出一条官方默认倾向：

> 在多数情况下，应优先使用**包含多个 target 的单个多阶段 `Dockerfile`**；仅当存在**无法轻易合并为一个的多个 `Dockerfile`** 时，再通过 Bake 的 `target:` 上下文跨文件衔接。

结合 BuildKit DAG 语义、构建上下文隔离与变更独立性，二者的工程边界可归结为：

| 维度                     | 适合单个多阶段 `Dockerfile`（共享 DAG + `--target`）                                                                                                                                                                  | 适合拆分为多个 `Dockerfile`（配 Bake / Compose 编排）                                                                                    |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| **产物与源码耦合**       | 同一应用/源码树的阶段衍生：`base` → `deps` → `build` → `dev` / `test` / `lint` / `prod` / `export`（如 [Bake Targets 文档](https://docs.docker.com/build/bake/targets/#run-tests-and-lint-checks)中的 Go 工程示例）。 | 独立部署的服务或无关工具镜像（如 `webapp`、`api`、`db`、`migrations`、独立数据种子容器），各自拥有独立代码子目录与发布节奏。             |
| **基础运行时与依赖树**   | 共享同一工具链基础阶段或同一编译产物（如 `builder` 产出静态二进制，分别复制到 `prod` 与 `debug` 阶段）。                                                                                                              | 运行时栈或系统依赖完全分叉（如 Python ML 推理镜像与 Nginx 静态前端），强行合入同一文件只会制造毫无共享边的“伪多阶段拼盘”。               |
| **构建上下文与忽略规则** | 共享同一构建上下文与 `.dockerignore` 集合。                                                                                                                                                                           | 各镜像所需文件集合显著不同，合并在仓库根目录会导致上下文膨胀与缓存误失效，需要各自独立的子目录上下文或专属 `<dockerfile>.dockerignore`。 |
| **审查与变更局部性**     | 修改共同基础依赖时需联动影响全部变体，集中在一处反而避免分散漂移。                                                                                                                                                    | 变更某一服务的镜像不应触碰无关服务的构建定义，也便于分别配置 CI 触发路径与维护者责任边界。                                               |

**常见 AI/人工反模式**是将完全独立的多个微服务全部塞进根目录一个数百行的巨型 `Dockerfile`，或反过来把同一服务的 `dev`/`test`/`prod` 复制成三份几乎完全相同的 `Dockerfile.dev`、`Dockerfile.test`、`Dockerfile.prod` 导致长期漂移。前者违背独立变更边界与最小上下文原则，后者违背共享公共阶段原则。

### 3. 协调多个 Dockerfile 而不复制粘贴的三大原生机制

当构建确需跨多个 `Dockerfile` 拆分时，BuildKit 与 Buildx 已提供无需手写脆弱 `Makefile`/Shell 胶水脚本的原生组合能力：

1. **Docker Buildx Bake（`docker-bake.hcl` / 与 Compose 合并）**。根据 [Bake 文件参考](https://docs.docker.com/build/bake/reference/)、[Targets](https://docs.docker.com/build/bake/targets/)、[Inheritance](https://docs.docker.com/build/bake/inheritance/)、[Matrices](https://docs.docker.com/build/bake/matrices/) 与 [Compose 集成文档](https://docs.docker.com/build/bake/compose-file/)：
   - **`target` 与 `group`**：每个 `target` 对应一次完整构建调用（可指定各自的 `context`、`dockerfile`、`target` 阶段、`platforms`、`output`、`attest`），`group` 将多个 `target` 编组并由 Buildx 并发执行；测试与 lint 目标可配置 `output = ["type=cacheonly"]` 只利用缓存与退出码而不导出镜像。
   - **`inherits` 复用公共配置**：定义 `_common` 或 `_release` 抽象目标承载共享的 `args`、`labels`、`platforms`、`attest`，各具体目标通过 `inherits = ["_common"]` 继承（多继承冲突时列表末项优先），或用 `target.foo.tags` 点语法复用单个属性。
   - **`matrix` 维度展开**：用单轴、多轴或对象列表展开变体（如 `mode = ["release", "debug"]` 绑定不同 `target`、`args`、`tags` 与独立本地导出目录），取代手工复制目标块。
   - **目标间上下文串联（`contexts = { baseapp = "target:base" }`）**：[Bake 额外上下文文档](https://docs.docker.com/build/bake/contexts/#using-a-target-as-a-build-context)支持把一个独立 `Dockerfile` 目标的构建结果直接作为另一目标的命名上下文，在下游 `Dockerfile` 中直接 `FROM baseapp` 或 `COPY --from=baseapp`，全程在 BuildKit 内部流转，无需先推送或加载到本机镜像仓库。
   - **与 `compose.yaml` 分层合并**：Bake 默认按 `compose.yaml` → `docker-bake.hcl` → `docker-bake.override.hcl` 顺序自动合并，可在 `compose.yaml` 保留本地开发配置（含 [Compose Build 规范](https://github.com/compose-spec/compose-spec/blob/main/build.md#additional_contexts)中的 `additional_contexts` 与 `service:<name>` 依赖），在 `docker-bake.hcl` 叠加发布阶段、多架构与证明配置。注意 `target`、`tags`、`platforms`、`output` 等字段由后加载文件覆盖，而 `labels` 等映射字段按 key 合并。
2. **BuildKit Named Build Contexts（`--build-context name=VALUE`）**。[Buildx `build` CLI 参考](https://github.com/docker/buildx/blob/master/docs/reference/buildx_build.md#build-context)规定，除主构建上下文外可传入任意个命名上下文，值可为**本地目录**、**容器镜像**（`docker-image://alpine@sha256:...`）、**本地 OCI layout 目录**（`oci-layout:///path/to/layout@sha256:...`）、**Git URL** 或 **HTTP URL**（在 Bake 中还支持 `target:<name>`）。在 `Dockerfile` 内可通过 `FROM name` 或 `COPY --from=name`（以及 `RUN --mount=type=bind,from=name`）直接引用，且同名命名上下文会覆盖 `FROM ... AS name` 阶段甚至 `# syntax=name`。这使 Monorepo 中的服务级 `Dockerfile` 既可以把主上下文收窄到 `./services/api`，又能通过 `--build-context shared=./libs/shared` 精准读取公共库，彻底避免把整个 Monorepo 根目录作为构建上下文。
3. **按 Dockerfile 隔离的 `.dockerignore`**。[Docker 构建上下文文档](https://docs.docker.com/build/concepts/context/#filename-and-location)明确规定了多 `Dockerfile` 场景下的忽略文件命名与优先级：将 `<dockerfile-name>.dockerignore`（如 `docker/build.Dockerfile.dockerignore`）放在与对应 `Dockerfile` **同一目录**下时，它**优先于**构建上下文根目录的 `.dockerignore` 生效。当多个 `Dockerfile` 不得不共享同一父级上下文（如根目录 Monorepo）时，专属 `.dockerignore` 可阻止无关服务的文件进入构建上下文并防止误触发缓存失效。

### 4. 用条件阶段分发替代 `ARG` + Shell `if/else` 面条

当单个 `Dockerfile` 需支持 `dev`/`prod`、不同目标 OS 或可选特性变体时，常见反模式是在 `RUN` 内塞入多层 `if [ "$ENV" = "prod" ]; then ... else ... fi`：

- **缓存粒度与隔离劣化**：一旦分支参数或任一分支文本变动，整个大 `RUN` 缓存失效；不同变体共享同一指令边界也容易误把开发依赖或临时文件遗留在生产层。
- **无法表达非 `RUN` 的声明式差异**：Shell `if/else` 根本无法条件化 `USER`、`CMD`、`ENTRYPOINT`、`ENV`、`EXPOSE` 或 `COPY --chown`（正如 [BuildKit Discussion #5748](https://github.com/moby/buildkit/discussions/5748) 中提问者遇到的典型困境）。
- **破坏静态分析与可读性**：长条件 Shell 块显著抬高 ShellCheck/Hadolint 噪音与人工审查心智负担。

**BuildKit 原生解法是条件阶段分发（conditional stage dispatch）**。该模式既在 [BuildKit 自身仓库的 `Dockerfile`](https://github.com/moby/buildkit/blob/master/Dockerfile)（定义 `binaries-linux`、`binaries-darwin`、`binaries-windows`、`binaries-freebsd` 四个阶段，再以 `FROM binaries-$TARGETOS AS binaries` 动态汇总）中作为核心结构使用，也由 BuildKit 维护者在 [Discussion #5748](https://github.com/moby/buildkit/discussions/5748) 中作为官方惯用法给出：

```dockerfile
# syntax=docker/dockerfile:1
# 必须在首个 FROM 前的全局作用域声明，才能在后续 FROM 中插值
ARG APP_ENV=production

FROM golang:1.24 AS builder
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -o /out/app ./cmd/app

FROM debian:bookworm-slim AS base
WORKDIR /app

FROM base AS variant-development
COPY --from=builder /out/app /usr/local/bin/app
CMD ["app", "--dev"]

FROM base AS variant-production
RUN groupadd -r -g 10001 app && useradd --no-log-init -r -u 10001 -g app app
COPY --from=builder --chown=10001:10001 /out/app /usr/local/bin/app
USER 10001:10001
CMD ["app"]

FROM variant-${APP_ENV} AS final
```

配合 BuildKit 的惰性 DAG 求值，未命中的分支阶段不会被执行；每个变体独立拥有清晰的 `USER`/`CMD`/`COPY` 声明与独立缓存键。需注意：若变体本身已作为独立发布产物被外部调用（如 `--target development` vs `--target production`），直接暴露具名 `--target` 往往比再包一层 `FROM variant-${APP_ENV}` 更直观；条件阶段分发最适合“最终输出入口固定，但中间某局部子图按 `TARGETOS` 或单一构建维度切换”的场景。

### 5. 何时 Dockerfile 并非最佳抽象：替代镜像构建器边界

并非所有容器构建都应手写复杂 `Dockerfile`。对照五个主流替代方案的一手规范，可以明确 `Dockerfile` 的适用边界：

| 工具 / 规范                                                                                                                | 一手定位与核心机制                                                                                                                   | 相对手写 `Dockerfile` 的优势                                                                            | 局限与回退到 `Dockerfile` 的场景                                                                                                        |
| -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **[Cloud Native Buildpacks (Spec v3)](https://github.com/buildpacks/spec/blob/main/README.md)**                            | 通过 `platform` + `lifecycle` + `buildpack` 自动探测语言栈、构建可运行产物并输出 OCI 镜像（API 0.12/0.15）。                         | 适合平台工程在大量同质业务应用上统一镜像基线、自动安全基座变基（rebase），应用团队免维护 `Dockerfile`。 | 高度定制系统包、特殊编译流水线或非标准多阶段产物拼装不如 `Dockerfile` 透明直接。                                                        |
| **[`ko`](https://github.com/ko-build/ko/blob/main/README.md)**                                                             | CNCF Sandbox 项目，本地直接调用 `go build` 产出单 Go 应用 OCI 镜像，免 Docker daemon。                                               | 默认支持多平台构建、生成 SBOM 并集成 Kubernetes YAML 模板，零 `Dockerfile` 样板。                       | 官方明确指出主要适用于无 `cgo`、无复杂 OS 依赖的单 Go 应用。                                                                            |
| **[`Jib`](https://github.com/GoogleContainerTools/jib/blob/master/README.md)**                                             | Maven/Gradle 插件与库，无 daemon 直接将 Java 应用按依赖与类文件细粒度分层构建为 OCI 镜像。                                           | 变更业务类不重传依赖层，原生追求可复现构建与快速增量推送。                                              | 局限于 JVM 生态；若容器需运行复杂原生系统工具或非标准操作系统定制则受限。                                                               |
| **[`apko`](https://github.com/chainguard-dev/apko/blob/main/README.md) + `melange`**                                       | Chainguard 开源声明式 OCI 镜像构建器，基于 `apk` 包清单装配 Distroless 风格镜像，**刻意不支持 `RUN`**。                              | 默认按位可复现、毫秒级组装、生成覆盖全部内容的 SBOM。                                                   | 自定义软件需先用 `melange` 打包成 `apk`；官方文档建议在不适合全声明打包的最终步骤，用 `apko` 构造基础镜像后再由 `Dockerfile` 完成收尾。 |
| **[Nix `pkgs.dockerTools`](https://github.com/NixOS/nixpkgs/blob/master/doc/build-helpers/images/dockertools.section.md)** | 不依赖 Docker daemon，用纯函数式 Nix 推导（`buildImage` / `buildLayeredImage` / `streamLayeredImage`）按固定时间戳生成可复现镜像包。 | 依赖图精确、强可复现且层切分可控；适合已采用 Nix 统一构建体系的团队。                                   | 需要掌握 Nix 生态与手动补齐最小根环境细节（如文档提示无基础镜像时需显式加入 `pkgs.iana-etc`、`pkgs.cacert`）。                          |

---

## 二、Dockerfile 内部模块化：声明式指令与外部脚本的边界

### 1. 内联 Shell 与外提脚本的真实张力

关于“复杂 `RUN` 逻辑是否应外提为独立脚本”，两份 Docker 官方一手资料呈现出**因镜像角色不同而异的明确张力**，而非“一律外提”或“一律内联”：

- **基础镜像 / 公共发行镜像强调审阅透明**：[Docker Official Images 评审指南（Clarity）](https://github.com/docker-library/official-images/blob/master/README.md#clarity)明确反对为了表面简洁把复杂初始化塞进独立构建脚本、只在 `Dockerfile` 里写一行 `RUN ./setup.sh`——评审者指出这会让 `Dockerfile` 变得过度不透明，此类提交通常难以通过评审，并建议将构建期初始化指令直接以清晰的 `RUN`/`ENV` 组合呈现。
- **应用镜像与运行时入口支持外提脚本**：[Docker 构建最佳实践](https://docs.docker.com/build/building/best-practices/#env) 在 `ENV` 章节指出可将多步命令放入 shell 脚本由 `RUN` 调用；并在 [`ENTRYPOINT` 章节](https://docs.docker.com/build/building/best-practices/#entrypoint)与 [Official Images Consistency 章节](https://github.com/docker-library/official-images/blob/master/README.md#consistency)共同推荐用独立的 `docker-entrypoint.sh`（如 Postgres、MongoDB 官方镜像）处理容器启动期的多步初始化与降权。

**综合工程判断边界**：

- **保持在 `Dockerfile` 内联（配合换行续行或 heredoc）**：系统包安装、环境变量配置、目录准备、简短线性构建步骤（通常几行到十几行、无复杂函数与分支逻辑），保证仅读 `Dockerfile` 即可审计镜像装了什么。
- **外提为独立脚本文件**：具备循环、函数抽象、复杂参数解析、多分支错误恢复、需独立做单元测试与独立运行 `shellcheck` 的逻辑，或**运行时入口脚本（`docker-entrypoint.sh`）**。外提时应以清晰文件名和注释说明其输入/副作用，避免成为“黑盒 `install-all.sh`”。

### 2. 零层挂载构建脚本 vs 可执行运行时脚本

当确需外提脚本时，BuildKit 提供了区分**构建期脚本**与**运行时脚本**的干净做法：

- **构建期辅助脚本用 `RUN --mount=type=bind`（零额外镜像层）**：[Docker 最佳实践（ADD or COPY）](https://docs.docker.com/build/building/best-practices/#add-or-copy)与 [缓存优化指南](https://docs.docker.com/build/cache/optimize/#use-bind-mounts)说明，用 `RUN --mount=type=bind,source=scripts/build-step.sh,target=/tmp/build-step.sh /tmp/build-step.sh` 只在该条 `RUN` 执行期间只读挂载脚本（或 `requirements.txt` 等清单），执行完毕即卸载，**不向最终镜像或中间层残留脚本文件**，也无需 `COPY` 后再 `rm`；且 BuildKit 会对绑定挂载源文件的元数据计算校验和（忽略 `mtime`）以保证正确的缓存失效（见 [Cache invalidation](https://docs.docker.com/build/cache/invalidation/)）。
- **运行时入口脚本用 `COPY --chmod=755`**：[BuildKit Dockerfile 参考（`COPY --chmod`）](https://github.com/moby/buildkit/blob/master/frontend/dockerfile/docs/reference.md#copy---chmod)支持八进制（如 `755`）及符号表示（自 Dockerfile 1.14 起支持 `+x`、`u=rwX,go=rX`），避免先 `COPY` 再额外 `RUN chmod +x` 触发 OverlayFS `copy_up` 复制文件。独立 `.sh` 文件可直接纳入仓库的 `shellcheck` 与单元测试 CI，而不必依赖 linter 解析嵌入在 `Dockerfile` 中的片段。

### 3. Heredoc、Shell 严格模式与可移植性陷阱

[BuildKit Dockerfile 参考（Here-Documents）](https://github.com/moby/buildkit/blob/master/frontend/dockerfile/docs/reference.md#here-documents)允许在 `RUN` 与 `COPY` 中使用标准 POSIX here-document，避免满屏 `&& \` 续行符，但存在三项极易踩坑的一手规范细节：

1. **多行 `RUN <<EOF` 默认不会遇错即停**：在 [moby/buildkit#3870](https://github.com/moby/buildkit/issues/3870) 中，社区与 BuildKit 主维护者 `@tonistiigi` 确认：与 `cmd1 && cmd2` 不同，多行 heredoc 交给默认 `/bin/sh` 或 `bash` 执行时若未开启 `set -e`，前一行失败后脚本会继续执行并仅以最后一行退出码决定构建成败。因此 BuildKit 官方文档已将示例修订为显式开启 `set -ex`（或 `set -eu` / `set -eux`）。
2. **`pipefail` 不可移植到 `/bin/sh`（`dash`/`ash`）**：[Docker 最佳实践（Using pipes）](https://docs.docker.com/build/building/best-practices/#using-pipes)明确警告，默认 `/bin/sh -c` 对管道 `cmd1 | cmd2` 仅检查最后一段命令的退出码，上游下载/解压失败会被静默吞掉；且 Debian 系默认 `/bin/sh`（`dash`）不支持 `set -o pipefail`。因此含管道的 `RUN` 必须在存在 `bash` 的阶段通过 `SHELL ["/bin/bash", "-euo", "pipefail", "-c"]` 切换默认 shell（或在 exec 形式 / heredoc shebang `#!/usr/bin/env bash` 中显式指定）；在仅有 BusyBox `ash`/POSIX `sh` 的最小镜像中，应避免脆弱管道或将中间产物落盘并显式校验退出码与校验和。注意 [BuildKit 参考（`SHELL`）](https://github.com/moby/buildkit/blob/master/frontend/dockerfile/docs/reference.md#shell)指出 `SHELL` 会同时影响后续 shell 形式的 `RUN`、`CMD` 与 `ENTRYPOINT`。
3. **`COPY <<EOF` 的变量展开边界**：未加引号的 `COPY <<-EOT /script.sh` 会在**构建期**展开 `${VAR}`；给分隔符加引号（`COPY <<-'EOT' /script.sh`）才保留变量字面量到**运行期**解析（见 [Here-Documents](https://github.com/moby/buildkit/blob/master/frontend/dockerfile/docs/reference.md#example-creating-inline-files)）。

### 4. 重审“最小化层数”：何时该拆、何时必须合

早期 Docker 文档常被简化为“把所有命令合并进一个巨型 `RUN` 以减少层数”，但在现代 OCI/BuildKit 下，这一口号需要按底层存储与缓存机制精确拆解：

- **元数据指令不再产生文件系统层**：[OCI Image Config 规范](https://github.com/opencontainers/image-spec/blob/main/config.md#properties)规定不修改文件系统的指令（如 `ENV`、`LABEL`、`CMD`、`USER`）在 `history` 中标记为 `empty_layer: true`，不增加 `rootfs.diff_ids`；[Docker 最佳实践（`LABEL`）](https://docs.docker.com/build/building/best-practices/#label)也明确说明，Docker 1.10 之前合并所有 `LABEL` 以省层的旧建议**已不再必要**。当前官方最佳实践页面也已不再保留“尽量把指令合进最少层”的笼统条款，转而强调多阶段隔离与[按变更频率排序以最大化构建缓存复用](https://docs.docker.com/build/cache/optimize/#order-your-layers)。
- **真正仍需合并进同一 `RUN` 的两类原因**：
  1. **缓存一致性（cache busting）**：[Docker 最佳实践（`apt-get`）](https://docs.docker.com/build/building/best-practices/#apt-get)指出，若把 `RUN apt-get update` 与 `RUN apt-get install` 拆成两层，后续只增删安装包时 `apt-get update` 层会命中旧缓存，导致拉取过期索引或 404 失败；二者必须在同一 `RUN` 中执行。
  2. **避免下层垃圾残留与 `copy_up` 膨胀**：[OverlayFS 存储驱动文档](https://docs.docker.com/engine/storage/drivers/overlayfs-driver/#modifying-files-or-directories)说明，删除下层文件只在上层写 whiteout 标记，下层体积并不会消失；且首次修改下层已有文件（包括 `chmod`/`chown` 元数据变更）会触发**文件级 `copy_up`**，将整个文件完整复制到上层。同时 `overlay2` 原生上限为 **128 个下层**，过多层数会增加路径查找开销（[BuildKit 参考（`COPY --parents`）](https://github.com/moby/buildkit/blob/master/frontend/dockerfile/docs/reference.md#copy---parents)亦据此建议在保留目录结构时合并零碎 `COPY`）。
- **应当保持分层的场景**：将低频、昂贵的依赖安装层（仅拷贝 lockfile 并安装）与高频变更的源码层拆开，避免每次改一行应用代码都重装全部依赖。换言之，**合并的标准是“同一原子生命周期（下载→使用→清理）或同一变更频率”，而非盲目压缩为单个百行 `RUN`**。

---

## 三、BuildKit 原生机制：消除脆弱 Hack 的现代基线

### 1. `# syntax=docker/dockerfile:1` 前端版本固定

[Docker Custom Dockerfile syntax 文档](https://docs.docker.com/build/buildkit/frontend/)说明，在 `Dockerfile` 首行声明 `# syntax=docker/dockerfile:1`（官方推荐）会使 BuildKit 从镜像加载受版本控制的外部 Dockerfile 前端：

- **`docker/dockerfile:1`**（推荐）：跟踪最新稳定版 `1.x.x` 的次版本与补丁更新，保证团队与 CI 使用一致的新语法解析器与 bugfix，而无需升级 Docker daemon。
- **`docker/dockerfile:1.x` / `1.x.y`**：分别锁定次版本补丁线或完全不可变版本，需人工跟进更新以获得安全修复与新特性。
- **`docker/dockerfile:1-labs`**：包含实验性特性（如 `FROM --reset`、`ENV --unset` 等），实验特性不遵守语义化版本向后兼容承诺，生产使用若依赖 labs 特性应锁定具体版本。

### 2. `RUN --mount` 挂载家族：缓存、绑定与凭证隔离

依据 [BuildKit Dockerfile 参考（`RUN --mount`）](https://github.com/moby/buildkit/blob/master/frontend/dockerfile/docs/reference.md#run---mount)与 [Docker Build secrets 文档](https://docs.docker.com/build/building/secrets/)：

| 挂载类型          | 核心语义与推荐用法                                                                                                                          | 常见陷阱与一手约束                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **`type=cache`**  | 为包管理器/编译器（`go-build`、`pip`、`npm`、`cargo`、`apt`）提供跨构建持久缓存目录，且缓存内容不计入镜像层。                               | ① **并发锁模式**：默认 `sharing=shared`，但 `apt` 等不支持并发写入的工具**必须显式设 `sharing=locked`**（或 `private`）；② **Debian/Ubuntu `docker-clean` 冲突**：官方镜像自带 `/etc/apt/apt.conf.d/docker-clean` 会在安装后自动清包，若用 `apt` cache mount 必须先移除它并写入 `Binary::apt::APT::Keep-Downloaded-Packages "true";`（见 [Example: cache apt packages](https://github.com/moby/buildkit/blob/master/frontend/dockerfile/docs/reference.md#example-cache-apt-packages)）；③ **仅存构建器本地**：BuildKit 明确提示 cache mount **不包含在 `--cache-to` 导出缓存中，也不会由 `--cache-from` 恢复**，在每次新建虚拟机的短暂 CI runner 上会从空开始，且构建逻辑不得假设缓存一定存在。 |
| **`type=bind`**   | 临时挂载构建上下文、其他阶段或外部镜像中的文件/目录（默认只读），供单条 `RUN` 读取 lockfile、源码或构建脚本。                               | 即使加 `rw` 选项，写入更改在 `RUN` 结束后也会丢弃，不会进入镜像层；挂载点非空时会临时遮蔽原目录内容并在 `RUN` 结束后恢复；需进入最终镜像的文件必须使用 `COPY`。                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| **`type=secret`** | 在单条 `RUN` 期间把敏感凭证挂载为只读文件（默认 `/run/secrets/<id>`，权限 `0400`）或自 Dockerfile v1.10.0 起直接注入环境变量（`env=...`）。 | `required` 默认 `false`，关键构建步骤应显式设 `required=true` 防止缺密静默继续；**秘钥值本身不参与构建缓存校验**（仅 `id`/路径参与），轮换秘钥如需强制重跑须配合显式缓存失效机制（见 [Cache invalidation: Build secrets](https://docs.docker.com/build/cache/invalidation/#build-secrets)）；Windows 容器不支持 `tmpfs`/`mode`/`uid`/`gid`，须显式指定正斜杠 `target`。                                                                                                                                                                                                                                                                                                                          |
| **`type=ssh`**    | 转发宿主机 SSH agent socket（`--ssh default`）或无口令 PEM 密钥以拉取私有 Git 依赖。                                                        | 须事先配置可信 `known_hosts`（避免关闭主机密钥校验）；纯 HTTP/HTTPS 私有 Git 仓库或上下文另可使用 BuildKit 预定义秘钥 `GIT_AUTH_TOKEN` / `GIT_AUTH_HEADER`（GitLab `CI_JOB_TOKEN` 需用 `GIT_AUTH_HEADER` 而非固定 `x-access-token` 的 `GIT_AUTH_TOKEN`）。                                                                                                                                                                                                                                                                                                                                                                                                                                       |

**严禁使用 `ARG`/`ENV` 或 `COPY`+`rm` 传递构建秘钥**：除众所周知的镜像历史（`docker history`）与下层文件系统残留外，[Docker Provenance 文档](https://docs.docker.com/build/metadata/attestations/slsa-provenance/#max)专门给出高危警告——开启 SLSA provenance `mode=max` 时，**所有 `--build-arg` 的值都会被明文写入镜像证明元数据**，而 secret mount 绝不会被写入镜像层或证明元数据。

### 3. `COPY --link`、`COPY --parents` 与 `COPY --exclude`

[BuildKit Dockerfile 参考（`COPY`）](https://github.com/moby/buildkit/blob/master/frontend/dockerfile/docs/reference.md#copy---link)定义了三项大幅减少 Monorepo 与多阶段样板代码的标志：

- **`COPY --link`（独立可重基底层）**：将源文件复制到独立空目录生成层后再链接到前序状态之上，使该层不再因前序指令或基础镜像更新而缓存失效；在支持的仓库后端上，基础镜像更新时 BuildKit 甚至无需拉取/重推未变更层即可直接拼装新 manifest 完成 rebase。**必须注意三项不兼容约束**：① 目标路径中若依赖既有符号链接，无法跟随（`--link` 总是生成纯目录路径）；② 与 `--chown` 联用时因目标初始为空文件系统没有 `/etc/passwd` 与 `/etc/group`，**只能使用数字 UID/GID**；③ 复制目录会覆盖目标目录权限模式（例如覆盖 `/tmp` 需避免 `--link` 或显式 `--chmod`）。
- **`COPY --parents`（保留源目录层级）**：行为类似 `cp --parents` / `rsync --relative`，支持用 `/./` 锚点截取需保留的相对路径段、支持 `**` 递归通配符并保留符号链接。它既能把多条零碎 `COPY` 合并为一条、防止不同目录下同名文件（如 `./x/a.txt` 与 `./y/a.txt`）在普通 `COPY` 下被静默覆盖，也极大简化 Monorepo 中批量拷贝各子包 `package.json` 的写法。需注意其**时效性**：该标志原属 `labs`，直到 [moby/buildkit#6282](https://github.com/moby/buildkit/pull/6282)（2025-11 合并，归入 BuildKit `v0.26.0`）才正式晋升为 `docker/dockerfile:1` 稳定特性，旧版构建器环境仍需验证版本支持。
- **`COPY --exclude=<path>`**：支持重复指定排除模式（Go `filepath.Match` 语义），对单条 `COPY` 做比全局 `.dockerignore` 更细粒度的过滤。

### 4. 多平台构建：原生交叉编译 vs QEMU 模拟

[Docker Multi-platform builds 文档](https://docs.docker.com/build/building/multi-platform/#strategies)给出三种官方策略：QEMU 模拟、多原生架构节点集群（或云构建器）与**多阶段交叉编译**。

- **QEMU 的明确瓶颈**：官方提醒 QEMU 用户态模拟在编译、压缩/解压等计算密集型步骤中显著慢于原生执行（部分复杂工具链甚至存在模拟兼容性问题）。
- **交叉编译标准范式**：在编译阶段使用 `FROM --platform=$BUILDPLATFORM <toolchain> AS build` 强制编译器运行在构建机原生架构上避免触发 QEMU，再在阶段内声明自动预定义参数 `ARG TARGETOS`、`ARG TARGETARCH`（以及需要时的 `TARGETPLATFORM`/`TARGETVARIANT`），将交叉编译产物通过 `COPY --from=build` 复制到默认按目标平台解析的运行阶段 `FROM <runtime>`；对 C/C++/Rust 等跨平台链接场景，官方文档另推荐辅助镜像 `tonistiigi/xx`。同时需注意，容器镜像存储需支持 manifest list（Docker Desktop 及 Docker Engine 29.0+ 默认启用 containerd 镜像存储；旧版 classic store 需切换存储或使用 `docker-container` 驱动配 `--push`）。

---

## 四、运行时正确性、安全、可复现性与供应链

### 1. 构建/运行分离、极简基础镜像与无 Shell 调试权衡

[Docker 最佳实践](https://docs.docker.com/build/building/best-practices/#choose-the-right-base-image)与 [NIST SP 800-190（§4.1.2）](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-190.pdf)均要求将构建工具链与运行时镜像分离，仅保留运行所必需的最小组件，并明确禁止在容器内启用 SSH 等远程管理守护进程。

[Google Distroless 官方文档](https://github.com/GoogleContainerTools/distroless/blob/main/README.md)提供了量化参照：最小的静态镜像 `gcr.io/distroless/static-debian13` 约 **2 MiB**（约为 ~5 MiB `alpine` 的 50%、124 MiB `debian` 的不足 2%），去除包管理器与 Shell 可显著降低 CVE 扫描噪音与供应链溯源负担，并提供 `:nonroot`、`:debug` 与 `:debug-nonroot` 标签（使用无 Shell 镜像时，`ENTRYPOINT`/`CMD` **必须采用 JSON 向量形式**，否则运行时尝试套壳调用 `/bin/sh -c` 会直接失败）。

**极简镜像的运维权衡与官方解法**：去除 Shell 意味着无法用常规 `kubectl exec` 排障。除了临时切换 `:debug` 变体外，[Kubernetes Ephemeral Containers 官方文档](https://kubernetes.io/docs/concepts/workloads/pods/ephemeral-containers/)（自 v1.25 稳定）专门针对 Distroless 等无工具镜像提供 `kubectl debug` 临时调试容器机制（可配合进程命名空间共享），并通过独立的 `pods/ephemeralcontainers` 子资源权限（默认不包含在 `admin`/`edit` 角色中）显式控制排障授权。

### 2. 非 `root`、文件所有权与最小权限兼容

- **显式非 `root` 与固定 UID/GID**：[Docker 最佳实践（`USER`）](https://docs.docker.com/build/building/best-practices/#user)与 [Kubernetes Pod Security Standards（Restricted）](https://kubernetes.io/docs/concepts/security/pod-security-standards/#restricted)要求容器以非 `root` 用户运行（Kubernetes Restricted 强制 `runAsNonRoot: true`、`allowPrivilegeEscalation: false`、`capabilities.drop: ["ALL"]` 仅允许按需加回 `NET_BIND_SERVICE`、禁止 `runAsUser: 0` 且必须配置 Seccomp）。Docker 文档特别提醒：未指定 UID/GID 时镜像重建可能分配非确定性 ID，因此跨卷挂载或集群策略依赖时应指定明确数字 UID/GID；且因 Go `archive/tar` 稀疏文件缺陷，`useradd` 配合大 UID 需加 `--no-log-init`（对应 Hadolint `DL3046`）避免 `/var/log/faillog` 撑爆镜像层。
- **用 `COPY --chown` 替代递归 `RUN chown -R`**：结合 [OverlayFS `copy_up` 机制](https://docs.docker.com/engine/storage/drivers/overlayfs-driver/#writing-to-a-file-for-the-first-time)与 [BuildKit `COPY --chown` 规范](https://github.com/moby/buildkit/blob/master/frontend/dockerfile/docs/reference.md#copy---chown)，先 `COPY` 文件进一层再在下一层执行 `RUN chown -R app:app /app` 会把全部下层文件整份复制进新层，直接导致镜像对应体积翻倍；改在 `COPY --chown=...`（或单条 `RUN` 内生成并设权）中一次完成即可消除冗余层。
- **禁止 `sudo` 与适配只读根文件系统**：[Docker 最佳实践（`USER`）](https://docs.docker.com/build/building/best-practices/#user)与 [Official Images 指南](https://github.com/docker-library/official-images/blob/master/README.md#consistency)明确反对安装或使用 `sudo`（TTY 与信号转发行为不可预测）；若启动期确实必须以 `root` 初始化卷权限再降权运行业务进程，应使用 `gosu`（或 `su-exec`）配合 `exec`。同时，[Kubernetes 应用安全检查表](https://kubernetes.io/docs/concepts/security/application-security-checklist/)建议配置 `readOnlyRootFilesystem: true`，因此镜像设计应确保应用仅向显式可写挂载目录（如 `/tmp`、`emptyDir` 或数据卷）写入临时文件与缓存，避免运行期修改应用安装目录。

### 3. PID 1 信号处理、僵尸进程回收与优雅退出

- **优先 Exec 形式（JSON 数组）**：[Docker 构建检查 `JSONArgsRecommended`](https://docs.docker.com/reference/build-checks/)、[最佳实践](https://docs.docker.com/build/building/best-practices/#cmd)与 [BuildKit `ENTRYPOINT` 参考](https://github.com/moby/buildkit/blob/master/frontend/dockerfile/docs/reference.md#entrypoint)一致指出，shell 形式的 `CMD`/`ENTRYPOINT` 会以 `/bin/sh -c` 作为 PID 1，导致容器收到 `SIGTERM` 时信号往往无法转发给子进程，最终拖到超时被 `SIGKILL` 强杀。
- **入口脚本必须 `exec "$@"`**：使用 `docker-entrypoint.sh` 时，最后一步须用 POSIX `exec` 替换当前 shell 进程，使目标应用成为真正的 PID 1 以直接接收 OS 信号。
- **PID 1 特殊语义与轻量 init**：[Official Images 评审指南（init）](https://github.com/docker-library/official-images/blob/master/README.md#init)指出两大 PID 1 陷阱——若主进程未显式注册 `SIGTERM` 处理函数，作为 Linux PID 1 时默认忽略 `SIGTERM`；若会派生子进程且不回收，会造成僵尸进程耗尽进程表。对此应按需引入轻量 init（如 `tini`，或在 Docker 运行时使用 [`docker run --init`](https://docs.docker.com/reference/cli/docker/container/run/)），并在进程期望其他退出信号（如 Nginx 的 `SIGQUIT`）时通过 [`STOPSIGNAL`](https://github.com/moby/buildkit/blob/master/frontend/dockerfile/docs/reference.md#stopsignal) 显式声明。

### 4. 可复现性、供应链固定与证明元数据

- **基础镜像摘要固定 + 自动更新闭环**：[Docker 最佳实践（Pin base image versions）](https://docs.docker.com/build/building/best-practices/#pin-base-image-versions)指出镜像标签本身是可变的，追求可复现与供应链审计需固定到摘要（`FROM alpine:3.21@sha256:...`）；但官方同时警示**孤立固定会让你错过上游安全补丁**，必须配合 Dependabot（`package-ecosystem: "docker"`）、Renovate 或镜像策略检查自动发起更新 PR。下一节的 FlakiDock 实证研究也佐证了“只固定不更新”最终会演变为过时基础镜像引发的依赖兼容故障。
- **`COPY` 优先于 `ADD`，远程下载须做完整性校验**：[Docker 最佳实践（ADD or COPY）](https://docs.docker.com/build/building/best-practices/#add-or-copy)建议常规本地文件一律用 `COPY`（避免 `ADD` 对本地归档的隐式自动解压）；而下载远端制品时，现代 BuildKit 的 `ADD --checksum=sha256:... <https-url> <dest>` 比手写 `curl`/`wget` 具有更精确的缓存和内置校验和验证；若在 `RUN` 中下载，[Official Images 安全指南](https://github.com/docker-library/official-images/blob/master/README.md#image-build)要求强制 HTTPS + 校验和（SHA-256/512，禁用 MD5/SHA-1）及可用时的 PGP 全指纹验签。
- **`SOURCE_DATE_EPOCH` 的缓存副作用**：[Docker 缓存失效文档](https://docs.docker.com/build/cache/invalidation/#workdir-and-source_date_epoch)特别提示，`WORKDIR` 等指令遵循 `SOURCE_DATE_EPOCH`；若将其设为每次提交变化的 Git commit 时间戳，会导致每次提交都击穿 `WORKDIR` 及之后全部缓存，追求可复现又不愿破坏缓存时宜用固定时间戳（如 `0`）。
- **SBOM 与 SLSA Provenance 证明**：[Docker Build Attestations 文档](https://docs.docker.com/build/metadata/attestations/)与 [SLSA Provenance 文档](https://docs.docker.com/build/metadata/attestations/slsa-provenance/)说明，BuildKit 默认附加 `mode=min` 的 [SLSA v1](https://slsa.dev/spec/v1.1/levels) 证明（in-toto JSON 封装并附着在 OCI image index 中），可用 `--sbom=true` 与 `--provenance=mode=max` 导出完整 SPDX SBOM、LLB 与 Dockerfile 源码映射；需满足支持 image index 的镜像存储或容器化 builder 驱动，且切记 `mode=max` 会暴露全部 `ARG` 值。

### 5. `HEALTHCHECK` 在 Docker 与 Kubernetes 间的平台差异

- **在 Docker Engine / Compose 中有效**：[BuildKit `HEALTHCHECK` 参考](https://github.com/moby/buildkit/blob/master/frontend/dockerfile/docs/reference.md#healthcheck)支持 `--interval`、`--timeout`、`--start-period`、`--start-interval`（Docker Engine 25.0+）与 `--retries`，且每个阶段仅最后一条生效（可用 `HEALTHCHECK NONE` 禁用基础镜像继承的检查）。
- **在 OCI 规范与 Kubernetes 中不生效**：[OCI Image Config 规范](https://github.com/opencontainers/image-spec/blob/main/config.md#properties)将 `Healthcheck` 明确列为**仅为历史兼容性保留（reserved）**而非标准配置项；Kubernetes 在 [kubernetes/kubernetes#30039](https://github.com/kubernetes/kubernetes/issues/30039) 中亦明确不支持 Dockerfile `HEALTHCHECK`，而是由 kubelet 执行工作负载清单中声明的 [`startupProbe`、`livenessProbe` 与 `readinessProbe`](https://kubernetes.io/docs/concepts/workloads/pods/probes/)（并提示 `exec` 探针存在频繁 fork CPU 开销、`httpGet` 探针响应体超过 10 KiB 会被截断关闭连接）。因此，**不应把 Trivy `DS026`（缺少 `HEALTHCHECK`）一刀切视为面向纯 Kubernetes 集群且无 `curl`/`wget` 的 Distroless 镜像的阻断缺陷**，而应按目标运行平台决策。

---

## 五、自动化检查、静态分析与实证研究（含 AI/LLM 生成特征）

### 1. 四类互补的确定性静态与镜像检查工具

| 工具                                                                           | 分析对象与入口                                                                             | 规则范围（一手核实）                                                                                                                                                                  | 典型优势与盲区                                                                                                                                                                                                                                                       |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **[Docker Build Checks](https://docs.docker.com/build/checks/)**               | `Dockerfile` + 构建参数 + `.dockerignore`（`docker build --check` / `# check=error=true`） | [21 条内置规则](https://docs.docker.com/reference/build-checks/)（20 条稳定 + 1 条实验性 `InvalidDefinitionDescription`），自 Dockerfile 1.8 / Buildx 0.15.0 引入。                   | 与实际 BuildKit 前端和 `.dockerignore` 语义完全对齐，能检出 `CopyIgnoredFile`、`SecretsUsedInArgOrEnv`、`JSONArgsRecommended`、`FromPlatformFlagConstDisallowed`、`UndefinedArgInFrom`；但不分析 `RUN` 内部 shell 语法细节。                                         |
| **[Hadolint](https://github.com/hadolint/hadolint/blob/master/README.md)**     | 单个 `Dockerfile` AST + 内嵌 ShellCheck                                                    | `DL` 系列 Dockerfile 规则 + `SC` 系列 ShellCheck 规则；支持 `.hadolint.yaml`、`trustedRegistries` 与 `label-schema`。                                                                 | 行业事实标准静态 linter，能捕获包管理器清理/固定、`DL4006` 管道 `pipefail` 与常见 shell 错误；盲区在于无法做深层命令参数语义解析（见 Binnacle 论文）、仅检查单条 `RUN` 而非跨指令 shell 状态，且 `DL3002` 仅捕获显式 `USER root` 而漏报从基础镜像继承的隐式 `root`。 |
| **[Trivy Misconfig](https://trivy.dev/docs/latest/scanner/misconfiguration/)** | `Dockerfile`（及其他 IaC 配置，免构建）                                                    | [28 条内置 Dockerfile Rego 规则](https://github.com/aquasecurity/trivy-checks/tree/main/checks/docker)（如 `DS002` 隐式/显式 root、`DS026` 缺少 HEALTHCHECK、泄露秘钥、高危端口等）。 | 补齐 Hadolint 对**隐式继承 `root`** 等安全状态的盲区，可统一纳入镜像 CVE + 秘钥 + IaC 扫描；但在企业私有加固基础镜像与内部包镜像场景下存在默认规则误报（见下节 Hösl 2026 研究）。                                                                                    |
| **[Dockle](https://github.com/goodwithtech/dockle/blob/master/README.md)**     | **已构建的容器镜像**（CIS Docker Benchmark + 最佳实践）                                    | 检查镜像历史、文件系统中的敏感文件名/凭证、空密码用户、setuid/setgid 文件与缓存残留。                                                                                                 | 验证“最终产物实际长什么样”，弥补纯源码静态检查看不到基础镜像隐藏状态与构建副作用的局限；缺点是需先完成镜像构建。                                                                                                                                                     |

### 2. 经典实证研究：Dockerfile 缺陷分布与演进规律

- **Henkel 等（ICSE 2020，[Binnacle](https://ar5iv.labs.arxiv.org/html/2002.03064)）**：抓取 90 万个 GitHub 仓库（≥10 star），提取约 **178,000 份唯一 Dockerfile**、400 份 `docker-library/` 官方镜像组成的 Gold Set 以及约 5,000 份工业界 Dockerfile。研究揭示了 Dockerfile 作为“嵌套语言（声明式指令内嵌 Bash，再内嵌子命令参数）”导致传统两阶段解析仍有平均 **33.2%** 叶子节点无法有效解释；在 15 条经筛选的 Gold Rules 上，GitHub 语料平均违规率达 **33.15%**，几乎是专家 Gold Set（**6.65%**）的 **5 倍**，且 **5,000 份工业界 Dockerfile 的质量并不优于 GitHub 开源样本**。
- **Eng & Hindle（MSR 2021，[Revisiting Dockerfiles Over Time](https://ar5iv.labs.arxiv.org/html/2103.12298)）**：在 World of Code 中分析 2013–2020 年间 **9,445,029 份全部指令有效的唯一 Dockerfile**（覆盖 195 万个独立仓库）。关键发现包括：① **99% 的独立仓库**估算包含 0–6 份 Dockerfile（78.6% 约为 1 份），且 7.99% 的 Dockerfile 内容跨仓库完全克隆；② `RUN` 中 **44.94%** 为依赖管理命令、24.44% 为文件系统操作；③ 总体 Hadolint 异味随年份略有下降，但前十大高频异味中版本固定与包管理仍占主导（`DL3008` apt 固定占 **15.08%**、`DL3015` 缺 `--no-install-recommends` 占 **11.50%**、`DL3020` 误用 `ADD` 占 **10.05%**、`DL3003` 用 `cd` 代替 `WORKDIR` 占 **8.43%**、`DL4006` 管道缺 `pipefail` 占 **8.20%**、`DL3009` 未清 apt 列表占 **6.97%**），且 `DL4006` 与 `DL3003` 呈上升趋势；④ 维护极其低频——每年修订次数的中位数仅为 **1 次**（75 分位仅 3 次），说明 Dockerfile 一旦写就往往长期处于“能跑就不动”的状态。
- **Rosa 等（[ICSME 2022 Registered Report](https://ar5iv.labs.arxiv.org/html/2208.09097)）**：梳理前人研究（含 Cito 等 2017、Wu 等 2020、Lin 等 2020）指出，开放生态中 Dockerfile 异味高度普遍（其中 DL 类指令异味多于 SC 类脚本异味），并设计了对 940 万份历史快照中异味存活期及自动修复 PR 接受度的追踪方案（本轮未能完整下载其 EMSE 2024 正式版 PDF，故不引用后续定量结果）。

### 3. 2024–2026 实证进展：时间脆弱性、企业技术债与 LLM/Agent 行为特征

1. **Dockerfile 时间脆弱性与版本固定的双刃剑（Shabani 等，2024/2025，[FlakiDock](https://arxiv.org/html/2408.05379v2)）**：对 **8,132 个**初始可成功构建的开源项目持续 **9 个月**每周以 `--no-cache` 重建（共 32 轮），发现 **9.81%（798 个）**在 **Dockerfile 一行未改**的情况下出现时间性构建失败（flakiness），主因集中在外部依赖变更、网络连通与认证/安全变化。论文给出极具警示意义的反例：不固定 `alpine:latest` 会因上游引入 Python PEP 668 破坏 `pip install`，但机械固定在过旧的 `golang:1.9.1` 同样会与上游依赖不兼容而失败——**单靠静态 linter 固定规则无法根治漂移，必须配套定期重建与更新机制**。此外，在自动修复评测中，仅给 Dockerfile 让 GPT-4 直接修复的成功率只有 **6.10%**，附带构建日志提升至 **37.79%**，而带有相似检索与反馈闭环的 FlakiDock 达到 **73.55%**；且作者人工观察到，面对同一错误连续 **3 次**修复失败后，LLM 极易陷入幻觉循环继续提出错误补丁。
2. **结构级重构 vs 单行异味修补，以及 LLM 重构失败画像（Ksontini 等，2025，[arXiv:2501.14131](https://ar5iv.labs.arxiv.org/html/2501.14131)）**：
   - **演化退化**：追踪 72 个开源项目全历史的 1,459 次 Dockerfile 提交，从初始到项目成熟，**平均镜像体积增长 30%、平均构建耗时增长 50%**，而开发者普遍拖到项目中后期才重构。
   - **结构重构远胜局部异味修补**：在 125 份含异味 Dockerfile 上对比，仅修复单条 `RUN` 内 bash 异味的规则工具 `PARFUM` 平均仅缩小体积 **12.2 MB（2.2%）**（构建成功率 50.4%），而采用多阶段提取（`Extract Stage`）与精简运行时标签的 ICL 重构平均缩小 **212.0 MB（25.6%）**（在完整 50-shot 评估中达 **32% / 322 MB**），**体积缩减效果约 10 倍**。但 Spearman 相关分析同时揭示了真实工程权衡：镜像体积与构建耗时呈中等负相关（`-0.60`），更短构建耗时与可读性/可维护性呈强负相关（`-0.80`）——盲目追求单一指标可能损害另一维度。
   - **LLM 重构的构建失败主因**：GPT-4o **零样本（zero-shot）重构的构建成功率仅 38%（77/202）**，50-shot 升至 63%（128/202）；对全部 74 例 LLM 失败的定性分析显示，**52%（39/74）是构建上下文错误**（文件路径或上下文根假设错误），27%（20/74）是依赖错误，11%（8/74）是语法错误（如合并 `RUN` 时漏掉 `&&`）。
3. **LLM / Agent 从零生成 Dockerfile 的状态污染与幻觉漂移（Hu 等，2025，[Repo2Run](https://ar5iv.labs.arxiv.org/html/2502.13681)）**：在 420 个 2024 年新建 Python 仓库基准上评测显示，直接让 GPT-4o 读 README 生成 Dockerfile 的构建成功率仅 **47.6%**、能跑通测试环境仅 **22.1%**（平均产生 **10.16 条 Hadolint 警告**）；通用编码 Agent（`SWE-agent`）直接生成更低，仅 **26.9%** 可构建、**9.0%** 可运行测试。根因在于：① 交互试错中失败的命令会不可逆地“污染”容器状态；② 消融实验表明，去掉确定性命令回放合成器、让 LLM 直接根据执行历史写出最终 Dockerfile，构建成功率骤降 **80.5 个百分点**（从 100% 跌至 **19.5%**）。这直接印证了为何让 Agent “边试边改、最后直接手写一份长 Dockerfile”极易产出冗余、错乱、不可复现的拼凑脚本。
4. **企业内源大规模实证与工具互补性（Hösl、Hofmann & Stöckle，2026，[arXiv:2608.25793](https://arxiv.org/html/2608.25793v1)）**：分析单家大型工业企业（Siemens AG）6,247 个内源 GitLab 仓库中的 **11,470 份 Dockerfile**：**99%** 触发至少一条 Trivy 配置缺陷（`DS002` 以 `root` 运行与 `DS026` 缺 `HEALTHCHECK` 在 **81.7%** 文件中同时出现），**80.8%** 存在 Hadolint 违规（共 45,902 条；前三为 `DL3008` 29.4%、`DL3059` 连续 `RUN` 27.4%、`DL3015` 19.0%），中位未修订时间高达 **838 天**（70.2% 超过一年未更新）。但同一组织内部 **83%** 的功能聚类中其实早已存在高质量范本，说明瓶颈常在于**缺少面向工作负载意图的参考标准传播**；同时论文明确记录了静态扫描在企业中的**误报边界**——私有加固基础镜像可能已在底层设置非 `root` 或使用锁定内部源，导致默认 Hadolint/Trivy 规则误报。

> **关于“AI 生成单体多镜像 spaghetti Dockerfile”的证据边界总结**：上述 2025–2026 实证强有力地证实了 LLM/Agent 在生成和重构 Dockerfile 时容易犯上下文路径错配、试错命令堆积、状态漂移与忽略结构化阶段设计等错误；但目前学界尚未发表针对“多镜像仓库中 Agent 单体化 vs 多文件 + Bake 架构”的专项受控实验。因此，后续指导文档应把“防止 Agent 堆砌单体 Dockerfile”表述为**基于 BuildKit DAG 语义、独立变更边界与已知 LLM 生成失败模式的工程规范**，而不要包装为已被随机对照实验量化的阈值。

---

## 值得沉淀到开发与审查指导的核心候选主题

基于上述一手证据，以下四类主题最适合在未来沉淀为面向人类与 AI Agent 的开发和代码审查指导，且各自应采用不同的落位与执行方式：

### 1. 常青架构与设计原则（反单体、多镜像拆分与审查判断）

1. **按共享产物 vs 独立生命周期决定单文件多阶段还是多文件 + Bake**：
   - 同一源码树与共享构建产物的变体（`deps`/`build`/`test`/`dev`/`prod`）放进单份多阶段 `Dockerfile`，利用 BuildKit 惰性 DAG 避免复制粘贴。
   - 独立部署服务、分叉运行时栈或独立构建上下文的镜像拆分为多个 `Dockerfile`，通过 `docker-bake.hcl`（`group`/`inherits`/`matrix`/`contexts = { ... = "target:..." }`）或 Compose 编排，并辅以 `--build-context` 与 `<dockerfile>.dockerignore` 严控上下文边界。
2. **阶段级条件分发取代 `RUN` 内 `if/else` 分支面条**：
   - 当构建需要按目标环境、平台或特性开关切换依赖、`USER` 或 `CMD` 时，用命名阶段 + 全局 `ARG` 驱动 `FROM variant-${ARG}`（或暴露独立 `--target`），禁止把多套不相关分支逻辑塞进单个巨型条件 `RUN`。
3. **审查复杂 `RUN` 与脚本外提的清晰边界**：
   - 简短声明式安装与清理留在 `Dockerfile` 中保持审阅透明（遵循 Official Images 透明性精神）；含复杂控制流、需独立测试与 `shellcheck` 的逻辑外提为独立脚本——构建期用 `RUN --mount=type=bind` 零层执行，运行期用 `COPY --chmod=755` 并以 `exec "$@"` 移交 PID 1。
4. **以“原子生命周期与变更频率”取代“盲目压成最少层”**：
   - 区分不产生文件层的元数据指令与文件变更层；保持“低频依赖层在先、高频源码层在后”，仅将存在缓存耦合或同层清理需求的操作（如 `apt-get update && install && rm`）以及避免 `copy_up` 的设权操作（`COPY --chown`/`--chmod`）合并。
5. **识别何时应跳出 `Dockerfile`**：
   - 对高度同质的单语言微服务或强按位可复现诉求，评估 `ko`、`Jib`、Buildpacks、`apko` 或 Nix `dockerTools` 是否比维护大量样板 `Dockerfile` 更契合团队基础设施。
6. **Agent 编写/重构 Dockerfile 的专项审查红线**（结合 Ksontini 2025 与 Repo2Run 2025 失败模式）：
   - 强制核对构建上下文路径与 `.dockerignore` 交互（占 LLM 重构失败的 52%）；
   - 警惕 Agent 将交互式排错试错历史直接翻译为层层叠加的零散 `RUN` 补丁，要求在交付前做阶段收敛与干净重建验证（`--no-cache`）；
   - 审查体积极致压缩是否以不可接受的构建耗时或可读性崩塌为代价。

### 2. 常青正确性、安全、缓存与可复现性规则

- **构建与运行彻底分离**：最终运行阶段只包含运行必需产物与最小基础镜像（`scratch` / Distroless / slim），明确配齐无 Shell 场景的排障路径（如 Kubernetes Ephemeral Containers）。
- **默认非 `root` 与最小权限**：显式指定确定性 UID/GID、使用 `COPY --chown` 避免 OverlayFS 层翻倍、禁用 `sudo`、兼容 `readOnlyRootFilesystem: true` 与 Kubernetes Restricted Pod Security Standard。
- **PID 1 与 Shell 正确性**：`ENTRYPOINT`/`CMD` 使用 JSON exec 形式；入口脚本 `exec "$@"`；必要时配轻量 init（`tini`/`--init`）与 `STOPSIGNAL`；多行 heredoc 显式加 `set -e`（或 `set -eu`），含管道的 `RUN` 显式配置支持 `pipefail` 的 shell。
- **构建秘钥零泄露**：一律使用 `RUN --mount=type=secret` / `type=ssh`，禁止经 `ARG`/`ENV`/`COPY`+`rm` 传秘钥（防止泄露进镜像层、历史与 SLSA `mode=max` 证明）。
- **供应链接地气的可复现闭环**：基础镜像优先固定摘要（`@sha256:...`）**并绑定自动更新流程**（避免陈旧固定引发时间性构建失败），远程下载使用 `ADD --checksum` 或 HTTPS + SHA-256/PGP 验证，结合 `--sbom` / `--provenance` 产出供应链证明。
- **按运行平台处理 `HEALTHCHECK`**：在 Docker/Compose 场景按需定义；在纯 Kubernetes 目标下不把缺失 `HEALTHCHECK` 当作阻塞缺陷，改为核对工作负载探针。

### 3. 时效性工具特性 vs 常青底层机制的区分

未来沉淀知识库时，应严格将**常青原理**与**依赖特定版本/工具形态的时效性特性**分离维护：

| 类别             | 常青底层机制（可长期稳定沉淀）                                                                               | 时效性 / 版本敏感特性（需注明基线版本与可演进边界）                                                                                                                                                                                            |
| ---------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **图求解与缓存** | DAG 阶段裁剪与并发；缓存按指令与输入校验和向下游级联失效；OverlayFS `copy_up` 与 whiteout 不可消除下层体积。 | `# syntax=docker/dockerfile:1` 通道演进；`COPY --parents`（2025-11 于 BuildKit `v0.26.0` 转稳）；`COPY --chmod` 符号语法（Dockerfile 1.14+）；`RUN --mount=type=secret,env=...`（v1.10.0+）；`FROM --reset` / `ENV --unset`（仍处 `1-labs`）。 |
| **多镜像编排**   | 共享产物合阶段、独立生命周期拆文件、显式隔离构建上下文。                                                     | `docker-bake.hcl` 具体字段语法、`BUILDX_BAKE_FILE_RELATIVE_PATHS=1`、`x-bake` 扩展字段及与 Compose 的合并优先级。                                                                                                                              |
| **安全与证明**   | 最小攻击面、非 `root`、构建期秘钥隔离、不可变摘要与持续更新闭环、PID 1 信号与僵尸回收。                      | Docker Engine 29.0+ 默认 containerd 镜像存储；SLSA Provenance v1 字段与 `capture-usage=true`；Distroless `-debian13` 标签代际；`HEALTHCHECK --start-interval`（Engine 25.0+）。                                                                |
| **静态检查生态** | 区分源码 AST 检查与产成品镜像审计；结合私有基础镜像上下文消解误报。                                          | `docker build --check`（Dockerfile 1.8 / Buildx 0.15.0+）21 条规则列表；Hadolint `DL`/`SC` 规则编号与 Trivy `DS` 编号。                                                                                                                        |

### 4. 确定性静态检查 vs 人工 / Agent 架构审查的职责边界

| 审查职责                            | 交由确定性工具强制拦截（CI / Pre-commit）                                                                                                                                                                                     | 交由人工 / Agent 架构与语义审查                                                                                                                                                     |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Dockerfile 语法与构建配置一致性** | **`docker build --check`（`# check=error=true`）**：`CopyIgnoredFile`、`UndefinedArgInFrom`、`DuplicateStageName`、`WorkdirRelativePath`、`JSONArgsRecommended`、`SecretsUsedInArgOrEnv`、`FromPlatformFlagConstDisallowed`。 | 判断多文件与单文件多阶段的拆分是否匹配真实变更边界；检查上下文根是否过宽、`.dockerignore` 是否漏排构建垃圾或敏感目录。                                                              |
| **Shell 脚本与包管理卫生**          | **Hadolint + ShellCheck**：`DL3008`/`DL3015`/`DL3009`/`DL3019`/`DL3020`/`DL4006` 及各类 `SC` 引用/分词/管道缺陷；对独立外提 `.sh` 直接运行 `shellcheck`。                                                                     | 判断长 `RUN` 是否应拆分为条件阶段或外提可测试脚本；检查是否错误使用 `RUN chown -R` 导致层翻倍；核验 `apt` cache mount 是否处理了 `docker-clean` 与 `sharing=locked`。               |
| **镜像安全配置与产成品审计**        | **Trivy**（隐式 `root` `DS002`、敏感信息、CVE）+ **Dockle**（最终镜像 setuid/空密码/CIS 检查）。                                                                                                                              | 结合企业加固基础镜像与目标运行平台（Docker vs Kubernetes）甄别工具误报（如 `DS026` `HEALTHCHECK`、底层非 `root` 继承）；核验 `readOnlyRootFilesystem` 兼容与无 Shell 镜像排障预案。 |
| **构建可复现性与供应链**            | 依赖自动更新机器人（Dependabot/Renovate）校验摘要更新；CI 校验 `--sbom`/`--provenance` 导出成功且 `mode=max` 无秘钥入 `ARG`。                                                                                                 | 权衡锁定版本与及时获取安全更新的策略；检查多平台构建是否误落入 QEMU 全量编译瓶颈而非 `$BUILDPLATFORM` 交叉编译。                                                                    |
| **防 Agent 拼凑退化**               | 干净环境 `docker build --check` + 实际无缓存构建测试 + 容器启动冒烟测试。                                                                                                                                                     | 审查 Agent 新增或修改后的**整体阶段图内聚性**：是否存在重复阶段、无用中间产物、状态试错残留补丁或过度复杂化的 `ARG` 条件分支。                                                      |
