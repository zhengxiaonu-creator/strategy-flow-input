# Version 1.14.0 — 2026-12-17

Release tag: `v1.14.0`

- Merge the 2026-11-12 ~ 2026-11-28 local lineage into `origin/main`: `export-draft`, touch-plan extraction, campaign-document extraction, and `append-import` now ship from one `main` alongside the `strategy-flow-input/0.9` contract.
- Add cross-card action copy: the inspector's "复制到其他流程卡片" copies a strategy or process action onto another flow card, "复制本卡片业务内容" copies every action mounted on the selected card, and `Ctrl/⌘ + C` / `Ctrl/⌘ + V` pastes copied actions onto the selected card. Copies keep the business content and get a fresh `sa` / `pa` ID; the source action and its edge binding stay untouched, and classification cards still reject strategy actions.
- Add the `validate --json` CLI subcommand: validate a design file (optionally with its metadata file) without opening the browser, reusing the editor's `validateDocument`; stdout is a `strategy-flow-input-cli/0.1` JSON envelope and the exit code is 0 on valid input, 1 otherwise.
- Add the `export-bundle` CLI subcommand: package the two browser-downloaded JSON files into a three-file bundle (`design.json` + `metadata.json` + `manifest.json` with per-file sha256 and byte counts); two bundles of the same input differ only in `bundledAt`.
- Add the bundle protocol contracts (`strategy-flow-input-cli/0.1` envelopes, `strategy-flow-bundle/0.1` manifest, `E_BUNDLE_*` error registry) and `examples/contracts/cli/`.

# Version 1.13.2 — 2026-12-16

Release tag: `v1.13.2`

- Reword current-tense documentation and contract descriptions to drop the board-specific legacy term for the downstream definition artifact (Issue #18): the generic orchestrator speaks of 下游业务口径 / 下游定义工件, and `strategyActions[].action` is filled in explicitly by the business.
- Description-only change: `schemaVersion` stays `strategy-flow-input/0.9`; no JSON structure, key, or validation change.

# Version 1.13.1 — 2026-12-15

Release tag: `v1.13.1`

- Fix `examples/customer-strategy.json`: v1.13.0 had bumped its `schemaVersion` to 0.9 while keeping the 0.1 structure, which made it invalid under every registered contract. It declares `strategy-flow-input/0.1` again.
- Add a test that every shipped example imports under its own declared version (no `SCHEMA_*` errors).

# Version 1.13.0 — 2026-12-14

Release tag: `v1.13.0`

- Upgrade the design contract to `strategy-flow-input/0.9`: optional free-text `action` and `materials` on `strategyActions[]`, editable in the inspector, no vocabulary.
- 0.8 documents import as-is and upgrade to 0.9; 0.8 documents carrying the new keys are rejected.
- Add 0.9 no-track / track-enabled examples and round-trip tests.

> 以下 1.15.0 / 1.14.0 / 1.13.1 / 1.13.0 四条来自 2026-11-12 至 2026-11-28 的本地谱系（从未推送）。四个 tag 已于 2026-12-17 删除；合并后 `package.json` 的版本号为 1.14.0。

# Version 1.15.0 — 2026-11-13

Release tag: `v1.15.0`（已撤回）

- Extract touch-plan sheets (节点 × 发送条件 × 话术主题/文案) into a filled timeline board: each row becomes a time-staged card plus a strategy action carrying verbatim copy, goal, theme, judge, and link flag.
- Keep unevidenced fields (executor, audience name, touch taxonomy) visible as missing provenance instead of fabricating them.

# Version 1.14.0 — 2026-11-13

Release tag: `v1.14.0`（已撤回；合并后的 v1.14.0 另行发布）

- Extract campaign documents into a filled board: module × condition × benefit tables become process cards plus evidence-cited strategy actions; title, audience, and activity period populate strategy facts and metadata (`effectiveFrom` normalizes the start date).
- Replace hardcoded placeholder provenance with a dynamic `待确认` leaf walk so every graph shape surfaces its real gaps.
- Remove the Agent draft drawer and its manual dual-file import; `?agentDraft=&agentCorpus=` URL import is now the single Agent entry, and provenance / openQuestions stay in the draft JSON contract.
- Rename the agent E2E to `run-agent-url-import-e2e.js` and assert the removed drawer cannot regress.

# Version 1.13.1 — 2026-11-13

Release tag: `v1.13.1`（已撤回）

- Fix offline stub draft generation for materials without a parsable flow table: the two placeholder cards stay, but provenance now marks each `待确认` leaf (`/nodes/0/time`, `/edges/0/label`, …) as missing instead of the array-level `/nodes` / `/edges` pointers that violated the missing/待确认 contract.
- Add a prose-only regression test so table-less materials keep producing valid, editor-ready drafts.

# Version 1.13.0 — 2026-11-12

Release tag: `v1.13.0`（已撤回）

> v1.11.0 / v1.12.0 were published on the parallel taxonomy lineage before it was merged back into `main`.

- Add the `export-draft` strategy-agent command to write deterministic draft + corpus review files for the editor, with `E_EXPORT_DIR_INVALID`, request-id idempotency, hashes, and audit records.
- Serve the closed review loop in the editor: `?agentDraft=&agentCorpus=` URL parameters atomically hydrate the Agent drawer and auto-apply the candidate to the canvas, while fetch or contract failures leave the current document untouched.
- Rewrite the agent skill around the materials → draft JSON → local editor → human-adjudicated dual-JSON loop; token approval stays an optional audit path.
- Report the designer server version from `package.json` instead of a stale hardcoded string.

# Version 1.12.0 — 2026-10-19

Release tag: `v1.12.0` (pending PR acceptance)

- Update the `strategy-taxonomy/2026-10` labels and canonical ordering for the latest strategy-board taxonomy.
- Add `business_permission_open / 业务权限开通策略包` and disable the two asset-threshold permission packages without automatic migration.
- Rename stable strategy-board labels while preserving codes and continuity.
- Keep `strategy-taxonomy/2026-09` read-only and unchanged.
- Add `CHANGELOG.md` and expand schema, validation, ordering, disabled-code, and round-trip coverage.

# Version 1.11.0 — 2026-10-17

Release tag: `v1.11.0`

- Add the `strategy-taxonomy/2026-10` dictionary while retaining read-only `strategy-taxonomy/2026-09` compatibility.
- Rename stable codes by label only: `generic` to `新开客群`, `new_customer_service` to `入金激活`, `new_customer_deposit` to `入金策略`, and `wealth_management_product_sales` to `产品配置策略`.
- Disable obsolete business scenes and strategy types in the dictionary, hide them from editor choices, and block their import/export with `TAG_CODE_INACTIVE`.
- Validate supplied labels against the dictionary version and block stale labels with `TAG_LABEL_MISMATCH`.
- Keep historical 2026-09 taxonomy data on its original version and labels; editor selection is the explicit migration trigger.
- Update current 0.8 and Agent examples, UI loading, protocol documentation, and round-trip coverage.

# Version 1.10.0 — 2026-10-06

Release tag: `v1.10.0`

- Add the `wealth_management_product_sales` strategy type (`理财产品销售策略`) under the `product_sales` business scene to the `strategy-taxonomy/2026-09` dictionary.
- Support bulk assigning card ownership for multi-selected flow cards.
- Support rebinding edge endpoints by dragging the start / end dots to another card, rewriting only `edges[].from` / `edges[].to`.
- Render each flow card with four fixed cardinal anchors for more predictable connections.
- Sync project usage and agent skill documentation.

# Version 1.9.0 — 2026-09-11

Release tag: `v1.9.0`

- Upgrade the design contract to `strategy-flow-input/0.8`.
- Add optional document-level business Tracks for stage × swimlane presentation.
- Keep no-track 0.8 as a first-class, ready-to-submit form without quality warnings.
- Require complete primary Track ownership and valid references when Tracks are enabled.
- Add explicit Track migration assignments, audit no-track migration, and never infer Tracks from graph structure or layout.
- Update editor Track mode, examples, validation, round-trip tests, E2E coverage, and protocol documentation.

# Version 1.8.0 — 2026-09-07

Release tag: `v1.8.0`

- Upgrade the design contract to `strategy-flow-input/0.7`.
- Add explicit board columns with globally ordered `columns[].sortOrder`.
- Add `nodes[].columnId` so nodes in the same column share an explicit board grouping.
- Scope node `sortOrder` uniqueness and ordering to its column.
- Migrate 0.1–0.6 nodes into a default `c1` column with a visible warning.
- Update editor column management, Agent generation, examples, validation, E2E coverage, and protocol documentation.

# Version 1.7.0 — 2026-09-06

Release tag: `v1.7.0`

- Upgrade the design contract to `strategy-flow-input/0.6`.
- Add `nodes[].sortOrder` as the explicit, globally unique board display order.
- Keep sort values non-negative, bounded integers that may leave insertion gaps.
- Preserve canvas layout semantics so dragging never changes business ordering.
- Migrate 0.1–0.5 node array positions to `10、20、30…` with a visible warning.
- Update Agent generation, contracts, examples, validation, E2E coverage, and protocol documentation.

# Version 1.6.0 — 2026-09-06

Release tag: `v1.6.0`

- Upgrade the design contract to `strategy-flow-input/0.5`.
- Replace action-level touch free text with `touchScenes` and `touchMethods` taxonomy reference arrays.
- Enforce action-local touch scope, parent-child relationships, required selections, and uniqueness.
- Add a Fluent-style multi-select dropdown with chips, keyboard access, cascade removal, and one-step undo.
- Preserve 0.1–0.4 imports, migrate exact legacy touch labels, and warn before discarding unmatched values.
- Keep Agent envelope 0.1 unchanged while accepting and generating Design 0.5 candidates.

# Version 1.5.0 — 2026-09-04

Release tag: `v1.5.0`

- Upgrade the design contract to `strategy-flow-input/0.4`.
- Make strategy-action time / subject state and process-action executor / recipient derive from their parent flow card.
- Keep strategy-action `judge` action-local and remove node `displayName` from the current contract.
- Preserve 0.1 / 0.2 / 0.3 import compatibility, normalize legacy duplicates to parent-card values, and expose migration warnings.
- Add multi-select group dragging with shared relative layout and one undo record.
- Update Agent draft generation, contracts, examples, validation, E2E coverage, and protocol documentation.

# Version 1.4.0 — 2026-08-30

Release tag: `v1.4.0`

- Upgrade the design contract to `strategy-flow-input/0.3`.
- Add the `classification` card type for generic object classification and layering.
- Separate Agent-local workspace IDs from board-issued `registrationCaseId` and `strategyId`.
- Allow new 0.3 strategies to omit board IDs until submission and formal registration return them.
- Keep 0.1 / 0.2 import compatibility and preserve 0.2 contract semantics.
- Update Agent draft boundaries, examples, built-in skill guidance, validation, E2E coverage, and protocol documentation.

# Version 1.3.0 — 2026-08-30

Release tag: `v1.3.0`

- Agent 草稿导入改为轻量 human-in-loop：`missing` / `conflict` / `openQuestions` 保留为待办，不再阻断编辑器导入。
- Design JSON 与 Metadata JSON 的复制 / 下载统一走导出契约闸门，避免未达输出契约的候选稿流出。
- 可选审计路径只按输出契约与引用完整性拦截；证据待办交由人工裁决。
- 新增 `strategy-flow-agent` 接入 skill，指导 Hermes / openclaw / Codex 拆解材料、引用证据、协助业务人员并恢复持久化状态。
- 新增 Agent issue tracker、triage 标签与 single-context domain docs 配置。

# Version 1.2.0 — 2026-08-30

Release tag: `v1.2.0`

- 原生导出并解析 `strategy-flow-input/0.2`。
- 新增 `strategy-taxonomy/2026-09` 标签字典、结构化标签选择和三类父子级联校验。
- 策略基础信息移除业务场景 / 策略类型 / 策略子类，统一收敛到 `taxonomy`。
- 新增自定义标签提案模型；code 由 Workbench 审批生成，未审批提案保留 warning。
- 新增 `strategy-flow-registration-metadata/2.0` companion 导入 / 导出。
- 兼容导入 `strategy-flow-input/0.1`，显式升级为 0.2 并提示缺失标签。
- 解析器改为显式版本注册表；未知未来版本拒绝而不是假兼容。
- 编辑器顶栏、右侧四 Tab 属性面板、策略标签分组、校验定位、代码子 Tab 和导出抽屉完成信息架构重构。
- 第二轮 Fluent UI 优化：移除范式图标装饰，增强校验信息密度，支持三栏自由拉伸，并统一中英文字体与交互反馈。
- 信息架构按访问频率重排：右侧属性栏专注高频当前对象编辑，基础信息 / 策略标签 / 元数据收进顶部“本策略注册信息”抽屉。

# Version 1.1.0

- 新增流程卡片与流转规则复制、粘贴，支持 Shift 框选和批量操作。
- 流转规则执行人和对象两侧行为新增“无动作”；导出时固定为 `no_requirement` + `无动作`。
- 自动布局改为按流程依赖分层，减少同类卡片简单堆叠。
- 新增撤销 / 重做；双向规则增加双向引导视觉标识。
- 流程卡片执行人、对象、对象状态改为同优先级展示，并补充“进入条件”业务解释。

# Version 1.0.0

- 项目升级为 1.0.0。
- 新增 npm package 元数据和 `strategy-flow-input` CLI。
- 支持 `npm install github:zhengxiaonu-creator/strategy-flow-input` 后本地启动设计器。

# Version 0.13.0

- 双击流程卡片或流转规则标签时自动展开右侧属性栏并进入对应编辑态。

# Version 0.12.0

- 初始逻辑画布扩大到 4800 × 3200。
- 画布最小缩放比例降低到 25%。
- 流转曲线 `normalOffset` 范围扩大到 -4800 ~ 4800。

# Version 0.11.0

- 同源出边和同目标入边恢复为共享卡片锚点。
- 平行曲线通过控制点法线偏移分层，并支持拖拽流转规则标签调整间距。
- 流转规则标签沿各自曲线中点法线方向放置，并自动避让重叠。

# Version 0.10.0

- 流转规则文案统一从“主体”改为“对象”，卡片状态改为“对象状态”。
- 流转规则标签完整展示执行人和对象的时间、状态、行为。
- 一对多连线按来源和目标锚点分层，连线与标签不再重叠。

# Version 0.9.1

- 修复从右侧属性栏按住拖出时，浏览器派发背景 click 导致编辑状态丢失的问题。

# Version 0.9.0

- 对象拆分为对象类型、对象名称、当前状态三要素。
- Schema、页面、通用示例和 E2E 同步支持 `subject.name`。

# Version 0.8.0

- 流程卡片将“对象”和“当前状态”拆开展示与编辑。
- 增加对象、当前状态的业务解释，并同步更新通用示例与 Schema 描述。

# Version 0.7.0

- 新增「保存草稿」按钮和自动保存状态提示。
- 修复流程卡片嵌套字段、流转规则执行动作 / 对象行为修改后未能写入草稿的问题。

# Version 0.6.0

- 画布新增放大、缩小、重置缩放和 Ctrl/⌘ + 滚轮缩放。
- 缩放以鼠标位置为中心，视觉缩放不改变流程卡片布局坐标。

# Version 0.5.1

- 修复底部代码栏标题行错误占用弹性空间的问题，输出区域恢复为主要区域。

# Version 0.5.0

- 采用 Fluent Light 视觉语言重构命令栏、Mica 侧栏、Acrylic 画布卡片和底部 Dock。
- 统一 Fluent 色板、圆角、阴影、焦点环与动效曲线；保留 EBSCN 品牌标识。

# Version 0.4.0

- 面向业务人员重命名流程卡片、客户触达内容和执行跟进动作，并补充业务解释。
- 内部卡片、流转规则、动作编号自动生成，业务人员不再手工填写或修改。
- 导入 JSON 缺少内部编号时自动补齐；显式非法编号仍保留并进入校验错误。

# Version 0.3.0

- 编排器定位为全项目通用工具，移除具体策略专属示例内容和固定时间枚举。
- 时间 / 阶段改为自由业务表达式，由各策略范式适配器解释排序和口径。

# Version 0.2.0

- 新增左栏、右栏、下栏收起 / 展开控制。
- 面板显示状态保存到本地，刷新后保持用户布局。

# Version 0.1.0

- 首个静态 MVP：策略编排画布、结构化 JSON、Mermaid 导出、实时校验与本地草稿。
- 契约版本：`strategy-flow-input/0.1`。
- 本版本不写工单、不写 registry、不直接生成提交表。
