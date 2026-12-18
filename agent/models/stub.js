"use strict";

// Offline deterministic model. It is a protocol reference implementation, not
// a business brain: every filled business fact must cite evidence, everything
// else stays 待确认/missing and becomes an open question. A real adapter must
// return the same shape and will be rejected by the same validator.

const {buildMatcher} = require("../taxonomy");

const PENDING = "待确认";

function firstFragment(corpus, predicate) {
  return corpus.fragments.find(predicate);
}

function matchPerson(corpus, keywords) {
  const pattern = new RegExp(`(?:${keywords})[:：]\\s*([^\\s，,。；;]+)`);
  for (const fragment of corpus.fragments) {
    const match = fragment.text.match(pattern);
    if (match) return {value: match[1], fragment};
  }
  return null;
}

function selectTaxonomy(corpus, matcher) {
  const selections = new Map();
  const provenance = [];
  for (const fragment of corpus.fragments) {
    for (const hit of matcher.match(fragment.text)) {
      if (!selections.has(hit.fieldCode)) selections.set(hit.fieldCode, new Map());
      const values = selections.get(hit.fieldCode);
      if (!values.has(hit.code)) {
        values.set(hit.code, hit);
        provenance.push({hit, fragment});
      }
    }
  }
  return {selections, provenance};
}

function flowTable(corpus) {
  return corpus.fragments.find(fragment =>
    ["table", "sheet"].includes(fragment.fragmentType)
    && fragment.table?.columns?.some(column => /时间|阶段/.test(column))
    && fragment.table.columns.some(column => /执行人|负责人/.test(column))
    && fragment.table.columns.some(column => /状态/.test(column))
  );
}

function columnValue(columns, row, patterns, fallback = PENDING) {
  const index = columns.findIndex(column => patterns.test(column));
  return index >= 0 && row[index] ? row[index] : fallback;
}

// Campaign documents (活动方案) carry module × condition × benefit tables
// instead of a time × executor × state flow table. Everything extracted here
// cites the source fragment; untouched fields stay 待确认.
function campaignFacts(corpus) {
  const fragments = corpus.fragments;
  const titleFragment = fragments.slice(0, 5).find(fragment =>
    fragment.fragmentType === "paragraph"
    && fragment.text.trim().length >= 4
    && fragment.text.trim().length <= 30
    && !/[。：:，,；;！!？?…、]/.test(fragment.text)
    && !/^(活动时间|活动对象|活动内容|表\s*\d|图\s*\d|[一二三四五六七八九十]+[、.])/.test(fragment.text.trim()));
  const periodFragment = fragments.find(fragment => /活动时间\s*[：:]/.test(fragment.text));
  const periodMatch = periodFragment?.text.match(/活动时间\s*[：:]\s*([0-9]{4}[0-9.\-/年月日]+)\s*[-—~至]\s*([0-9]{4}[0-9.\-/年月日]+)/);
  const audienceIndex = fragments.findIndex(fragment => /^活动对象\s*[：:]?$/.test(fragment.text.trim()));
  const audienceFragment = audienceIndex >= 0 ? fragments[audienceIndex + 1] : null;
  const moduleTable = fragments.find(fragment =>
    ["table", "sheet"].includes(fragment.fragmentType)
    && fragment.table?.columns?.some(column => /模块/.test(column))
    && fragment.table.columns.some(column => /条件|达标/.test(column))
    && fragment.table.rows?.length) ?? null;
  return {
    titleFragment,
    periodFragment,
    periodStart: periodMatch?.[1] ?? null,
    periodEnd: periodMatch?.[2] ?? null,
    audienceFragment,
    moduleTable,
  };
}

// Touch-plan sheets (节点 × 发送条件 × 话术/文案) are messaging strategies:
// each row is both a timeline card and a strategy action with real copy.
function touchPlanTable(corpus) {
  return corpus.fragments.find(fragment =>
    ["table", "sheet"].includes(fragment.fragmentType)
    && fragment.table?.columns?.some(column => /节点|阶段/.test(column))
    && fragment.table.columns.some(column => /发送条件|触发条件/.test(column))
    && fragment.table.columns.some(column => /话术|文案|内容/.test(column))
    && fragment.table.rows?.length
  ) ?? null;
}

function buildTouchPlanGraph(table, evidenceId) {
  const rows = table.rows.filter(row => columnText(table, row, /节点|阶段/));
  const nodes = [];
  const edges = [];
  const strategyActions = [];
  rows.forEach((row, index) => {
    const stage = columnText(table, row, /节点|阶段/);
    const condition = columnText(table, row, /发送条件|触发条件/);
    const theme = columnText(table, row, /话术主题|话术|主题/);
    const goal = columnText(table, row, /核心目标|目标/);
    const copy = columnText(table, row, /文案|话术内容|内容/);
    const linkFlag = columnText(table, row, /是否带链接|带链接/);
    const localId = `n${index}`;
    nodes.push({
      localId,
      nodeType: index === 0 ? "entry" : index === rows.length - 1 ? "outcome" : "process",
      time: stage,
      executor: PENDING,
      columnId: "c1",
      sortOrder: (index + 1) * 10,
      subject: {type: "customer", name: PENDING, state: condition || PENDING},
      layout: {x: 80 + index * 360, y: 160},
    });
    if (index > 0) {
      edges.push({
        localId: `e${index - 1}`,
        from: `n${index - 1}`,
        to: localId,
        edgeType: "state_transition",
        actorBehavior: {time: stage, action: PENDING, status: "executed"},
        subjectBehavior: {time: stage, action: PENDING, status: "happened"},
        confirmed: false,
        mutexGroup: `g${index}`,
        overwriteSource: false,
        label: PENDING,
      });
    }
    strategyActions.push({
      localId: `sa${index}`,
      nodeId: localId,
      outgoingEdgeId: index < rows.length - 1 ? `e${index}` : "",
      ...(condition ? {judge: condition} : {}),
      ...(theme ? {theme} : {}),
      ...(goal ? {goal} : {}),
      ...(copy ? {copy} : {}),
      ...(/^是/.test(linkFlag) ? {hasLink: true} : /^否/.test(linkFlag) ? {hasLink: false} : {}),
    });
  });
  return {kind: "touch-plan", columns: [{localId: "c1", sortOrder: 10}], nodes, edges, strategyActions, processActions: [], evidenceId};
}

function buildCampaignGraph({facts, audience}) {
  const {moduleTable, periodStart, periodEnd} = facts;
  const table = moduleTable.table;
  const rows = table.rows.filter(row => columnText(table, row, /模块/));
  const nodes = [{
    localId: "n0",
    nodeType: "entry",
    time: periodStart ?? PENDING,
    executor: PENDING,
    columnId: "c1",
    sortOrder: 10,
    subject: {type: "customer", name: audience, state: PENDING},
    layout: {x: 80, y: 160},
  }];
  const edges = [];
  const strategyActions = [];
  rows.forEach((row, index) => {
    const module = columnText(table, row, /模块/);
    const condition = columnText(table, row, /条件|达标/);
    const benefit = columnText(table, row, /权益|奖励|权益内容/);
    const node = {
      localId: `n${index + 1}`,
      nodeType: "process",
      time: module,
      executor: PENDING,
      columnId: "c1",
      sortOrder: (index + 2) * 10,
      subject: {type: "customer", name: audience, state: condition || PENDING},
      layout: {x: 430, y: 120 + index * 220},
    };
    nodes.push(node);
    edges.push({
      localId: `e${index * 2}`,
      from: "n0",
      to: node.localId,
      edgeType: "state_transition",
      actorBehavior: {time: module, action: PENDING, status: "executed"},
      subjectBehavior: {time: module, action: PENDING, status: "happened"},
      confirmed: false,
      mutexGroup: `g${index * 2 + 1}`,
      overwriteSource: false,
      label: PENDING,
    });
    edges.push({
      localId: `e${index * 2 + 1}`,
      from: node.localId,
      to: "n-out",
      edgeType: "state_transition",
      actorBehavior: {time: module, action: PENDING, status: "executed"},
      subjectBehavior: {time: module, action: PENDING, status: "happened"},
      confirmed: false,
      mutexGroup: `g${index * 2 + 2}`,
      overwriteSource: false,
      label: PENDING,
    });
    strategyActions.push({
      localId: `sa${index}`,
      nodeId: node.localId,
      outgoingEdgeId: `e${index * 2 + 1}`,
      ...(condition ? {judge: condition} : {}),
      ...(module ? {theme: module, goal: module} : {}),
      ...(benefit ? {hook: benefit} : {}),
    });
  });
  nodes.push({
    localId: "n-out",
    nodeType: "outcome",
    time: periodEnd ?? PENDING,
    executor: PENDING,
    columnId: "c1",
    sortOrder: (rows.length + 2) * 10,
    subject: {type: "customer", name: audience, state: PENDING},
    layout: {x: 900, y: 160},
  });
  return {kind: "campaign", columns: [{localId: "c1", sortOrder: 10}], nodes, edges, strategyActions, processActions: [], evidenceId: moduleTable.evidenceId};
}

function columnText(table, row, pattern) {
  const index = table.columns.findIndex(column => pattern.test(column));
  const value = index >= 0 ? String(row[index] ?? "").trim() : "";
  return value && value !== PENDING ? value : "";
}

function normalizeDate(value) {
  const match = String(value).match(/(\d{4})[.\-/年](\d{1,2})[.\-/月](\d{1,2})/);
  return match ? `${match[1]}-${match[2].padStart(2, "0")}-${match[3].padStart(2, "0")}` : "";
}

function buildGraphFromTable(table, evidenceId) {
  const nodes = [];
  const edges = [];
  table.rows.forEach((row, index) => {
    const localId = `n${index + 1}`;
    const executor = columnValue(table.columns, row, /执行人|负责人/);
    const state = columnValue(table.columns, row, /状态/);
    nodes.push({
      localId,
      nodeType: index === 0 ? "entry" : index === table.rows.length - 1 ? "outcome" : "process",
      time: columnValue(table.columns, row, /时间|阶段/),
      executor,
      columnId: "c1",
      sortOrder: (index + 1) * 10,
      subject: {
        type: "customer",
        name: columnValue(table.columns, row, /对象|客群|客户/),
        state,
      },
      layout: {x: 80 + index * 350, y: 160},
    });
    if (index > 0) {
      const previous = nodes[index - 1];
      edges.push({
        localId: `e${index}`,
        from: previous.localId,
        to: localId,
        edgeType: previous.executor === executor ? "state_transition" : "handoff",
        actorBehavior: {time: nodes[index].time, action: columnValue(table.columns, row, /动作|行为/), status: "executed"},
        subjectBehavior: {time: nodes[index].time, action: columnValue(table.columns, row, /对象动作|客户动作|行为/), status: "happened"},
        confirmed: false,
        mutexGroup: `g${index}`,
        overwriteSource: false,
        label: `${previous.subject.state} → ${state}`,
      });
    }
  });
  return {columns: [{localId: "c1", sortOrder: 10}], nodes, edges, evidenceId};
}

function buildMinimalGraph() {
  return {
    columns: [{localId: "c1", sortOrder: 10}],
    nodes: [{
      localId: "n1",
      nodeType: "entry",
      time: PENDING,
      executor: PENDING,
      columnId: "c1",
      sortOrder: 10,
      subject: {type: "customer", name: PENDING, state: PENDING},
      layout: {x: 80, y: 160},
    }, {
      localId: "n2",
      nodeType: "outcome",
      time: PENDING,
      executor: PENDING,
      columnId: "c1",
      sortOrder: 20,
      subject: {type: "customer", name: PENDING, state: PENDING},
      layout: {x: 430, y: 160},
    }],
    edges: [{
      localId: "e1",
      from: "n1",
      to: "n2",
      edgeType: "state_transition",
      actorBehavior: {time: PENDING, action: PENDING, status: "executed"},
      subjectBehavior: {time: PENDING, action: PENDING, status: "happened"},
      confirmed: false,
      mutexGroup: "g1",
      overwriteSource: false,
      label: PENDING,
    }],
    evidenceId: null,
  };
}

function generateDraft({corpus, corpusFingerprint, taxonomy, draftId, caseId, requestId, now}) {
  const matcher = buildMatcher(taxonomy);
  const provenance = [];
  const openQuestions = [];
  let questionIndex = 0;
  const question = (target, pointer, text, evidenceRefs = []) => {
    questionIndex += 1;
    openQuestions.push({target, questionId: `q-${String(questionIndex).padStart(3, "0")}`, pointer, question: text, evidenceRefs});
  };
  const mark = (target, pointer, status, evidenceRefs, confidence) => {
    if (provenance.some(item => (item.target ?? "design") === target && item.pointer === pointer)) return;
    const entry = {target, pointer, status, evidenceRefs: evidenceRefs ?? []};
    if (typeof confidence === "number") entry.confidence = confidence;
    provenance.push(entry);
  };
  // Any 待确认 leaf is by definition unevidenced. Walk the candidate instead
  // of hardcoding pointers so every graph shape stays contract-clean.
  const markPendingLeaves = (value, pointer) => {
    if (value === PENDING) return mark("design", pointer, "missing");
    if (Array.isArray(value)) {
      value.forEach((item, index) => markPendingLeaves(item, `${pointer}/${index}`));
    } else if (value && typeof value === "object") {
      for (const key of Object.keys(value)) markPendingLeaves(value[key], `${pointer}/${key}`);
    }
  };

  const heading = firstFragment(corpus, fragment => fragment.fragmentType === "heading" || fragment.fragmentType === "slide");
  const facts = campaignFacts(corpus);
  const nameFragment = facts.titleFragment ?? heading ?? null;
  const strategyName = nameFragment?.text?.trim() ?? PENDING;
  const owner = matchPerson(corpus, "负责人|策略负责人");
  const submitter = matchPerson(corpus, "提交人");

  const {selections, provenance: taxonomyProvenance} = selectTaxonomy(corpus, matcher);
  const tagSelections = [];
  for (const field of matcher.fields) {
    if (field.cardinality === "free_text") continue;
    const values = selections.get(field.fieldCode);
    if (!values?.size) continue;
    tagSelections.push({
      fieldCode: field.fieldCode,
      values: [...values.values()].map(hit => {
        const value = {code: hit.code};
        if (hit.parentCode !== null) value.parentCode = hit.parentCode;
        return value;
      }),
    });
  }
  const freeTextTag = heading ? [{fieldCode: "strategySubtype", value: heading.text}] : [];

  const table = flowTable(corpus);
  const touchPlan = touchPlanTable(corpus);
  const audience = facts.audienceFragment?.text?.trim() ?? PENDING;
  const graph = table
    ? buildGraphFromTable(table.table, table.evidenceId)
    : (touchPlan ? buildTouchPlanGraph(touchPlan.table, touchPlan.evidenceId) : null)
    ?? (facts.moduleTable ? buildCampaignGraph({facts, audience}) : buildMinimalGraph());
  if (graph.kind === "campaign" || graph.kind === "touch-plan") {
    mark("design", "/nodes", "supported", [graph.evidenceId], 0.85);
    mark("design", "/edges", "supported", [graph.evidenceId], 0.8);
    mark("design", "/strategyActions", "supported", [graph.evidenceId], 0.8);
    if (facts.periodStart) mark("design", "/nodes/0/time", "supported", [facts.periodFragment.evidenceId], 0.85);
    if (facts.periodEnd) mark("design", `/nodes/${graph.nodes.length - 1}/time`, "supported", [facts.periodFragment.evidenceId], 0.85);
    if (audience !== PENDING) mark("design", "/nodes/0/subject/name", "supported", [facts.audienceFragment.evidenceId], 0.85);
    graph.nodes.slice(1, -1).forEach((node, index) => {
      mark("design", `/nodes/${index + 1}/time`, "supported", [graph.evidenceId], 0.85);
      if (node.subject.state !== PENDING) mark("design", `/nodes/${index + 1}/subject/state`, "supported", [graph.evidenceId], 0.8);
    });
    (graph.strategyActions ?? []).forEach((action, index) => {
      if (action.judge) mark("design", `/strategyActions/${index}/judge`, "supported", [graph.evidenceId], 0.8);
      if (action.hook) mark("design", `/strategyActions/${index}/hook`, "supported", [graph.evidenceId], 0.8);
      if (action.theme) mark("design", `/strategyActions/${index}/theme`, "supported", [graph.evidenceId], 0.8);
      if (action.goal) mark("design", `/strategyActions/${index}/goal`, "supported", [graph.evidenceId], 0.8);
      if (action.copy) mark("design", `/strategyActions/${index}/copy`, "supported", [graph.evidenceId], 0.8);
      if (typeof action.hasLink === "boolean") mark("design", `/strategyActions/${index}/hasLink`, "supported", [graph.evidenceId], 0.8);
    });
    graph.nodes.forEach((node, index) => {
      if (graph.kind === "touch-plan" || index > 0 && index < graph.nodes.length - 1) {
        if (node.time !== PENDING) mark("design", `/nodes/${index}/time`, "supported", [graph.evidenceId], 0.85);
        if (node.subject.state !== PENDING) mark("design", `/nodes/${index}/subject/state`, "supported", [graph.evidenceId], 0.8);
      }
    });
  } else if (graph.evidenceId) {
    mark("design", "/nodes", "supported", [graph.evidenceId], 0.85);
    mark("design", "/edges", "supported", [graph.evidenceId], 0.8);
  } else {
    question("design", "/nodes", "材料中未找到可解析的流程表（需包含时间/阶段、执行人/负责人、状态列），流程需人工设计。");
  }

  const candidate = {
    schemaVersion: "strategy-flow-input/0.9",
    strategy: {
      strategyName,
      paradigm: "customer",
      owner: owner?.value ?? PENDING,
      submitter: submitter?.value ?? PENDING,
      version: "0.1",
      versionStatus: "draft",
    },
    taxonomy: {
      schemaVersion: taxonomy.schemaVersion,
      tagSelections,
      freeTextTags: freeTextTag,
      customTagProposals: [],
    },
    columns: graph.columns,
    nodes: graph.nodes,
    edges: graph.edges,
    strategyActions: graph.strategyActions ?? [],
    processActions: graph.processActions ?? [],
  };
  markPendingLeaves(candidate, "");

  if (nameFragment) mark("design", "/strategy/strategyName", "supported", [nameFragment.evidenceId], 0.9);
  else {
    mark("design", "/strategy/strategyName", "missing");
    question("design", "/strategy/strategyName", "材料中没有可作为策略名称的标题，请人工命名。");
  }
  for (const [field, matched] of [["owner", owner], ["submitter", submitter]]) {
    if (matched) mark("design", `/strategy/${field}`, "supported", [matched.fragment.evidenceId], 0.85);
    else {
      mark("design", `/strategy/${field}`, "missing");
      question("design", `/strategy/${field}`, `材料中未识别${field === "owner" ? "负责人" : "提交人"}，请人工确认。`);
    }
  }
  if (taxonomyProvenance.length) mark("design", "/taxonomy/tagSelections", "supported", [taxonomyProvenance[0].fragment.evidenceId], 0.75);
  else {
    mark("design", "/taxonomy/tagSelections", "missing");
    question("design", "/taxonomy/tagSelections", "材料中未命中任何策略标签字典值，必选标签需人工选择。");
  }

  const businessUnit = matchPerson(corpus, "团队|业务单位");
  const coreHook = graph.kind === "campaign" ? (graph.strategyActions?.find(action => action.hook)?.hook ?? PENDING) : PENDING;
  const effectiveFrom = facts.periodStart ? normalizeDate(facts.periodStart) : "";
  const registrationMetadataCandidate = {
    schemaVersion: "strategy-flow-registration-metadata/2.0",
    businessUnit: businessUnit?.value ?? PENDING,
    submitDate: "",
    coreHook,
    effectiveFrom,
    baselineVersion: "",
    triggerScenes: [],
  };
  if (businessUnit) mark("metadata", "/businessUnit", "supported", [businessUnit.fragment.evidenceId], 0.8);
  else {
    mark("metadata", "/businessUnit", "missing");
    question("metadata", "/businessUnit", "材料中未识别提交团队，请人工确认。");
  }
  if (coreHook !== PENDING) mark("metadata", "/coreHook", "supported", [graph.evidenceId], 0.8);
  else mark("metadata", "/coreHook", "missing");
  mark("metadata", "/submitDate", "missing");
  if (effectiveFrom) mark("metadata", "/effectiveFrom", "supported", [facts.periodFragment.evidenceId], 0.8);
  else {
    mark("metadata", "/effectiveFrom", "missing");
    question("metadata", "/effectiveFrom", "生效日期需业务确认，格式 YYYY-MM-DD。");
  }
  question("metadata", "/submitDate", "提交日期需业务确认，格式 YYYY-MM-DD。");

  return {
    schemaVersion: "strategy-agent-strategy-draft/0.1",
    draftId,
    caseId,
    requestId,
    createdAt: now,
    evidenceCorpus: {
      corpusId: corpus.corpusId,
      sha256: corpusFingerprint,
      parserVersion: corpus.parserVersion,
    },
    taxonomyVersion: taxonomy.schemaVersion,
    candidate,
    registrationMetadataCandidate,
    provenance,
    openQuestions,
    reviewState: {status: "draft"},
  };
}

module.exports = {generateDraft};
