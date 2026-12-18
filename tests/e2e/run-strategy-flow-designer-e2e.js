const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "../..");
const pagePath = path.join(root, "index.html");
const chromePath = process.env.CHROME_PATH;
let browser;

(async () => {
  browser = await chromium.launch({
    headless: true,
    ...(chromePath ? { executablePath: chromePath } : {}),
  });
  const page = await browser.newPage({ viewport: { width: 1480, height: 1000 } });
  const issues = [];
  page.on("pageerror", error => issues.push(`pageerror: ${error.message}`));
  page.on("console", message => {
    if (message.type() === "error") issues.push(`console: ${message.text()}`);
  });

  await page.goto(`file://${encodeURI(pagePath)}`);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector(".node-card");

  assert.equal(await page.locator(".node-card").count(), 3);
  assert.equal(await page.locator('[data-bind$=".localId"]').count(), 0);
  const cardinalAnchors = await page.evaluate(() => {
    const card = document.getElementById("node-n1");
    const cardBox = card.getBoundingClientRect();
    const center = element => {
      const box = element.getBoundingClientRect();
      return {x: box.left + box.width / 2, y: box.top + box.height / 2};
    };
    const ports = Object.fromEntries([...card.querySelectorAll(".node-port")]
      .map(port => [port.dataset.port, center(port)]));
    const cardCenter = {x: cardBox.left + cardBox.width / 2, y: cardBox.top + cardBox.height / 2};
    return {
      total: document.querySelectorAll(".node-card .node-port").length,
      perCard: card.querySelectorAll(".node-port").length,
      directions: Object.keys(ports).sort(),
      outputDirection: card.querySelector(".node-port.output")?.dataset.port,
      top: {
        dx: ports.top.x - cardCenter.x,
        dy: ports.top.y - cardBox.top,
      },
      right: {
        dx: ports.right.x - cardBox.right,
        dy: ports.right.y - cardCenter.y,
      },
      bottom: {
        dx: ports.bottom.x - cardCenter.x,
        dy: ports.bottom.y - cardBox.bottom,
      },
      left: {
        dx: ports.left.x - cardBox.left,
        dy: ports.left.y - cardCenter.y,
      },
    };
  });
  assert.equal(cardinalAnchors.total, 12);
  assert.equal(cardinalAnchors.perCard, 4);
  assert.deepEqual(cardinalAnchors.directions, ["bottom", "left", "right", "top"]);
  assert.equal(cardinalAnchors.outputDirection, "right");
  for (const position of ["top", "right", "bottom", "left"]) {
    assert.ok(Math.abs(cardinalAnchors[position].dx) < 1, `${position} anchor is not on the card edge`);
    assert.ok(Math.abs(cardinalAnchors[position].dy) < 1, `${position} anchor is not on the card edge`);
  }
  await page.click("#moreActionsBtn");
  await page.click("#autoLayoutBtn");
  const autoLayoutGeometry = await page.evaluate(() => {
    const canvas = document.getElementById("canvas");
    const base = canvas.getBoundingClientRect();
    const zoom = Number(canvas.dataset.zoom || 1);
    const logicalBox = element => {
      const rect = element.getBoundingClientRect();
      return {
        left: (rect.left - base.left) / zoom,
        right: (rect.right - base.left) / zoom,
        top: (rect.top - base.top) / zoom,
        bottom: (rect.bottom - base.top) / zoom,
      };
    };
    const intersects = (a, b) => a.left < b.right && a.right > b.left
      && a.top < b.bottom && a.bottom > b.top;
    const nodes = [...document.querySelectorAll(".node-card")].map(logicalBox);
    const labels = [...document.querySelectorAll(".edge-label")].map(logicalBox);
    const blockLabelOverlaps = [];
    nodes.forEach((node, nodeIndex) => labels.forEach((label, labelIndex) => {
      if (intersects(node, label)) blockLabelOverlaps.push(`${nodeIndex}:${labelIndex}`);
    }));
    const labelLabelOverlaps = [];
    labels.forEach((label, index) => labels.slice(index + 1).forEach((other, otherIndex) => {
      if (intersects(label, other)) labelLabelOverlaps.push(`${index}:${index + otherIndex + 1}`);
    }));
    const edges = JSON.parse(document.getElementById("jsonOutput").value).edges;
    return {
      nodeCount: nodes.length,
      labelCount: labels.length,
      blockLabelOverlaps,
      labelLabelOverlaps,
      normalOffsets: edges.map(edge => edge.layout.normalOffset),
    };
  });
  assert.equal(autoLayoutGeometry.nodeCount, 3);
  assert.equal(autoLayoutGeometry.labelCount, 2);
  assert.deepEqual(autoLayoutGeometry.blockLabelOverlaps, []);
  assert.deepEqual(autoLayoutGeometry.labelLabelOverlaps, []);
  assert.deepEqual(autoLayoutGeometry.normalOffsets, [0, 0]);
  // Restore the compact fixture before the later drag scenarios; auto-layout
  // intentionally expands rank pitch and would change their seeded positions.
  await page.click("#moreActionsBtn");
  await page.click("#undoBtn");
  await page.locator(".edge-label").first().click();
  await page.fill(
    '[data-bind="edges.e1.actorBehavior.action"]',
    "测试执行动作"
  );
  const edgeLabelText = await page.locator(".edge-label").first().innerText();
  const normalizedEdgeLabelText = edgeLabelText.replace(/\s+/g, "");
  assert.equal(
    true,
    normalizedEdgeLabelText.includes("执行人已执行启动日测试执行动作")
  );
  assert.equal(
    true,
    normalizedEdgeLabelText.includes("对象已发生启动日点击链接")
  );

  // Rebinding an endpoint must not become "delete and recreate": all business
  // fields, including the human label, stay on the same edge record.
  const edgeBeforeEndpointDrag = await page.evaluate(() => {
    const edge = JSON.parse(document.getElementById("jsonOutput").value)
      .edges.find(item => item.localId === "e2");
    const {from, to, ...stableContent} = edge;
    return {from, to, stableContent};
  });
  await page.locator('.edge-label[data-edge-id="e2"]').click();
  assert.equal(await page.locator(".edge-endpoint").count(), 2);
  const targetEndpoint = await page.locator('.edge-endpoint[data-edge-id="e2"][data-endpoint="to"]').boundingBox();
  const endpointTarget = await page.locator("#node-n1").boundingBox();
  assert.ok(targetEndpoint && endpointTarget);
  await page.mouse.move(
    targetEndpoint.x + targetEndpoint.width / 2,
    targetEndpoint.y + targetEndpoint.height / 2
  );
  await page.mouse.down();
  await page.mouse.move(
    endpointTarget.x + endpointTarget.width / 2,
    endpointTarget.y + endpointTarget.height / 2,
    { steps: 10 }
  );
  await page.mouse.up();
  const edgeAfterEndpointDrag = await page.evaluate(() => {
    const edge = JSON.parse(document.getElementById("jsonOutput").value)
      .edges.find(item => item.localId === "e2");
    const {from, to, ...stableContent} = edge;
    return {from, to, stableContent};
  });
  assert.equal(edgeAfterEndpointDrag.from, "n2");
  assert.equal(edgeAfterEndpointDrag.to, "n1");
  assert.deepEqual(edgeAfterEndpointDrag.stableContent, edgeBeforeEndpointDrag.stableContent);
  assert.equal(edgeAfterEndpointDrag.stableContent.label, "跟进并完成转化");
  await page.click("#moreActionsBtn");
  await page.click("#undoBtn");
  await page.waitForFunction(before => {
    const edge = JSON.parse(document.getElementById("jsonOutput").value)
      .edges.find(item => item.localId === "e2");
    return edge.from === before.from && edge.to === before.to;
  }, edgeBeforeEndpointDrag);

  await page.locator("#node-n1").click();
  const nodeFieldHelp = await page.evaluate(() => ({
    objectHelp: [...document.querySelectorAll(".field-help")].some(node => node.textContent.includes("先选择对象类型，再填写该类型下的具体对象名称")),
    stateHelp: [...document.querySelectorAll(".field-help")].some(node => node.textContent.includes("对象进入这张卡片时的业务状态")),
    cardFacts: [...document.querySelectorAll("#node-n1 .node-fact")].map(node => node.textContent.trim()),
    hasNameField: Boolean(document.querySelector('[data-bind="nodes.n1.subject.name"]')),
    hasSortOrderField: Boolean(document.querySelector('[data-bind="nodes.n1.sortOrder"]')),
    sortOrderHelp: [...document.querySelectorAll(".field-help")].some(node => node.textContent.includes("所属看板列决定策略看板同列分组")),
    hasColumnField: Boolean(document.querySelector('[data-bind="nodes.n1.columnId"]')),
    columnListText: document.getElementById("columnList")?.innerText || "",
    cardSortLabel: document.querySelector("#node-n1 .node-id")?.textContent || "",
  }));
  assert.equal(nodeFieldHelp.objectHelp, true);
  assert.equal(nodeFieldHelp.stateHelp, true);
  assert.equal(nodeFieldHelp.hasNameField, true);
  assert.equal(nodeFieldHelp.hasSortOrderField, true);
  assert.equal(nodeFieldHelp.sortOrderHelp, true);
  assert.equal(nodeFieldHelp.hasColumnField, true);
  assert.equal(nodeFieldHelp.columnListText.includes("c1"), true);
  assert.equal(nodeFieldHelp.columnListText.includes("3 卡"), true);
  assert.equal(nodeFieldHelp.cardSortLabel.includes("排序 10"), true);
  assert.equal(
    true,
    nodeFieldHelp.cardFacts.some(text => text.includes("对象") && text.includes("客群｜通用目标客群"))
  );
  assert.equal(
    true,
    nodeFieldHelp.cardFacts.some(text => text.includes("对象状态"))
  );
  assert.equal(await page.locator('[data-bind="nodes.n1.displayName"]').count(), 0);
  await page.fill('[data-bind="nodes.n1.subject.name"]', "测试对象名称");
  await page.fill(
    '[data-bind="nodes.n1.subject.state"]',
    "测试对象状态"
  );
  await page.fill('[data-bind="nodes.n1.sortOrder"]', "15");
  await page.click("#moreActionsBtn");
  await page.click("#saveDraftBtn");
  const explicitlySaved = await page.evaluate(() => ({
    status: document.getElementById("saveStatus").textContent,
    json: JSON.parse(document.getElementById("jsonOutput").value),
    draft: JSON.parse(localStorage.getItem("ebscn.strategy-flow-designer.draft.v0")),
  }));
  assert.equal("草稿已保存", explicitlySaved.status);
  assert.equal(
    "测试执行动作",
    explicitlySaved.json.edges.find(edge => edge.localId === "e1").actorBehavior.action
  );
  assert.equal(
    "测试对象名称",
    explicitlySaved.json.nodes.find(node => node.localId === "n1").subject.name
  );
  assert.equal(
    "测试对象状态",
    explicitlySaved.json.nodes.find(node => node.localId === "n1").subject.state
  );
  assert.equal(15, explicitlySaved.json.nodes.find(node => node.localId === "n1").sortOrder);
  await page.click("#addColumnBtn");
  assert.equal(
    true,
    (await page.locator("#inspector").innerText()).includes("看板列")
  );
  assert.equal(await page.locator("#columnList .column-item").count(), 2);
  await page.click("#node-n1");
  await page.selectOption('[data-bind="nodes.n1.columnId"]', "c2");
  await page.waitForFunction(() => {
    const design = JSON.parse(document.getElementById("jsonOutput").value);
    const node = design.nodes.find(item => item.localId === "n1");
    return node.columnId === "c2" && node.sortOrder === 10;
  });
  await page.click("#node-n1");
  await page.click("#node-n2", {modifiers: ["Meta"]});
  await page.click("#node-n3", {modifiers: ["Meta"]});
  assert.equal(
    true,
    (await page.locator("#inspector").innerText()).includes("多选卡片")
  );
  assert.equal(await page.locator('[data-bulk-assignment="trackId"]').count(), 0);
  await page.selectOption('[data-bulk-assignment="columnId"]', "c1");
  await page.waitForFunction(() => {
    const design = JSON.parse(document.getElementById("jsonOutput").value);
    const nodes = ["n1", "n2", "n3"].map(id => design.nodes.find(node => node.localId === id));
    return nodes.every(node => node.columnId === "c1")
      && JSON.stringify(nodes.map(node => node.sortOrder)) === JSON.stringify([10, 20, 30]);
  });
  await page.click("#moreActionsBtn");
  await page.click("#undoBtn");
  await page.waitForFunction(() => {
    const design = JSON.parse(document.getElementById("jsonOutput").value);
    const byId = id => design.nodes.find(node => node.localId === id);
    return byId("n1").columnId === "c2"
      && byId("n2").columnId === "c1"
      && byId("n3").columnId === "c1";
  });
  await page.keyboard.press("Escape");
  await page.click('[data-select-column="c2"]');
  assert.equal(await page.locator('#inspector [data-action="delete"]').isDisabled(), true);
  assert.equal(
    "测试执行动作",
    explicitlySaved.draft.edges.find(edge => edge.localId === "e1").actorBehavior.action
  );
  await page.locator(".action-chip.strategy").click();
  const strategyActionInspector = await page.locator("#inspector").innerText();
  assert.equal(true, strategyActionInspector.includes("时间（继承）"));
  assert.equal(true, strategyActionInspector.includes("测试对象状态"));
  assert.equal(true, strategyActionInspector.includes("进入条件"));
  assert.equal(await page.locator('[data-bind="strategyActions.sa1.time"]').count(), 0);
  assert.equal(await page.locator('[data-bind="strategyActions.sa1.subjectState"]').count(), 0);
  await page.click("#openRegistrationDrawerBtn");
  await page.click('[data-inspector-tab="taxonomy"]');
  await page.check('input[data-taxonomy-field="touchScene"][data-taxonomy-code="wecom"]');
  await page.check('input[data-taxonomy-field="touchMethod"][data-taxonomy-code="wecom_private_chat"]');
  await page.keyboard.press("Escape");
  await page.locator(".action-chip.strategy").click();
  const readTouchSelection = () => page.evaluate(() => {
    const action = JSON.parse(document.getElementById("jsonOutput").value)
      .strategyActions.find(item => item.localId === "sa1");
    return {
      scenes: action.touchScenes.map(item => item.code),
      methods: action.touchMethods.map(item => `${item.code}:${item.parentCode}`),
    };
  });
  await page.click('[data-touch-toggle="touchScenes"]');
  await page.check('input[data-touch-field="touchScenes"][data-touch-code="wecom"]');
  await page.keyboard.press("Escape");
  await page.click('[data-touch-toggle="touchMethods"]');
  await page.check('input[data-touch-field="touchMethods"][data-touch-code="wecom_private_chat"]');
  assert.deepEqual(await readTouchSelection(), {
    scenes: ["app", "wecom"],
    methods: ["in_app_message:app", "wecom_private_chat:wecom"],
  });
  await page.click('[data-touch-toggle="touchScenes"]');
  await page.uncheck('input[data-touch-field="touchScenes"][data-touch-code="wecom"]');
  assert.deepEqual(await readTouchSelection(), {
    scenes: ["app"],
    methods: ["in_app_message:app"],
  });
  await page.click("#moreActionsBtn");
  await page.click("#undoBtn");
  await page.waitForFunction(() => {
    const action = JSON.parse(document.getElementById("jsonOutput").value)
      .strategyActions.find(item => item.localId === "sa1");
    return action.touchScenes.some(item => item.code === "wecom")
      && action.touchMethods.some(item => item.code === "wecom_private_chat");
  });
  await page.locator('.multi-select-chip', { hasText: "APP触达" }).click();
  assert.deepEqual(await readTouchSelection(), {
    scenes: ["wecom"],
    methods: ["wecom_private_chat:wecom"],
  });
  await page.click("#moreActionsBtn");
  await page.click("#undoBtn");
  await page.waitForFunction(() => {
    const action = JSON.parse(document.getElementById("jsonOutput").value)
      .strategyActions.find(item => item.localId === "sa1");
    return action.touchScenes.some(item => item.code === "app")
      && action.touchMethods.some(item => item.code === "in_app_message");
  });
  await page.focus('[data-touch-toggle="touchMethods"]');
  await page.keyboard.press("Enter");
  assert.equal(
    await page.locator('[data-touch-container="touchMethods"].open').count(),
    1
  );
  await page.keyboard.press("Escape");
  assert.equal(
    await page.locator('[data-touch-container="touchMethods"].open').count(),
    0
  );
  await page.focus('[data-touch-toggle="touchScenes"]');
  await page.keyboard.press("Enter");
  await page.focus('input[data-touch-field="touchScenes"][data-touch-code="app"]');
  await page.keyboard.press("Space");
  assert.deepEqual(await readTouchSelection(), {
    scenes: ["wecom"],
    methods: ["wecom_private_chat:wecom"],
  });
  await page.click("#moreActionsBtn");
  await page.click("#undoBtn");
  await page.waitForFunction(() => {
    const action = JSON.parse(document.getElementById("jsonOutput").value)
      .strategyActions.find(item => item.localId === "sa1");
    return action.touchScenes.some(item => item.code === "app")
      && action.touchMethods.some(item => item.code === "in_app_message");
  });
  await page.locator(".action-chip.process").click();
  const processActionInspector = await page.locator("#inspector").innerText();
  assert.equal(true, processActionInspector.includes("执行人 / 角色（继承）"));
  assert.equal(true, processActionInspector.includes("接收对象（继承）"));
  assert.equal(await page.locator('[data-bind="processActions.pa1.executor"]').count(), 0);
  assert.equal(await page.locator('[data-bind="processActions.pa1.recipient"]').count(), 0);

  // Copying an action onto another card keeps business content, allocates a new
  // internal ID, and drops the source card's edge binding.
  assert.equal(true, processActionInspector.includes("复制到其他流程卡片"));
  const processCopySource = await page.evaluate(() => JSON.parse(document.getElementById("jsonOutput").value)
    .processActions.find(item => item.localId === "pa1"));
  await page.selectOption('[data-copy-target="pa1"]', "n3");
  await page.click('[data-action="copy-action"][data-copy-id="pa1"]');
  await page.waitForFunction(() => JSON.parse(document.getElementById("jsonOutput").value)
    .processActions.some(item => item.nodeId === "n3"));
  const processCopy = await page.evaluate(() => {
    const design = JSON.parse(document.getElementById("jsonOutput").value);
    return {
      copies: design.processActions.filter(item => item.nodeId === "n3"),
      source: design.processActions.find(item => item.localId === "pa1"),
      total: design.processActions.length,
    };
  });
  assert.equal(processCopy.total, 2);
  assert.equal(processCopy.copies.length, 1);
  assert.equal(processCopy.copies[0].localId !== "pa1", true);
  assert.equal(processCopy.copies[0].outgoingEdgeId, "");
  assert.equal(processCopy.copies[0].action, processCopySource.action);
  assert.equal(processCopy.copies[0].scene, processCopySource.scene);
  assert.equal(processCopy.source.nodeId, "n2");
  assert.equal(true, (await page.locator("#inspector").innerText()).includes("执行跟进动作"));
  await page.click("#moreActionsBtn");
  await page.click("#undoBtn");
  await page.waitForFunction(() => JSON.parse(document.getElementById("jsonOutput").value).processActions.length === 1);

  // Keyboard clipboard: copy an action, select a target card, then paste.
  await page.locator(".action-chip.process").click();
  await page.keyboard.press("Control+c");
  await page.click("#node-n1");
  await page.keyboard.press("Control+v");
  await page.waitForFunction(() => JSON.parse(document.getElementById("jsonOutput").value)
    .processActions.some(item => item.nodeId === "n1"));
  const pastedProcess = await page.evaluate(() => JSON.parse(document.getElementById("jsonOutput").value)
    .processActions.filter(item => item.nodeId === "n1"));
  assert.equal(pastedProcess.length, 1);
  assert.equal(pastedProcess[0].outgoingEdgeId, "");
  assert.equal(pastedProcess[0].action, processCopySource.action);
  await page.click("#moreActionsBtn");
  await page.click("#undoBtn");
  await page.waitForFunction(() => JSON.parse(document.getElementById("jsonOutput").value).processActions.length === 1);

  // Card-level copy duplicates every action mounted on the card in one step.
  await page.click("#node-n1");
  assert.equal(true, (await page.locator("#inspector").innerText()).includes("复制本卡片业务内容"));
  await page.selectOption('[data-copy-node-target="n1"]', "n3");
  await page.click('[data-action="copy-node-actions"][data-node-id="n1"]');
  await page.waitForFunction(() => JSON.parse(document.getElementById("jsonOutput").value)
    .strategyActions.filter(item => item.nodeId === "n3").length === 1);
  const nodeCopy = await page.evaluate(() => {
    const design = JSON.parse(document.getElementById("jsonOutput").value);
    return {
      strategyOnN3: design.strategyActions.filter(item => item.nodeId === "n3"),
      strategyTotal: design.strategyActions.length,
      processTotal: design.processActions.length,
    };
  });
  assert.equal(nodeCopy.strategyOnN3.length, 1);
  assert.equal(nodeCopy.strategyOnN3[0].outgoingEdgeId, "");
  assert.equal(nodeCopy.strategyTotal, 2);
  assert.equal(nodeCopy.processTotal, 1);
  await page.click("#moreActionsBtn");
  await page.click("#undoBtn");
  await page.waitForFunction(() => JSON.parse(document.getElementById("jsonOutput").value).strategyActions.length === 1);

  await page.click("#node-n1");
  const editorInput = page.locator('[data-bind="nodes.n1.subject.name"]');
  const editorBox = await editorInput.boundingBox();
  const canvasBox = await page.locator("#canvasShell").boundingBox();
  assert.ok(editorBox && canvasBox);
  await page.mouse.move(editorBox.x + editorBox.width / 2, editorBox.y + editorBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(canvasBox.x + 320, canvasBox.y + 320, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(100);
  assert.equal(await page.locator('[data-bind="nodes.n1.subject.name"]').count(), 1);
  assert.equal(
    true,
    (await page.locator("#inspector").innerText()).includes("流程卡片")
  );
  await page.reload();
  await page.waitForSelector(".node-card");
  assert.equal(
    "测试执行动作",
    await page.evaluate(() => JSON.parse(
      document.getElementById("jsonOutput").value
    ).edges.find(edge => edge.localId === "e1").actorBehavior.action)
  );
  await page.click("#toggleLeftPanelBtn");
  await page.click("#toggleRightPanelBtn");
  await page.click("#toggleBottomPanelBtn");
  await page.waitForFunction(() => document.getElementById("strategyFlowDesigner").classList.contains("left-collapsed"));
  assert.equal(
    true,
    await page.evaluate(() => ({
      left: document.getElementById("strategyFlowDesigner").classList.contains("left-collapsed"),
      right: document.getElementById("strategyFlowDesigner").classList.contains("right-collapsed"),
      bottom: document.getElementById("strategyFlowDesigner").classList.contains("bottom-collapsed"),
    }).left)
  );
  assert.equal(
    true,
    await page.evaluate(() => document.getElementById("strategyFlowDesigner").classList.contains("right-collapsed"))
  );
  assert.equal(
    true,
    await page.evaluate(() => document.getElementById("strategyFlowDesigner").classList.contains("bottom-collapsed"))
  );
  await page.reload();
  await page.waitForSelector(".node-card");
  assert.equal(
    true,
    await page.evaluate(() => document.getElementById("strategyFlowDesigner").classList.contains("left-collapsed"))
  );
  await page.dblclick("#node-n1");
  await page.waitForFunction(() => !document.getElementById("strategyFlowDesigner").classList.contains("right-collapsed"));
  assert.equal(
    true,
    (await page.locator("#inspector").innerText()).includes("流程卡片")
  );
  await page.click("#toggleRightPanelBtn");
  await page.locator(".edge-label").first().dblclick();
  await page.waitForFunction(() => !document.getElementById("strategyFlowDesigner").classList.contains("right-collapsed"));
  assert.equal(
    true,
    (await page.locator("#inspector").innerText()).includes("流转规则")
  );
  await page.click("#toggleLeftPanelBtn");
  await page.click("#toggleBottomPanelBtn");
  await page.waitForFunction(() => !document.getElementById("strategyFlowDesigner").classList.contains("bottom-collapsed"));
  await page.click('[data-panel="codeView"]');
  await page.waitForSelector("#codeView.on");
  const codeLayout = await page.evaluate(() => {
    const title = document.querySelector(".code-title").getBoundingClientRect();
    const output = document.getElementById("jsonOutput").getBoundingClientRect();
    return { titleHeight: title.height, outputHeight: output.height };
  });
  assert.ok(codeLayout.titleHeight <= 48, `code title is too tall: ${codeLayout.titleHeight}`);
  assert.ok(codeLayout.outputHeight >= codeLayout.titleHeight * 4, `code output is squeezed: ${JSON.stringify(codeLayout)}`);
  await page.click('[data-panel="validationView"]');

  const layoutsBeforeZoom = await page.evaluate(() => JSON.parse(
    document.getElementById("jsonOutput").value
  ).nodes.map(node => node.layout));
  await page.click("#zoomInBtn");
  await page.click("#zoomInBtn");
  await page.waitForFunction(() => document.getElementById("canvas").dataset.zoom === "1.2");
  assert.equal(await page.locator("#zoomLevel").textContent(), "120%");
  assert.equal(
    5760,
    await page.evaluate(() => document.getElementById("canvasSize").getBoundingClientRect().width)
  );
  await page.locator("#canvasShell").dispatchEvent("wheel", {
    bubbles: true,
    cancelable: true,
    ctrlKey: true,
    deltaY: -240,
    clientX: 700,
    clientY: 400,
  });
  await page.waitForFunction(() => Number(document.getElementById("canvas").dataset.zoom) > 1.2);
  await page.click("#zoomResetBtn");
  await page.waitForFunction(() => document.getElementById("canvas").dataset.zoom === "1");
  for (let index = 0; index < 8; index += 1) await page.click("#zoomOutBtn");
  await page.waitForFunction(() => document.getElementById("canvas").dataset.zoom === "0.25");
  assert.equal(await page.locator("#zoomLevel").textContent(), "25%");
  assert.equal(
    true,
    await page.locator("#zoomOutBtn").isDisabled()
  );
  await page.click("#zoomResetBtn");
  await page.waitForFunction(() => document.getElementById("canvas").dataset.zoom === "1");
  await page.evaluate(() => document.getElementById("canvasShell").scrollTo(0, 0));
  await page.click("#zoomInBtn");
  await page.waitForFunction(() => document.getElementById("canvas").dataset.zoom === "1.1");
  const layoutsAfterZoom = await page.evaluate(() => JSON.parse(
    document.getElementById("jsonOutput").value
  ).nodes.map(node => node.layout));
  assert.deepEqual(layoutsAfterZoom, layoutsBeforeZoom);

  await page.click('[data-node-type="process"]');
  await page.waitForFunction(() => document.querySelectorAll(".node-card").length === 4);
  assert.equal(
    40,
    await page.evaluate(() => JSON.parse(document.getElementById("jsonOutput").value)
      .nodes.find(node => node.localId === "n4").sortOrder)
  );
  const beforeDrag = await page.locator("#node-n4").boundingBox();
  assert.ok(beforeDrag);
  await page.mouse.move(beforeDrag.x + 45, beforeDrag.y + 18);
  await page.mouse.down();
  await page.mouse.move(beforeDrag.x + 150, beforeDrag.y + 92, { steps: 8 });
  await page.mouse.up();
  const afterDrag = await page.locator("#node-n4").boundingBox();
  assert.ok(afterDrag);
  assert.ok(afterDrag.x > beforeDrag.x + 80);
  assert.ok(afterDrag.y > beforeDrag.y + 45);
  assert.equal(
    40,
    await page.evaluate(() => JSON.parse(document.getElementById("jsonOutput").value)
      .nodes.find(node => node.localId === "n4").sortOrder)
  );
  await page.keyboard.press("Escape");
  const beforeGroupDrag = await page.evaluate(() => {
    const design = JSON.parse(document.getElementById("jsonOutput").value);
    return {
      n1: design.nodes.find(node => node.localId === "n1").layout,
      n4: design.nodes.find(node => node.localId === "n4").layout,
    };
  });
  await page.click("#node-n1", { modifiers: ["Control"] });
  await page.click("#node-n4", { modifiers: ["Control"] });
  assert.equal(await page.locator(".node-card.selected").count(), 2);
  const groupDragSource = await page.locator("#node-n4").boundingBox();
  assert.ok(groupDragSource);
  await page.waitForTimeout(500);
  await page.mouse.move(groupDragSource.x + 45, groupDragSource.y + 18);
  await page.mouse.down();
  await page.mouse.move(groupDragSource.x + 125, groupDragSource.y + 65, { steps: 8 });
  await page.mouse.up();
  const afterGroupDrag = await page.evaluate(() => {
    const design = JSON.parse(document.getElementById("jsonOutput").value);
    return {
      selected: document.querySelectorAll(".node-card.selected").length,
      n1: design.nodes.find(node => node.localId === "n1").layout,
      n4: design.nodes.find(node => node.localId === "n4").layout,
    };
  });
  assert.equal(afterGroupDrag.selected, 2);
  assert.notEqual(afterGroupDrag.n1.x, beforeGroupDrag.n1.x);
  assert.equal(
    afterGroupDrag.n1.x - beforeGroupDrag.n1.x,
    afterGroupDrag.n4.x - beforeGroupDrag.n4.x
  );
  assert.equal(
    afterGroupDrag.n1.y - beforeGroupDrag.n1.y,
    afterGroupDrag.n4.y - beforeGroupDrag.n4.y
  );
  await page.click("#moreActionsBtn");
  await page.click("#undoBtn");
  await page.waitForFunction(before => {
    const design = JSON.parse(document.getElementById("jsonOutput").value);
    const n1 = design.nodes.find(node => node.localId === "n1").layout;
    const n4 = design.nodes.find(node => node.localId === "n4").layout;
    return n1.x === before.n1.x && n1.y === before.n1.y
      && n4.x === before.n4.x && n4.y === before.n4.y;
  }, beforeGroupDrag);
  await page.keyboard.press("Escape");
  await page.click("#node-n4");
  await page.fill('[data-bind="nodes.n4.executor"]', "系统");
  await page.fill('[data-bind="nodes.n4.subject.state"]', "持续跟进");
  const sourcePort = await page.locator("#node-n1 .node-port.output").boundingBox();
  const target = await page.locator("#node-n4").boundingBox();
  assert.ok(sourcePort && target);

  await page.mouse.move(
    sourcePort.x + sourcePort.width / 2,
    sourcePort.y + sourcePort.height / 2
  );
  await page.mouse.down();
  await page.mouse.move(
    target.x + target.width / 2,
    target.y + target.height / 2,
    { steps: 8 }
  );
  await page.mouse.up();
  await page.waitForSelector("#node-n4");
  const secondSourcePort = await page.locator("#node-n2 .node-port.output").boundingBox();
  const secondTarget = await page.locator("#node-n4").boundingBox();
  assert.ok(secondSourcePort && secondTarget);
  await page.mouse.move(
    secondSourcePort.x + secondSourcePort.width / 2,
    secondSourcePort.y + secondSourcePort.height / 2
  );
  await page.mouse.down();
  await page.mouse.move(
    secondTarget.x + secondTarget.width / 2,
    secondTarget.y + secondTarget.height / 2,
    { steps: 8 }
  );
  await page.mouse.up();
  await page.waitForFunction(() => document.querySelectorAll(".edge-label").length === 4);
  await page.click("#node-n4");
  await page.click("#addStrategyActionBtn");
  await page.click('[data-touch-toggle="touchScenes"]');
  await page.check('input[data-touch-field="touchScenes"][data-touch-code="app"]');
  await page.keyboard.press("Escape");
  await page.click('[data-touch-toggle="touchMethods"]');
  await page.check('input[data-touch-field="touchMethods"][data-touch-code="in_app_message"]');
  await page.keyboard.press("Escape");
  await page.click("#addProcessActionBtn");
  await page.waitForFunction(() => {
    const json = JSON.parse(document.getElementById("jsonOutput").value);
    return json.nodes.length === 4
      && json.edges.length === 4
      && json.strategyActions.length === 2
      && json.processActions.length === 2;
  });
  const parallelEdgeLayout = await page.evaluate(() => {
    const edges = JSON.parse(document.getElementById("jsonOutput").value).edges;
    const paths = [...document.querySelectorAll("#edgeSvg path.visible")];
    const pathByEdge = new Map(paths.map(path => [path.dataset.edgeId, path.getAttribute("d")]));
    const startOf = id => Number(pathByEdge.get(id).match(/^M([0-9.]+) ([0-9.]+)/)[2]);
    const endOf = id => {
      const match = pathByEdge.get(id).match(/\s(-?[0-9.]+) (-?[0-9.]+)\s*$/);
      return match && Number(match[2]);
    };
    const labelPositions = [...document.querySelectorAll(".edge-label")].map(label => ({
      left: label.style.left,
      top: label.style.top,
    }));
    return {
      edgeCount: edges.length,
      sameSourceStart: startOf("e1") === startOf("e3"),
      sameTargetEnd: endOf("e3") === endOf("e4"),
      labelPositions,
    };
  });
  assert.equal(parallelEdgeLayout.edgeCount, 4);
  assert.equal(parallelEdgeLayout.sameSourceStart, true);
  assert.equal(parallelEdgeLayout.sameTargetEnd, true);
  assert.equal(parallelEdgeLayout.labelPositions.length, 4);
  assert.equal(
    new Set(parallelEdgeLayout.labelPositions.map(position => `${position.left}|${position.top}`)).size,
    parallelEdgeLayout.labelPositions.length
  );
  const adjustableLabel = page.locator('.edge-label[data-edge-id="e3"]');
  const adjustableBox = await adjustableLabel.boundingBox();
  assert.ok(adjustableBox);
  await page.mouse.move(
    adjustableBox.x + adjustableBox.width / 2,
    adjustableBox.y + adjustableBox.height / 2
  );
  await page.mouse.down();
  await page.mouse.move(
    adjustableBox.x + adjustableBox.width / 2,
    adjustableBox.y - 75,
    { steps: 8 }
  );
  await page.mouse.up();
  await page.waitForFunction(() => {
    const edge = JSON.parse(document.getElementById("jsonOutput").value)
      .edges.find(item => item.localId === "e3");
    return edge.layout.normalOffset < -10;
  });

  const exported = await page.evaluate(() => JSON.parse(document.getElementById("jsonOutput").value));
  assert.equal(exported.schemaVersion, "strategy-flow-input/0.9");
  assert.equal("tracks" in exported, false);
  assert.equal(exported.nodes.every(node => !("trackId" in node)), true);
  assert.equal(exported.nodes.every(node => !("displayName" in node)), true);
  assert.equal(exported.columns.length, 2);
  assert.equal(new Set(exported.columns.map(column => column.sortOrder)).size, exported.columns.length);
  assert.equal(exported.nodes.filter(node => node.columnId === "c1").length, 3);
  assert.equal(exported.nodes.filter(node => node.columnId === "c2").length, 1);
  assert.equal(exported.nodes.every(node => Number.isInteger(node.sortOrder) && node.sortOrder >= 0), true);
  assert.equal(new Set(exported.nodes.map(node => node.sortOrder)).size, exported.nodes.length, true);
  assert.equal(exported.strategyActions.every(action => !("time" in action || "subjectState" in action)), true);
  assert.equal(exported.strategyActions.every(action => !("touchScene" in action || "touchMethod" in action)), true);
  assert.equal(exported.strategyActions.every(action => action.touchScenes.every(item => Object.keys(item).join(",") === "code")), true);
  assert.equal(exported.strategyActions.every(action => action.touchMethods.every(item => Object.keys(item).sort().join(",") === "code,parentCode")), true);
  assert.equal(exported.processActions.every(action => !("executor" in action || "recipient" in action)), true);
  assert.equal("strategyId" in exported.strategy, false);
  assert.equal("registrationCaseId" in exported.strategy, false);
  assert.equal(exported.nodes.length, 4);
  assert.equal(exported.edges.length, 4);
  assert.equal(exported.strategyActions.length, 2);
  assert.equal(exported.processActions.length, 2);

  await page.click("#trackModeBtn");
  await page.waitForSelector("#trackList:not([hidden])");
  await page.waitForFunction(() => JSON.parse(document.getElementById("jsonOutput").value)
    .validation.errors.every(error => error.code === "NODE_TRACK_MISSING"));
  await page.click("#node-n1");
  await page.click("#node-n2", {modifiers: ["Meta"]});
  await page.click("#node-n3", {modifiers: ["Meta"]});
  await page.click("#node-n4", {modifiers: ["Meta"]});
  await page.selectOption('[data-bulk-assignment="trackId"]', "t1");
  await page.waitForFunction(() => {
    const design = JSON.parse(document.getElementById("jsonOutput").value);
    return ["n1", "n2", "n3", "n4"].every(id =>
      design.nodes.find(node => node.localId === id).trackId === "t1");
  });
  await page.click("#addTrackBtn");
  await page.keyboard.press("Escape");
  await page.dblclick("#node-n4");
  await page.selectOption('[data-bind="nodes.n4.trackId"]', "t2");
  await page.waitForFunction(() => {
    const design = JSON.parse(document.getElementById("jsonOutput").value);
    return design.tracks.length === 2
      && design.nodes.every(node => node.trackId)
      && !design.validation.errors.some(error => error.code.startsWith("NODE_TRACK") || error.code.startsWith("TRACK_"));
  });
  const trackEnabledExport = await page.evaluate(() => JSON.parse(document.getElementById("jsonOutput").value));
  assert.deepEqual(trackEnabledExport.tracks.map(track => [track.localId, track.sortOrder]), [["t1", 10], ["t2", 20]]);
  assert.equal(trackEnabledExport.nodes.filter(node => node.trackId === "t1").length, 3);
  assert.equal(trackEnabledExport.nodes.filter(node => node.trackId === "t2").length, 1);
  assert.equal(await page.locator("#trackList .track-item").count(), 2);

  const mermaid = await page.inputValue("#mermaidOutput");
  assert.match(mermaid, /^flowchart TD/);
  assert.match(mermaid, /n1 .* n4/s);

  await page.reload();
  await page.waitForSelector(".node-card");
  await page.waitForFunction(() => document.querySelectorAll(".node-card").length === 4);
  assert.equal(
    "1.1",
    await page.evaluate(() => document.getElementById("canvas").dataset.zoom)
  );
  const restored = await page.evaluate(() => JSON.parse(document.getElementById("jsonOutput").value));
  assert.deepEqual(
    restored.nodes.map(node => node.localId),
    exported.nodes.map(node => node.localId)
  );
  assert.deepEqual(
    restored.nodes.map(node => node.sortOrder),
    exported.nodes.map(node => node.sortOrder)
  );
  assert.deepEqual(
    restored.nodes.map(node => node.columnId),
    exported.nodes.map(node => node.columnId)
  );
  assert.deepEqual(restored.tracks, trackEnabledExport.tracks);
  assert.deepEqual(
    restored.nodes.map(node => node.trackId),
    trackEnabledExport.nodes.map(node => node.trackId)
  );

  await page.click('[data-node-type="classification"]');
  await page.waitForFunction(() => document.querySelectorAll(".node-card").length === 5);
  await page.dblclick("#node-n5");
  assert.equal(
    true,
    (await page.locator("#inspector").innerText()).includes("对象分类")
  );
  await page.selectOption('[data-bind="nodes.n5.trackId"]', "t1");
  await page.click('[data-action="add-process"]');
  await page.waitForFunction(() => JSON.parse(document.getElementById("jsonOutput").value).processActions.length === 3);
  const classificationPort = await page.locator("#node-n5 .node-port.output").boundingBox();
  const classificationTarget = await page.locator("#node-n1").boundingBox();
  assert.ok(classificationPort && classificationTarget);
  await page.mouse.move(
    classificationPort.x + classificationPort.width / 2,
    classificationPort.y + classificationPort.height / 2
  );
  await page.mouse.down();
  await page.mouse.move(
    classificationTarget.x + classificationTarget.width / 2,
    classificationTarget.y + classificationTarget.height / 2,
    { steps: 8 }
  );
  await page.mouse.up();
  await page.waitForFunction(() => JSON.parse(document.getElementById("jsonOutput").value).edges.length === 5);
  await page.check('[data-bind="edges.e5.subjectBehavior.noAction"]');
  await page.check('[data-bind="edges.e5.confirmed"]');
  const classificationExport = await page.evaluate(() => {
    const design = JSON.parse(document.getElementById("jsonOutput").value);
    return {
      schemaVersion: design.schemaVersion,
      columnId: design.nodes.find(node => node.localId === "n5").columnId,
      sortOrder: design.nodes.find(node => node.localId === "n5").sortOrder,
      nodeType: design.nodes.find(node => node.localId === "n5").nodeType,
      subjectStatus: design.edges.find(edge => edge.localId === "e5").subjectBehavior.status,
      processActionCount: design.processActions.filter(action => action.nodeId === "n5").length,
      strategyActionCount: design.strategyActions.filter(action => action.nodeId === "n5").length,
      errors: design.validation.errors,
    };
  });
  assert.equal(classificationExport.schemaVersion, "strategy-flow-input/0.9");
  assert.equal(classificationExport.columnId, "c1");
  assert.equal(classificationExport.sortOrder, 50);
  assert.equal(classificationExport.nodeType, "classification");
  assert.equal(classificationExport.subjectStatus, "no_requirement");
  assert.equal(classificationExport.processActionCount, 1);
  assert.equal(classificationExport.strategyActionCount, 0);
  assert.deepEqual(classificationExport.errors, []);

  // Regression: a flow-issue locator must resolve collection names to the
  // inspector's singular object kinds. Otherwise the node editor is cleared and
  // the user cannot move the flagged card into a newly created board column.
  const brokenColumnReference = await page.evaluate(() => {
    const design = JSON.parse(document.getElementById("jsonOutput").value);
    design.nodes.find(node => node.localId === "n5").columnId = "missing-column";
    return design;
  });
  await page.click('[data-panel="importView"]');
  await page.fill("#importText", JSON.stringify(brokenColumnReference));
  await page.click("#applyImportBtn");
  await page.waitForFunction(() => JSON.parse(document.getElementById("jsonOutput").value)
    .validation.errors.some(error => error.code === "NODE_COLUMN_MISSING" && error.path === "nodes[4].columnId"));
  await page.click('[data-panel="validationView"]');
  await page.click('#issueList .issue-actions [data-focus-path="nodes[4].columnId"]');
  assert.equal(
    (await page.locator("#inspector").innerText()).includes("流程卡片"),
    true
  );
  await page.click("#addColumnBtn");
  await page.waitForFunction(() => JSON.parse(document.getElementById("jsonOutput").value)
    .columns.some(column => column.localId === "c3"));
  await page.click("#node-n5");
  await page.selectOption('[data-bind="nodes.n5.columnId"]', "c3");
  await page.waitForFunction(() => {
    const design = JSON.parse(document.getElementById("jsonOutput").value);
    return design.nodes.find(node => node.localId === "n5").columnId === "c3"
      && !design.validation.errors.some(error => error.code === "NODE_COLUMN_MISSING");
  });

  // Append-import composes a second design without replacing the current one.
  const beforeAppend = await page.evaluate(() => JSON.parse(document.getElementById("jsonOutput").value));
  await page.setInputFiles("#appendFile", path.join(root, "examples/contracts/strategy-flow-input-0.8-track-enabled.json"));
  await page.waitForFunction(before => {
    const design = JSON.parse(document.getElementById("jsonOutput").value);
    return design.nodes.length === before.nodes.length + 5;
  }, beforeAppend);
  const afterAppend = await page.evaluate(before => {
    const design = JSON.parse(document.getElementById("jsonOutput").value);
    const designNodeIds = new Set(design.nodes.map(node => node.localId));
    return {
      keptExisting: before.nodes.every(node => designNodeIds.has(node.localId)),
      noIdCollisions: designNodeIds.size === design.nodes.length,
      currentStrategyKept: design.strategy.strategyName === before.strategy.strategyName,
      mergeWarning: design.validation.warnings.some(item => item.code === "MERGE_STRATEGY_FIELD_CONFLICT"),
      endpointsRemapped: design.edges.every(edge => designNodeIds.has(edge.from) && designNodeIds.has(edge.to)),
      canvasCardCount: document.querySelectorAll(".node-card").length,
    };
  }, beforeAppend);
  assert.equal(afterAppend.keptExisting, true);
  assert.equal(afterAppend.noIdCollisions, true);
  assert.equal(afterAppend.currentStrategyKept, true);
  assert.equal(afterAppend.mergeWarning, true);
  assert.equal(afterAppend.endpointsRemapped, true);
  assert.equal(afterAppend.canvasCardCount, beforeAppend.nodes.length + 5);

  assert.deepEqual(issues, []);
  await browser.close();
  console.log(JSON.stringify({
    ok: true,
    nodes: exported.nodes.length + 1,
    edges: exported.edges.length + 1,
    strategyActions: exported.strategyActions.length,
    processActions: exported.processActions.length,
  }));
})().catch(async error => {
  await browser?.close();
  console.error(error);
  process.exitCode = 1;
});
