# Changelog

## Unreleased

### Added

- 导入菜单新增「追加 Design」：上传 Design JSON 时合并进当前画布，不再替换上一个 design，支持多 design 组合编排。
  - `localId` 冲突自动重命名并同步重映射连线、动作引用；改名清单在追加结果提示中给出数量。
  - 策略字段（名称、范式、Track 模式、标签字典版本等）不一致时保留当前草稿值，并以 `MERGE_STRATEGY_FIELD_CONFLICT` 警告提示；空草稿则整体采用 incoming 的文档级设置。
  - taxonomy 标签 code 属业务输入，冲突按既有 `TAG_CODE_DUPLICATE` 阻断导出，不做静默合并。
  - 追加卡片整体右移避让现有画布内容；布局字段仅影响呈现，不参与业务语义。
  - 追加结果仍是单一 `strategy-flow-input/0.9` 文档，导出 JSON 为事实源，round-trip 不变。

## 1.13.2 — 2026-12-16

Wording only (Issue #18): current-tense docs and contracts no longer use the board-specific legacy term for the downstream definition artifact.

### Changed

- `contracts/strategy-flow-input-0.9.schema.json` (and its `schema/` mirror): `strategyActions[].action` is "由业务显式填写"; `schemaVersion` stays 0.9.
- `README.md` 0.9 section and `AGENTS.md`: generic downstream wording (下游业务口径 / 由业务显式填写).
- `index.html` MVP note: "不直接生成下游定义工件".

## 1.13.1 — 2026-12-15

### Fixed

- `examples/customer-strategy.json` was declared as 0.9 but kept the 0.1 structure; it declares 0.1 again and a new test imports every shipped example under its own declared version.

## 1.13.0 — 2026-12-14

Upgrade the design contract to `strategy-flow-input/0.9`.

### Added

- `strategyActions[].action` (optional, free text): the action name filled in explicitly by the business; never inferred from `theme`.
- `strategyActions[].materials` (optional, free-text list): materials in the suggested form `类型：引用`; no type enumeration.
- Inspector fields for 动作 and 素材 on 客户触达内容; examples `strategy-flow-input-0.9-no-track.json` / `-0.9-track-enabled.json`.

### Changed

- 0.8 documents import without a Track assignment and upgrade to 0.9 with `action` / `materials` normalised to empty values; older versions migrate straight to 0.9.
- 0.8 documents carrying `action` / `materials` are rejected as unknown fields: the two keys belong to 0.9 only.

## 1.12.0 — 2026-10-19

Updated `strategy-taxonomy/2026-10` for the strategy board's latest label system. `strategy-taxonomy/2026-09` remains read-only and unchanged.

### Added

- `business_permission_open / 业务权限开通策略包` under `business_open`.

### Changed label names

Stable codes are unchanged:

- `generic`: `通用客群` → `新开客群`
- `new_customer_service`: `新客服务` → `入金激活场景`
- `business_open`: `业务开通` → `业务开通场景`
- `product_sales`: `产品销售` → `产品销售场景`
- `churn_retention`: `流失挽留` → `流失挽留场景`
- `user_operations`: `用户运营` → `用户运营场景`
- `new_customer_deposit`: `新客入金` → `入金活动策略包`
- `wealth_management_product_sales`: `理财产品销售策略` → `产品配置策略包`
- `premium_advisory_sales`: `高阶投顾销售策略` → `投顾签约策略包`
- `value_added_tool_sales`: `增值工具销售策略` → `工具销售策略包`
- `premium_customer_retention`: `高阶客户防流失策略` → `防流失策略包`
- `basic_service`: `基础服务策略` → `基础服务策略包`

### Disabled

- `permission_100k_open`
- `permission_500k_open`
- Existing obsolete `2026-10` disabled codes remain unavailable and are never silently remapped.

### Compatibility

- Historical `2026-09` documents retain their version, labels, values, and audit facts.
- Current documents with labels must use the `2026-10` labels above; stale labels fail with `TAG_LABEL_MISMATCH`.
- Disabled codes fail with `TAG_CODE_INACTIVE` at a concrete taxonomy path and require an explicit business re-selection.
- UI and export ordering now follows the strategy-board dictionary order.
