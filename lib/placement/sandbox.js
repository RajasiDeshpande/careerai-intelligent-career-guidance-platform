import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const EXEC_TIMEOUT_MS = 3000;
const COMPILE_TIMEOUT_MS = 8000;
const MAX_OUTPUT_BYTES = 16 * 1024;
const MAX_CODE_BYTES = 32 * 1024;

function commandExists(cmd) {
  try {
    const checker = process.platform === "win32" ? "where" : "which";
    execFileSync(checker, [cmd], { stdio: "ignore", timeout: 1500 });
    return true;
  } catch {
    return false;
  }
}

let cachedLanguages = null;

export function getAvailableCodingLanguages() {
  if (cachedLanguages) return cachedLanguages;

  const hasNode = Boolean(process.execPath);
  const pythonCmd = commandExists("py") ? "py" : commandExists("python3") ? "python3" : commandExists("python") ? "python" : null;
  const hasCpp = commandExists("g++");
  const hasJavac = commandExists("javac") && commandExists("java");

  cachedLanguages = [
    {
      id: "javascript",
      label: "JavaScript (Node.js)",
      available: hasNode,
      command: process.execPath,
      reason: hasNode ? null : "Node.js runtime not found",
    },
    {
      id: "python",
      label: "Python 3",
      available: Boolean(pythonCmd),
      command: pythonCmd,
      reason: pythonCmd ? null : "Python runtime not found",
    },
    {
      id: "cpp",
      label: "C++ (g++17)",
      available: hasCpp,
      command: hasCpp ? "g++" : null,
      reason: hasCpp ? null : "g++ compiler not found",
    },
    {
      id: "java",
      label: "Java",
      available: hasJavac,
      command: hasJavac ? "javac" : null,
      reason: hasJavac ? null : "JDK compiler (javac) is not installed on this host",
    },
  ];
  return cachedLanguages;
}

function buildMinimalEnv() {
  return {
    PATH: process.env.PATH || "",
    SystemRoot: process.env.SystemRoot || "",
    TEMP: os.tmpdir(),
    TMP: os.tmpdir(),
  };
}

function runIsolatedProcess(command, args, { cwd, stdin = "", timeoutMs = EXEC_TIMEOUT_MS }) {
  return new Promise((resolve) => {
    const start = Date.now();
    const child = spawn(command, args, {
      cwd,
      env: buildMinimalEnv(),
      stdio: ["pipe", "pipe", "pipe"],
      windowsHide: true,
    });

    let stdout = "";
    let stderr = "";
    let timedOut = false;
    let truncated = false;

    const timer = setTimeout(() => {
      timedOut = true;
      try {
        child.kill("SIGKILL");
      } catch {
        child.kill();
      }
    }, timeoutMs);

    child.stdout.on("data", (chunk) => {
      if (stdout.length < MAX_OUTPUT_BYTES) {
        stdout += chunk.toString("utf8");
        if (stdout.length > MAX_OUTPUT_BYTES) {
          stdout = stdout.slice(0, MAX_OUTPUT_BYTES);
          truncated = true;
        }
      }
    });

    child.stderr.on("data", (chunk) => {
      if (stderr.length < MAX_OUTPUT_BYTES) {
        stderr += chunk.toString("utf8");
        if (stderr.length > MAX_OUTPUT_BYTES) {
          stderr = stderr.slice(0, MAX_OUTPUT_BYTES);
        }
      }
    });

    child.on("error", (err) => {
      clearTimeout(timer);
      resolve({
        exitCode: 1,
        stdout: "",
        stderr: err.message,
        timedOut: false,
        durationMs: Date.now() - start,
      });
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({
        exitCode: code ?? 1,
        stdout: stdout.trim(),
        stderr: (truncated ? `${stderr}\n[Output truncated]` : stderr).trim(),
        timedOut,
        durationMs: Date.now() - start,
      });
    });

    if (stdin) {
      child.stdin.write(stdin);
    }
    child.stdin.end();
  });
}

export async function executeCodeInSandbox({ language, code, testCases }) {
  if (typeof code !== "string" || !code.trim()) {
    throw new Error("Code cannot be empty");
  }
  if (Buffer.byteLength(code, "utf8") > MAX_CODE_BYTES) {
    throw new Error("Code exceeds 32 KiB limit");
  }
  if (!Array.isArray(testCases) || testCases.length === 0) {
    throw new Error("At least one test case is required");
  }

  const langs = getAvailableCodingLanguages();
  const langInfo = langs.find((l) => l.id === language);
  if (!langInfo) {
    throw new Error(`Unsupported language: ${language}`);
  }
  if (!langInfo.available) {
    throw new Error(`${langInfo.label} execution is unavailable: ${langInfo.reason}`);
  }

  const workDir = await fs.mkdtemp(path.join(os.tmpdir(), "careerai-sandbox-"));
  try {
    let execCmd;
    let execArgs = [];

    if (language === "javascript") {
      const file = path.join(workDir, "solution.js");
      await fs.writeFile(file, code, "utf8");
      execCmd = langInfo.command;
      execArgs = ["--max-old-space-size=128", file];
    } else if (language === "python") {
      const file = path.join(workDir, "solution.py");
      await fs.writeFile(file, code, "utf8");
      execCmd = langInfo.command;
      execArgs = ["-I", file];
    } else if (language === "cpp") {
      const src = path.join(workDir, "solution.cpp");
      const bin = path.join(workDir, process.platform === "win32" ? "solution.exe" : "solution");
      await fs.writeFile(src, code, "utf8");
      const compile = await runIsolatedProcess(
        "g++",
        ["-O2", "-std=c++17", src, "-o", bin],
        { cwd: workDir, timeoutMs: COMPILE_TIMEOUT_MS }
      );
      if (compile.exitCode !== 0 || compile.timedOut) {
        return {
          status: compile.timedOut ? "TIME_LIMIT_EXCEEDED" : "COMPILE_ERROR",
          passedCount: 0,
          totalCount: testCases.length,
          results: [],
          compileError: compile.stderr || "Compilation failed",
        };
      }
      execCmd = bin;
      execArgs = [];
    } else if (language === "java") {
      const src = path.join(workDir, "Main.java");
      await fs.writeFile(src, code, "utf8");
      const compile = await runIsolatedProcess("javac", [src], {
        cwd: workDir,
        timeoutMs: COMPILE_TIMEOUT_MS,
      });
      if (compile.exitCode !== 0 || compile.timedOut) {
        return {
          status: compile.timedOut ? "TIME_LIMIT_EXCEEDED" : "COMPILE_ERROR",
          passedCount: 0,
          totalCount: testCases.length,
          results: [],
          compileError: compile.stderr || "Compilation failed",
        };
      }
      execCmd = "java";
      execArgs = ["-Xmx128m", "-cp", workDir, "Main"];
    }

    const results = [];
    let passedCount = 0;
    let overallStatus = "ACCEPTED";

    for (let i = 0; i < testCases.length; i++) {
      const tc = testCases[i];
      const run = await runIsolatedProcess(execCmd, execArgs, {
        cwd: workDir,
        stdin: String(tc.input ?? ""),
        timeoutMs: EXEC_TIMEOUT_MS,
      });

      const expected = String(tc.expectedOutput ?? "").trim();
      const actual = run.stdout.trim();
      const passed = !run.timedOut && run.exitCode === 0 && actual === expected;
      if (passed) {
        passedCount += 1;
      } else if (overallStatus === "ACCEPTED") {
        overallStatus = run.timedOut
          ? "TIME_LIMIT_EXCEEDED"
          : run.exitCode !== 0
            ? "RUNTIME_ERROR"
            : "WRONG_ANSWER";
      }

      results.push({
        index: i + 1,
        passed,
        input: String(tc.input ?? ""),
        expectedOutput: expected,
        actualOutput: actual,
        stderr: run.stderr || null,
        timedOut: run.timedOut,
        durationMs: run.durationMs,
      });
    }

    return {
      status: overallStatus,
      passedCount,
      totalCount: testCases.length,
      results,
      compileError: null,
    };
  } finally {
    await fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
}

