const { execFile, exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const TEMP_DIR = path.join(__dirname, '../temp_exec');

// Ensure temp directory exists
try {
  if (!fs.existsSync(TEMP_DIR)) {
    fs.mkdirSync(TEMP_DIR, { recursive: true });
  }
} catch (e) {
  console.error('[CodeExecutionEngine] Error creating temp dir:', e);
}

/**
 * Check whether the submitted code is empty, whitespace-only, or contains only comments/placeholder signatures without actual implementation.
 */
function isCodeEmptyOrUnedited(code, starterCode = '') {
  if (!code || typeof code !== 'string') return true;
  const trimmed = code.trim();
  if (trimmed === '') return true;

  // Strip single-line comments (// and #) and multi-line comments (/* */ and <!-- -->)
  const codeWithoutComments = trimmed
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*/g, '')
    .replace(/#.*/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .trim();

  if (codeWithoutComments === '') return true;

  // Remove common boilerplate returns & pass statements to check if actual logic exists
  const strippedLogic = codeWithoutComments
    .replace(/function\s+\w+\s*\([^)]*\)\s*\{[\s\S]*?\}/g, (m) => {
      const body = m.replace(/function\s+\w+\s*\([^)]*\)\s*\{/, '').replace(/\}$/, '').trim();
      return body.replace(/pass|return\s*(;\s*|null\s*;|0\s*;|\{\}\s*;|\[\]\s*;|""\s*;)?/gi, '').trim();
    })
    .replace(/public\s+class\s+\w+\s*\{[\s\S]*?\}/g, (m) => {
      const body = m.replace(/public\s+class\s+\w+\s*\{/, '').replace(/\}$/, '').trim();
      return body.replace(/public\s+static\s+void\s+main[\s\S]*?\}/gi, '').trim();
    })
    .replace(/def\s+\w+\s*\([^)]*\):/gi, '')
    .replace(/pass/gi, '')
    .replace(/return\s*;/gi, '')
    .trim();

  // If after stripping comments and empty template signatures nothing is left
  if (strippedLogic === '') return true;

  // If starterCode provided and code is literally identical to starterCode without any added code
  if (starterCode && typeof starterCode === 'string') {
    const starterClean = starterCode
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*/g, '')
      .replace(/#.*/g, '')
      .trim();
    if (codeWithoutComments === starterClean && strippedLogic.length < 5) {
      return true;
    }
  }

  return false;
}

/**
 * Clean up files/directories safely
 */
function cleanupPath(p) {
  try {
    if (fs.existsSync(p)) {
      const stat = fs.statSync(p);
      if (stat.isDirectory()) {
        fs.rmSync(p, { recursive: true, force: true });
      } else {
        fs.unlinkSync(p);
      }
    }
  } catch (e) {
    // ignore cleanup errors
  }
}

/**
 * Execute JavaScript Code via Node.js
 */
function runJavaScript(code, sampleInput = '') {
  return new Promise((resolve) => {
    const filename = `exec_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.js`;
    const filePath = path.join(TEMP_DIR, filename);

    // Build complete executable script
    let fullScript = code + '\n\n';

    // Auto-invoke solve/solution if defined and top-level output isn't explicitly logged
    if (!code.includes('console.log') && (code.includes('function solve') || code.includes('function solution') || code.includes('const solve') || code.includes('const solution'))) {
      fullScript += `
try {
  let fn = typeof solve === 'function' ? solve : (typeof solution === 'function' ? solution : null);
  if (fn) {
    let inp = ${JSON.stringify(sampleInput)};
    let res;
    try {
      let parsed = JSON.parse(inp);
      res = Array.isArray(parsed) ? fn(...parsed) : fn(parsed);
    } catch(e) {
      res = fn(inp);
    }
    if (res !== undefined) {
      console.log(typeof res === 'object' ? JSON.stringify(res) : res);
    }
  }
} catch(e) {
  console.error(e.message || String(e));
  process.exit(1);
}
`;
    }

    fs.writeFileSync(filePath, fullScript, 'utf8');

    execFile('node', [filePath], { timeout: 3000, maxBuffer: 1024 * 1024 }, (err, stdout, stderr) => {
      cleanupPath(filePath);

      if (err) {
        const errorText = stderr || err.message || '';
        if (err.killed || err.signal === 'SIGTERM') {
          return resolve({
            status: 'runtime_error',
            error: 'Time Limit Exceeded: Execution timed out after 3000ms.'
          });
        }
        if (errorText.includes('SyntaxError')) {
          return resolve({
            status: 'compile_error',
            error: errorText.trim()
          });
        }
        return resolve({
          status: 'runtime_error',
          error: errorText.trim() || 'Runtime Error during JavaScript execution.'
        });
      }

      if (stderr && stderr.trim() && !stdout.trim()) {
        if (stderr.includes('SyntaxError')) {
          return resolve({ status: 'compile_error', error: stderr.trim() });
        }
        return resolve({ status: 'runtime_error', error: stderr.trim() });
      }

      resolve({
        status: 'success',
        stdout: stdout.trim()
      });
    });
  });
}

/**
 * Execute Python Code via python CLI
 */
function runPython(code, sampleInput = '') {
  return new Promise((resolve) => {
    const filename = `exec_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.py`;
    const filePath = path.join(TEMP_DIR, filename);

    let fullScript = code + '\n\n';
    if (!code.includes('print(') && (code.includes('def solve') || code.includes('def solution'))) {
      fullScript += `
import json, sys
try:
    fn = solve if 'solve' in globals() else (solution if 'solution' in globals() else None)
    if fn:
        inp_str = ${JSON.stringify(sampleInput)}
        try:
            parsed = json.loads(inp_str)
            res = fn(*parsed) if isinstance(parsed, list) else fn(parsed)
        except Exception:
            res = fn(inp_str)
        if res is not None:
            print(json.dumps(res) if isinstance(res, (dict, list)) else res)
except Exception as e:
    sys.stderr.write(str(e) + "\\n")
    sys.exit(1)
`;
    }

    fs.writeFileSync(filePath, fullScript, 'utf8');

    execFile('python', [filePath], { timeout: 3000, maxBuffer: 1024 * 1024 }, (err, stdout, stderr) => {
      cleanupPath(filePath);

      if (err) {
        const errorText = stderr || err.message || '';
        if (err.killed || err.signal === 'SIGTERM') {
          return resolve({
            status: 'runtime_error',
            error: 'Time Limit Exceeded: Execution timed out after 3000ms.'
          });
        }
        if (errorText.includes('SyntaxError') || errorText.includes('IndentationError')) {
          return resolve({ status: 'compile_error', error: errorText.trim() });
        }
        return resolve({ status: 'runtime_error', error: errorText.trim() || 'Runtime Error during Python execution.' });
      }

      if (stderr && stderr.trim() && !stdout.trim()) {
        if (stderr.includes('SyntaxError') || stderr.includes('IndentationError')) {
          return resolve({ status: 'compile_error', error: stderr.trim() });
        }
        return resolve({ status: 'runtime_error', error: stderr.trim() });
      }

      resolve({
        status: 'success',
        stdout: stdout.trim()
      });
    });
  });
}

/**
 * Execute Java Code via javac & java CLI
 */
function runJava(code, sampleInput = '') {
  return new Promise((resolve) => {
    const subDir = path.join(TEMP_DIR, `java_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`);
    fs.mkdirSync(subDir, { recursive: true });

    // Determine Main class name if user wrote class Solution
    let className = 'Main';
    const matchClass = code.match(/public\s+class\s+(\w+)/);
    if (matchClass && matchClass[1]) {
      className = matchClass[1];
    } else if (!code.includes('class Main') && code.includes('class Solution')) {
      code = code.replace(/class\s+Solution/, 'public class Main');
      className = 'Main';
    } else if (!code.includes('public class')) {
      code = `public class Main {\n${code}\n}`;
      className = 'Main';
    }

    const filePath = path.join(subDir, `${className}.java`);
    fs.writeFileSync(filePath, code, 'utf8');

    // Step 1: Compile javac
    execFile('javac', [filePath], { cwd: subDir, timeout: 5000 }, (compileErr, cStdout, cStderr) => {
      if (compileErr) {
        cleanupPath(subDir);
        return resolve({
          status: 'compile_error',
          error: (cStderr || compileErr.message || 'Java compilation error').trim()
        });
      }

      // Step 2: Run java
      execFile('java', ['-cp', subDir, className], { cwd: subDir, timeout: 3000, maxBuffer: 1024 * 1024 }, (runErr, stdout, stderr) => {
        cleanupPath(subDir);

        if (runErr) {
          if (runErr.killed || runErr.signal === 'SIGTERM') {
            return resolve({
              status: 'runtime_error',
              error: 'Time Limit Exceeded: Java execution timed out after 3000ms.'
            });
          }
          return resolve({
            status: 'runtime_error',
            error: (stderr || runErr.message || 'Java Runtime Exception').trim()
          });
        }

        resolve({
          status: 'success',
          stdout: stdout.trim()
        });
      });
    });
  });
}

/**
 * Execute C Code via gcc CLI
 */
function runC(code, sampleInput = '') {
  return new Promise((resolve) => {
    const subDir = path.join(TEMP_DIR, `c_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`);
    fs.mkdirSync(subDir, { recursive: true });

    const srcPath = path.join(subDir, 'main.c');
    const exeName = process.platform === 'win32' ? 'main.exe' : 'main';
    const exePath = path.join(subDir, exeName);

    fs.writeFileSync(srcPath, code, 'utf8');

    execFile('gcc', [srcPath, '-o', exePath], { cwd: subDir, timeout: 5000 }, (compileErr, cStdout, cStderr) => {
      if (compileErr) {
        cleanupPath(subDir);
        return resolve({
          status: 'compile_error',
          error: (cStderr || compileErr.message || 'C compilation error').trim()
        });
      }

      execFile(exePath, [], { cwd: subDir, timeout: 3000, maxBuffer: 1024 * 1024 }, (runErr, stdout, stderr) => {
        cleanupPath(subDir);

        if (runErr) {
          if (runErr.killed || runErr.signal === 'SIGTERM') {
            return resolve({ status: 'runtime_error', error: 'Time Limit Exceeded: C execution timed out.' });
          }
          return resolve({ status: 'runtime_error', error: (stderr || 'C Process Runtime Error / Segmentation Fault').trim() });
        }

        resolve({
          status: 'success',
          stdout: stdout.trim()
        });
      });
    });
  });
}

/**
 * Execute C++ Code via g++ CLI
 */
function runCpp(code, sampleInput = '') {
  return new Promise((resolve) => {
    const subDir = path.join(TEMP_DIR, `cpp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`);
    fs.mkdirSync(subDir, { recursive: true });

    const srcPath = path.join(subDir, 'main.cpp');
    const exeName = process.platform === 'win32' ? 'main.exe' : 'main';
    const exePath = path.join(subDir, exeName);

    fs.writeFileSync(srcPath, code, 'utf8');

    execFile('g++', ['-std=c++17', srcPath, '-o', exePath], { cwd: subDir, timeout: 6000 }, (compileErr, cStdout, cStderr) => {
      if (compileErr) {
        cleanupPath(subDir);
        return resolve({
          status: 'compile_error',
          error: (cStderr || compileErr.message || 'C++ compilation error').trim()
        });
      }

      execFile(exePath, [], { cwd: subDir, timeout: 3000, maxBuffer: 1024 * 1024 }, (runErr, stdout, stderr) => {
        cleanupPath(subDir);

        if (runErr) {
          if (runErr.killed || runErr.signal === 'SIGTERM') {
            return resolve({ status: 'runtime_error', error: 'Time Limit Exceeded: C++ execution timed out.' });
          }
          return resolve({ status: 'runtime_error', error: (stderr || 'C++ Process Runtime Error').trim() });
        }

        resolve({
          status: 'success',
          stdout: stdout.trim()
        });
      });
    });
  });
}

/**
 * Master Execution Dispatcher
 */
async function executeStudentCode(code, language = 'JavaScript', sampleInput = '') {
  if (process.env.NODE_ENV === 'production' || process.env.ALLOW_UNSANDBOXED_CODE_EXECUTION !== 'true') {
    return {
      status: 'runtime_error',
      error: 'Code execution is disabled until an isolated execution sandbox is configured.'
    };
  }

  const langLower = (language || '').toLowerCase().trim();

  if (langLower.includes('python')) {
    return runPython(code, sampleInput);
  } else if (langLower.includes('java') && !langLower.includes('script')) {
    return runJava(code, sampleInput);
  } else if (langLower === 'c') {
    return runC(code, sampleInput);
  } else if (langLower.includes('c++') || langLower.includes('cpp')) {
    return runCpp(code, sampleInput);
  } else {
    // Default: JavaScript / TypeScript
    return runJavaScript(code, sampleInput);
  }
}

/**
 * Output Comparison
 */
function compareOutputs(actualOutput, expectedOutput) {
  if (typeof actualOutput !== 'string') actualOutput = String(actualOutput || '');
  if (typeof expectedOutput !== 'string') expectedOutput = String(expectedOutput || '');

  const normActual = actualOutput.replace(/\r\n/g, '\n').trim();
  const normExpected = expectedOutput.replace(/\r\n/g, '\n').trim();

  if (normActual === normExpected) return true;

  const linesActual = normActual.split('\n').map(l => l.trimEnd()).join('\n').trim();
  const linesExpected = normExpected.split('\n').map(l => l.trimEnd()).join('\n').trim();

  if (linesActual === linesExpected) return true;

  if (linesActual.toLowerCase() === linesExpected.toLowerCase()) {
    if (['true', 'false', 'none', 'null'].includes(linesExpected.toLowerCase())) {
      return true;
    }
  }

  // Check JSON equivalence if expected output is array/object
  try {
    const pA = JSON.parse(linesActual);
    const pE = JSON.parse(linesExpected);
    if (JSON.stringify(pA) === JSON.stringify(pE)) return true;
  } catch (e) {}

  return false;
}

module.exports = {
  isCodeEmptyOrUnedited,
  executeStudentCode,
  compareOutputs
};
