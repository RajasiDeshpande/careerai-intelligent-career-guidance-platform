import test from "node:test";
import assert from "node:assert/strict";
import { executeCodeInSandbox, getAvailableCodingLanguages } from "../lib/placement/sandbox.js";

test("getAvailableCodingLanguages reports JavaScript, Python, C++ available and Java unavailable without javac", () => {
  const langs = getAvailableCodingLanguages();
  const byId = Object.fromEntries(langs.map((l) => [l.id, l]));
  assert.equal(byId.javascript.available, true);
  assert.equal(byId.python.available, true);
  assert.equal(byId.cpp.available, true);
  assert.equal(byId.java.available, false);
  assert.match(byId.java.reason, /javac/i);
});

test("Coding sandbox executes JavaScript deterministically and enforces timeouts", async () => {
  const pass = await executeCodeInSandbox({
    language: "javascript",
    code: `const fs = require("fs"); const [a,b] = fs.readFileSync(0,"utf8").trim().split(/\\s+/).map(Number); console.log(a + b);`,
    testCases: [
      { input: "2 3\n", expectedOutput: "5" },
      { input: "10 20\n", expectedOutput: "30" },
    ],
  });
  assert.equal(pass.status, "ACCEPTED");
  assert.equal(pass.passedCount, 2);

  const wrong = await executeCodeInSandbox({
    language: "javascript",
    code: `console.log(999);`,
    testCases: [{ input: "2 3\n", expectedOutput: "5" }],
  });
  assert.equal(wrong.status, "WRONG_ANSWER");
  assert.equal(wrong.passedCount, 0);

  const tle = await executeCodeInSandbox({
    language: "javascript",
    code: `while (true) {}`,
    testCases: [{ input: "", expectedOutput: "" }],
  });
  assert.equal(tle.status, "TIME_LIMIT_EXCEEDED");
});

test("Coding sandbox executes Python in isolated mode", async () => {
  const res = await executeCodeInSandbox({
    language: "python",
    code: `import sys\na, b = map(int, sys.stdin.read().split())\nprint(a * b)`,
    testCases: [
      { input: "4 5\n", expectedOutput: "20" },
      { input: "7 8\n", expectedOutput: "56" },
    ],
  });
  assert.equal(res.status, "ACCEPTED");
  assert.equal(res.passedCount, 2);
});

test("Coding sandbox compiles and executes C++ and reports compile errors", async () => {
  const ok = await executeCodeInSandbox({
    language: "cpp",
    code: `#include <iostream>\nusing namespace std;\nint main(){ long long a,b; if(cin>>a>>b) cout<<(a+b); return 0; }`,
    testCases: [{ input: "15 27\n", expectedOutput: "42" }],
  });
  assert.equal(ok.status, "ACCEPTED");
  assert.equal(ok.passedCount, 1);

  const bad = await executeCodeInSandbox({
    language: "cpp",
    code: `int main() { syntax_error_here }`,
    testCases: [{ input: "", expectedOutput: "" }],
  });
  assert.equal(bad.status, "COMPILE_ERROR");
});

