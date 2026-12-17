# Changelog

## Unreleased

### Added

- 客户触达内容和执行跟进动作支持复制到另一张流程卡片：属性栏「复制到其他流程卡片」一步完成，`Ctrl/⌘ + C` 复制动作后选中目标卡片再 `Ctrl/⌘ + V` 也可粘贴。
  - 复制保留全部业务内容并生成新的 `sa` / `pa` 系统编号，原动作不变。
  - 绑定的流转规则属于源卡片出边，跨卡片复制后清空；继承字段由目标卡片实时派生。
  - 对象分类卡片禁止挂接客户触达内容，复制到分类卡片会被阻止并提示。
  - 选中流程卡片后可通过「复制本卡片业务内容」一次性复制该卡片下的全部动作。
- 导入菜单新增「追加 Design」：上传 Design JSON 时合并进当前画布，不再替换上一个 design，支持多 design 组合编排。
  - `localId` 冲突自动重命名并同步重映射连线、动作引用；改名清单在追加结果提示中给出数量。
  - 策略字段（名称、范式、Track 模式、标签字典版本等）不一致时保留当前草稿值，并以 `MERGE_STRATEGY_FIELD_CONFLICT` 警告提示；空草稿则整体采用 incoming 的文档级设置。
  - taxonomy 标签 code 属业务输入，冲突按既有 `TAG_CODE_DUPLICATE` 阻断导出，不做静默合并。
  - 追加卡片整体右移避让现有画布内容；布局字段仅影响呈现，不参与业务语义。
  - 追加结果仍是单一 `strategy-flow-input/0.8` 文档，导出 JSON 为事实源，round-trip 不变。

### Fixed

- 触达场景 / 触达方式下拉打开时按 `Esc` 只关闭下拉，不再同时清空画布选中对象并把属性栏清空。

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
