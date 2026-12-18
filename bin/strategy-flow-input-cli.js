"use strict";

// Bundle-protocol subcommands: `validate --json` and `export-bundle`.
// They live outside bin/strategy-flow-input.js's option parsing so the default
// static-server behaviour stays unchanged when no subcommand is given. Both
// subcommands print exactly one JSON envelope on stdout and exit 0 on success,
// 1 on failure. The envelope shapes are owned by
// contracts/strategy-flow-input-cli-*-0.1.schema.json.

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const {version} = require("../package.json");

const CLI_SCHEMA_VERSION = "strategy-flow-input-cli/0.1";
const MANIFEST_SCHEMA_VERSION = "strategy-flow-bundle/0.1";
const DESIGN_VERSION_PATTERN = /^strategy-flow-input\/[0-9]+\.[0-9]+$/;

class CliError extends Error {
  constructor(code, message, issues = [], cause = undefined) {
    super(message);
    this.name = "CliError";
    this.code = code;
    this.issues = issues;
    if (cause) this.cause = cause;
  }
}

// Usage errors are not part of the bundle protocol: a caller that invokes the
// command wrong must not parse a JSON envelope. bin/strategy-flow-input.js
// prints the usage text to stderr and exits 2, matching the no-subcommand CLI.
class CliUsageError extends Error {
  constructor(message) {
    super(message);
    this.name = "CliUsageError";
  }
}

function parseArguments(argv) {
  const positional = [];
  const flags = {};
  const valueFlags = new Set(["--metadata", "--design", "--out"]);
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === "--json") {
      flags.json = true;
      continue;
    }
    if (valueFlags.has(argument)) {
      const value = argv[index + 1];
      if (value === undefined || value === "" || value.startsWith("--")) {
        throw new CliUsageError(`${argument} 缺少路径参数`);
      }
      flags[argument.slice(2)] = value;
      index += 1;
      continue;
    }
    if (argument.startsWith("-")) {
      throw new CliError("E_BUNDLE_INPUT_INVALID", `未知参数：${argument}`);
    }
    positional.push(argument);
  }
  return {positional, flags};
}

function sha256(bytes) {
  return crypto.createHash("sha256").update(bytes).digest("hex");
}

function readInput(filePath, label) {
  const absolute = path.resolve(filePath);
  let bytes;
  try {
    bytes = fs.readFileSync(absolute);
  } catch (error) {
    throw new CliError("E_BUNDLE_INPUT_MISSING", `${label}文件不存在或不可读：${absolute}`, [], error);
  }
  let document;
  try {
    document = JSON.parse(bytes.toString("utf8"));
  } catch (error) {
    throw new CliError("E_BUNDLE_INPUT_INVALID", `${label}文件不是合法 JSON：${absolute}（${error.message}）`);
  }
  if (!document || typeof document !== "object" || Array.isArray(document)) {
    throw new CliError("E_BUNDLE_INPUT_INVALID", `${label}文件必须是 JSON 对象：${absolute}`);
  }
  return {absolute, bytes, document};
}

// Same validator the editor uses: normalise first, then validateDocument.
// Without --metadata the registrationMetadata errors belong to a file the
// caller did not supply, so they are filtered out instead of reporting four
// guaranteed false positives.
function reviewInputs(designDocument, metadataDocument) {
  const designer = require("../app.js");
  const canonical = designer.normalizeDocument(designDocument);
  if (metadataDocument) canonical.registrationMetadata = metadataDocument;
  const review = designer.validateDocument(canonical);
  if (metadataDocument) return {errors: review.errors, warnings: review.warnings};
  const isMetadataIssue = item => item.path === "registrationMetadata" || String(item.path).startsWith("registrationMetadata.");
  return {
    errors: review.errors.filter(item => !isMetadataIssue(item)),
    warnings: review.warnings.filter(item => !isMetadataIssue(item)),
  };
}

function prepareOutDir(outDir) {
  let stats = null;
  try {
    stats = fs.statSync(outDir);
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw new CliError("E_BUNDLE_OUT_DIR_INVALID", `输出目录不可访问：${outDir}（${error.message}）`);
    }
  }
  if (stats) {
    if (!stats.isDirectory()) throw new CliError("E_BUNDLE_OUT_DIR_INVALID", `输出路径不是目录：${outDir}`);
    let entries;
    try {
      entries = fs.readdirSync(outDir);
    } catch (error) {
      throw new CliError("E_BUNDLE_OUT_DIR_INVALID", `输出目录不可读：${outDir}（${error.message}）`);
    }
    if (entries.length) throw new CliError("E_BUNDLE_OUT_DIR_INVALID", `输出目录已存在且非空：${outDir}`);
  } else {
    try {
      fs.mkdirSync(outDir, {recursive: true});
    } catch (error) {
      throw new CliError("E_BUNDLE_OUT_DIR_INVALID", `无法创建输出目录：${outDir}（${error.message}）`);
    }
  }
  try {
    fs.accessSync(outDir, fs.constants.W_OK);
  } catch (_) {
    throw new CliError("E_BUNDLE_OUT_DIR_INVALID", `输出目录不可写：${outDir}`);
  }
}

function runValidate(argv) {
  const {positional, flags} = parseArguments(argv);
  if (positional.length === 0) {
    throw new CliError("E_BUNDLE_INPUT_MISSING", "用法：strategy-flow-input validate <design.json> [--metadata <path>] --json");
  }
  if (positional.length > 1) {
    throw new CliError("E_BUNDLE_INPUT_INVALID", `validate 只接受一个设计文件：${positional.join(" ")}`);
  }
  const design = readInput(positional[0], "设计");
  const metadata = flags.metadata ? readInput(flags.metadata, "元数据") : null;
  const {errors, warnings} = reviewInputs(design.document, metadata?.document ?? null);
  const valid = errors.length === 0;
  return {
    envelope: {
      schemaVersion: CLI_SCHEMA_VERSION,
      command: "validate",
      status: valid ? "ok" : "error",
      valid,
      designSchemaVersion: DESIGN_VERSION_PATTERN.test(design.document.schemaVersion ?? "") ? design.document.schemaVersion : null,
      errors,
      warnings,
      hash: sha256(design.bytes),
    },
    exitCode: valid ? 0 : 1,
  };
}

function runExportBundle(argv) {
  const {positional, flags} = parseArguments(argv);
  if (positional.length) {
    throw new CliError("E_BUNDLE_INPUT_INVALID", `export-bundle 不接受位置参数：${positional.join(" ")}`);
  }
  const missingFlags = ["--design", "--metadata", "--out"].filter(flag => !flags[flag.slice(2)]);
  if (missingFlags.length) {
    throw new CliUsageError(`export-bundle 缺少必需参数：${missingFlags.join(" ")}`);
  }

  const design = readInput(flags.design, "设计");
  const metadata = readInput(flags.metadata, "元数据");
  const {errors} = reviewInputs(design.document, metadata.document);
  if (errors.length) {
    throw new CliError("E_BUNDLE_INPUT_INVALID", "输入未通过设计器校验，未写出任何文件。", errors);
  }

  const outDir = path.resolve(flags.out);
  prepareOutDir(outDir);
  const designTarget = path.join(outDir, "design.json");
  const metadataTarget = path.join(outDir, "metadata.json");
  const manifestTarget = path.join(outDir, "manifest.json");
  // Hash each input once; the manifest and the envelope describe the same
  // files and must never disagree about sha256 or byte count.
  const inputFiles = [
    {name: "design.json", bytes: design.bytes, target: designTarget},
    {name: "metadata.json", bytes: metadata.bytes, target: metadataTarget},
  ].map(file => ({
    name: file.name,
    path: file.target,
    sha256: sha256(file.bytes),
    bytes: file.bytes.length,
  }));
  const manifest = {
    schemaVersion: MANIFEST_SCHEMA_VERSION,
    designSchemaVersion: design.document.schemaVersion,
    designerVersion: version,
    bundledAt: new Date().toISOString(),
    files: inputFiles.map(({name, sha256: digest, bytes}) => ({name, sha256: digest, bytes})),
  };
  const manifestBytes = Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  try {
    fs.writeFileSync(designTarget, design.bytes);
    fs.writeFileSync(metadataTarget, metadata.bytes);
    fs.writeFileSync(manifestTarget, manifestBytes);
  } catch (error) {
    // The directory was empty a moment ago, so every file in it is ours.
    // A half-written bundle must not look importable on the next run.
    for (const target of [designTarget, metadataTarget, manifestTarget]) {
      try {
        fs.rmSync(target, {force: true});
      } catch (_) {/* best effort */}
    }
    throw new CliError("E_BUNDLE_OUT_DIR_INVALID", `写入输出目录失败：${outDir}（${error.message}）`);
  }

  return {
    envelope: {
      schemaVersion: CLI_SCHEMA_VERSION,
      command: "export-bundle",
      status: "ok",
      bundle: {
        dir: outDir,
        files: [
          ...inputFiles,
          {name: "manifest.json", path: manifestTarget, sha256: sha256(manifestBytes), bytes: manifestBytes.length},
        ],
        manifest,
      },
      errors: [],
    },
    exitCode: 0,
  };
}

function errorEnvelope(command, error) {
  const errors = [{code: error.code, message: error.message}, ...error.issues];
  if (command === "validate") {
    return {
      schemaVersion: CLI_SCHEMA_VERSION,
      command,
      status: "error",
      valid: false,
      designSchemaVersion: null,
      errors,
      warnings: [],
      hash: null,
    };
  }
  return {schemaVersion: CLI_SCHEMA_VERSION, command, status: "error", errors};
}

function run(subcommand, argv) {
  try {
    if (subcommand === "validate") return runValidate(argv);
    if (subcommand === "export-bundle") return runExportBundle(argv);
  } catch (error) {
    if (error instanceof CliUsageError) return {usageError: error.message, exitCode: 2};
    if (error instanceof CliError) return {envelope: errorEnvelope(subcommand, error), exitCode: 1};
    throw error;
  }
  return null;
}

module.exports = {run};
