const fs = require('fs');
const path = require('path');

const srcDir = path.resolve(__dirname, 'src');
const modulesDir = path.resolve(srcDir, 'modules');

console.log('srcDir:', srcDir);
console.log('modulesDir:', modulesDir);

// 1. Collect all files under src
function getAllFiles(dir, fileList = []) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    if (fs.statSync(filePath).isDirectory()) {
      getAllFiles(filePath, fileList);
    } else {
      fileList.push(filePath);
    }
  }
  return fileList;
}

const allSrcFiles = getAllFiles(srcDir);
console.log(`Total files under src: ${allSrcFiles.length}`);

// Helper to check if a relative target exists
function resolveTargetFile(sourceFileDir, importPath) {
  // e.g. importPath = '../../../../file/utils/multer.util.js'
  // Try direct path:
  const absPathNoExt = path.resolve(sourceFileDir, importPath);
  
  // Possible actual file extensions in TS/JS project
  const extensionsToTry = [
    '',
    '.ts',
    '.tsx',
    '.js',
    '.jsx',
    '.d.ts',
    '/index.ts',
    '/index.tsx',
    '/index.js',
  ];

  // If importPath ends with .js, strip .js to check for .ts/.tsx equivalent
  let baseAbs = absPathNoExt;
  if (importPath.endsWith('.js')) {
    baseAbs = absPathNoExt.slice(0, -3);
  } else if (importPath.endsWith('.jsx')) {
    baseAbs = absPathNoExt.slice(0, -4);
  }

  // 1. Direct check with .js as is
  if (fs.existsSync(absPathNoExt) && fs.statSync(absPathNoExt).isFile()) {
    return true;
  }

  // 2. Check baseAbs + .ts / .tsx / /index.ts etc.
  for (const ext of extensionsToTry) {
    const candidate = baseAbs + ext;
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return true;
    }
  }

  return false;
}

// Helper to find the actual target file in src/
function findCorrectTargetFile(importPath) {
  // Normalize importPath to remove leading dots
  // e.g. '../../../../file/utils/multer.util.js' -> 'file/utils/multer.util.js'
  let cleanImportPath = importPath.replace(/^(\.\.[\/\\])+/, '').replace(/^(\.[\/\\])+/, '');
  cleanImportPath = cleanImportPath.replace(/\\/g, '/');

  // Strip .js / .jsx / .ts extension
  let searchStem = cleanImportPath;
  if (searchStem.endsWith('.js')) searchStem = searchStem.slice(0, -3);
  else if (searchStem.endsWith('.jsx')) searchStem = searchStem.slice(0, -4);
  else if (searchStem.endsWith('.ts')) searchStem = searchStem.slice(0, -3);

  // Search allSrcFiles for a file whose relative path to srcDir ends with searchStem + (.ts|.tsx|.js|.jsx)
  // or searchStem/index.ts
  const matches = [];

  for (const file of allSrcFiles) {
    const relToSrc = path.relative(srcDir, file).replace(/\\/g, '/');
    const relNoExt = relToSrc.replace(/\.(ts|tsx|js|jsx|d\.ts)$/, '').replace(/\/index$/, '');

    if (relNoExt.endsWith(searchStem) || relToSrc.endsWith(searchStem)) {
      matches.push(file);
    }
  }

  if (matches.length === 1) {
    return matches[0];
  } else if (matches.length > 1) {
    // Pick match with highest path similarity / longest matching suffix
    matches.sort((a, b) => {
      const relA = path.relative(srcDir, a).replace(/\\/g, '/');
      const relB = path.relative(srcDir, b).replace(/\\/g, '/');
      // prefer match in modules/ if cleanImportPath matched
      if (relA.includes(cleanImportPath) && !relB.includes(cleanImportPath)) return -1;
      if (relB.includes(cleanImportPath) && !relA.includes(cleanImportPath)) return 1;
      return relB.length - relA.length;
    });
    return matches[0];
  }

  // Fallback: search by basename only (e.g. multer.util)
  const basename = path.basename(searchStem);
  const baseMatches = allSrcFiles.filter(file => {
    const fileBase = path.basename(file).replace(/\.(ts|tsx|js|jsx|d\.ts)$/, '');
    return fileBase === basename;
  });

  if (baseMatches.length >= 1) {
    return baseMatches[0];
  }

  return null;
}

// Regex to capture relative imports/exports
// matches: import ... from './...' or '../...' or export ... from './...' or '../...'
const importExportRegex = /(from\s+['"])(\.\.?[^'"]+)(['"])/g;
const dynamicImportRegex = /(import\(\s*['"])(\.\.?[^'"]+)(['"]\s*\))/g;
const requireRegex = /(require\(\s*['"])(\.\.?[^'"]+)(['"]\s*\))/g;

const moduleFiles = getAllFiles(modulesDir).filter(f => f.endsWith('.ts') || f.endsWith('.tsx') || f.endsWith('.js'));

console.log(`Found ${moduleFiles.length} TS/JS files in modulesDir`);

let totalBrokenCount = 0;
let modifiedFilesSet = new Set();
let fixedImportCount = 0;

for (const filePath of moduleFiles) {
  const fileDir = path.dirname(filePath);
  let content = fs.readFileSync(filePath, 'utf8');
  let fileModified = false;

  function replaceFn(match, prefix, importPath, suffix) {
    // Only check relative imports
    if (!importPath.startsWith('.')) return match;

    const exists = resolveTargetFile(fileDir, importPath);
    if (exists) {
      return match;
    }

    totalBrokenCount++;

    // Target does not exist, try to find the correct file
    const targetFile = findCorrectTargetFile(importPath);
    if (!targetFile) {
      console.warn(`[WARNING] Could not find target file for import "${importPath}" in ${filePath}`);
      return match;
    }

    // Calculate correct relative path from fileDir to targetFile
    let newRelPath = path.relative(fileDir, targetFile).replace(/\\/g, '/');
    if (!newRelPath.startsWith('.')) {
      newRelPath = './' + newRelPath;
    }

    // Replace extension of targetFile with .js (or preserve what was in importPath)
    // Prompt says: "Preserve the filename. Preserve the .js extension."
    let finalImportPath = newRelPath;
    if (importPath.endsWith('.js')) {
      finalImportPath = newRelPath.replace(/\.(ts|tsx|js|jsx|d\.ts)$/, '.js');
      // If target was index.ts, path.relative might give .../index.ts or .../index
      if (!finalImportPath.endsWith('.js')) {
        finalImportPath += '.js';
      }
    } else if (importPath.endsWith('.jsx')) {
      finalImportPath = newRelPath.replace(/\.(ts|tsx|js|jsx|d\.ts)$/, '.jsx');
    }

    if (finalImportPath !== importPath) {
      console.log(`Fixing in ${path.relative(srcDir, filePath)}:`);
      console.log(`  Old: ${importPath}`);
      console.log(`  New: ${finalImportPath}`);
      fixedImportCount++;
      fileModified = true;
      return `${prefix}${finalImportPath}${suffix}`;
    }

    return match;
  }

  let newContent = content.replace(importExportRegex, replaceFn);
  newContent = newContent.replace(dynamicImportRegex, replaceFn);
  newContent = newContent.replace(requireRegex, replaceFn);

  if (fileModified) {
    fs.writeFileSync(filePath, newContent, 'utf8');
    modifiedFilesSet.add(filePath);
  }
}

console.log('\n--- SCAN & FIX SUMMARY ---');
console.log(`Total broken imports detected/attempted: ${totalBrokenCount}`);
console.log(`Files modified: ${modifiedFilesSet.size}`);
console.log(`Fixed imports count: ${fixedImportCount}`);
