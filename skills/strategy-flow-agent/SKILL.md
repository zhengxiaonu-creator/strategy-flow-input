---
name: strategy-flow-agent
description: 使用 strategy-flow-input 工作台解析非结构化策略材料、识别 Design 0.8 对象分类 / 分层信号、生成证据支撑的策略流程草稿，导出并通过本地编辑器 URL 自动呈现给业务人员裁决，最终导出 Design 0.8 与 Metadata 2.0 双 JSON；适用于 Hermes、openclaw、Codex 等 Agent 接入场景。
---

# strategy-flow-input Agent 接入

把业务人员提供的非结构化材料变成可审查、可编辑、可导出的策略流程，而不是让 Agent 直接产一份看似完整的业务结论。闭环终点是：材料 → 草稿 JSON → 本地编辑器自动呈现 → 人工裁决修改 → 导出 Design 0.8 与 Metadata 2.0 双 JSON。

## 目标

1. 用 `strategy-agent` 把本地材料解析成 evidence corpus。
2. 生成带 provenance / openQuestions 的策略草稿。
3. 把证据充分、证据冲突、信息缺失分清楚，交给业务人员裁决。
4. 用 `export-draft` + 本地编辑器 URL 把草稿直接呈现给业务人员，协助人工在编辑器中完成 Design 0.8 与 Metadata 2.0，而不是绕过工作台提交。
5. 识别材料中的对象分类 / 分层意图，并把证据、缺口和人工确认动作摊开，不替业务人员猜分类口径。
6. 交接时说明当前编辑器能力边界，避免把布局便利操作误解为业务口径变化。

## 硬规则

- 只通过 `strategy-agent` CLI 调用能力；不要直接编辑 `strategy-agent-store`、registry、dist 或其他内部 artifact。
- JSON 是事实源；Mermaid 只是沟通投影，不做 round-trip 事实源。
- 无证据不得冒充事实：`supported` / `conflict` 必须引用 corpus 中存在的 `evidenceId`；无证据字段保持 `missing` / “待确认”。
- 对象分类使用 Design 0.8 的 `classification` 卡片表达；显式分类 / 分层证据只能形成候选意图，弱信号只能作为 openQuestion，不得直接编造节点。
- 新草稿默认是 no-track Design 0.8。业务主线 Track 必须来自业务人员显式确认；不得从材料主题、节点名称、布局或执行人推断。
- 不要为让导出通过而编造看板 `registrationCaseId` / `strategyId`、taxonomy code、对象状态、时间、指标或业务口径；新建策略省略这两个看板 ID，只有看板返回后才使用。
- 会话记忆不是状态源；恢复执行只依赖本地工作区 `caseId`、status、nextAction、持久化 draft/corpus 和审计记录。
- 审批只能来自显式动作和一次性 token，不得从自由对话推断授权。
- 材料保持在用户指定的本地工作流中处理；未经用户明确授权，不要把材料内容发送到额外外部服务。

## 工作流

### 1. 建立执行上下文

- 确认仓库 / CLI 可用。若不可用，先向用户询问已有 checkout 或安装方式，不要静默安装。
- 不向业务人员询问本地工作区 `caseId`；调用 `parse-sources` 时省略该值，从响应读取自动生成结果并在后续命令中内部传递。
- 选择一个明确的持久化 store 路径，并在同一 case 的所有命令中重复使用；路径不确定时先问用户，不要猜。
- 闭环默认在仓库根目录运行、store 使用默认 `./strategy-agent-store`：导出文件落在静态服务可寻址的仓库目录内，编辑器 URL 才能直接加载。store 放在仓库外时，`export-draft` 不返回 `editorUrlQuery`，Agent 必须自行换算服务相对路径，不要猜。
- 盘点文件名和扩展名。当前支持 `.docx`、`.xlsx`、`.pptx`、`.csv`、`.md`、`.txt`。

### 2. 解析与生成

按顺序执行：

```bash
strategy-agent parse-sources \
  --store <absolute-store-dir> \
  --file 需求.docx \
  --file 流程.xlsx \
  --request-id req-ag-demo-001-parse-1

strategy-agent generate-draft \
  --store <absolute-store-dir> \
  --case <local-workspace-id-from-parse-response> \
  --request-id req-ag-demo-001-draft-1
```

本地包也可按项目 README 使用 `npx strategy-agent ...`。重试同一意图时复用同一 `requestId`；输入发生变化才换新 `requestId`。

### 3. 导出并在编辑器呈现

草稿生成后，把审查文件落盘并起本地编辑器，业务人员直接看渲染结果，不读裸 JSON：

```bash
strategy-agent export-draft \
  --store <absolute-store-dir> \
  --case <local-workspace-id> \
  --draft <draft-id> \
  --request-id req-ag-demo-001-export-1
```

- 从 `data.files` 读取 draft / corpus 两个文件的 `absolutePath`、`sha256`；当 store 位于被服务目录内时优先使用 `data.editorUrlQuery`。
- 在仓库根目录启动编辑器：`node bin/strategy-flow-input.js --port 4173`（或 `npm start -- --port 4173`），然后用系统默认浏览器打开 `http://127.0.0.1:4173/<editorUrlQuery 去掉开头 ?>`。
- 带 `?agentDraft=&agentCorpus=` 的页面会把候选自动导入画布并替换当前编辑状态；导入失败只提示错误，不动画布。抽屉不自动打开，业务人员可随时点顶栏「Agent 草稿」核对 provenance / openQuestions / evidence。
- 不要把 `urlPath` 拼到别的域名或端口之外；服务只托管仓库内文件。

### 4. 审查与协作

- 只从响应 envelope 的 `data` 中读取 manifest / corpus / draft，不从内部存储文件反推结论。
- 先整理 supported、conflict、missing、openQuestions，再引导业务人员分批确认。
- 主链不需要 `request-approval` / `confirm-draft`：人工裁决发生在编辑器里（改卡片、补字段、确认分类），最后以导出双 JSON 收口。token 审计路径仅在用户明确要求审计留痕时使用。
- 材料出现分类、分层、分群、打标或细分对象信号时，按 `references/material-decomposition.md` 的对象分类规则处理。
- 需要材料拆解方法时读 `references/material-decomposition.md`。
- 需要提问、冲突裁决、审批或交付话术时读 `references/human-collaboration.md`。

### 5. 恢复执行

新会话不要凭记忆续跑。先用稳定 store 路径调用：

```bash
strategy-agent get-case \
  --store <absolute-store-dir> \
  --case <local-workspace-id> \
  --request-id req-ag-demo-001-case-1
```

再按返回的 status / nextAction / draftIds 继续；缺 draftId 时用 `get-draft` 读取用户指定的草稿。
`nextAction = review_in_editor` 时，对目标 draft 用新 `requestId` 重新执行 `export-draft`（内容确定性重写），再按第 3 步重建编辑器 URL。

### 6. 编辑器交接与交付

- URL 导入是主路径：`?agentDraft=&agentCorpus=` 自动上画布；页面顶栏「Agent 草稿」抽屉用于逐项核对 provenance / openQuestions / evidence，文件手工导入仅作为无本地服务时的兜底。
- 新候选默认 no-track。业务人员确认需要泳道归属后，先显式启用 Track 并创建 Track，再为卡片选择或批量归属；批量归属只能选择已存在的 Track / 看板列，不改变排序，也不代表 Agent 可以推断归属。
- 业务人员拖拽流转规则起点 / 终点时，编辑器只改写 `edges[].from` / `edges[].to`；`label`、双行为、确认状态和 `layout.normalOffset` 保持不变。Agent 不得把这次布局操作描述成业务话术或行为变化。
- 对象分类卡片必须在人工确认后创建或修改；导出前需满足过程动作、出边和无客户触达内容的约束。
- 人工修正完成后，以编辑器导出的 Design 0.8 与 Metadata 2.0 双 JSON 为交付事实源，闭环到此完成；Mermaid 仅用于沟通。后续看板注册由既有 workbench 链路承接，不在本 skill 闭环内。

## Reference routing

- 命令、envelope、幂等、状态恢复、审批和编辑器交接：`references/workbench-protocol.md`
- 材料类型、事实抽取、对象分类信号、taxonomy、冲突与证据账本：`references/material-decomposition.md`
- 业务人员沟通、分批提问、人工裁决和最终交付：`references/human-collaboration.md`
