const http = require('http');
const { isCodeEmptyOrUnedited, executeStudentCode, compareOutputs } = require('./services/codeExecutionEngine');

// Directly test backend functions and API simulation
async function runAllTests() {
  console.log('==================================================');
  console.log('STARTING MANDATORY PRACTICE LAB CODE EVALUATION TESTS');
  console.log('==================================================\n');

  let passedAll = true;

  // TEST 1: EMPTY CODE
  console.log('--- TEST 1: EMPTY CODE ---');
  const emptyCheck1 = isCodeEmptyOrUnedited('');
  const emptyCheck2 = isCodeEmptyOrUnedited('   \n  \t  ');
  const emptyCheck3 = isCodeEmptyOrUnedited('// Write your solution here\n/* TODO */');
  const emptyCheck4 = isCodeEmptyOrUnedited('function solve() {\n  // Write solution here\n  pass\n}', 'function solve() {\n  // Write solution here\n  pass\n}');
  
  if (emptyCheck1 && emptyCheck2 && emptyCheck3 && emptyCheck4) {
    console.log('PASSED: Empty/comments/unedited starter code correctly detected as NOT EVALUATED.');
  } else {
    console.error('FAILED: Empty code check failed!');
    passedAll = false;
  }

  // TEST 2: VALID CORRECT CODE
  console.log('\n--- TEST 2: VALID CORRECT CODE ---');
  const correctCode = 'console.log("Hello Pathfinder");';
  const correctRes = await executeStudentCode(correctCode, 'JavaScript');
  const isMatch2 = compareOutputs(correctRes.stdout, 'Hello Pathfinder');
  if (correctRes.status === 'success' && isMatch2) {
    console.log('PASSED: Valid correct code produced expected output and evaluated as CORRECT.');
  } else {
    console.error('FAILED: Correct code evaluation failed:', correctRes);
    passedAll = false;
  }

  // TEST 3: VALID BUT WRONG CODE
  console.log('\n--- TEST 3: VALID BUT WRONG CODE ---');
  const wrongCode = 'console.log("Wrong Output");';
  const wrongRes = await executeStudentCode(wrongCode, 'JavaScript');
  const isMatch3 = compareOutputs(wrongRes.stdout, 'Hello Pathfinder');
  if (wrongRes.status === 'success' && !isMatch3) {
    console.log('PASSED: Wrong code correctly detected as WRONG ANSWER (Expected: "Hello Pathfinder", Received: "Wrong Output").');
  } else {
    console.error('FAILED: Wrong code test failed:', wrongRes);
    passedAll = false;
  }

  // TEST 4: SYNTAX ERROR / COMPILE ERROR
  console.log('\n--- TEST 4: SYNTAX ERROR / COMPILE ERROR ---');
  const syntaxErrCode = 'console.log("Unclosed string';
  const compileRes = await executeStudentCode(syntaxErrCode, 'JavaScript');
  if (compileRes.status === 'compile_error' && compileRes.error.includes('SyntaxError')) {
    console.log('PASSED: Syntax error correctly identified as COMPILE ERROR with line diagnostics.');
  } else {
    console.error('FAILED: Compile error test failed:', compileRes);
    passedAll = false;
  }

  // TEST 5: RUNTIME ERROR
  console.log('\n--- TEST 5: RUNTIME ERROR ---');
  const runtimeErrCode = 'const obj = null; console.log(obj.nonExistentProperty);';
  const runtimeRes = await executeStudentCode(runtimeErrCode, 'JavaScript');
  if (runtimeRes.status === 'runtime_error' && (runtimeRes.error.includes('TypeError') || runtimeRes.error.includes('null'))) {
    console.log('PASSED: Runtime crash correctly identified as RUNTIME ERROR with stack trace.');
  } else {
    console.error('FAILED: Runtime error test failed:', runtimeRes);
    passedAll = false;
  }

  // TEST 6: MODIFY CORRECT CODE TO WRONG CODE
  console.log('\n--- TEST 6: MODIFY CORRECT CODE TO WRONG CODE ---');
  let currentEditorCode = 'console.log("Result: 42");';
  let res6_1 = await executeStudentCode(currentEditorCode, 'JavaScript');
  let match6_1 = compareOutputs(res6_1.stdout, 'Result: 42');
  console.log('Step 1 (Correct):', match6_1 ? 'CORRECT' : 'FAILED');

  // Modify code
  currentEditorCode = 'console.log("Result: 99");';
  let res6_2 = await executeStudentCode(currentEditorCode, 'JavaScript');
  let match6_2 = compareOutputs(res6_2.stdout, 'Result: 42');
  console.log('Step 2 (Modified to Wrong):', !match6_2 ? 'WRONG ANSWER' : 'FAILED');
  if (match6_1 && !match6_2) {
    console.log('PASSED: Modified code produced WRONG ANSWER, old result was not reused.');
  } else {
    console.error('FAILED: Stale result prevention test failed.');
    passedAll = false;
  }

  // TEST 7: MODIFY CORRECT CODE TO EMPTY
  console.log('\n--- TEST 7: MODIFY CORRECT CODE TO EMPTY ---');
  currentEditorCode = '';
  const emptyCheck7 = isCodeEmptyOrUnedited(currentEditorCode);
  if (emptyCheck7) {
    console.log('PASSED: Modifying code to empty immediately returns NOT EVALUATED and never CORRECT.');
  } else {
    console.error('FAILED: Empty modification test failed.');
    passedAll = false;
  }

  console.log('\n==================================================');
  if (passedAll) {
    console.log('ALL 7 MANDATORY TEST CASES PASSED SUCCESSFULLY!');
  } else {
    console.error('SOME TEST CASES FAILED. PLEASE REVIEW LOGS.');
  }
  console.log('==================================================');
}

runAllTests().catch(console.error);
