const { isCodeEmptyOrUnedited, executeStudentCode, compareOutputs } = require('./services/codeExecutionEngine');

async function testEngine() {
  console.log('--- TEST 1: Empty Code Check ---');
  console.log('Empty string:', isCodeEmptyOrUnedited('')); // true
  console.log('Whitespace:', isCodeEmptyOrUnedited('   \n  \t  ')); // true
  console.log('Comments only:', isCodeEmptyOrUnedited('// Write your solution here\n/* TODO */')); // true
  console.log('Unedited starter:', isCodeEmptyOrUnedited('function solve(a, b) {\n  // TODO\n  return;\n}', 'function solve(a, b) {\n  // TODO\n  return;\n}')); // true
  console.log('Actual JS Code:', isCodeEmptyOrUnedited('console.log("Hello");')); // false

  console.log('\n--- TEST 2: JavaScript Execution ---');
  const jsRes = await executeStudentCode('console.log("Hello Pathfinder");', 'JavaScript');
  console.log('JS Result:', jsRes);

  console.log('\n--- TEST 3: JS Compile/Syntax Error ---');
  const jsErr = await executeStudentCode('console.log("Hello', 'JavaScript');
  console.log('JS Syntax Error Result:', jsErr);

  console.log('\n--- TEST 4: JS Runtime Error ---');
  const jsRunErr = await executeStudentCode('const x = null; x.foo();', 'JavaScript');
  console.log('JS Runtime Error Result:', jsRunErr);

  console.log('\n--- TEST 5: Python Execution ---');
  const pyRes = await executeStudentCode('print("Hello Python")', 'Python');
  console.log('Python Result:', pyRes);

  console.log('\n--- TEST 6: Compare Outputs ---');
  console.log('Match exact:', compareOutputs('Hello\n', 'Hello'));
  console.log('Mismatch:', compareOutputs('Wrong', 'Hello'));

  console.log('\n--- ALL ENGINE BASIC TESTS COMPLETE ---');
}

testEngine().catch(console.error);
