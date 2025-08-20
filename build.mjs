import ts from 'typescript';
import fs from 'fs';
import path from 'path';

function build() {
  const configFileName = ts.findConfigFile(
    './',
    ts.sys.fileExists,
    'tsconfig.json'
  );
  if (!configFileName) {
    throw new Error("Could not find a valid 'tsconfig.json'.");
  }

  const configFile = ts.readConfigFile(configFileName, ts.sys.readFile);
  const compilerOptions = ts.parseJsonConfigFileContent(
    configFile.config,
    ts.sys,
    path.dirname(configFileName)
  );

  const program = ts.createProgram(compilerOptions.fileNames, compilerOptions.options);
  const emitResult = program.emit();

  const allDiagnostics = ts
    .getPreEmitDiagnostics(program)
    .concat(emitResult.diagnostics);

  let hasErrors = false;
  allDiagnostics.forEach(diagnostic => {
    if (diagnostic.category === ts.DiagnosticCategory.Error) {
        hasErrors = true;
    }
    if (diagnostic.file && diagnostic.start) {
      const { line, character } = ts.getLineAndCharacterOfPosition(diagnostic.file, diagnostic.start);
      const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n');
      console.log(`${diagnostic.file.fileName} (${line + 1},${character + 1}): ${message}`);
    } else {
      console.log(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
    }
  });

  if (!hasErrors && !emitResult.emitSkipped) {
    console.log('Build successful!');
    return 0;
  } else {
    console.log(`Build failed.`);
    return 1;
  }
}

try {
    build();
} catch (e) {
    console.error(e.message);
}
