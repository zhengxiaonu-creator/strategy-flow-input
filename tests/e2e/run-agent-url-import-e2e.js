"use strict";

// Chrome E2E for the closed Agent loop: export-draft writes review files, the
// local designer server serves them, and ?agentDraft=&agentCorpus= applies the
// candidate straight to the canvas. Requires Playwright, e.g.:
//   NODE_PATH=<workspace node_modules> node tests/e2e/run-agent-url-import-e2e.js

const assert = require("node:assert/strict");
const fs = require("node:fs");
const net = require("node:net");
const os = require("node:os");
const path = require("node:path");
const {spawn} = require("node:child_process");
const {chromium} = require("playwright");

const root = path.resolve(__dirname, "../..");
const {executeCommand, Store} = require(path.join(root, "agent"));
const {buildDocx, buildXlsx, buildPptx} = require(path.join(root, "tests/fixtures/agent/office-fixtures.js"));

(async () => {
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "strategy-agent-e2e-"));
  const store = new Store(path.join(workDir, "store"));
  const files = [
    {fileName: "brief.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", contentBase64: buildDocx({paragraphs: [
      {text: "新开客群入金活动策略包", style: "Heading1"},
      {text: "面向存量新开客群，资产区间不限资产，风险等级不设分风险等级；通过 APP触达 的 站内信 在启动日触达，以通用权益引导完成关键行为。"},
      {text: "业务大类为入金激活场景，策略子类为入金活动策略包。负责人：张三；提交人：李四；团队：数字金融总部客群经营与服务团队。"},
    ]}).toString("base64")},
    {fileName: "flow.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", contentBase64: buildXlsx({sheets: [{
      name: "流程节点",
      columns: ["时间", "执行人", "对象", "状态", "动作"],
      rows: [["启动日", "系统", "通用目标客群", "未触达", "多渠道触达"], ["观察期结束前", "责任执行人", "通用目标客群", "已转化", "人工跟进"]],
    }]}).toString("base64")},
    {fileName: "deck.pptx", mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation", contentBase64: buildPptx({slides: [["存量客群激活方案"]]}).toString("base64")},
  ];
  const parsed = executeCommand({command: "parse-sources", requestId: "req-e2e-parse", input: {files}, store});
  assert.equal(parsed.status, "ok", JSON.stringify(parsed.error ?? null));
  const caseId = parsed.data.caseId;
  const generated = executeCommand({command: "generate-draft", requestId: "req-e2e-draft", input: {caseId}, store});
  assert.equal(generated.status, "ok", JSON.stringify(generated.error ?? null));

  const servedExportDir = path.join(root, "strategy-agent-store", "e2e-url-loop-exports");
  const exported = executeCommand({command: "export-draft", requestId: "req-e2e-export", input: {caseId, draftId: generated.data.draft.draftId, outDir: servedExportDir}, store});
  assert.equal(exported.status, "ok", JSON.stringify(exported.error ?? null));
  const draftFile = exported.data.files.find(file => file.kind === "draft");
  const corpusFile = exported.data.files.find(file => file.kind === "corpus");
  const draftUrlPath = `/strategy-agent-store/e2e-url-loop-exports/${draftFile.fileName}`;
  const corpusUrlPath = `/strategy-agent-store/e2e-url-loop-exports/${corpusFile.fileName}`;

  const port = await new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const {port: freePort} = probe.address();
      probe.close(() => resolve(freePort));
    });
  });
  const server = spawn(process.execPath, [path.join(root, "bin/strategy-flow-input.js"), "--port", String(port)], {cwd: root, stdio: ["ignore", "pipe", "pipe"]});
  const serverErrors = [];
  server.stderr.on("data", chunk => serverErrors.push(String(chunk)));
  const baseUrl = `http://127.0.0.1:${port}`;
  const issues = [];

  const browser = await chromium.launch({headless: true, ...(process.env.CHROME_PATH ? {executablePath: process.env.CHROME_PATH} : {})});
  try {
    const deadline = Date.now() + 10_000;
    for (;;) {
      try {
        const response = await fetch(baseUrl);
        if (response.ok) break;
      } catch (_) {/* server not ready yet */}
      if (Date.now() > deadline) throw new Error(`designer server did not start: ${serverErrors.join("")}`);
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    const page = await browser.newPage({viewport: {width: 1480, height: 1000}});
    page.on("pageerror", error => issues.push(`pageerror: ${error.message}`));
    page.on("console", message => {
      const location = message.location()?.url ?? "";
      // Chrome opportunistically requests /favicon.ico; a missing decorative
      // icon is not an application regression.
      if (message.type() === "error" && !(location.endsWith("/favicon.ico") && message.text().includes("404"))) {
        issues.push(`console: ${message.text()} ${location}`.trim());
      }
    });
    await page.goto(`${baseUrl}/?agentDraft=${encodeURIComponent(draftUrlPath)}&agentCorpus=${encodeURIComponent(corpusUrlPath)}`);
    await page.waitForFunction(() => {
      const value = JSON.parse(document.getElementById("jsonOutput").value);
      return value.strategy?.strategyName === "新开客群入金活动策略包" && value.nodes?.length === 2;
    });
    assert.equal(await page.locator(".node-card").count(), 2, "URL import must render the draft cards on the canvas");
    assert.equal(await page.evaluate(() => document.getElementById("openAgentDrawerBtn") === null), true, "The removed Agent drawer must not come back");
    assert.equal(await page.evaluate(() => document.getElementById("agentDrawer") === null), true, "The removed Agent drawer DOM must not come back");
    const imported = await page.evaluate(() => JSON.parse(document.getElementById("jsonOutput").value));
    assert.equal("strategyId" in imported.strategy, false);
    assert.equal("registrationCaseId" in imported.strategy, false);
    assert.equal("provenance" in imported, false);
    assert.equal(imported.nodes.length, 2);
    assert.equal(imported.taxonomy.schemaVersion, "strategy-taxonomy/2026-10");
    assert.equal(imported.taxonomy.tagSelections.some(selection => selection.fieldCode === "strategyType" && selection.values[0].code === "new_customer_deposit"), true);
    const exportGate = await page.evaluate(() => {
      const design = JSON.parse(document.getElementById("jsonOutput").value);
      const metadata = JSON.parse(document.getElementById("metadataOutput").value);
      return window.StrategyFlowDesigner.outputContractGate({...design, registrationMetadata: metadata});
    });
    assert.equal(exportGate.ready, false);
    assert.equal(exportGate.blocking.some(item => item.path === "strategy.strategyId"), false);
  } finally {
    await browser.close();
    server.kill("SIGTERM");
    fs.rmSync(servedExportDir, {recursive: true, force: true});
    fs.rmSync(workDir, {recursive: true, force: true});
  }
  assert.deepEqual(serverErrors, []);
  assert.deepEqual(issues, []);
  console.log("agent URL import E2E passed.");
})().catch(error => {
  console.error(error);
  process.exit(1);
});
