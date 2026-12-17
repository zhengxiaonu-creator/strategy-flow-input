"use strict";

const fs = require("node:fs");
const path = require("node:path");
const {isDeepStrictEqual} = require("node:util");
const {spawnSync} = require("node:child_process");
const crypto = require("node:crypto");

const root = path.resolve(__dirname, "..");
const required = [
  "app.js",
  "bin/strategy-flow-input.js",
  "contracts/strategy-flow-input-0.2.schema.json",
  "contracts/strategy-flow-input-0.3.schema.json",
  "contracts/strategy-flow-input-0.4.schema.json",
  "contracts/strategy-flow-input-0.5.schema.json",
  "contracts/strategy-flow-input-0.6.schema.json",
  "contracts/strategy-flow-input-0.7.schema.json",
  "contracts/strategy-flow-input-0.8.schema.json",
  "contracts/strategy-flow-input-0.9.schema.json",
  "contracts/strategy-flow-registration-metadata-2.0.schema.json",
  "contracts/strategy-taxonomy-2026-09.json",
  "contracts/strategy-taxonomy-2026-09.js",
  "contracts/strategy-taxonomy-2026-10.json",
  "contracts/strategy-taxonomy-2026-10.js",
  "contracts/strategy-agent-response-0.1.schema.json",
  "contracts/strategy-agent-source-manifest-0.1.schema.json",
  "contracts/strategy-agent-evidence-corpus-0.1.schema.json",
  "contracts/strategy-agent-strategy-draft-0.1.schema.json",
  "contracts/strategy-agent-errors-0.1.json",
  "examples/contracts/strategy-flow-input-0.2.json",
  "examples/contracts/strategy-flow-input-0.3.json",
  "examples/contracts/strategy-flow-input-0.4.json",
  "examples/contracts/strategy-flow-input-0.5.json",
  "examples/contracts/strategy-flow-input-0.6.json",
  "examples/contracts/strategy-flow-input-0.7.json",
  "examples/contracts/strategy-flow-input-0.8-no-track.json",
  "examples/contracts/strategy-flow-input-0.8-track-enabled.json",
  "examples/contracts/strategy-flow-input-0.9-no-track.json",
  "examples/contracts/strategy-flow-input-0.9-track-enabled.json",
  "examples/contracts/strategy-flow-registration-metadata-2.0.json",
  "examples/contracts/agent/source-manifest.example.json",
  "examples/contracts/agent/evidence-corpus.example.json",
  "examples/contracts/agent/strategy-draft.example.json",
  "examples/contracts/agent/response-generate-draft-ok.example.json",
  "examples/contracts/agent/response-export-draft-ok.example.json",
  "examples/contracts/agent/response-confirm-draft-error.example.json",
  "contracts/strategy-flow-input-cli-errors-0.1.json",
  "contracts/strategy-flow-input-bundle-manifest-0.1.schema.json",
  "contracts/strategy-flow-input-cli-validate-0.1.schema.json",
  "contracts/strategy-flow-input-cli-export-bundle-0.1.schema.json",
  "examples/contracts/cli/bundle-manifest.example.json",
  "examples/contracts/cli/validate-ok.example.json",
  "examples/contracts/cli/validate-error.example.json",
  "examples/contracts/cli/export-bundle-ok.example.json",
  "examples/contracts/cli/export-bundle-error-input-invalid.example.json",
  "examples/contracts/cli/export-bundle-error-out-dir.example.json",
  "index.html",
  "package.json",
  "CHANGELOG.md",
  "skills/strategy-flow-agent/SKILL.md",
  "skills/strategy-flow-agent/agents/openai.yaml",
  "skills/strategy-flow-agent/references/workbench-protocol.md",
  "skills/strategy-flow-agent/references/material-decomposition.md",
  "skills/strategy-flow-agent/references/human-collaboration.md",
  "schema/strategy-flow-input.schema.json",
  "schema/strategy-flow-input-0.2.schema.json",
  "styles.css",
];

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function readJson(relativePath) {
  return JSON.parse(fs.readFileSync(path.join(root, relativePath), "utf8"));
}

const clone = value => JSON.parse(JSON.stringify(value));

for (const relativePath of required) {
  assert(fs.existsSync(path.join(root, relativePath)), `Missing required file: ${relativePath}`);
}

const packageJson = readJson("package.json");
assert(packageJson.name === "strategy-flow-input", "Unexpected package name");
assert(packageJson.version === "1.14.0", "Package version must be 1.14.0");
assert(fs.readFileSync(path.join(root, "VERSION.md"), "utf8").includes("# Version 1.13.2"), "VERSION.md must record the 1.13.2 wording release");
assert(fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8").includes("## 1.13.2"), "CHANGELOG must record the 1.13.2 wording release");
assert(fs.readFileSync(path.join(root, "VERSION.md"), "utf8").includes("# Version 1.12.0"), "VERSION.md must record the 1.12.0 upgrade");
assert(fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8").includes("## 1.12.0"), "CHANGELOG must record the 1.11 to 1.12 taxonomy change");
assert(packageJson.files.includes("contracts"), "Package must include authority contracts");
assert(packageJson.bin?.["strategy-flow-input"] === "./bin/strategy-flow-input.js", "Missing CLI bin entry");

const skillEntry = fs.readFileSync(path.join(root, "skills/strategy-flow-agent/SKILL.md"), "utf8");
const skillFrontmatter = skillEntry.match(/^---\n([\s\S]*?)\n---\n/);
assert(skillFrontmatter, "Agent skill frontmatter is missing");
assert(/^name: strategy-flow-agent$/m.test(skillFrontmatter[1]), "Agent skill name is invalid");
assert(/^description: .+\S$/m.test(skillFrontmatter[1]), "Agent skill description is missing");
for (const reference of [
  "references/workbench-protocol.md",
  "references/material-decomposition.md",
  "references/human-collaboration.md",
]) {
  assert(skillEntry.includes(reference), `Agent skill reference is not linked: ${reference}`);
}
const openAiSkillPolicy = fs.readFileSync(path.join(root, "skills/strategy-flow-agent/agents/openai.yaml"), "utf8");
assert(openAiSkillPolicy.includes("allow_implicit_invocation: true"), "Agent skill must allow implicit invocation");
const skillDocumentation = {
  entry: fs.readFileSync(path.join(root, "skills/strategy-flow-agent/SKILL.md"), "utf8"),
  material: fs.readFileSync(path.join(root, "skills/strategy-flow-agent/references/material-decomposition.md"), "utf8"),
  human: fs.readFileSync(path.join(root, "skills/strategy-flow-agent/references/human-collaboration.md"), "utf8"),
  workbench: fs.readFileSync(path.join(root, "skills/strategy-flow-agent/references/workbench-protocol.md"), "utf8"),
};
for (const [text, phrase] of [
  [skillDocumentation.entry, "对象分类使用 Design 0.9 的 `classification` 卡片表达"],
  [skillDocumentation.material, "显式信号"],
  [skillDocumentation.material, "弱信号"],
  [skillDocumentation.material, "当前离线 stub 生成 Design 0.9，但不会自动生成 `classification`"],
  [skillDocumentation.human, "对象分类确认"],
  [skillDocumentation.entry, "不向业务人员询问本地工作区 `caseId`"],
  [skillDocumentation.workbench, "CLASSIFICATION_PROCESS_ACTION_REQUIRED"],
  [skillDocumentation.workbench, "新建策略导出时省略 `registrationCaseId` 与 `strategyId`"],
  [skillDocumentation.workbench, "0.2 candidate 导入编辑器后仍保持原有 `process`"],
]) {
  assert(text.includes(phrase), `Agent skill must document object classification guidance: ${phrase}`);
}
const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
assert(readme.includes("[`skills/strategy-flow-agent/SKILL.md`](skills/strategy-flow-agent/SKILL.md)"), "README must link the agent skill");
assert(readme.includes("```text\n" + packageJson.version + "\n```"), "README version block must match package.json");
for (const relativePath of required.filter(item => item.startsWith("skills/"))) {
  assert(!/\b(TODO|FIXME|PLACEHOLDER)\b/.test(fs.readFileSync(path.join(root, relativePath), "utf8")), `Agent skill contains unfinished marker: ${relativePath}`);
}

for (const script of ["app.js", "bin/strategy-flow-input.js", "bin/strategy-flow-input-cli.js", "contracts/strategy-taxonomy-2026-09.js", "contracts/strategy-taxonomy-2026-10.js", "scripts/test.js"]) {
  const result = spawnSync(process.execPath, ["--check", path.join(root, script)], {stdio: "inherit"});
  assert(result.status === 0, `Syntax check failed: ${script}`);
}
for (const script of ["agent/zip.js", "agent/parsers.js", "agent/parse.js", "agent/validate.js", "agent/taxonomy.js", "agent/models/stub.js", "agent/store.js", "agent/commands.js", "agent/index.js", "bin/strategy-agent.js"]) {
  const result = spawnSync(process.execPath, ["--check", path.join(root, script)], {stdio: "inherit"});
  assert(result.status === 0, `Syntax check failed: ${script}`);
}

const help = spawnSync(process.execPath, [path.join(root, "bin/strategy-flow-input.js"), "--help"], {encoding: "utf8"});
assert(help.status === 0 && help.stdout.includes("Usage: strategy-flow-input"), "CLI help contract failed");
const agentHelp = spawnSync(process.execPath, [path.join(root, "bin/strategy-agent.js"), "--help"], {encoding: "utf8"});
assert(agentHelp.status === 0 && agentHelp.stdout.includes("Usage: strategy-agent"), "Agent CLI help contract failed");

for (const relativePath of [
  "contracts/strategy-flow-input-0.2.schema.json",
  "contracts/strategy-flow-input-0.3.schema.json",
  "contracts/strategy-flow-input-0.4.schema.json",
  "contracts/strategy-flow-input-0.5.schema.json",
  "contracts/strategy-flow-input-0.6.schema.json",
  "contracts/strategy-flow-input-0.7.schema.json",
  "contracts/strategy-flow-registration-metadata-2.0.schema.json",
  "contracts/strategy-taxonomy-2026-09.schema.json",
  "contracts/strategy-taxonomy-2026-09.json",
  "contracts/strategy-taxonomy-2026-10.schema.json",
  "contracts/strategy-taxonomy-2026-10.json",
  "schema/strategy-taxonomy-2026-10.schema.json",
  "schema/strategy-taxonomy-2026-10.json",
  "examples/contracts/strategy-flow-input-0.2.json",
  "examples/contracts/strategy-flow-input-0.3.json",
  "examples/contracts/strategy-flow-input-0.4.json",
  "examples/contracts/strategy-flow-input-0.5.json",
  "examples/contracts/strategy-flow-input-0.6.json",
  "examples/contracts/strategy-flow-input-0.7.json",
  "examples/contracts/strategy-flow-registration-metadata-2.0.json",
  "contracts/strategy-agent-response-0.1.schema.json",
  "contracts/strategy-agent-source-manifest-0.1.schema.json",
  "contracts/strategy-agent-evidence-corpus-0.1.schema.json",
  "contracts/strategy-agent-strategy-draft-0.1.schema.json",
  "contracts/strategy-agent-errors-0.1.json",
  "examples/contracts/agent/source-manifest.example.json",
  "examples/contracts/agent/evidence-corpus.example.json",
  "examples/contracts/agent/strategy-draft.example.json",
  "examples/contracts/agent/response-generate-draft-ok.example.json",
  "examples/contracts/agent/response-confirm-draft-error.example.json",
  "contracts/strategy-flow-input-cli-errors-0.1.json",
  "contracts/strategy-flow-input-bundle-manifest-0.1.schema.json",
  "contracts/strategy-flow-input-cli-validate-0.1.schema.json",
  "contracts/strategy-flow-input-cli-export-bundle-0.1.schema.json",
  "examples/contracts/cli/bundle-manifest.example.json",
  "examples/contracts/cli/validate-ok.example.json",
  "examples/contracts/cli/validate-error.example.json",
  "examples/contracts/cli/export-bundle-ok.example.json",
  "examples/contracts/cli/export-bundle-error-input-invalid.example.json",
  "examples/contracts/cli/export-bundle-error-out-dir.example.json",
  "schema/strategy-flow-input.schema.json",
  "schema/strategy-flow-input-0.2.schema.json",
  "schema/strategy-flow-input-0.1.schema.json",
]) {
  readJson(relativePath);
}
assert(
  isDeepStrictEqual(
    readJson("schema/strategy-flow-input.schema.json"),
    readJson("contracts/strategy-flow-input-0.9.schema.json"),
  ),
  "Current schema and authority 0.9 contract must stay identical",
);

const designer = require(path.join(root, "app.js"));
assert(designer.SUPPORTED_SCHEMA_VERSIONS.join(",") === "strategy-flow-input/0.1,strategy-flow-input/0.2,strategy-flow-input/0.3,strategy-flow-input/0.4,strategy-flow-input/0.5,strategy-flow-input/0.6,strategy-flow-input/0.7,strategy-flow-input/0.8,strategy-flow-input/0.9", "Version registry contract failed");
assert(designer.parseSchemaVersion("strategy-flow-input/0.2").key === "0.2", "Valid version was not parsed");
assert(designer.parseSchemaVersion("strategy-flow-input/0.3").key === "0.3", "Valid 0.3 version was not parsed");
assert(designer.parseSchemaVersion("strategy-flow-input/0.4").key === "0.4", "Valid 0.4 version was not parsed");
assert(designer.parseSchemaVersion("strategy-flow-input/0.5").key === "0.5", "Valid 0.5 version was not parsed");
assert(designer.parseSchemaVersion("strategy-flow-input/0.6").key === "0.6", "Valid 0.6 version was not parsed");
assert(designer.parseSchemaVersion("strategy-flow-input/0.7").key === "0.7", "Valid 0.7 version was not parsed");
assert(designer.parseSchemaVersion("strategy-flow-input/0.8").key === "0.8", "Valid 0.8 version was not parsed");
assert(designer.parseSchemaVersion("strategy-flow-input/0.9").key === "0.9", "Valid 0.9 version was not parsed");
assert(designer.parseSchemaVersion("strategy-flow-input/v0.2").valid === false, "Invalid version suffix must fail");
assert(designer.parseSchemaVersion("other-flow/0.2").valid === false, "Invalid version namespace must fail");

const externalDesign = readJson("examples/contracts/strategy-flow-input-0.2.json");
const metadata = readJson("examples/contracts/strategy-flow-registration-metadata-2.0.json");
const canonical = designer.normalizeDocument(externalDesign);
canonical.registrationMetadata = metadata;
const validResult = designer.validateDocument(canonical);
assert(validResult.status === "ready_to_submit", `Authority example unexpectedly invalid: ${JSON.stringify(validResult)}`);

const exported = designer.toExportDocument(canonical);
assert(exported.schemaVersion === "strategy-flow-input/0.9", "Designer must export 0.9");
assert(exported.validation.status === "ready_to_submit", "Exported authority example must remain valid");
assert(!("registrationMetadata" in exported), "Companion metadata must not leak into design JSON");
assert(designer.validateRegistrationMetadata(metadata).status === "ready_to_submit", "Metadata authority example unexpectedly invalid");
assert(designer.toRegistrationMetadataDocument(canonical).schemaVersion === "strategy-flow-registration-metadata/2.0", "Metadata export version failed");

const roundTripped = designer.normalizeDocument(exported);
for (const key of ["strategy", "columns", "nodes", "edges", "strategyActions", "processActions"]) {
  assert(JSON.stringify(roundTripped[key]) === JSON.stringify(canonical[key]), `0.2 -> 0.7 round-trip changed ${key}`);
}
assert(JSON.stringify(roundTripped.taxonomy.selections) === JSON.stringify(canonical.taxonomy.selections), "0.2 -> 0.7 taxonomy round-trip failed");
assert(roundTripped.taxonomy.strategySubtype === canonical.taxonomy.strategySubtype, "0.2 -> 0.7 free-text round-trip failed");
assert(canonical.taxonomy.schemaVersion === "strategy-taxonomy/2026-09", "Historical 2026-09 taxonomy must not be silently upgraded");
assert(canonical.taxonomy.selections.customerClass[0].label === "通用客群", "Historical 2026-09 labels must be preserved");
assert(exported.taxonomy.schemaVersion === "strategy-taxonomy/2026-09", "Historical taxonomy export must stay on 2026-09 until explicitly edited");
assert(isDeepStrictEqual(exported.taxonomy, externalDesign.taxonomy), "Historical 2026-09 taxonomy structure and labels must round-trip unchanged");

// Append-import composes a second design into the current draft without
// replacing it. Contract: UI-reference localIds may be renamed with reference
// remapping; business input conflicts stay visible through validation.
const appendBase = designer.normalizeDocument(readJson("examples/contracts/strategy-flow-input-0.8-no-track.json"));
const appendIncoming = readJson("examples/contracts/strategy-flow-input-0.8-track-enabled.json");
const appendMerge = designer.appendDocuments(appendBase, appendIncoming);
const appendMerged = appendMerge.document;
assert(appendMerged.nodes.length === appendBase.nodes.length + appendIncoming.nodes.length, "Append must keep every existing and incoming node");
assert(appendMerged.edges.length === appendBase.edges.length + appendIncoming.edges.length, "Append must keep every existing and incoming edge");
assert(appendMerge.renames.length > 0, "Overlapping example ids must be renamed on append");
const appendNodeIds = appendMerged.nodes.map(node => node.localId);
assert(new Set(appendNodeIds).size === appendNodeIds.length, "Append must resolve node id collisions");
const appendNodeSet = new Set(appendNodeIds);
for (const edge of appendMerged.edges) {
  assert(appendNodeSet.has(edge.from) && appendNodeSet.has(edge.to), "Append must remap edge endpoints after id renames");
}
for (const action of [...appendMerged.strategyActions, ...appendMerged.processActions]) {
  assert(appendNodeSet.has(action.nodeId), "Append must remap action node references after id renames");
}
assert(appendBase.nodes.every(node => appendMerged.nodes.some(item => item.localId === node.localId)), "Append must not rename existing node ids");
assert(appendMerged.edges.every(edge => appendBase.edges.some(item => item.localId === edge.localId) || appendNodeSet.has(edge.from)), "Renamed incoming edges must point at merged nodes");
const appendReview = designer.validateDocument(appendMerged);
assert(appendReview.warnings.some(item => item.code === "MERGE_STRATEGY_FIELD_CONFLICT"), "Strategy field conflicts must surface as merge warnings");
assert(Math.max(...appendMerged.nodes.map(node => node.layout.x)) > Math.max(...appendBase.nodes.map(node => node.layout.x)), "Append must shift incoming cards right of the current canvas");
const appendExport = designer.toExportDocument(appendMerged);
const appendRoundTrip = designer.normalizeDocument(appendExport);
const appendReference = designer.normalizeDocument(appendMerged);
for (const key of ["strategy", "columns", "edges", "strategyActions", "processActions"]) {
  assert(JSON.stringify(appendRoundTrip[key]) === JSON.stringify(appendReference[key]), `Append round-trip changed ${key}`);
}
const stripTrackId = node => {
  const {trackId, ...rest} = node;
  return rest;
};
assert(JSON.stringify(appendRoundTrip.nodes.map(stripTrackId)) === JSON.stringify(appendReference.nodes.map(stripTrackId)), "Append round-trip changed nodes");

const freshAppend = designer.appendDocuments(designer.defaultDocument(), appendIncoming);
assert(freshAppend.warnings.length === 0, "Appending into an empty draft must not report conflicts");
assert(freshAppend.document.strategy.strategyName === appendIncoming.strategy.strategyName, "Empty draft must adopt incoming strategy fields");

// Append-import must not lose the incoming design's migration record. A 0.x
// upload drops display names / derived fields while normalising; those
// warnings are the only trace of the loss, so they have to survive the merge
// and stay attributable to the appended design.
const legacyAppend = readJson("examples/customer-strategy.json");
const legacyMerge = designer.appendDocuments(appendBase, legacyAppend);
const legacyAppendReview = designer.validateDocument(legacyMerge.document);
assert(legacyAppendReview.warnings.some(item => item.code === "MIGRATION_DISPLAY_NAME_DISCARDED"
  && String(item.path).startsWith("appendDesign:")), "Append must keep incoming migration warnings in validation");
assert(legacyAppendReview.warnings.some(item => item.code === "MIGRATION_TOUCH_FIELD_DISCARDED"
  && String(item.path).startsWith("appendDesign:")), "Append must keep every incoming migration warning family");
assert(legacyMerge.document.migrationAudit.some(item => item.code === "MIGRATION_TRACK_NOT_ENABLED"
  && String(item.path).startsWith("appendDesign:")), "Append must keep the incoming migration audit entry");
assert(legacyMerge.document.migrationAudit.some(item => item.code === "MIGRATION_TRACK_NOT_ENABLED"
  && !String(item.path).startsWith("appendDesign:")), "Append must keep the current draft's migration audit entry");

// Cross-card action copy keeps business content, allocates a fresh internal ID,
// and drops the edge binding because it belongs to the source card's edges.
const copyBase = designer.normalizeDocument(readJson("examples/contracts/strategy-flow-input-0.8-no-track.json"));
const copyBaseSnapshot = clone(copyBase);
const copyStrategy = designer.copyActionsToNode(copyBase, {
  nodeId: "n3",
  actions: [{kind: "strategyAction", value: copyBase.strategyActions[0]}],
});
assert(copyStrategy.ok, "Copying a strategy action must succeed");
assert(copyStrategy.actions.length === 1 && copyStrategy.actions[0].kind === "strategyAction", "Copy must report the created strategy action");
const copiedStrategy = copyStrategy.actions[0].value;
assert(copiedStrategy.localId === "sa2", "Copy must allocate the next free sa ID");
assert(copiedStrategy.nodeId === "n3", "Copy must attach the action to the target card");
assert(copiedStrategy.outgoingEdgeId === "", "Copy must drop the source card's edge binding");
for (const key of ["judge", "touchScenes", "touchMethods", "theme", "goal", "hook", "copy", "hasLink", "metrics"]) {
  assert(JSON.stringify(copiedStrategy[key]) === JSON.stringify(copyBase.strategyActions[0][key]), `Copy must preserve strategy action ${key}`);
}
assert(copyStrategy.document.strategyActions.length === copyBase.strategyActions.length + 1, "Copy must append instead of replace");
assert(JSON.stringify(copyBase) === JSON.stringify(copyBaseSnapshot), "Copy must not mutate the source document");
assert(
  JSON.stringify(designer.validateDocument(copyStrategy.document).errors) === JSON.stringify(designer.validateDocument(copyBase).errors),
  "Copying a strategy action must not add validation errors",
);
const copyRoundTrip = designer.normalizeDocument(designer.toExportDocument(copyStrategy.document));
assert(JSON.stringify(copyRoundTrip.strategyActions) === JSON.stringify(designer.normalizeDocument(copyStrategy.document).strategyActions), "Copied strategy actions must survive export round-trip");

const copyProcess = designer.copyActionsToNode(copyBase, {
  nodeId: "n1",
  actions: [{kind: "processAction", value: copyBase.processActions.find(item => item.localId === "pa1")}],
});
assert(copyProcess.ok, "Copying a process action must succeed");
const copiedProcess = copyProcess.actions[0].value;
assert(copiedProcess.localId === "pa2", "Copy must allocate the next free pa ID");
assert(copiedProcess.nodeId === "n1" && copiedProcess.outgoingEdgeId === "", "Process action copy must attach to the target card without the old edge binding");
assert(JSON.stringify(copiedProcess.metrics) === JSON.stringify(copyBase.processActions.find(item => item.localId === "pa1").metrics), "Copy must preserve process action metrics");

// Clipboard snapshots may reference IDs that were deleted or reused since the
// copy, so the operation must duplicate the passed value, never re-read it.
const staleClipboardDocument = designer.normalizeDocument(copyBase);
staleClipboardDocument.strategyActions[0].theme = "被改过的主题";
const staleCopy = designer.copyActionsToNode(staleClipboardDocument, {
  nodeId: "n3",
  actions: [{kind: "strategyAction", value: copyBase.strategyActions[0]}],
});
assert(staleCopy.ok && staleCopy.actions[0].value.theme === copyBase.strategyActions[0].theme, "Copy must duplicate the passed snapshot instead of re-reading a same-ID action");

const copyIdRun = designer.copyActionsToNode(copyStrategy.document, {
  nodeId: "n3",
  actions: [{kind: "strategyAction", value: copyStrategy.document.strategyActions[0]}],
});
assert(copyIdRun.ok && copyIdRun.actions[0].value.localId === "sa3", "Repeated copies must keep allocating unique IDs");
assert(new Set(copyIdRun.document.strategyActions.map(item => item.localId)).size === copyIdRun.document.strategyActions.length, "Copied action IDs must stay unique");

const copyToClassification = designer.copyActionsToNode(copyBase, {
  nodeId: "n0",
  actions: [{kind: "strategyAction", value: copyBase.strategyActions[0]}],
});
assert(!copyToClassification.ok && copyToClassification.message.includes("对象分类"), "Copying a strategy action onto a classification card must be blocked");
assert(!designer.copyActionsToNode(copyBase, {nodeId: "missing", actions: [{kind: "strategyAction", value: copyBase.strategyActions[0]}]}).ok, "Copying to a missing card must fail");
assert(!designer.copyActionsToNode(copyBase, {nodeId: "n3", actions: []}).ok, "Copying without actions must fail");

// Taxonomy codes are business input: collisions must block export, never be
// merged away silently.
const taxonomyAppendSource = {
  ...appendIncoming,
  taxonomy: {
    schemaVersion: "strategy-taxonomy/2026-10",
    selections: {lifecycle: [{code: "existing"}], customerClass: [{code: "generic"}]},
  },
};
const taxonomyMerge = designer.appendDocuments(designer.normalizeDocument({
  ...appendBase,
  taxonomy: {
    schemaVersion: "strategy-taxonomy/2026-10",
    selections: {lifecycle: [{code: "existing"}]},
  },
}), taxonomyAppendSource);
const taxonomyReview = designer.validateDocument(taxonomyMerge.document);
assert(taxonomyReview.errors.some(item => item.code === "TAG_CODE_DUPLICATE" && item.path.includes("lifecycle")), "Duplicate taxonomy codes must block export after append");
assert(taxonomyMerge.document.taxonomy.selections.customerClass.length === 1, "Incoming taxonomy codes must be appended, not dropped");

const taxonomySchema1010 = readJson("contracts/strategy-taxonomy-2026-10.schema.json");
const taxonomy1010 = readJson("contracts/strategy-taxonomy-2026-10.json");
assert(isDeepStrictEqual(taxonomySchema1010, readJson("schema/strategy-taxonomy-2026-10.schema.json")), "Taxonomy schema copies must stay identical");
assert(isDeepStrictEqual(taxonomy1010, readJson("schema/strategy-taxonomy-2026-10.json")), "Taxonomy dictionary copies must stay identical");
assert(taxonomySchema1010.properties.schemaVersion.const === "strategy-taxonomy/2026-10", "Taxonomy 2026-10 schema must pin its version");
assert(isDeepStrictEqual(require(path.join(root, "contracts/strategy-taxonomy-2026-10.js")), taxonomy1010), "Browser taxonomy bundle must match the authority JSON");
assert(taxonomy1010.schemaVersion === "strategy-taxonomy/2026-10", "Taxonomy contract version failed");
assert(taxonomy1010.fields.length > 0, "Taxonomy fields must not be empty");
const taxonomyFieldCodes = new Set();
for (const field of taxonomy1010.fields) {
  assert(!taxonomyFieldCodes.has(field.fieldCode), `Duplicate taxonomy field: ${field.fieldCode}`);
  taxonomyFieldCodes.add(field.fieldCode);
  assert(["single", "multi", "free_text"].includes(field.cardinality), `Invalid taxonomy cardinality: ${field.fieldCode}`);
  assert(typeof field.required === "boolean" && field.customProposals, `Invalid taxonomy field shape: ${field.fieldCode}`);
  if (field.cardinality === "free_text") continue;
  assert(Array.isArray(field.values) && field.values.length > 0, `Taxonomy field lacks values: ${field.fieldCode}`);
  const valueCodes = new Set();
  for (const value of field.values) {
    assert(!valueCodes.has(value.code), `Duplicate taxonomy value: ${field.fieldCode}/${value.code}`);
    valueCodes.add(value.code);
    assert(typeof value.label === "string" && value.label.length > 0, `Taxonomy label missing: ${field.fieldCode}/${value.code}`);
    assert(["active", "disabled"].includes(value.status), `Taxonomy status invalid: ${field.fieldCode}/${value.code}`);
  }
}
assert(taxonomySchema1010.$defs.fieldCode.pattern === "^[a-z][a-zA-Z0-9_]*$", "Taxonomy field code schema failed");
assert(taxonomySchema1010.$defs.tagCode.pattern === "^[A-Za-z0-9][A-Za-z0-9_.-]*$", "Taxonomy tag code schema failed");

const renamedLabels = new Map([
  ["generic", "新开客群"],
  ["new_customer_service", "入金激活场景"],
  ["business_open", "业务开通场景"],
  ["product_sales", "产品销售场景"],
  ["churn_retention", "流失挽留场景"],
  ["user_operations", "用户运营场景"],
  ["new_customer_deposit", "入金活动策略包"],
  ["business_permission_open", "业务权限开通策略包"],
  ["wealth_management_product_sales", "产品配置策略包"],
  ["premium_advisory_sales", "投顾签约策略包"],
  ["value_added_tool_sales", "工具销售策略包"],
  ["premium_customer_retention", "防流失策略包"],
  ["basic_service", "基础服务策略包"],
]);
for (const [code, label] of renamedLabels) {
  const definition = taxonomy1010.fields.flatMap(field => field.values ?? []).find(value => value.code === code);
  assert(definition?.label === label && definition.status === "active", `Renamed taxonomy label failed: ${code}`);
}
const disabledTaxonomyCodes = [
  "user_activation", "asset_promotion", "tail_customer_operation", "asset_downgrade_alert",
  "asset_upgrade_deposit", "asset_downgrade_defense", "customer_churn_alert", "mass_customer_retention",
  "public_fund_sales", "private_fund_sales", "asset_allocation_sales", "node_marketing",
  "wecom_operation", "wecom_migration", "permission_100k_open", "permission_500k_open",
];
const taxonomyDefinition = code => {
  const field = taxonomy1010.fields.find(item => (item.values ?? []).some(value => value.code === code));
  const value = field.values.find(item => item.code === code);
  return {field, value};
};
for (const code of disabledTaxonomyCodes) {
  const {field, value} = taxonomyDefinition(code);
  assert(field && value.status === "disabled", `Disabled taxonomy status failed: ${code}`);
}

const taxonomyFieldOf = code => taxonomy1010.fields.find(field => (field.values ?? []).some(value => value.code === code));
const taxonomyValue = code => taxonomyFieldOf(code)?.values.find(value => value.code === code);
const firstActiveChild = (parentValueCode, parentFieldCode) => {
  const childField = taxonomy1010.fields.find(field => field.parentFieldCode === parentFieldCode);
  return childField?.values.find(value => value.status === "active" && value.parentCode === parentValueCode);
};

const currentTaxonomyDesign = readJson("examples/contracts/strategy-flow-input-0.8-no-track.json");

// Every active dictionary value must be acceptable with its canonical label.
// Parent-dependent values are tested one at a time because businessScene is
// single-select and several child fields have exclusivity rules.
for (const field of taxonomy1010.fields) {
  for (const value of field.values ?? []) {
    if (value.status !== "active") continue;
    const variant = clone(currentTaxonomyDesign);
    const selected = {code: value.code, label: value.label};
    if (value.parentCode) selected.parentCode = value.parentCode;
    variant.taxonomy.tagSelections = variant.taxonomy.tagSelections.map(selection => {
      if (selection.fieldCode === field.fieldCode) return {fieldCode: field.fieldCode, values: [selected]};
      if (value.parentCode && selection.fieldCode === field.parentFieldCode) {
        const parent = taxonomyValue(value.parentCode);
        return {fieldCode: field.parentFieldCode, values: [{code: parent.code, label: parent.label}]};
      }
      return selection;
    });
    // Parent fields need one compatible child to satisfy the child-required rule.
    for (const childField of taxonomy1010.fields.filter(item => item.parentFieldCode === field.fieldCode)) {
      const child = firstActiveChild(value.code, field.fieldCode);
      if (child) {
        variant.taxonomy.tagSelections = variant.taxonomy.tagSelections.map(selection =>
          selection.fieldCode === childField.fieldCode
            ? {fieldCode: childField.fieldCode, values: [{code: child.code, label: child.label, parentCode: value.code}]}
            : selection
        );
      }
    }
    const review = designer.validateDocument(variant);
    assert(!review.errors.some(error => error.path.startsWith("taxonomy")), `Active taxonomy value failed: ${field.fieldCode}/${value.code}: ${JSON.stringify(review.errors.filter(error => error.path.startsWith("taxonomy")))}`);
  }
}

const currentTaxonomyCanonical = designer.normalizeDocument(currentTaxonomyDesign);
const currentTaxonomyReview = designer.validateDocument(currentTaxonomyCanonical);
assert(currentTaxonomyCanonical.taxonomy.schemaVersion === designer.TAXONOMY_SCHEMA_VERSION, "Current documents must default to taxonomy 2026-10");
assert(!currentTaxonomyReview.errors.some(error => error.path.startsWith("taxonomy")), `Current taxonomy labels unexpectedly invalid: ${JSON.stringify(currentTaxonomyReview.errors.filter(error => error.path.startsWith("taxonomy")))}`);
const selectedTaxonomyValue = (documentValue, code) => Object.values(documentValue.taxonomy.selections)
  .flat()
  .find(value => value.code === code);
for (const code of ["generic", "new_customer_service", "new_customer_deposit"]) {
  assert(selectedTaxonomyValue(currentTaxonomyCanonical, code)?.label === renamedLabels.get(code), `Current valid code and label failed: ${code}`);
}
const productSalesDesign = clone(currentTaxonomyDesign);
productSalesDesign.taxonomy.tagSelections = productSalesDesign.taxonomy.tagSelections.map(selection => {
  if (selection.fieldCode === "businessScene") return {fieldCode: "businessScene", values: [{code: "product_sales", label: "产品销售场景"}]};
  if (selection.fieldCode === "strategyType") return {fieldCode: "strategyType", values: [{code: "wealth_management_product_sales", parentCode: "product_sales", label: "产品配置策略包"}]};
  return selection;
});
const productSalesReview = designer.validateDocument(productSalesDesign);
assert(!productSalesReview.errors.some(error => error.path.startsWith("taxonomy")), `Product-sales taxonomy unexpectedly invalid: ${JSON.stringify(productSalesReview.errors.filter(error => error.path.startsWith("taxonomy")))}`);
assert(selectedTaxonomyValue(designer.normalizeDocument(productSalesDesign), "wealth_management_product_sales").label === "产品配置策略包", "Current product-sales label failed");
const currentTaxonomyExport = designer.toExportDocument(currentTaxonomyCanonical);
assert(currentTaxonomyExport.taxonomy.schemaVersion === "strategy-taxonomy/2026-10", "New export must use taxonomy 2026-10");
assert(isDeepStrictEqual(designer.toExportDocument(designer.normalizeDocument(currentTaxonomyExport)).taxonomy, currentTaxonomyExport.taxonomy), "2026-10 taxonomy must round-trip unchanged");
const unorderedProductDesign = clone(productSalesDesign);
unorderedProductDesign.taxonomy.tagSelections.find(selection => selection.fieldCode === "strategyType").values.reverse();
unorderedProductDesign.taxonomy.tagSelections.find(selection => selection.fieldCode === "strategyType").values.push(
  {code: "value_added_tool_sales", parentCode: "product_sales", label: "工具销售策略包"},
  {code: "premium_advisory_sales", parentCode: "product_sales", label: "投顾签约策略包"},
);
const unorderedProductExport = designer.toExportDocument(unorderedProductDesign);
assert(isDeepStrictEqual(
  unorderedProductExport.taxonomy.tagSelections.find(selection => selection.fieldCode === "strategyType").values.map(value => value.code),
  ["wealth_management_product_sales", "premium_advisory_sales", "value_added_tool_sales"],
), "2026-10 export must use dictionary order");

const staleLabels = new Map([
  ["generic", "通用客群"],
  ["new_customer_service", "新客服务"],
  ["business_open", "业务开通"],
  ["product_sales", "产品销售"],
  ["churn_retention", "流失挽留"],
  ["user_operations", "用户运营"],
  ["new_customer_deposit", "新客入金"],
  ["premium_advisory_sales", "高阶投顾销售策略"],
  ["value_added_tool_sales", "增值工具销售策略"],
  ["premium_customer_retention", "高阶客户防流失策略"],
  ["basic_service", "基础服务策略"],
  ["wealth_management_product_sales", "理财产品销售策略"],
]);
const v1_11Labels = new Map([
  ["new_customer_service", "入金激活"],
  ["business_open", "业务开通"],
  ["product_sales", "产品销售"],
  ["churn_retention", "流失挽留"],
  ["user_operations", "用户运营"],
  ["new_customer_deposit", "入金策略"],
  ["wealth_management_product_sales", "产品配置策略"],
  ["premium_advisory_sales", "高阶投顾销售策略"],
  ["value_added_tool_sales", "增值工具销售策略"],
  ["premium_customer_retention", "高阶客户防流失策略"],
  ["basic_service", "基础服务策略"],
]);
for (const [code, staleLabel] of [...staleLabels, ...v1_11Labels]) {
  const staleLabelDesign = clone(["wealth_management_product_sales", "premium_advisory_sales", "value_added_tool_sales"].includes(code) ? productSalesDesign : currentTaxonomyDesign);
  staleLabelDesign.taxonomy.tagSelections.forEach(selection => {
    selection.values.forEach(value => {
      if (value.code === code) value.label = staleLabel;
    });
  });
  if (!staleLabelDesign.taxonomy.tagSelections.some(selection => selection.values.some(value => value.code === code))) continue;
  const staleLabelReview = designer.validateDocument(staleLabelDesign);
  assert(staleLabelReview.errors.some(error => error.code === "TAG_LABEL_MISMATCH" && error.message.includes(staleLabel)), `Stale label must fail for ${code}`);
  if (code === "generic") {
    const staleLabelGate = designer.outputContractGate({...staleLabelDesign, registrationMetadata: metadata});
    assert(staleLabelGate.blocking.some(error => error.code === "TAG_LABEL_MISMATCH"), "Stale taxonomy label must block export");
  }
}

for (const code of disabledTaxonomyCodes) {
  const disabledImport = clone(currentTaxonomyDesign);
  const {field, value} = taxonomyDefinition(code);
  const selection = {fieldCode: field.fieldCode, values: [{code, label: value.label}]};
  if (value.parentCode) selection.values[0].parentCode = value.parentCode;
  if (field.fieldCode === "strategyType") {
    disabledImport.taxonomy.tagSelections = disabledImport.taxonomy.tagSelections.map(item => {
      if (item.fieldCode === "businessScene") return {fieldCode: "businessScene", values: [{code: value.parentCode, label: taxonomyDefinition(value.parentCode).value.label}]};
      if (item.fieldCode === "strategyType") return selection;
      return item;
    });
  } else {
    disabledImport.taxonomy.tagSelections = disabledImport.taxonomy.tagSelections.map(item => item.fieldCode === field.fieldCode ? selection : item);
  }
  const review = designer.validateDocument(disabledImport);
  assert(review.errors.some(error => error.code === "TAG_CODE_INACTIVE" && error.path.startsWith("taxonomy.tagSelections")), `Disabled taxonomy code must be rejected: ${code}`);
  if (code === "user_activation") {
    assert(review.errors.some(error => error.code === "TAG_CODE_INACTIVE" && error.path === "taxonomy.tagSelections.businessScene[0].code"), "Disabled import error must point to the concrete taxonomy JSON path");
    const disabledGate = designer.outputContractGate({...disabledImport, registrationMetadata: metadata});
    assert(disabledGate.blocking.some(error => error.code === "TAG_CODE_INACTIVE"), "Disabled taxonomy code must block import/export");
  }
  if (code === "permission_100k_open" || code === "permission_500k_open") {
    assert(review.errors.some(error => error.code === "TAG_CODE_INACTIVE" && error.message.includes("业务权限开通策略包")), `Disabled permission package must direct users to business_permission_open: ${code}`);
  }
  assert(designer.normalizeDocument(disabledImport).taxonomy.selections[field.fieldCode][0].code === code, `Disabled code must not be silently remapped: ${code}`);
}

const visibleBusinessScenes = designer.selectableTaxonomyValues("businessScene").map(value => value.code);
assert(isDeepStrictEqual(visibleBusinessScenes, [
  "new_customer_service", "business_open", "product_sales", "churn_retention", "user_operations",
]), "Business-scene UI order must match the strategy-board dictionary");
assert(!visibleBusinessScenes.includes("user_activation") && !visibleBusinessScenes.includes("asset_promotion"), "Disabled business scenes must be hidden from UI choices");
for (const [sceneCode, expectedTypes] of [
  ["new_customer_service", ["new_customer_deposit"]],
  ["business_open", ["business_permission_open"]],
  ["product_sales", ["wealth_management_product_sales", "premium_advisory_sales", "value_added_tool_sales"]],
  ["churn_retention", ["premium_customer_retention"]],
  ["user_operations", ["basic_service"]],
]) {
  const visibleTypes = designer.selectableTaxonomyValues("strategyType", [], [{code: sceneCode, parentCode: null}]).map(value => value.code);
  assert(isDeepStrictEqual(visibleTypes, expectedTypes), `Active strategy-type cascade failed: ${sceneCode}`);
}
const visibleStrategyTypes = designer.selectableTaxonomyValues("strategyType");
assert(visibleStrategyTypes.every(value => value.status === "active"), "Disabled strategy types must be hidden from UI choices");
assert(!visibleStrategyTypes.some(value => disabledTaxonomyCodes.includes(value.code)), "No disabled dictionary code may appear in UI choices");

const classificationDesign = readJson("examples/contracts/strategy-flow-input-0.7.json");
const classificationCanonical = designer.normalizeDocument(classificationDesign);
classificationCanonical.registrationMetadata = metadata;
const classificationResult = designer.validateDocument(classificationCanonical);
assert(classificationResult.status === "ready_to_submit", `Classification example unexpectedly invalid: ${JSON.stringify(classificationResult)}`);
assert(classificationResult.errors.length === 0 && classificationResult.warnings.every(error => error.code === "SCHEMA_MIGRATED"), "Classification example must remain semantically clean after 0.7 import");
const classificationExport = designer.toExportDocument(classificationCanonical);
assert(classificationExport.schemaVersion === "strategy-flow-input/0.9", "Classification example must upgrade to current export 0.9");
assert(classificationExport.nodes[0].nodeType === "classification", "Classification example must use the classification node type");
assert(!("strategyId" in classificationExport.strategy), "New imported strategy must omit board-assigned strategyId");
assert(!("registrationCaseId" in classificationExport.strategy), "New imported strategy must omit board-assigned registration case id");
const classificationRoundTrip = designer.normalizeDocument(classificationExport);
for (const key of ["strategy", "columns", "nodes", "edges", "strategyActions", "processActions"]) {
  assert(JSON.stringify(classificationRoundTrip[key]) === JSON.stringify(classificationCanonical[key]), `0.7 classification round-trip changed ${key}`);
}

const noTrackDesign = readJson("examples/contracts/strategy-flow-input-0.8-no-track.json");
const noTrackCanonical = designer.normalizeDocument(noTrackDesign);
noTrackCanonical.registrationMetadata = metadata;
const noTrackResult = designer.validateDocument(noTrackCanonical);
assert(noTrackResult.status === "ready_to_submit", `0.8 no-track example unexpectedly invalid: ${JSON.stringify(noTrackResult)}`);
assert(!noTrackResult.warnings.some(error => error.path === "tracks"), "0.8 no-track must not emit a Track quality warning");
const noTrackExport = designer.toExportDocument(noTrackCanonical);
assert(!("tracks" in noTrackExport) && noTrackExport.nodes.every(node => !("trackId" in node)), "0.8 no-track export must omit tracks and trackId");
const noTrackRoundTrip = designer.toExportDocument(designer.normalizeDocument(noTrackExport));
assert(!("tracks" in noTrackRoundTrip) && noTrackRoundTrip.nodes.every(node => !("trackId" in node)), "0.8 no-track round-trip must not drift into track-enabled");

// 0.9：动作、素材是可选自由文本；0.8 文档导入后升到 0.9 且这两个字段归成空值；0.8 文档带上 0.9 字段必须被拒。
const noTrack09Design = readJson("examples/contracts/strategy-flow-input-0.9-no-track.json");
const noTrack09Canonical = designer.normalizeDocument(noTrack09Design);
noTrack09Canonical.registrationMetadata = metadata;
const noTrack09Result = designer.validateDocument(noTrack09Canonical);
assert(noTrack09Result.status === "ready_to_submit", `0.9 no-track example unexpectedly invalid: ${JSON.stringify(noTrack09Result)}`);
const noTrack09Export = designer.toExportDocument(noTrack09Canonical);
assert(noTrack09Export.schemaVersion === "strategy-flow-input/0.9", "0.9 example must export 0.9");
const exportedAction09 = noTrack09Export.strategyActions.find(action => action.localId === noTrack09Design.strategyActions[0].localId);
assert(exportedAction09.action === "入金提醒", "0.9 example must round-trip the free-text action");
assert(isDeepStrictEqual(exportedAction09.materials, ["链接：https://example.ebscn.com/newcomer-gift", "券：新客大礼包"]), "0.9 example must round-trip the free-text materials list");
assert(noTrackResult.status === "ready_to_submit", "0.8 example must still import");
assert(noTrackExport.schemaVersion === "strategy-flow-input/0.9", "0.8 example must upgrade to current export 0.9");
assert(noTrackExport.strategyActions.every(action => action.action === "" && isDeepStrictEqual(action.materials, [])), "0.8 import must normalise action/materials to empty");
const migrated08 = designer.migrateDocument(noTrackDesign);
assert(migrated08.ok && migrated08.document.schemaVersion === "strategy-flow-input/0.9" && !migrated08.document.trackMode, "0.8 must migrate to 0.9 without Track assignment");
const leaked09Raw = clone(noTrackDesign);
leaked09Raw.strategyActions[0].action = "入金提醒";
const leaked09Result = designer.validateDocument(leaked09Raw);
assert(leaked09Result.errors.some(error => error.code === "SCHEMA_UNKNOWN_FIELD" && error.path.endsWith(".action")), "0.8 document must reject 0.9-only action field");
const leaked09Unknown = clone(noTrack09Design);
leaked09Unknown.strategyActions[0].materialType = "图片";
assert(designer.validateDocument(leaked09Unknown).errors.some(error => error.code === "SCHEMA_UNKNOWN_FIELD" && error.path.endsWith(".materialType")), "0.9 document must still reject unknown strategyAction fields");
const track09Design = readJson("examples/contracts/strategy-flow-input-0.9-track-enabled.json");
const track09Canonical = designer.normalizeDocument(track09Design);
track09Canonical.registrationMetadata = metadata;
assert(designer.validateDocument(track09Canonical).status === "ready_to_submit", "0.9 track-enabled example unexpectedly invalid");
assert(designer.toExportDocument(track09Canonical).tracks.length === 2, "0.9 track-enabled example must keep two tracks");

const trackDesign = readJson("examples/contracts/strategy-flow-input-0.8-track-enabled.json");
const trackCanonical = designer.normalizeDocument(trackDesign);
trackCanonical.registrationMetadata = metadata;
const trackResult = designer.validateDocument(trackCanonical);
assert(trackResult.status === "ready_to_submit", `0.8 track-enabled example unexpectedly invalid: ${JSON.stringify(trackResult)}`);
const trackExport = designer.toExportDocument(trackCanonical);
assert(trackExport.tracks.length === 2 && trackExport.nodes.length === 5, "0.8 track example must demonstrate two tracks and complete ownership");
assert(trackExport.nodes.every(node => trackExport.tracks.some(track => track.localId === node.trackId)), "Every track-enabled node needs one valid primary Track");
const crossTrackEdge = trackExport.edges.find(edge =>
  trackExport.nodes.find(node => node.localId === edge.from).trackId
  !== trackExport.nodes.find(node => node.localId === edge.to).trackId);
assert(crossTrackEdge, "0.8 track example must demonstrate a legal cross-track handoff");
assert(trackExport.edges.every(edge => !("crossTrack" in edge)), "Cross-track state must be derived, not persisted on edges");
assert(trackExport.columns.some(column => !trackExport.nodes.some(node => node.columnId === column.localId)), "0.8 track example must demonstrate an empty board column");
assert(trackExport.nodes.filter(node => node.columnId === "c1").length > 1 && trackExport.nodes.filter(node => node.columnId === "c2").length > 1, "0.8 track example must demonstrate shared columns");
assert(trackExport.strategyActions.length > 0 && trackExport.processActions.length > 0, "0.8 track example must keep explicit action links");
const trackRoundTrip = designer.toExportDocument(designer.normalizeDocument(trackExport));
assert(isDeepStrictEqual(trackRoundTrip.tracks, trackExport.tracks), "0.8 track metadata and ordering must round-trip");
assert(isDeepStrictEqual(trackRoundTrip.nodes.map(node => [node.localId, node.trackId]), trackExport.nodes.map(node => [node.localId, node.trackId])), "0.8 node Track ownership must round-trip");
assert(isDeepStrictEqual(trackRoundTrip.columns, trackExport.columns) && isDeepStrictEqual(trackRoundTrip.nodes.map(node => [node.localId, node.sortOrder]), trackExport.nodes.map(node => [node.localId, node.sortOrder])), "Track must not change Column or node ordering");
const movedLayout = clone(trackExport);
movedLayout.nodes.forEach(node => { node.layout = {x: node.layout.x + 12345, y: node.layout.y + 999}; });
const movedLayoutRoundTrip = designer.toExportDocument(designer.normalizeDocument(movedLayout));
assert(isDeepStrictEqual(movedLayoutRoundTrip.tracks, trackExport.tracks) && isDeepStrictEqual(movedLayoutRoundTrip.columns, trackExport.columns), "Layout coordinates must not derive Track or Column facts");
assert(isDeepStrictEqual(movedLayoutRoundTrip.nodes.map(node => [node.localId, node.trackId, node.columnId, node.sortOrder]), trackExport.nodes.map(node => [node.localId, node.trackId, node.columnId, node.sortOrder])), "Layout coordinates must not change business ordering or ownership");

const authoritySchema = readJson("contracts/strategy-flow-input-0.9.schema.json");
assert(authoritySchema.properties.schemaVersion.const === "strategy-flow-input/0.9", "0.9 schema must pin its version");
assert(authoritySchema.$defs.strategyAction.additionalProperties === false, "0.9 strategyAction must stay closed");
assert(authoritySchema.$defs.strategyAction.properties.action.type === "string", "0.9 strategyAction.action must be a free-text string");
assert(isDeepStrictEqual(authoritySchema.$defs.strategyAction.properties.materials, {type: "array", items: {type: "string"}, description: authoritySchema.$defs.strategyAction.properties.materials.description}), "0.9 strategyAction.materials must be a free-text string list");
assert(!authoritySchema.$defs.strategyAction.required.includes("action") && !authoritySchema.$defs.strategyAction.required.includes("materials"), "0.9 action/materials must stay optional");
assert(isDeepStrictEqual(
  authoritySchema.$defs.taxonomy.properties.schemaVersion.enum,
  ["strategy-taxonomy/2026-09", "strategy-taxonomy/2026-10"],
), "0.8 schema must support historical and current taxonomy versions");
assert(authoritySchema.properties.tracks.minItems === 1 && authoritySchema.properties.tracks.items.$ref === "#/$defs/track", "0.8 schema must define non-empty optional tracks");
assert(authoritySchema.$defs.track.required.join(",") === "localId,name,sortOrder", "0.8 track required fields failed");
assert(authoritySchema.$defs.node.properties.trackId.$ref === "#/$defs/localId", "0.8 node trackId must be a localId reference");
assert(authoritySchema.allOf.some(branch => branch.if.required.includes("tracks") && branch.then.properties.nodes.items.required.includes("trackId")), "0.8 schema must make node trackId conditional on tracks");
assert(authoritySchema.allOf.some(branch => branch.if?.not?.required?.includes("tracks") && branch.then.properties.nodes.items.not.required.includes("trackId")), "0.8 schema must forbid node trackId when tracks are absent");

const trackFailure = (variant, code, path) => {
  const result = designer.validateDocument(variant);
  assert(result.errors.some(error => error.code === code && (!path || error.path === path)), `Expected Track error ${code}: ${JSON.stringify(result.errors)}`);
};
trackFailure({...trackDesign, tracks: []}, "TRACK_EMPTY", "tracks");
const duplicateTrackId = clone(trackDesign); duplicateTrackId.tracks[1].localId = duplicateTrackId.tracks[0].localId;
trackFailure(duplicateTrackId, "TRACK_ID_DUPLICATE", "tracks[1].localId");
const duplicateTrackOrder = clone(trackDesign); duplicateTrackOrder.tracks[1].sortOrder = duplicateTrackOrder.tracks[0].sortOrder;
trackFailure(duplicateTrackOrder, "TRACK_SORT_ORDER_DUPLICATE", "tracks[1].sortOrder");
const emptyTrackName = clone(trackDesign); emptyTrackName.tracks[0].name = "";
trackFailure(emptyTrackName, "TRACK_NAME_REQUIRED", "tracks[0].name");
const missingNodeTrack = clone(trackDesign); delete missingNodeTrack.nodes[0].trackId;
trackFailure(missingNodeTrack, "NODE_TRACK_MISSING", "nodes[0].trackId");
const unknownNodeTrack = clone(trackDesign); unknownNodeTrack.nodes[0].trackId = "track-does-not-exist";
trackFailure(unknownNodeTrack, "NODE_TRACK_NOT_FOUND", "nodes[0].trackId");
const trackWithoutMode = clone(noTrackDesign); trackWithoutMode.nodes[0].trackId = "activation";
trackFailure(trackWithoutMode, "NODE_TRACK_NOT_ENABLED", "nodes[0].trackId");
const unknownTrackField = clone(trackDesign); unknownTrackField.tracks[0].color = "#ff0000";
trackFailure(unknownTrackField, "SCHEMA_UNKNOWN_FIELD", "tracks[0].color");
const emptyTrackExportGate = designer.outputContractGate({...clone(trackDesign), tracks: [], registrationMetadata: metadata});
assert(emptyTrackExportGate.blocking.some(error => error.code === "TRACK_EMPTY"), "Empty tracks must remain an export-contract blocker after normalization");
const trackWithoutModeExportGate = designer.outputContractGate({...clone(trackWithoutMode), registrationMetadata: metadata});
assert(trackWithoutModeExportGate.blocking.some(error => error.code === "NODE_TRACK_NOT_ENABLED"), "A no-track node trackId must remain an export-contract blocker after normalization");
const incompleteTrackCanonical = clone(trackCanonical);
incompleteTrackCanonical.nodes[0].trackId = "";
assert(
  designer.outputContractGate(incompleteTrackCanonical).blocking.some(error => error.code === "NODE_TRACK_MISSING"),
  "Track-mode ownership gaps must block export",
);

const migrationSource = {...classificationDesign, registrationMetadata: metadata};
const noTrackMigration = designer.migrateDocument(migrationSource);
assert(noTrackMigration.ok, `0.7 no-track migration failed: ${JSON.stringify(noTrackMigration.errors)}`);
assert(noTrackMigration.document.schemaVersion === "strategy-flow-input/0.9" && !noTrackMigration.document.trackMode, "0.7 no-track migration must not enable Track");
assert(noTrackMigration.document.migrationAudit.some(error => error.code === "MIGRATION_TRACK_NOT_ENABLED"), "0.7 no-track migration must record Track audit");
const explicitAssignment = {
  tracks: [
    {localId: "activation", name: "触达转化", sortOrder: 10},
    {localId: "service", name: "服务承接", sortOrder: 20},
  ],
  nodeTrackIds: Object.fromEntries(classificationDesign.nodes.map((node, index) => [node.localId, index < 2 ? "activation" : "service"])),
};
const explicitMigration = designer.migrateDocument(migrationSource, explicitAssignment);
assert(explicitMigration.ok, `Explicit Track migration failed: ${JSON.stringify(explicitMigration.validation?.errors ?? explicitMigration.errors)}`);
assert(explicitMigration.document.trackMode && explicitMigration.document.nodes.every(node => node.trackId), "Explicit Track migration must assign every node");
const incompleteAssignment = clone(explicitAssignment); delete incompleteAssignment.nodeTrackIds[classificationDesign.nodes.at(-1).localId];
assert(!designer.migrateDocument(migrationSource, incompleteAssignment).ok, "Incomplete explicit Track assignment must fail");
const unknownAssignmentField = clone(explicitAssignment); unknownAssignmentField.inferFromComponent = true;
assert(
  !designer.migrateDocument(migrationSource, unknownAssignmentField).ok,
  "Explicit Track assignment must reject inference hints and unknown fields",
);
assert(!noTrackMigration.document.trackMode && noTrackMigration.document.tracks.length === 0 && noTrackMigration.document.nodes.every(node => !node.trackId), "Migration must not infer Tracks from graph structure or names");
assert(
  classificationCanonical.nodes.every((node, index) => node.sortOrder === (index + 1) * 10),
  "0.7 example must explicitly order every node",
);
assert(
  JSON.stringify(classificationCanonical.nodes.filter(node => node.columnId === "c1").map(node => node.localId)) === JSON.stringify(["n0", "n1"]),
  "0.7 example must demonstrate nodes sharing a board column",
);
assert(
  JSON.stringify(classificationCanonical.nodes.filter(node => node.columnId === "c2").map(node => node.localId)) === JSON.stringify(["n2", "n3"]),
  "0.7 example must demonstrate a second board column",
);
const sameSortOrderInDifferentColumns = clone(classificationDesign);
sameSortOrderInDifferentColumns.nodes[2].sortOrder = sameSortOrderInDifferentColumns.nodes[0].sortOrder;
assert(
  !designer.validateDocument(sameSortOrderInDifferentColumns).errors.some(error => error.code === "NODE_SORT_ORDER_DUPLICATE"),
  "Node sort order uniqueness is scoped to a board column",
);
const missingColumn = clone(classificationDesign);
delete missingColumn.nodes[0].columnId;
assert(
  designer.validateDocument(missingColumn).errors.some(error => error.code === "SCHEMA_FIELD_REQUIRED" && error.path === "nodes[0].columnId"),
  "0.7 must require node columnId",
);
const unknownColumn = clone(classificationDesign);
unknownColumn.nodes[0].columnId = "column-does-not-exist";
assert(
  designer.validateDocument(unknownColumn).errors.some(error => error.code === "NODE_COLUMN_MISSING" && error.path === "nodes[0].columnId"),
  "Node references to missing columns must be blocked",
);
const duplicateColumnSortOrder = clone(classificationDesign);
duplicateColumnSortOrder.columns[1].sortOrder = duplicateColumnSortOrder.columns[0].sortOrder;
assert(
  designer.validateDocument(duplicateColumnSortOrder).errors.some(error => error.code === "COLUMN_SORT_ORDER_DUPLICATE"),
  "Duplicate column sort order must be blocked",
);
const invalidColumnSortOrder = clone(classificationDesign);
invalidColumnSortOrder.columns[0].sortOrder = -1;
assert(
  designer.validateDocument(invalidColumnSortOrder).errors.some(error => error.code === "COLUMN_SORT_ORDER_INVALID" && error.path === "columns[0].sortOrder"),
  "Negative column sort order must be blocked",
);
const duplicateSortOrder = clone(classificationDesign);
duplicateSortOrder.nodes[1].sortOrder = duplicateSortOrder.nodes[0].sortOrder;
assert(
  designer.validateDocument(duplicateSortOrder).errors.some(error => error.code === "NODE_SORT_ORDER_DUPLICATE"),
  "Duplicate node sort order must be blocked",
);
const invalidSortOrder = clone(classificationDesign);
invalidSortOrder.nodes[0].sortOrder = -1;
assert(
  designer.validateDocument(invalidSortOrder).errors.some(error => error.code === "NODE_SORT_ORDER_INVALID" && error.path === "nodes[0].sortOrder"),
  "Negative node sort order must be blocked",
);
const fractionalSortOrder = clone(classificationDesign);
fractionalSortOrder.nodes[0].sortOrder = 10.5;
assert(
  designer.validateDocument(fractionalSortOrder).errors.some(error => error.code === "NODE_SORT_ORDER_INVALID"),
  "Fractional node sort order must be blocked",
);
const missingSortOrder = clone(classificationDesign);
delete missingSortOrder.nodes[0].sortOrder;
assert(
  designer.validateDocument(missingSortOrder).errors.some(error => error.code === "SCHEMA_FIELD_REQUIRED" && error.path === "nodes[0].sortOrder"),
  "0.7 must require node sort order",
);
const legacy05SortOrder = readJson("examples/contracts/strategy-flow-input-0.5.json");
const legacy05SortOrderCanonical = designer.normalizeDocument(legacy05SortOrder);
assert(
  legacy05SortOrderCanonical.nodes.every((node, index) => node.sortOrder === (index + 1) * 10),
  "0.5 nodes must migrate sort order from array position",
);
assert(
  designer.validateDocument(legacy05SortOrderCanonical).warnings.some(error => error.code === "MIGRATION_SORT_ORDER_GENERATED"),
  "Generated node sort order must be visible during migration",
);
const legacy06Column = readJson("examples/contracts/strategy-flow-input-0.6.json");
const legacy06ColumnCanonical = designer.normalizeDocument(legacy06Column);
assert(
  JSON.stringify(legacy06ColumnCanonical.columns) === JSON.stringify([{localId: "c1", sortOrder: 10}]),
  "0.6 nodes must migrate into a default board column",
);
assert(
  legacy06ColumnCanonical.nodes.every(node => node.columnId === "c1"),
  "Every 0.6 node must reference the default board column after migration",
);
assert(
  designer.validateDocument(legacy06ColumnCanonical).warnings.some(error => error.code === "MIGRATION_DEFAULT_COLUMN_GENERATED"),
  "Default board column generation must be visible during migration",
);
legacy06ColumnCanonical.columns.push({localId: "c4", sortOrder: 40});
legacy06ColumnCanonical.nodes[0].columnId = "c4";
const canonicalRevalidation = designer.validateDocument(legacy06ColumnCanonical);
assert(
  designer.normalizeDocument(legacy06ColumnCanonical).columns.some(column => column.localId === "c4"),
  "A canonical draft must keep columns added after legacy migration",
);
assert(
  !canonicalRevalidation.errors.some(error => error.code === "NODE_COLUMN_MISSING" && error.path === "nodes[0].columnId"),
  "Revalidating a migrated draft must not discard a newly added board column",
);
const assertTouchError = (variant, code) => {
  const result = designer.validateDocument(variant);
  assert(result.errors.some(error => error.code === code), `Expected touch validation error ${code}: ${JSON.stringify(result.errors)}`);
};
const touchVariant = () => clone(classificationCanonical);
const noScene = touchVariant();
noScene.strategyActions[0].touchScenes = [];
assertTouchError(noScene, "ACTION_TOUCH_SCENE_REQUIRED");
const noMethod = touchVariant();
noMethod.strategyActions[0].touchMethods = [];
assertTouchError(noMethod, "ACTION_TOUCH_METHOD_REQUIRED");
assertTouchError(noMethod, "ACTION_TOUCH_CHILD_REQUIRED");
const unknownTouchCode = touchVariant();
unknownTouchCode.strategyActions[0].touchScenes[0].code = "unknown_touch_scene";
assertTouchError(unknownTouchCode, "ACTION_TOUCH_CODE_INVALID");
const mismatchedTouchParent = touchVariant();
mismatchedTouchParent.strategyActions[0].touchMethods[0].parentCode = "sms";
assertTouchError(mismatchedTouchParent, "ACTION_TOUCH_PARENT_MISMATCH");
const outOfScopeTouch = touchVariant();
outOfScopeTouch.taxonomy.selections.touchScene = outOfScopeTouch.taxonomy.selections.touchScene.filter(item => item.code !== "wecom");
outOfScopeTouch.taxonomy.selections.touchMethod = outOfScopeTouch.taxonomy.selections.touchMethod.filter(item => item.code !== "wecom_private_chat");
assertTouchError(outOfScopeTouch, "ACTION_TOUCH_TAXONOMY_SCOPE_MISMATCH");
const duplicateTouch = touchVariant();
duplicateTouch.strategyActions[0].touchScenes.push(clone(duplicateTouch.strategyActions[0].touchScenes[0]));
duplicateTouch.strategyActions[0].touchMethods.push(clone(duplicateTouch.strategyActions[0].touchMethods[0]));
assertTouchError(duplicateTouch, "ACTION_TOUCH_DUPLICATE");

const legacy04 = readJson("examples/contracts/strategy-flow-input-0.4.json");
const legacy04Unmatched = designer.normalizeDocument(legacy04);
assert(legacy04Unmatched.strategyActions.every(action => action.touchScenes.length === 0 && action.touchMethods.length === 0), "Unmatched 0.4 touch text must migrate to empty selections");
assert(designer.validateDocument(legacy04Unmatched).warnings.some(error => error.code === "MIGRATION_TOUCH_FIELD_DISCARDED" && error.path === "strategyActions[0].touchScene"), "Unmatched 0.4 touch scene must warn");
assert(designer.validateDocument(legacy04Unmatched).warnings.some(error => error.code === "MIGRATION_TOUCH_FIELD_DISCARDED" && error.path === "strategyActions[0].touchMethod"), "Unmatched 0.4 touch method must warn");
const legacy04Mapped = clone(legacy04);
legacy04Mapped.strategyActions[0].touchScene = "APP触达";
legacy04Mapped.strategyActions[0].touchMethod = "站内信";
const legacy04MappedCanonical = designer.normalizeDocument(legacy04Mapped);
legacy04MappedCanonical.registrationMetadata = metadata;
assert(
  JSON.stringify(legacy04MappedCanonical.strategyActions[0].touchScenes) === JSON.stringify([{code: "app"}]),
  "Exact 0.4 touch scene label must migrate to taxonomy code",
);
assert(
  JSON.stringify(legacy04MappedCanonical.strategyActions[0].touchMethods) === JSON.stringify([{code: "in_app_message", parentCode: "app"}]),
  "Exact 0.4 touch method label must migrate to taxonomy code",
);
assert(
  !designer.validateDocument(legacy04MappedCanonical).warnings.some(error => error.code === "MIGRATION_TOUCH_FIELD_DISCARDED"),
  "Exact 0.4 touch labels must not produce a discard warning",
);
const legacy04MethodMismatch = clone(legacy04);
legacy04MethodMismatch.strategyActions[0].touchScene = "短信触达";
legacy04MethodMismatch.strategyActions[0].touchMethod = "站内信";
const legacy04MethodMismatchCanonical = designer.normalizeDocument(legacy04MethodMismatch);
assert(legacy04MethodMismatchCanonical.strategyActions[0].touchMethods.length === 0, "A method outside the legacy scene must be discarded");
assert(designer.validateDocument(legacy04MethodMismatchCanonical).warnings.some(error => error.code === "MIGRATION_TOUCH_FIELD_DISCARDED" && error.path === "strategyActions[0].touchMethod"), "Method outside legacy scene must warn");
const legacy03 = readJson("examples/contracts/strategy-flow-input-0.3.json");
const legacyConflict = clone(legacy03);
legacyConflict.strategyActions[0].time = "冲突时间";
legacyConflict.processActions[0].executor = "冲突执行人";
legacyConflict.processActions[0].recipient = "冲突接收对象";
const legacyConflictCanonical = designer.normalizeDocument(legacyConflict);
assert(legacyConflictCanonical.nodes.every(node => !("displayName" in node)), "0.3 displayName must be discarded during 0.4 migration");
assert(legacyConflictCanonical.strategyActions.every(action => !("time" in action || "subjectState" in action)), "0.3 strategy derived fields must be discarded during 0.4 migration");
assert(legacyConflictCanonical.processActions.every(action => !("executor" in action || "recipient" in action)), "0.3 process derived fields must be discarded during 0.4 migration");
const legacyConflictResult = designer.validateDocument(legacyConflictCanonical);
assert(legacyConflictResult.warnings.some(error => error.code === "MIGRATION_DERIVED_FIELD_DISCARDED" && error.path === "strategyActions[0].time"), "Strategy derived-field conflict must warn");
assert(legacyConflictResult.warnings.some(error => error.code === "MIGRATION_DERIVED_FIELD_DISCARDED" && error.path === "processActions[0].executor"), "Process executor conflict must warn");
assert(legacyConflictResult.warnings.some(error => error.code === "MIGRATION_DERIVED_FIELD_DISCARDED" && error.path === "processActions[0].recipient"), "Process recipient conflict must warn");
const invalid04DerivedFields = clone(classificationDesign);
invalid04DerivedFields.nodes[0].displayName = "非法展示名";
invalid04DerivedFields.strategyActions[0].time = "非法动作时间";
invalid04DerivedFields.strategyActions[0].touchScene = "非法动作触达场景";
invalid04DerivedFields.processActions[0].executor = "非法动作执行人";
const invalid04DerivedResult = designer.validateDocument(invalid04DerivedFields);
assert(invalid04DerivedResult.errors.some(error => error.code === "SCHEMA_UNKNOWN_FIELD" && error.path === "nodes[0].displayName"), "0.4 must reject displayName");
assert(invalid04DerivedResult.errors.some(error => error.code === "SCHEMA_UNKNOWN_FIELD" && error.path === "strategyActions[0].time"), "0.4 must reject action-owned time");
assert(invalid04DerivedResult.errors.some(error => error.code === "SCHEMA_UNKNOWN_FIELD" && error.path === "strategyActions[0].touchScene"), "0.6 must reject singular legacy touch fields");
assert(invalid04DerivedResult.errors.some(error => error.code === "SCHEMA_UNKNOWN_FIELD" && error.path === "processActions[0].executor"), "0.4 must reject action-owned executor");
const invalidTouchReferences = clone(classificationDesign);
invalidTouchReferences.strategyActions[0].touchScenes[0].label = "非法 label";
invalidTouchReferences.strategyActions[0].touchMethods[0].extra = "非法字段";
assert(
  designer.validateDocument(invalidTouchReferences).errors.some(error => error.code === "SCHEMA_UNKNOWN_FIELD" && error.path === "strategyActions[0].touchScenes[0].label"),
  "0.6 touch scene references must not carry labels",
);
assert(
  designer.validateDocument(invalidTouchReferences).errors.some(error => error.code === "SCHEMA_UNKNOWN_FIELD" && error.path === "strategyActions[0].touchMethods[0].extra"),
  "0.6 touch method references must reject unknown fields",
);
for (const subjectType of ["customer", "scene", "event", "activity"]) {
  const variant = JSON.parse(JSON.stringify(classificationCanonical));
  variant.nodes[0].subject.type = subjectType;
  assert(designer.validateDocument(variant).status === "ready_to_submit", `Classification must support subject type ${subjectType}`);
}

const missingProcessAction = clone(classificationCanonical);
missingProcessAction.processActions = missingProcessAction.processActions.filter(action => action.nodeId !== "n0");
assert(designer.validateDocument(missingProcessAction).errors.some(error => error.code === "CLASSIFICATION_PROCESS_ACTION_REQUIRED"), "Classification without process action must be blocked");
const withStrategyAction = clone(classificationCanonical);
withStrategyAction.strategyActions.push({...clone(withStrategyAction.strategyActions[0]), localId: "sa-classification", nodeId: "n0", outgoingEdgeId: "e0"});
assert(designer.validateDocument(withStrategyAction).errors.some(error => error.code === "CLASSIFICATION_STRATEGY_ACTION_FORBIDDEN"), "Classification with strategy action must be blocked");
const noOutgoingEdge = clone(classificationCanonical);
noOutgoingEdge.edges = noOutgoingEdge.edges.filter(edge => edge.from !== "n0");
assert(designer.validateDocument(noOutgoingEdge).errors.some(error => error.code === "CLASSIFICATION_OUTGOING_EDGE_REQUIRED"), "Classification without outgoing edge must be blocked");
const invalidSubjectBehavior = clone(classificationCanonical);
invalidSubjectBehavior.edges.find(edge => edge.localId === "e0").subjectBehavior = {
  time: "策略启动前", action: "点击链接", status: "happened",
};
assert(designer.validateDocument(invalidSubjectBehavior).errors.some(error => error.code === "CLASSIFICATION_SUBJECT_BEHAVIOR_INVALID"), "Classification must not require subject behavior");

const classificationIn02 = clone(externalDesign);
classificationIn02.nodes[0].nodeType = "classification";
assert(designer.validateDocument(classificationIn02).errors.some(error => error.code === "ENUM_INVALID" && error.path === "nodes[0].nodeType"), "classification must not be accepted by the 0.2 contract");
const processPattern = clone(externalDesign);
processPattern.nodes.find(node => node.nodeType === "process").displayName = "客群分类（前置准备）";
const processPatternCanonical = designer.normalizeDocument(processPattern);
assert(processPatternCanonical.nodes.every(node => !("displayName" in node)), "0.4 canonical nodes must not store displayName");
assert(designer.validateDocument(processPatternCanonical).warnings.some(error => error.code === "SCHEMA_MIGRATED"), "0.2 import must expose migration");
assert(designer.validateDocument(processPatternCanonical).warnings.some(error => error.code === "MIGRATION_DISPLAY_NAME_DISCARDED"), "Discarded 0.2 displayName must be visible");
const boardIdClassification = clone(classificationCanonical);
boardIdClassification.strategy.registrationCaseId = "CASE-BOARD-ASSIGNED-001";
boardIdClassification.strategy.strategyId = "WB-BOARD-ASSIGNED-001";
const boardIdExport = designer.toExportDocument(boardIdClassification);
assert(boardIdExport.strategy.registrationCaseId === "CASE-BOARD-ASSIGNED-001", "Existing submission must retain its board-assigned case id");
assert(boardIdExport.strategy.strategyId === "WB-BOARD-ASSIGNED-001", "Existing strategy must retain its board-assigned id");
assert(designer.normalizeDocument(boardIdExport).strategy.registrationCaseId === "CASE-BOARD-ASSIGNED-001", "Board-assigned case id must round-trip");
assert(designer.normalizeDocument(boardIdExport).strategy.strategyId === "WB-BOARD-ASSIGNED-001", "Board-assigned id must round-trip");
const invalidLocalId = clone(classificationCanonical);
invalidLocalId.strategy.strategyId = "AG-LOCAL-001";
assert(designer.validateDocument(invalidLocalId).errors.some(error => error.code === "STRATEGY_ID_INVALID"), "Agent workspace id must never be used as strategyId");
const invalidLocalRegistrationCase = clone(classificationCanonical);
invalidLocalRegistrationCase.strategy.registrationCaseId = "AG-LOCAL-001";
assert(designer.validateDocument(invalidLocalRegistrationCase).errors.some(error => error.code === "REGISTRATION_CASE_ID_INVALID"), "Agent workspace id must never be used as registrationCaseId");
const sameBoardIds = clone(boardIdClassification);
sameBoardIds.strategy.registrationCaseId = sameBoardIds.strategy.strategyId;
assert(designer.validateDocument(sameBoardIds).errors.some(error => error.code === "REGISTRATION_CASE_ID_INVALID"), "Registration case id and strategy id must remain distinct");
const empty03Id = clone(classificationDesign);
empty03Id.strategy.strategyId = "";
assert(designer.validateDocument(empty03Id).errors.some(error => error.code === "STRATEGY_ID_INVALID"), "0.3 must reject an explicitly empty strategyId");
const empty03RegistrationCase = clone(classificationDesign);
empty03RegistrationCase.strategy.registrationCaseId = "";
assert(designer.validateDocument(empty03RegistrationCase).errors.some(error => error.code === "REGISTRATION_CASE_ID_INVALID"), "0.3 must reject an explicitly empty registrationCaseId");
const missing02Id = clone(externalDesign);
delete missing02Id.strategy.strategyId;
assert(designer.validateDocument(missing02Id).errors.some(error => error.code === "STRATEGY_FIELD_REQUIRED" && error.path === "strategy.strategyId"), "0.2 must still require strategyId");
const registrationCaseIn02 = clone(externalDesign);
registrationCaseIn02.strategy.registrationCaseId = "CASE-BOARD-ASSIGNED-001";
assert(designer.validateDocument(registrationCaseIn02).errors.some(error => error.code === "SCHEMA_UNKNOWN_FIELD" && error.path === "strategy.registrationCaseId"), "0.2 must not accept registrationCaseId");
const editable02NewStrategy = designer.normalizeDocument(missing02Id);
editable02NewStrategy.registrationMetadata = metadata;
assert(designer.validateDocument(editable02NewStrategy).status === "ready_to_submit", "An imported 0.2 draft with an empty id must be editable as a new 0.4 strategy");
assert(!("strategyId" in designer.toExportDocument(editable02NewStrategy).strategy), "An imported 0.2 draft with an empty id must export as a new 0.4 strategy");

// 每个示例都必须能按它自己声明的契约版本导入：升版本号不改结构是最容易犯的错（v1.13.0 的 customer-strategy.json 就犯过）。
for (const examplePath of [
  "examples/customer-strategy.json",
  ...fs.readdirSync(path.join(root, "examples/contracts")).filter(name => name.startsWith("strategy-flow-input-") && name.endsWith(".json")).map(name => `examples/contracts/${name}`),
]) {
  const exampleSchemaVersion = readJson(examplePath).schemaVersion;
  const exampleResult = designer.validateDocument(readJson(examplePath));
  // 老示例（0.1）缺 taxonomy 标签是已知待补项（TAG_FIELD_REQUIRED），不算结构错误；这里只盯 SCHEMA_*。
  const schemaErrors = exampleResult.errors.filter(error => String(error.code).startsWith("SCHEMA_"));
  assert(schemaErrors.length === 0, `${examplePath} must import under its declared ${exampleSchemaVersion}: ${JSON.stringify(schemaErrors.slice(0, 2))}`);
}
const unsupported = designer.validateDocument({...externalDesign, schemaVersion: "strategy-flow-input/0.10"});
assert(unsupported.errors.some(error => error.code === "SCHEMA_VERSION_UNSUPPORTED"), "Unknown future version must be rejected explicitly");
const malformed = designer.validateDocument({...externalDesign, schemaVersion: "strategy-flow-input/v0.2"});
assert(malformed.errors.some(error => error.code === "SCHEMA_VERSION_INVALID"), "Malformed version must be rejected");
const missingVersion = designer.validateDocument({...externalDesign, schemaVersion: ""});
assert(missingVersion.errors.some(error => error.code === "SCHEMA_VERSION_REQUIRED"), "Missing version must be rejected");
const unknownField = designer.validateDocument({...externalDesign, unexpected: true});
assert(unknownField.errors.some(error => error.code === "SCHEMA_UNKNOWN_FIELD" && error.path === "unexpected"), "0.2 unknown top-level field must be rejected");
const invalidMetadata = designer.validateRegistrationMetadata({...metadata, businessUnit: "", unexpected: true});
assert(invalidMetadata.errors.some(error => error.code === "METADATA_FIELD_REQUIRED"), "Metadata required validation failed");
assert(invalidMetadata.errors.some(error => error.code === "SCHEMA_UNKNOWN_FIELD" && error.path === "unexpected"), "Metadata unknown field validation failed");

const invalidParent = JSON.parse(JSON.stringify(canonical));
invalidParent.taxonomy.selections.assetRange[0] = {code: "30w_50w", parentCode: "generic"};
const parentResult = designer.validateDocument(invalidParent);
assert(parentResult.errors.some(error => error.code === "TAG_PARENT_MISMATCH"), "Asset-range parent mismatch must be blocking");

const legacy = JSON.parse(JSON.stringify(externalDesign));
legacy.schemaVersion = "strategy-flow-input/0.1";
legacy.strategy = {
  ...legacy.strategy,
  businessScene: "用户激活",
  strategyType: "长尾客户运营策略",
  strategySubtype: "通用客群激活策略",
};
delete legacy.taxonomy;
const migrated = designer.normalizeDocument(legacy);
// 0.1 design did not own these facts; the former sidecar values must be
// explicitly merged before the 0.2 contract can become ready to submit.
migrated.taxonomy.selections.lifecycle = [{code: "existing", parentCode: null}];
migrated.taxonomy.selections.customerClass = [{code: "generic", parentCode: null}];
migrated.taxonomy.selections.assetRange = [{code: "unlimited", parentCode: "generic"}];
migrated.taxonomy.selections.riskLevel = [{code: "unspecified", parentCode: null}];
migrated.taxonomy.selections.touchScene = [{code: "app", parentCode: null}];
migrated.taxonomy.selections.touchMethod = [{code: "in_app_message", parentCode: "app"}];
migrated.registrationMetadata = metadata;
const migratedResult = designer.validateDocument(migrated);
assert(migratedResult.status === "ready_to_submit", `0.1 migration unexpectedly invalid: ${JSON.stringify(migratedResult)}`);
assert(migratedResult.warnings.some(error => error.code === "SCHEMA_MIGRATED"), "0.1 migration must be visible");
assert(migrated.taxonomy.selections.businessScene[0].code === "user_activation", "Legacy business scene migration failed");
assert(migrated.taxonomy.selections.strategyType[0].code === "tail_customer_operation", "Legacy strategy type migration failed");

const noActionDocument = JSON.parse(JSON.stringify(canonical));
noActionDocument.edges[0].actorBehavior = {time: "T0", action: "无动作", status: "no_requirement"};
noActionDocument.edges[0].subjectBehavior = {time: "T0", action: "无动作", status: "no_requirement"};
const noActionResult = designer.validateDocument(noActionDocument);
assert(noActionResult.errors.length === 0, `no_requirement unexpectedly invalid: ${JSON.stringify(noActionResult.errors)}`);
const exportedNoAction = designer.toExportDocument(noActionDocument);
assert(exportedNoAction.edges[0].actorBehavior.action === "无动作"
  && exportedNoAction.edges[0].actorBehavior.status === "no_requirement"
  && exportedNoAction.edges[0].subjectBehavior.action === "无动作"
  && exportedNoAction.edges[0].subjectBehavior.status === "no_requirement", "No-action round-trip contract failed");

// strategy-agent/0.1 M0 contracts: shape, referential integrity, provenance
// review semantics, and the no-fabrication path from editable draft to design export.
const agentManifest = readJson("examples/contracts/agent/source-manifest.example.json");
const agentCorpus = readJson("examples/contracts/agent/evidence-corpus.example.json");
const agentDraft = readJson("examples/contracts/agent/strategy-draft.example.json");
const agentOkResponse = readJson("examples/contracts/agent/response-generate-draft-ok.example.json");
const agentExportResponse = readJson("examples/contracts/agent/response-export-draft-ok.example.json");
const agentErrorResponse = readJson("examples/contracts/agent/response-confirm-draft-error.example.json");
const agentErrors = readJson("contracts/strategy-agent-errors-0.1.json");

function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

function resolvePointer(root, pointer) {
  if (pointer === "") return {found: true, value: root};
  let value = root;
  for (const rawToken of pointer.slice(1).split("/")) {
    const key = rawToken.replace(/~1/g, "/").replace(/~0/g, "~");
    if (value === null || value === undefined || !(key in Object(value))) return {found: false};
    value = value[key];
  }
  return {found: true, value};
}

assert(agentManifest.schemaVersion === "strategy-agent-source-manifest/0.1", "Agent manifest version contract failed");
const manifestFileIds = new Set();
for (const file of agentManifest.files) {
  assert(!manifestFileIds.has(file.fileId), `Duplicate manifest fileId: ${file.fileId}`);
  manifestFileIds.add(file.fileId);
  assert(/^[0-9a-f]{64}$/.test(file.sha256), `Manifest sha256 must be lowercase hex: ${file.fileId}`);
  if (file.parserStatus === "parsed") {
    assert(file.parsedAt && Array.isArray(file.corpusIds) && file.corpusIds.length > 0, `Parsed file must cite corpus: ${file.fileId}`);
  }
  if (file.parserStatus === "unsupported" || file.parserStatus === "failed") {
    assert(Boolean(file.failureCode), `Failed file must record failureCode: ${file.fileId}`);
  }
}

assert(agentCorpus.schemaVersion === "strategy-agent-evidence-corpus/0.1", "Agent corpus version contract failed");
assert(agentCorpus.manifestId === agentManifest.manifestId, "Corpus must belong to the example manifest");
const evidenceIds = new Set();
for (const fragment of agentCorpus.fragments) {
  assert(!evidenceIds.has(fragment.evidenceId), `Duplicate evidenceId: ${fragment.evidenceId}`);
  evidenceIds.add(fragment.evidenceId);
  assert(manifestFileIds.has(fragment.fileId), `Corpus fileId not in manifest: ${fragment.fileId}`);
  assert(fragment.ordinal >= 1 && fragment.text.length > 0, `Fragment shape invalid: ${fragment.evidenceId}`);
  if (fragment.fragmentType === "table" || fragment.fragmentType === "sheet") {
    assert(fragment.table && fragment.table.columns.length > 0, `Table fragment missing structure: ${fragment.evidenceId}`);
  }
  if (fragment.fragmentType === "slide") {
    assert(fragment.slide && fragment.slide.slideNumber >= 1, `Slide fragment missing structure: ${fragment.evidenceId}`);
  }
}

assert(agentErrors.schemaVersion === "strategy-agent-errors/0.1", "Agent error registry version contract failed");
const errorCodeSet = new Set();
for (const error of agentErrors.errors) {
  assert(/^E_[A-Z][A-Z0-9_]*$/.test(error.code), `Invalid error code: ${error.code}`);
  assert(!errorCodeSet.has(error.code), `Duplicate error code: ${error.code}`);
  errorCodeSet.add(error.code);
  assert(Number.isInteger(error.httpStatus) && error.httpStatus >= 400 && error.httpStatus <= 599, `Invalid httpStatus: ${error.code}`);
  assert(typeof error.retryable === "boolean" && error.description.length > 0, `Invalid registry entry: ${error.code}`);
  assert(["request", "source", "corpus", "draft", "export", "review", "approval", "model", "internal"].includes(error.stage), `Invalid stage: ${error.code}`);
}
assert(errorCodeSet.has("E_EXPORT_DIR_INVALID"), "Export error code must be registered");

assert(agentDraft.schemaVersion === "strategy-agent-strategy-draft/0.1", "Agent draft version contract failed");
assert(agentDraft.candidate.schemaVersion === "strategy-flow-input/0.9", "Draft candidate must use 0.9 create semantics");
assert(!("strategyId" in agentDraft.candidate.strategy), "New agent draft must omit strategyId");
assert(!("registrationCaseId" in agentDraft.candidate.strategy), "New agent draft must omit registrationCaseId");
assert(agentDraft.registrationMetadataCandidate.schemaVersion === "strategy-flow-registration-metadata/2.0", "Draft metadata candidate must stay on 2.0");
assert(agentDraft.taxonomyVersion === agentDraft.candidate.taxonomy.schemaVersion, "Draft taxonomy version must match candidate");
assert(agentDraft.evidenceCorpus.corpusId === agentCorpus.corpusId, "Draft corpus id must match example corpus");
assert(agentDraft.evidenceCorpus.parserVersion === agentCorpus.parserVersion, "Draft parser version must match corpus");
const corpusFingerprint = require("node:crypto").createHash("sha256").update(canonicalJson(agentCorpus), "utf8").digest("hex");
assert(agentDraft.evidenceCorpus.sha256 === corpusFingerprint, "Corpus canonical fingerprint mismatch");

for (const item of [...agentDraft.provenance, ...agentDraft.openQuestions]) {
  const root = item.target === "metadata" ? agentDraft.registrationMetadataCandidate : agentDraft.candidate;
  const resolved = resolvePointer(root, item.pointer);
  assert(resolved.found, `Unresolvable pointer: ${item.target}:${item.pointer}`);
  if (!("status" in item)) continue;
  for (const ref of item.evidenceRefs) assert(evidenceIds.has(ref), `Unknown evidence ref: ${ref}`);
  if (item.status === "supported") {
    assert(item.evidenceRefs.length >= 1 && typeof item.confidence === "number", `Supported provenance needs evidence and confidence: ${item.pointer}`);
  } else if (item.status === "missing") {
    assert(item.evidenceRefs.length === 0, `Missing provenance must not cite evidence: ${item.pointer}`);
    const value = resolved.value;
    assert(value === "待确认" || value === "" || value === null || (Array.isArray(value) && value.length === 0), `Missing field must stay empty or 待确认: ${item.pointer}`);
  } else if (item.status === "conflict") {
    assert(item.evidenceRefs.length >= 2 && typeof item.confidence === "number" && item.note, `Conflict provenance needs two refs, confidence and note: ${item.pointer}`);
  }
}
assert(new Set(agentDraft.provenance.map(item => `${item.target || "design"}:${item.pointer}`)).size === agentDraft.provenance.length, "Duplicate provenance pointer");
assert(new Set(agentDraft.openQuestions.map(item => item.questionId)).size === agentDraft.openQuestions.length, "Duplicate openQuestion id");

const draftCanonical = designer.normalizeDocument(agentDraft.candidate);
const draftValidation = designer.validateDocument(draftCanonical);
assert(!draftValidation.errors.some(error => error.path === "strategy.strategyId"), "New strategy draft must not require a board id");
assert(designer.validateRegistrationMetadata(agentDraft.registrationMetadataCandidate).status === "ready_to_submit", "Draft metadata candidate unexpectedly invalid");

// A board-returned id turns the same draft into an update candidate; the
// normalize/validate/export round-trip must not introduce agent extensions.
const confirmedCandidate = JSON.parse(JSON.stringify(agentDraft.candidate));
confirmedCandidate.strategy.strategyId = "WB-CONTRACT-020-001";
const confirmedCanonical = designer.normalizeDocument(confirmedCandidate);
confirmedCanonical.registrationMetadata = agentDraft.registrationMetadataCandidate;
assert(designer.validateDocument(confirmedCanonical).status === "ready_to_submit", "Confirmed draft candidate unexpectedly invalid");
const confirmedExport = designer.toExportDocument(confirmedCanonical);
const confirmedRoundTrip = designer.normalizeDocument(confirmedExport);
for (const key of ["strategy", "nodes", "edges", "strategyActions", "processActions"]) {
  assert(JSON.stringify(confirmedRoundTrip[key]) === JSON.stringify(confirmedCanonical[key]), `Agent draft round-trip changed ${key}`);
}
assert(JSON.stringify(confirmedRoundTrip.taxonomy.selections) === JSON.stringify(confirmedCanonical.taxonomy.selections), "Agent draft taxonomy round-trip failed");
assert(!("provenance" in confirmedExport) && !("evidenceCorpus" in confirmedExport), "Agent envelope must not leak into 0.4 export");

assert(agentOkResponse.schemaVersion === "strategy-agent-response/0.1" && agentOkResponse.status === "ok", "Agent ok envelope contract failed");
assert(agentOkResponse.data && agentOkResponse.error === undefined, "Ok response must carry data and no error");
assert(JSON.stringify(agentOkResponse.data.draft) === JSON.stringify(agentDraft), "Ok response draft must match the draft example");
assert(agentExportResponse.command === "export-draft" && agentExportResponse.status === "ok", "Export example must be an ok export-draft envelope");
assert(new Set(agentExportResponse.data.files.map(file => file.kind)).size === 2, "Export example must carry draft and corpus files");
for (const file of agentExportResponse.data.files) {
  assert(file.absolutePath.endsWith(file.fileName) && /^[0-9a-f]{64}$/.test(file.sha256), `Export file shape invalid: ${file.kind}`);
  assert(file.urlPath.endsWith(file.fileName), `Export urlPath must point at the exported file: ${file.kind}`);
}
assert(agentExportResponse.data.editorUrlQuery.includes(encodeURIComponent(agentExportResponse.data.files.find(file => file.kind === "draft").urlPath)), "editorUrlQuery must encode the draft urlPath");
assert(agentErrorResponse.status === "error" && agentErrorResponse.error && agentErrorResponse.data === undefined, "Agent error envelope contract failed");
assert(errorCodeSet.has(agentErrorResponse.error.code), "Error response code must be registered");

// strategy-agent M1-M4: deterministic parsing, stub model, idempotency,
// one-time approval tokens, audit-backed case state, and the page gate.
const {executeCommand, Store} = require(path.join(root, "agent"));
assert(require(path.join(root, "agent")).COMMANDS.includes("export-draft"), "export-draft must be a registered agent command");
const {buildDocx, buildXlsx, buildPptx} = require(path.join(root, "tests/fixtures/agent/office-fixtures.js"));
const taxonomyContract = readJson("contracts/strategy-taxonomy-2026-10.json");
const agentStoreDir = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "strategy-agent-test-"));
const agentStore = new Store(agentStoreDir);
const agentCaseId = "AG-TEST-001";
const fixtureDocx = buildDocx({
  paragraphs: [
    {text: "新开客群入金活动策略包", style: "Heading1"},
    {text: "面向存量新开客群，资产区间不限资产，风险等级不设分风险等级；通过 APP触达 的 站内信 在启动日触达，以通用权益引导完成关键行为。"},
    {text: "业务大类为入金激活场景，策略子类为入金活动策略包。负责人：张三；提交人：李四；团队：数字金融总部客群经营与服务团队。"},
  ],
});
const fixtureXlsx = buildXlsx({
  sheets: [{
    name: "流程节点",
    columns: ["时间", "执行人", "对象", "状态", "动作"],
    rows: [
      ["启动日", "系统", "通用目标客群", "未触达", "多渠道触达"],
      ["启动后1日", "系统", "通用目标客群", "已触达", "点击链接"],
      ["观察期结束前", "责任执行人", "通用目标客群", "已转化", "人工跟进"],
    ],
  }],
});
const fixturePptx = buildPptx({slides: [["存量客群激活方案", "通过通用权益完成关键行为"]]});
const agentFiles = [
  {fileName: "brief.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", contentBase64: fixtureDocx.toString("base64")},
  {fileName: "flow.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", contentBase64: fixtureXlsx.toString("base64")},
  {fileName: "deck.pptx", mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation", contentBase64: fixturePptx.toString("base64")},
  {fileName: "notes.md", mimeType: "text/markdown", contentBase64: fs.readFileSync(path.join(root, "tests/fixtures/agent/notes.md")).toString("base64")},
];
const autoParseEnvelope = executeCommand({command: "parse-sources", requestId: "req-test-auto-parse", input: {files: agentFiles}, store: agentStore});
assert(autoParseEnvelope.status === "ok" && /^AG-w[A-Za-z0-9_-]+$/.test(autoParseEnvelope.data.caseId), `Auto workspace id failed: ${JSON.stringify(autoParseEnvelope.error ?? null)}`);
const autoParseReplay = executeCommand({command: "parse-sources", requestId: "req-test-auto-parse", input: {files: agentFiles}, store: agentStore});
assert(autoParseReplay.replayed && autoParseReplay.data.caseId === autoParseEnvelope.data.caseId, "Auto workspace id must be stable across request replay");
const autoDraftEnvelope = executeCommand({command: "generate-draft", requestId: "req-test-auto-draft", input: {caseId: autoParseEnvelope.data.caseId}, store: agentStore});
assert(autoDraftEnvelope.status === "ok", `Generated draft must accept the auto workspace id: ${JSON.stringify(autoDraftEnvelope.error ?? null)}`);
const invalidWorkspaceEnvelope = executeCommand({command: "parse-sources", requestId: "req-test-invalid-workspace", input: {caseId: "WB-INVALID", files: agentFiles.slice(0, 1)}, store: agentStore});
assert(invalidWorkspaceEnvelope.error?.code === "E_INPUT_INVALID", "Explicit invalid workspace ids must be rejected");
const missingWorkspaceDraft = executeCommand({command: "generate-draft", requestId: "req-test-missing-workspace", input: {}, store: agentStore});
assert(missingWorkspaceDraft.error?.code === "E_INPUT_INVALID", "Non-parse commands must still require a workspace id");
const parseEnvelope = executeCommand({command: "parse-sources", requestId: "req-test-parse", input: {caseId: agentCaseId, files: agentFiles}, store: agentStore});
assert(parseEnvelope.status === "ok" && !parseEnvelope.replayed, `Agent parse failed: ${JSON.stringify(parseEnvelope.error ?? null)}`);
assert(parseEnvelope.data.caseId === agentCaseId, "Explicit workspace id must be echoed in parse response");
assert(parseEnvelope.data.manifest.files.every(file => file.parserStatus === "parsed"), "All fixture formats must parse");
const parsedCorpus = parseEnvelope.data.corpus;
assert(parsedCorpus.fragments.some(fragment => fragment.fragmentType === "heading" && fragment.text === "新开客群入金活动策略包"), "docx heading not parsed");
assert(parsedCorpus.fragments.some(fragment => fragment.fragmentType === "sheet" && fragment.table?.name === "流程节点"), "xlsx sheet not parsed");
assert(parsedCorpus.fragments.some(fragment => fragment.fragmentType === "slide" && fragment.slide?.slideNumber === 1), "pptx slide not parsed");
assert(parsedCorpus.fragments.some(fragment => fragment.fragmentType === "paragraph" && fragment.text.includes("负责人：张三")), "markdown paragraph not parsed");
const parseReplay = executeCommand({command: "parse-sources", requestId: "req-test-parse", input: {caseId: agentCaseId, files: agentFiles}, store: agentStore});
assert(parseReplay.status === "ok" && parseReplay.replayed && parseReplay.data.corpus.corpusId === parsedCorpus.corpusId, "Agent parse idempotency failed");
const parseConflict = executeCommand({command: "parse-sources", requestId: "req-test-parse", input: {caseId: agentCaseId, files: agentFiles.slice(0, 1)}, store: agentStore});
assert(parseConflict.error?.code === "E_REQUEST_ID_CONFLICT", "Agent parse fingerprint conflict must be rejected");
const unsupportedEnvelope = executeCommand({command: "parse-sources", requestId: "req-test-unsupported", input: {caseId: "AG-TEST-002", files: [{fileName: "photo.png", mimeType: "image/png", contentBase64: Buffer.from("png").toString("base64")}]}, store: agentStore});
assert(unsupportedEnvelope.status === "ok" && unsupportedEnvelope.data.manifest.files[0].parserStatus === "unsupported" && unsupportedEnvelope.data.manifest.files[0].failureCode === "E_SOURCE_FILE_UNSUPPORTED", "Unsupported files must be recorded, not skipped");

const draftEnvelope = executeCommand({command: "generate-draft", requestId: "req-test-draft", input: {caseId: agentCaseId}, store: agentStore});
assert(draftEnvelope.status === "ok", `Agent draft generation failed: ${JSON.stringify(draftEnvelope.error ?? null)}`);
const generatedDraft = draftEnvelope.data.draft;
assert(generatedDraft.candidate.schemaVersion === "strategy-flow-input/0.9", "Offline stub must generate Design 0.9");
assert(generatedDraft.candidate.nodes.every(node => !("displayName" in node)), "Offline stub must omit removed displayName");
assert(!("tracks" in generatedDraft.candidate) && generatedDraft.candidate.nodes.every(node => !("trackId" in node)), "Offline stub must generate no-track 0.8 without inferring Tracks");
const selectedTaxonomy = new Map(generatedDraft.candidate.taxonomy.tagSelections.map(selection => [selection.fieldCode, selection.values.map(value => value.code)]));
for (const [fieldCode, codes] of [["lifecycle", "existing"], ["customerClass", "generic"], ["assetRange", "unlimited"], ["riskLevel", "unspecified"], ["businessScene", "new_customer_service"], ["strategyType", "new_customer_deposit"], ["touchScene", "app"], ["touchMethod", "in_app_message"]]) {
  assert(selectedTaxonomy.get(fieldCode)?.[0] === codes, `Stub taxonomy match failed: ${fieldCode}`);
}
assert(generatedDraft.candidate.nodes.length === 3 && generatedDraft.candidate.edges.length === 2, "Stub must build graph from flow table");
assert(generatedDraft.provenance.some(item => item.pointer === "/nodes" && item.status === "supported"), "Graph provenance missing");
const pageGate = designer.agentDraftGate(generatedDraft);
assert(pageGate.ready && pageGate.blocked.length === 0, "Draft layer must allow incomplete candidates into the editor");
assert(pageGate.warnings.some(item => item.reason === "open_question"), "Draft layer must preserve openQuestions as todos");
const outputGate = designer.outputContractGate({
  ...generatedDraft.candidate,
  registrationMetadata: generatedDraft.registrationMetadataCandidate,
});
assert(!outputGate.ready && !outputGate.blocking.some(item => item.path === "strategy.strategyId"), "Missing strategyId must not block a new 0.4 strategy");
const schemaCleanDraft = JSON.parse(JSON.stringify(generatedDraft));
schemaCleanDraft.registrationMetadataCandidate.submitDate = "2026-08-30";
schemaCleanDraft.registrationMetadataCandidate.effectiveFrom = "2026-08-30";
const schemaCleanGate = designer.outputContractGate({
  ...schemaCleanDraft.candidate,
  registrationMetadata: schemaCleanDraft.registrationMetadataCandidate,
});
assert(schemaCleanGate.ready, `Schema-clean candidate must pass the light export gate: ${JSON.stringify(schemaCleanGate.blocking)}`);
const schemaCleanExport = designer.toExportDocument({
  ...schemaCleanDraft.candidate,
  registrationMetadata: schemaCleanDraft.registrationMetadataCandidate,
});
assert(!("strategyId" in schemaCleanExport.strategy), "New agent strategy export must omit strategyId");
const danglingEdgeDraft = JSON.parse(JSON.stringify(schemaCleanDraft));
danglingEdgeDraft.candidate.edges[0].to = "node-does-not-exist";
const danglingEdgeGate = designer.outputContractGate({
  ...danglingEdgeDraft.candidate,
  registrationMetadata: danglingEdgeDraft.registrationMetadataCandidate,
});
assert(!danglingEdgeGate.ready && danglingEdgeGate.blocking.some(item => item.code === "EDGE_ENDPOINT_MISSING"), "Export gate must block dangling edge references");
const unknownTagDraft = JSON.parse(JSON.stringify(schemaCleanDraft));
unknownTagDraft.candidate.taxonomy.tagSelections[0].values[0].code = "custom_unknown_code";
const unknownTagGate = designer.outputContractGate({
  ...unknownTagDraft.candidate,
  registrationMetadata: unknownTagDraft.registrationMetadataCandidate,
});
assert(unknownTagGate.ready && unknownTagGate.warnings.some(item => item.code === "TAG_CODE_INVALID"), "Unknown taxonomy code should remain a review warning, not a schema hard gate");
const draftWith03Candidate = JSON.parse(JSON.stringify(generatedDraft));
assert(designer.parseAgentDraft(draftWith03Candidate).ok, "Draft parser must accept Design 0.3 candidates");
const {validateDraft} = require(path.join(root, "agent/validate"));
assert(validateDraft(draftWith03Candidate, parsedCorpus).valid, "Agent cross-file validator must accept Design 0.3 candidates");
assert(designer.parseAgentDraft({...generatedDraft, schemaVersion: "strategy-agent-strategy-draft/0.2"}).ok === false, "Draft parser must reject unknown versions");

// Regression: prose-only materials contain no flow table. The stub must still
// return a valid draft whose placeholder cards carry leaf-level missing marks;
// an array pointer can never satisfy the missing/待确认 contract.
const proseOnlyFiles = [{fileName: "brief.md", mimeType: "text/markdown", contentBase64: Buffer.from("# 存量客户激活方案\n面向存量客户的资产提升活动，负责人：王五。").toString("base64")}];
const proseParse = executeCommand({command: "parse-sources", requestId: "req-test-prose-parse", input: {files: proseOnlyFiles}, store: agentStore});
assert(proseParse.status === "ok", "Prose-only parse must succeed");
const proseDraftEnvelope = executeCommand({command: "generate-draft", requestId: "req-test-prose-draft", input: {caseId: proseParse.data.caseId}, store: agentStore});
assert(proseDraftEnvelope.status === "ok", `Prose-only draft must generate: ${JSON.stringify(proseDraftEnvelope.error ?? null)}`);
assert(proseDraftEnvelope.data.draft.candidate.nodes.length === 2, "Prose-only draft must keep the two-card scaffold");
assert(proseDraftEnvelope.data.draft.provenance.some(item => item.pointer === "/nodes/0/time" && item.status === "missing"), "Scaffold placeholders must carry leaf-level missing provenance");
assert(!proseDraftEnvelope.data.draft.provenance.some(item => item.pointer === "/nodes" || item.pointer === "/edges"), "Array-level pointers must not claim missing");
assert(proseDraftEnvelope.data.draft.openQuestions.some(item => item.pointer === "/nodes"), "Missing flow table must surface an open question");

// Campaign materials with module × condition × benefit tables must produce a
// filled, evidence-cited board instead of the placeholder scaffold.
const campaignDocx = buildDocx({
  paragraphs: [
    {text: "2027年财富升级礼", style: "Heading1"},
    {text: "活动时间：2027.1.1-2027.6.30"},
    {text: "活动对象"},
    {text: "全司2027年以前开户、风险等级C3及以上、个人正常户"},
  ],
  table: {
    columns: ["活动模块", "达标条件", "权益"],
    rows: [["见面礼", "2027年以前开户", "新客礼包"], ["资产达标礼", "月日均1万以上", "3选1权益包"]],
  },
});
const campaignParse = executeCommand({command: "parse-sources", requestId: "req-test-campaign-parse", input: {files: [{fileName: "campaign.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", contentBase64: campaignDocx.toString("base64")}]}, store: agentStore});
assert(campaignParse.status === "ok", "Campaign parse must succeed");
const campaignDraftEnvelope = executeCommand({command: "generate-draft", requestId: "req-test-campaign-draft", input: {caseId: campaignParse.data.caseId}, store: agentStore});
assert(campaignDraftEnvelope.status === "ok", `Campaign draft must generate: ${JSON.stringify(campaignDraftEnvelope.error ?? null)}`);
const campaignDraft = campaignDraftEnvelope.data.draft;
const campaignCandidate = campaignDraft.candidate;
assert(campaignCandidate.strategy.strategyName === "2027年财富升级礼", "Campaign title must become the strategy name");
assert(campaignCandidate.nodes.length === 4, "Campaign board must be entry + modules + outcome");
assert(campaignCandidate.nodes[0].time === "2027.1.1" && campaignCandidate.nodes[3].time === "2027.6.30", "Campaign period must bookend the board");
assert(campaignCandidate.nodes[1].time === "见面礼" && campaignCandidate.nodes[1].subject.state === "2027年以前开户", "Module name and condition must fill the process card");
assert(campaignCandidate.nodes[1].subject.name === "全司2027年以前开户、风险等级C3及以上、个人正常户", "Campaign audience must fill subject name");
assert(campaignCandidate.strategyActions.length === 2 && campaignCandidate.strategyActions[0].hook === "新客礼包", "Module benefits must become strategy action hooks");
assert(campaignDraft.registrationMetadataCandidate.effectiveFrom === "2027-01-01", "Campaign start must normalize into effectiveFrom");
assert(campaignDraft.registrationMetadataCandidate.coreHook === "新客礼包", "First module benefit must become coreHook");
assert(campaignDraft.provenance.some(item => item.pointer === "/nodes/1/time" && item.status === "supported"), "Module card must cite table evidence");
assert(campaignDraft.provenance.some(item => item.pointer === "/nodes/1/executor" && item.status === "missing"), "Unevidenced executor must stay a visible gap");

// Touch-plan sheets (节点×发送条件×话术) must become a timeline board with
// real copy attached as strategy actions.
const touchPlanXlsx = buildXlsx({sheets: [{
  name: "企微新客服务策略",
  columns: ["节点", "发送条件", "话术主题", "核心目标", "文案", "是否带链接"],
  rows: [
    ["T+1", "未入金", "开户欢迎", "礼包领取", "恭喜开户，礼包可领", "否"],
    ["T+5", "未入金", "APP操作引导", "推动首笔入金", "看看新人指南", "是（指南）"],
    ["T+20", "未入金", "日常陪伴", "工具转化", "工具使用技巧", "否"],
  ],
}]});
const touchParse = executeCommand({command: "parse-sources", requestId: "req-test-touch-parse", input: {files: [{fileName: "touch.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", contentBase64: touchPlanXlsx.toString("base64")}]}, store: agentStore});
const touchDraftEnvelope = executeCommand({command: "generate-draft", requestId: "req-test-touch-draft", input: {caseId: touchParse.data.caseId}, store: agentStore});
assert(touchDraftEnvelope.status === "ok", `Touch-plan draft must generate: ${JSON.stringify(touchDraftEnvelope.error ?? null)}`);
const touchCandidate = touchDraftEnvelope.data.draft.candidate;
assert(touchCandidate.nodes.length === 3 && touchCandidate.edges.length === 2, "Touch plan must chain one card per row");
assert(touchCandidate.nodes.map(node => node.time).join(",") === "T+1,T+5,T+20", "Touch plan stages must become node times");
assert(touchCandidate.nodes.every(node => node.subject.state === "未入金"), "Send conditions must become subject states");
assert(touchCandidate.strategyActions.length === 3, "Every touch row must carry a strategy action");
assert(touchCandidate.strategyActions[0].copy === "恭喜开户，礼包可领", "Message copy must stay verbatim");
assert(touchCandidate.strategyActions[1].hasLink === true && touchCandidate.strategyActions[0].hasLink === false, "Link flags must map to hasLink");
assert(touchDraftEnvelope.data.draft.provenance.some(item => item.pointer === "/strategyActions/0/copy" && item.status === "supported"), "Copy must cite sheet evidence");

// export-draft: review files for the editor URL loop. The exported bytes are
// the contract; hashes must describe them, and replay must not drift.
const exportDir = path.join(agentStoreDir, "manual-export");
const exportEnvelope = executeCommand({command: "export-draft", requestId: "req-test-export", input: {caseId: agentCaseId, draftId: generatedDraft.draftId, outDir: exportDir}, store: agentStore});
assert(exportEnvelope.status === "ok", `export-draft must succeed: ${JSON.stringify(exportEnvelope.error ?? null)}`);
assert(exportEnvelope.data.files.length === 2 && exportEnvelope.data.nextAction === "review_in_editor", "export-draft must emit draft + corpus and point at the editor");
assert(exportEnvelope.data.editorUrlQuery === undefined, "export outside the served cwd must not fabricate editorUrlQuery");
const exportedDraftFile = exportEnvelope.data.files.find(file => file.kind === "draft");
const exportedCorpusFile = exportEnvelope.data.files.find(file => file.kind === "corpus");
assert(exportedDraftFile.fileName === `${generatedDraft.draftId}.draft.json`, "Exported draft file name must be deterministic");
assert(exportedDraftFile.relativePath === `manual-export/${exportedDraftFile.fileName}`, "relativePath must be store-relative");
assert(exportedDraftFile.sha256 === require("node:crypto").createHash("sha256").update(`${JSON.stringify(generatedDraft, null, 2)}\n`, "utf8").digest("hex"), "Draft hash must describe the written bytes");
assert(JSON.parse(fs.readFileSync(exportedDraftFile.absolutePath, "utf8")).draftId === generatedDraft.draftId, "Exported draft bytes must round-trip");
assert(!("fingerprint" in JSON.parse(fs.readFileSync(exportedCorpusFile.absolutePath, "utf8"))), "Exported corpus must match the review contract without store internals");
const exportReplay = executeCommand({command: "export-draft", requestId: "req-test-export", input: {caseId: agentCaseId, draftId: generatedDraft.draftId, outDir: exportDir}, store: agentStore});
assert(exportReplay.replayed === true && JSON.stringify(exportReplay.data) === JSON.stringify(exportEnvelope.data), "export-draft replay must return the first response");
const exportConflict = executeCommand({command: "export-draft", requestId: "req-test-export", input: {caseId: agentCaseId, draftId: generatedDraft.draftId}, store: agentStore});
assert(exportConflict.error?.code === "E_REQUEST_ID_CONFLICT", "Changing outDir under one requestId must conflict");
const defaultExport = executeCommand({command: "export-draft", requestId: "req-test-export-default", input: {caseId: agentCaseId, draftId: generatedDraft.draftId}, store: agentStore});
assert(defaultExport.status === "ok" && defaultExport.data.files.every(file => file.absolutePath.startsWith(path.join(agentStoreDir, "cases", agentCaseId, "exports"))), "Default outDir must live inside the case exports directory");
const exportMissingDraft = executeCommand({command: "export-draft", requestId: "req-test-export-missing", input: {caseId: agentCaseId, draftId: "sd-missing"}, store: agentStore});
assert(exportMissingDraft.error?.code === "E_DRAFT_NOT_FOUND", "Exporting an unknown draft must fail");
const exportBadDir = executeCommand({command: "export-draft", requestId: "req-test-export-bad-dir", input: {caseId: agentCaseId, draftId: generatedDraft.draftId, outDir: path.join(agentStoreDir, "no-such-parent", "exports")}, store: agentStore});
assert(exportBadDir.error?.code === "E_EXPORT_DIR_INVALID", "Unreachable parent directory must fail with E_EXPORT_DIR_INVALID");
const exportEmptyDir = executeCommand({command: "export-draft", requestId: "req-test-export-empty-dir", input: {caseId: agentCaseId, draftId: generatedDraft.draftId, outDir: " "}, store: agentStore});
assert(exportEmptyDir.error?.code === "E_EXPORT_DIR_INVALID", "Blank outDir must fail instead of resolving to cwd");

const earlyApproval = executeCommand({command: "request-approval", requestId: "req-test-early-approval", input: {caseId: agentCaseId, draftId: generatedDraft.draftId, approver: "Terry"}, store: agentStore});
assert(earlyApproval.error?.code === "E_DRAFT_UNCONFIRMED_REQUIRED_FIELD", "Approval must be blocked while fields are unresolved");

// Evidence conflict is review material, not an audit-path gate. Once the output
// contract is schema/reference-clean, token issue and confirmation must succeed.
const auditDraft = JSON.parse(JSON.stringify(generatedDraft));
auditDraft.draftId = "sd-light-hitl-001";
auditDraft.candidate.strategy.strategyId = "WB-AGENT-LIGHT-001";
auditDraft.registrationMetadataCandidate.submitDate = "2026-08-30";
auditDraft.registrationMetadataCandidate.effectiveFrom = "2026-08-30";
auditDraft.provenance = auditDraft.provenance
  .filter(item => ![
    "design:/strategy/strategyId",
    "metadata:/submitDate",
    "metadata:/effectiveFrom",
  ].includes(`${item.target ?? "design"}:${item.pointer}`))
  .map(item => item.pointer === "/strategy/strategyName" ? {
  target: "design",
  pointer: "/strategy/strategyName",
  status: "conflict",
  evidenceRefs: [parsedCorpus.fragments[0].evidenceId, parsedCorpus.fragments[1].evidenceId],
  confidence: 0.7,
  note: "轻量工作流测试：冲突保留给人工裁决。",
} : item);
auditDraft.openQuestions.push({
  questionId: "q-light-conflict",
  target: "design",
  pointer: "/strategy/strategyName",
  question: "轻量工作流测试：openQuestion 不阻断可选审计路径。",
  evidenceRefs: [parsedCorpus.fragments[0].evidenceId],
});
agentStore.writeDraft(agentCaseId, auditDraft);
const conflictApproval = executeCommand({command: "request-approval", requestId: "req-test-light-approval", input: {caseId: agentCaseId, draftId: auditDraft.draftId, approver: "Terry"}, store: agentStore});
assert(conflictApproval.status === "ok", `Conflict/openQuestion must not block audit approval: ${JSON.stringify(conflictApproval.error ?? null)}`);
const conflictConfirm = executeCommand({command: "confirm-draft", requestId: "req-test-light-confirm", input: {caseId: agentCaseId, draftId: auditDraft.draftId, approvalToken: conflictApproval.data.approvalToken, confirmedBy: "Terry"}, store: agentStore});
assert(conflictConfirm.status === "ok" && conflictConfirm.data.draft.reviewState.status === "confirmed", `Conflict/openQuestion must not block audit confirmation: ${JSON.stringify(conflictConfirm.error ?? null)}`);
const resolvedFields = [
  {target: "metadata", pointer: "/submitDate", value: "2026-08-30"},
  {target: "metadata", pointer: "/effectiveFrom", value: "2026-08-30"},
];
const resolveEnvelope = executeCommand({command: "resolve-draft", requestId: "req-test-resolve", input: {caseId: agentCaseId, draftId: generatedDraft.draftId, resolvedFields}, store: agentStore});
assert(resolveEnvelope.status === "ok", `Human resolution failed: ${JSON.stringify(resolveEnvelope.error ?? null)}`);
assert(!resolveEnvelope.data.draft.provenance.some(item => item.target === "metadata" && ["/submitDate", "/effectiveFrom"].includes(item.pointer)), "Resolved metadata gaps must leave provenance");
assert(resolveEnvelope.data.draft.provenance.some(item => item.status === "missing" && item.pointer.endsWith("/subjectBehavior/action")), "Unevidenced design leaves must stay visible as missing");
const approvalEnvelope = executeCommand({command: "request-approval", requestId: "req-test-approval", input: {caseId: agentCaseId, draftId: generatedDraft.draftId, approver: "Terry"}, store: agentStore});
assert(approvalEnvelope.status === "ok" && approvalEnvelope.data.approvalToken.startsWith("at-"), `Approval failed: ${JSON.stringify(approvalEnvelope.error ?? null)}`);
const badToken = executeCommand({command: "confirm-draft", requestId: "req-test-confirm-bad", input: {caseId: agentCaseId, draftId: generatedDraft.draftId, approvalToken: "at-bad", confirmedBy: "Terry"}, store: agentStore});
assert(badToken.error?.code === "E_APPROVAL_TOKEN_INVALID", "Bad token must be rejected");
const confirmEnvelope = executeCommand({command: "confirm-draft", requestId: "req-test-confirm", input: {caseId: agentCaseId, draftId: generatedDraft.draftId, approvalToken: approvalEnvelope.data.approvalToken, confirmedBy: "Terry"}, store: agentStore});
assert(confirmEnvelope.status === "ok" && confirmEnvelope.data.draft.reviewState.status === "confirmed", `Confirm failed: ${JSON.stringify(confirmEnvelope.error ?? null)}`);
assert(confirmEnvelope.data.submissionCommand.includes("manage_case.py --json import-flow"), "Confirm must return the workbench import template");
assert(!confirmEnvelope.data.submissionCommand.includes("--case "), "New strategy import template must not pretend to know a board case id");
const confirmReplay = executeCommand({command: "confirm-draft", requestId: "req-test-confirm", input: {caseId: agentCaseId, draftId: generatedDraft.draftId, approvalToken: approvalEnvelope.data.approvalToken, confirmedBy: "Terry"}, store: agentStore});
assert(confirmReplay.status === "ok" && confirmReplay.replayed, "Confirm idempotency failed");
const tokenReuse = executeCommand({command: "confirm-draft", requestId: "req-test-confirm-reuse", input: {caseId: agentCaseId, draftId: generatedDraft.draftId, approvalToken: approvalEnvelope.data.approvalToken, confirmedBy: "Terry"}, store: agentStore});
assert(tokenReuse.error?.code === "E_APPROVAL_TOKEN_REUSED", "One-time token reuse must be rejected explicitly");
const caseEnvelope = executeCommand({command: "get-case", requestId: "req-test-case", input: {caseId: agentCaseId}, store: agentStore});
assert(caseEnvelope.data.case.status === "confirmed" && caseEnvelope.data.case.nextAction === "export_and_import_flow", "Case state must be confirmed");
assert(caseEnvelope.data.audit.some(entry => entry.command === "confirm-draft" && entry.outcome === "ok"), "Audit must record confirmation");

const agentConfirmedCandidate = resolveEnvelope.data.draft.candidate;
const agentConfirmedCanonical = designer.normalizeDocument(agentConfirmedCandidate);
agentConfirmedCanonical.registrationMetadata = resolveEnvelope.data.draft.registrationMetadataCandidate;
assert(designer.validateDocument(agentConfirmedCanonical).status === "ready_to_submit", "Confirmed agent candidate unexpectedly invalid");
const agentConfirmedExport = designer.toExportDocument(agentConfirmedCanonical);
assert(!("provenance" in agentConfirmedExport) && !("evidenceCorpus" in agentConfirmedExport), "Agent envelope must not leak into design export");

const indexHtml = fs.readFileSync(path.join(root, "index.html"), "utf8");
for (const id of [
  "copySelectionBtn", "pasteSelectionBtn", "undoBtn", "redoBtn", "selectionBox",
  "importMetadataBtn", "copyMetadataBtn", "downloadMetadataBtn", "metadataOutput",
  "moreActionsBtn", "openExportDrawerBtn", "exportDrawer", "exportCliTemplate",
  "columnList", "addColumnBtn", "trackModeBtn", "trackList", "addTrackBtn",
  "readinessSummary", "jsonCodePane", "metadataCodePane", "mermaidCodePane",
  "paradigmStatus", "registrationDrawer", "registrationDrawerContent", "openRegistrationDrawerBtn",
  "openExportDrawerBtn", "openRegistrationDrawerBtn",
]) {
  assert(indexHtml.includes(`id="${id}"`), `Missing interaction element: ${id}`);
}
assert(indexHtml.includes("strategy-taxonomy-2026-09.js"), "Designer page must load the taxonomy contract");
assert(indexHtml.includes("strategy-taxonomy-2026-10.js"), "Designer page must load the current taxonomy contract");
assert(!indexHtml.includes("paradigm-icon"), "Paradigm icon decoration must stay removed");
assert(!indexHtml.includes("objectView"), "Current-object editing must stay in the right high-frequency panel");
assert(indexHtml.includes("openRegistrationDrawerBtn"), "Registration configuration must be reachable from the top bar");
for (const handle of ["left", "right", "bottom"]) {
  assert(indexHtml.includes(`data-panel-resizer="${handle}"`), `Missing resizable panel handle: ${handle}`);
}

// strategy-flow-input-cli/0.1: validate --json / export-bundle envelopes, the
// bundle manifest, and the E_BUNDLE_* error registry. Examples are checked
// against their schemas with a small local validator, then the real
// subcommands run through spawnSync so the test sees exactly what an agent
// sees on stdout.
const cliValidateSchema = readJson("contracts/strategy-flow-input-cli-validate-0.1.schema.json");
const cliExportSchema = readJson("contracts/strategy-flow-input-cli-export-bundle-0.1.schema.json");
const cliManifestSchema = readJson("contracts/strategy-flow-input-bundle-manifest-0.1.schema.json");
const cliErrorRegistry = readJson("contracts/strategy-flow-input-cli-errors-0.1.json");

function assertSchema(value, schema, label, rootSchema = schema) {
  if (schema === false) throw new Error(`${label}: must be absent`);
  if (schema === true) return;
  if (schema.$ref) {
    assert(schema.$ref.startsWith("#/"), `${label}: unsupported $ref ${schema.$ref}`);
    const target = schema.$ref.slice(2).split("/").reduce((node, key) => node?.[key.replace(/~1/g, "/").replace(/~0/g, "~")], rootSchema);
    assert(target !== undefined, `${label}: unresolved $ref ${schema.$ref}`);
    return assertSchema(value, target, label, rootSchema);
  }
  if (schema.type) {
    const expected = Array.isArray(schema.type) ? schema.type : [schema.type];
    const actual = value === null ? "null" : Array.isArray(value) ? "array" : typeof value;
    assert(expected.some(type => (type === "integer" ? Number.isInteger(value) : type === actual)), `${label}: expected type ${expected.join("|")}, got ${actual}`);
  }
  if (schema.const !== undefined) assert(isDeepStrictEqual(value, schema.const), `${label}: expected const ${JSON.stringify(schema.const)}, got ${JSON.stringify(value)}`);
  if (schema.enum) assert(schema.enum.some(item => isDeepStrictEqual(item, value)), `${label}: ${JSON.stringify(value)} is not one of ${JSON.stringify(schema.enum)}`);
  if (schema.pattern && typeof value === "string") assert(new RegExp(schema.pattern, "u").test(value), `${label}: ${JSON.stringify(value)} does not match ${schema.pattern}`);
  if (schema.minLength !== undefined && typeof value === "string") assert(value.length >= schema.minLength, `${label}: shorter than ${schema.minLength}`);
  if (schema.minimum !== undefined && typeof value === "number") assert(value >= schema.minimum, `${label}: below ${schema.minimum}`);
  if (schema.format === "date-time" && typeof value === "string") assert(!Number.isNaN(Date.parse(value)), `${label}: not an ISO date-time: ${value}`);
  for (const subSchema of schema.allOf ?? []) assertSchema(value, subSchema, label, rootSchema);
  if (schema.if) {
    let matches = true;
    try {
      assertSchema(value, schema.if, label, rootSchema);
    } catch (_) {
      matches = false;
    }
    if (matches && schema.then) assertSchema(value, schema.then, label, rootSchema);
    if (!matches && schema.else) assertSchema(value, schema.else, label, rootSchema);
  }
  if (Array.isArray(value)) {
    if (schema.items) value.forEach((item, index) => assertSchema(item, schema.items, `${label}[${index}]`, rootSchema));
    if (schema.minItems !== undefined) assert(value.length >= schema.minItems, `${label}: fewer than ${schema.minItems} items`);
    if (schema.maxItems !== undefined) assert(value.length <= schema.maxItems, `${label}: more than ${schema.maxItems} items`);
    if (schema.contains) assert(value.some(item => {
      try {
        assertSchema(item, schema.contains, label, rootSchema);
        return true;
      } catch (_) {
        return false;
      }
    }), `${label}: no item matches contains ${JSON.stringify(schema.contains)}`);
    return;
  }
  if (value !== null && typeof value === "object") {
    for (const key of schema.required ?? []) assert(key in value, `${label}: missing required ${key}`);
    for (const [key, subSchema] of Object.entries(schema.properties ?? {})) {
      if (key in value) assertSchema(value[key], subSchema, `${label}.${key}`, rootSchema);
    }
    if (schema.additionalProperties === false) {
      for (const key of Object.keys(value)) assert(Object.hasOwn(schema.properties ?? {}, key), `${label}: unexpected property ${key}`);
    }
  }
}

assert(cliErrorRegistry.schemaVersion === "strategy-flow-input-cli-errors/0.1", "CLI error registry version contract failed");
assert(isDeepStrictEqual(cliErrorRegistry.errors.map(entry => entry.code), ["E_BUNDLE_INPUT_MISSING", "E_BUNDLE_INPUT_INVALID", "E_BUNDLE_OUT_DIR_INVALID"]), "CLI error registry must define exactly the three bundle codes");
for (const entry of cliErrorRegistry.errors) {
  assert(entry.exitCode === 1 && entry.retryable === false, `Bundle error code must exit 1 and not be retryable: ${entry.code}`);
  assert(["input", "output"].includes(entry.stage) && entry.description.length > 0, `Invalid bundle error registry entry: ${entry.code}`);
}

for (const [fileName, schema] of [
  ["validate-ok.example.json", cliValidateSchema],
  ["validate-error.example.json", cliValidateSchema],
  ["export-bundle-ok.example.json", cliExportSchema],
  ["export-bundle-error-input-invalid.example.json", cliExportSchema],
  ["export-bundle-error-out-dir.example.json", cliExportSchema],
  ["bundle-manifest.example.json", cliManifestSchema],
]) {
  assertSchema(readJson(`examples/contracts/cli/${fileName}`), schema, fileName);
}

const badValidateEnvelope = readJson("examples/contracts/cli/validate-error.example.json");
badValidateEnvelope.valid = true;
let rejectedBadEnvelope = false;
try {
  assertSchema(badValidateEnvelope, cliValidateSchema, "validate-error.example.json");
} catch (_) {
  rejectedBadEnvelope = true;
}
assert(rejectedBadEnvelope, "Schema validator must reject status=error with valid=true");

const manifestExample = readJson("examples/contracts/cli/bundle-manifest.example.json");
const manifestExampleSources = {
  "design.json": "examples/contracts/strategy-flow-input-0.9-no-track.json",
  "metadata.json": "examples/contracts/strategy-flow-registration-metadata-2.0.json",
};
for (const entry of manifestExample.files) {
  const bytes = fs.readFileSync(path.join(root, manifestExampleSources[entry.name]));
  assert(entry.sha256 === crypto.createHash("sha256").update(bytes).digest("hex") && entry.bytes === bytes.length, `Manifest example hash is stale for ${entry.name}`);
}
assert(manifestExample.designerVersion === packageJson.version, "Manifest example must name the shipped designer version");
assert(isDeepStrictEqual(readJson("examples/contracts/cli/export-bundle-ok.example.json").bundle.manifest, manifestExample), "export-bundle example must embed the same manifest as bundle-manifest.example.json");

const cliBin = path.join(root, "bin/strategy-flow-input.js");
const cliTmp = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "strategy-flow-cli-test-"));
function runCliRaw(args) {
  const result = spawnSync(process.execPath, [cliBin, ...args], {encoding: "utf8"});
  return {stdout: result.stdout, stderr: result.stderr, status: result.status};
}
function runCli(args) {
  const result = runCliRaw(args);
  let envelope;
  try {
    envelope = JSON.parse(result.stdout);
  } catch (_) {
    throw new Error(`CLI stdout is not a JSON envelope (exit ${result.status}): ${result.stdout}\n${result.stderr}`);
  }
  return {envelope, status: result.status, stderr: result.stderr};
}
const cliDesignPath = path.join(root, "examples/contracts/strategy-flow-input-0.9-no-track.json");
const cliMetadataPath = path.join(root, "examples/contracts/strategy-flow-registration-metadata-2.0.json");
const cliInvalidDesignPath = path.join(cliTmp, "invalid-design.json");
const cliInvalidDesign = readJson("examples/contracts/strategy-flow-input-0.9-no-track.json");
cliInvalidDesign.strategy.owner = "";
fs.writeFileSync(cliInvalidDesignPath, `${JSON.stringify(cliInvalidDesign, null, 2)}\n`);

assert(help.stdout.includes("validate <design.json>") && help.stdout.includes("export-bundle"), "CLI help must document the bundle subcommands");

const validateOk = runCli(["validate", cliDesignPath, "--metadata", cliMetadataPath, "--json"]);
assert(validateOk.status === 0, `validate must exit 0 on a valid pair: ${validateOk.stderr}`);
assertSchema(validateOk.envelope, cliValidateSchema, "validate ok envelope");
assert(validateOk.envelope.status === "ok" && validateOk.envelope.valid === true, "validate must report ok/true for a valid pair");
assert(validateOk.envelope.designSchemaVersion === "strategy-flow-input/0.9", "validate must echo the declared design version");
assert(validateOk.envelope.errors.length === 0, "validate must not report errors for a valid pair");
assert(validateOk.envelope.hash === crypto.createHash("sha256").update(fs.readFileSync(cliDesignPath)).digest("hex"), "validate hash must be the sha256 of the design bytes");

const validateDesignOnly = runCli(["validate", cliDesignPath, "--json"]);
assert(validateDesignOnly.status === 0 && validateDesignOnly.envelope.status === "ok" && validateDesignOnly.envelope.valid === true, "validate without --metadata must not report metadata gaps");

const validateInvalid = runCli(["validate", cliInvalidDesignPath, "--json"]);
assert(validateInvalid.status === 1, "validate must exit 1 on an invalid design");
assertSchema(validateInvalid.envelope, cliValidateSchema, "validate error envelope");
assert(validateInvalid.envelope.status === "error" && validateInvalid.envelope.valid === false, "validate must report error/false for an invalid design");
assert(validateInvalid.envelope.errors.some(error => error.code === "STRATEGY_FIELD_REQUIRED" && error.path === "strategy.owner"), "validate must surface the designer error code");

const validateMissingMetadata = runCli(["validate", cliDesignPath, "--metadata", path.join(cliTmp, "missing-metadata.json"), "--json"]);
assert(validateMissingMetadata.status === 1 && validateMissingMetadata.envelope.errors[0]?.code === "E_BUNDLE_INPUT_MISSING", "validate must report E_BUNDLE_INPUT_MISSING for a missing metadata file");

const validateMissing = runCli(["validate", path.join(cliTmp, "missing.json"), "--json"]);
assert(validateMissing.status === 1 && validateMissing.envelope.errors[0]?.code === "E_BUNDLE_INPUT_MISSING", "validate must report E_BUNDLE_INPUT_MISSING for a missing file");
assertSchema(validateMissing.envelope, cliValidateSchema, "validate missing envelope");

const cliBadJsonPath = path.join(cliTmp, "bad.json");
fs.writeFileSync(cliBadJsonPath, "{not json");
const validateBadJson = runCli(["validate", cliBadJsonPath, "--json"]);
assert(validateBadJson.status === 1 && validateBadJson.envelope.errors[0]?.code === "E_BUNDLE_INPUT_INVALID", "validate must report E_BUNDLE_INPUT_INVALID for unparseable JSON");
assertSchema(validateBadJson.envelope, cliValidateSchema, "validate bad-json envelope");

const cliOutA = path.join(cliTmp, "bundle-a");
const exportOk = runCli(["export-bundle", "--design", cliDesignPath, "--metadata", cliMetadataPath, "--out", cliOutA]);
assert(exportOk.status === 0, `export-bundle must exit 0 on a valid pair: ${exportOk.stderr}`);
assertSchema(exportOk.envelope, cliExportSchema, "export-bundle ok envelope");
assertSchema(exportOk.envelope.bundle.manifest, cliManifestSchema, "export-bundle manifest");
for (const name of ["design.json", "metadata.json", "manifest.json"]) {
  assert(fs.existsSync(path.join(cliOutA, name)), `export-bundle must write ${name}`);
}
for (const file of exportOk.envelope.bundle.files) {
  const bytes = fs.readFileSync(file.path);
  assert(file.sha256 === crypto.createHash("sha256").update(bytes).digest("hex"), `Envelope hash mismatch for ${file.name}`);
  assert(file.bytes === bytes.length, `Envelope byte count mismatch for ${file.name}`);
}
for (const entry of exportOk.envelope.bundle.manifest.files) {
  const bytes = fs.readFileSync(path.join(cliOutA, entry.name));
  assert(entry.sha256 === crypto.createHash("sha256").update(bytes).digest("hex") && entry.bytes === bytes.length, `Manifest hash mismatch for ${entry.name}`);
}
assert(fs.readFileSync(path.join(cliOutA, "design.json")).equals(fs.readFileSync(cliDesignPath)), "design.json must be a byte-for-byte copy");
assert(fs.readFileSync(path.join(cliOutA, "metadata.json")).equals(fs.readFileSync(cliMetadataPath)), "metadata.json must be a byte-for-byte copy");
assert(exportOk.envelope.bundle.manifest.designerVersion === packageJson.version, "Manifest must record the shipped designer version");
assert(!Number.isNaN(Date.parse(exportOk.envelope.bundle.manifest.bundledAt)), "Manifest bundledAt must be an ISO timestamp");

const cliOutB = path.join(cliTmp, "bundle-b");
const exportAgain = runCli(["export-bundle", "--design", cliDesignPath, "--metadata", cliMetadataPath, "--out", cliOutB]);
assert(exportAgain.status === 0, `Second export-bundle must succeed: ${exportAgain.stderr}`);
const manifestWithoutTimeA = {...exportOk.envelope.bundle.manifest};
const manifestWithoutTimeB = {...exportAgain.envelope.bundle.manifest};
delete manifestWithoutTimeA.bundledAt;
delete manifestWithoutTimeB.bundledAt;
assert(isDeepStrictEqual(manifestWithoutTimeA, manifestWithoutTimeB), "Manifests must be identical apart from bundledAt");

const exportMissingInput = runCli(["export-bundle", "--design", path.join(cliTmp, "missing.json"), "--metadata", cliMetadataPath, "--out", path.join(cliTmp, "unused-a")]);
assert(exportMissingInput.status === 1 && exportMissingInput.envelope.errors[0]?.code === "E_BUNDLE_INPUT_MISSING", "export-bundle must report E_BUNDLE_INPUT_MISSING for a missing design");
assertSchema(exportMissingInput.envelope, cliExportSchema, "export-bundle missing envelope");

const cliUnusedB = path.join(cliTmp, "unused-b");
const exportInvalidInput = runCli(["export-bundle", "--design", cliInvalidDesignPath, "--metadata", cliMetadataPath, "--out", cliUnusedB]);
assert(exportInvalidInput.status === 1 && exportInvalidInput.envelope.errors[0]?.code === "E_BUNDLE_INPUT_INVALID", "export-bundle must report E_BUNDLE_INPUT_INVALID when validation fails");
assert(exportInvalidInput.envelope.errors.some(error => error.code === "STRATEGY_FIELD_REQUIRED"), "export-bundle must keep the designer issues after E_BUNDLE_INPUT_INVALID");
assertSchema(exportInvalidInput.envelope, cliExportSchema, "export-bundle invalid envelope");
assert(!fs.existsSync(cliUnusedB), "export-bundle must not create the out dir when validation fails");

const cliEmptyOut = path.join(cliTmp, "empty-out");
fs.mkdirSync(cliEmptyOut);
const exportEmpty = runCli(["export-bundle", "--design", cliDesignPath, "--metadata", cliMetadataPath, "--out", cliEmptyOut]);
assert(exportEmpty.status === 0, `export-bundle must accept an existing empty dir: ${exportEmpty.stderr}`);

const cliNonEmpty = path.join(cliTmp, "non-empty");
fs.mkdirSync(cliNonEmpty);
fs.writeFileSync(path.join(cliNonEmpty, "keep.txt"), "keep");
const exportNonEmpty = runCli(["export-bundle", "--design", cliDesignPath, "--metadata", cliMetadataPath, "--out", cliNonEmpty]);
assert(exportNonEmpty.status === 1 && exportNonEmpty.envelope.errors[0]?.code === "E_BUNDLE_OUT_DIR_INVALID", "export-bundle must report E_BUNDLE_OUT_DIR_INVALID for a non-empty dir");
assertSchema(exportNonEmpty.envelope, cliExportSchema, "export-bundle non-empty envelope");

const cliFileOut = path.join(cliTmp, "not-a-dir");
fs.writeFileSync(cliFileOut, "not a directory");
const exportFileOut = runCli(["export-bundle", "--design", cliDesignPath, "--metadata", cliMetadataPath, "--out", cliFileOut]);
assert(exportFileOut.status === 1 && exportFileOut.envelope.errors[0]?.code === "E_BUNDLE_OUT_DIR_INVALID", "export-bundle must report E_BUNDLE_OUT_DIR_INVALID when --out is a file");

const cliReadOnly = path.join(cliTmp, "read-only");
fs.mkdirSync(cliReadOnly);
fs.chmodSync(cliReadOnly, 0o500);
const exportReadOnly = runCli(["export-bundle", "--design", cliDesignPath, "--metadata", cliMetadataPath, "--out", cliReadOnly]);
fs.chmodSync(cliReadOnly, 0o700);
assert(exportReadOnly.status === 1 && exportReadOnly.envelope.errors[0]?.code === "E_BUNDLE_OUT_DIR_INVALID", "export-bundle must report E_BUNDLE_OUT_DIR_INVALID for an unwritable dir");
assertSchema(exportReadOnly.envelope, cliExportSchema, "export-bundle read-only envelope");

// Missing required flags are a usage error, not a bundle protocol error:
// stderr carries the usage text, exit code is 2, and stdout has no envelope.
const cliUnusedC = path.join(cliTmp, "unused-c");
for (const [args, missing] of [
  [["export-bundle", "--metadata", cliMetadataPath, "--out", cliUnusedC], "--design"],
  [["export-bundle", "--design", cliDesignPath, "--out", cliUnusedC], "--metadata"],
  [["export-bundle", "--design", cliDesignPath, "--metadata", cliMetadataPath], "--out"],
  [["export-bundle", "--design", cliDesignPath, "--metadata", cliMetadataPath, "--out"], "--out"],
]) {
  const usage = runCliRaw(args);
  assert(usage.status === 2, `export-bundle must exit 2 when ${missing} is missing: ${usage.stderr}`);
  assert(usage.stdout === "", `export-bundle must not print a JSON envelope when ${missing} is missing: ${usage.stdout}`);
  assert(usage.stderr.includes("Usage: strategy-flow-input"), `export-bundle must print usage on stderr when ${missing} is missing: ${usage.stderr}`);
  assert(usage.stderr.includes(missing), `export-bundle must name the missing ${missing} flag: ${usage.stderr}`);
}
assert(!fs.existsSync(cliUnusedC), "export-bundle must not create the out dir on a usage error");

console.log("strategy-flow-input package checks passed.");
