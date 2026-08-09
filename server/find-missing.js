import fs from 'fs';
import path from 'path';

function findFiles(dir, filter, list) {
    if (!fs.existsSync(dir)) return;
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
            findFiles(fullPath, filter, list);
        } else if (filter(fullPath)) {
            list.push(fullPath);
        }
    }
}

const controllers = [];
findFiles('c:/Users/ashis/Desktop/FriendlyTool/server/src', (f) => f.includes('controller.ts') && !f.includes('.spec.'), controllers);

const missingTests = [];
for (const controller of controllers) {
    const testFile = controller.replace('.controller.ts', '.controller.spec.ts');
    if (!fs.existsSync(testFile)) {
        missingTests.push(controller);
    }
}

console.log('--- MISSING TESTS ---');
console.log(missingTests.join('\n'));
