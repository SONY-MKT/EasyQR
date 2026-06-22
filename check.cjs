const fs = require('fs');
const content = fs.readFileSync('src/components/Generator.tsx', 'utf8');
const lines = content.split('\n');
let depth = 0;
let out = '';
for (let i = 0; i < lines.length; i++) {
  let line = lines[i];
  if(line.includes('{/*')) continue;
  
  const opens = (line.match(/<div\b/g) || []).length;
  const closes = (line.match(/<\/div>/g) || []).length;
  
  depth += opens;
  depth -= closes;
  out += `${i+1}: D=${depth} (+${opens} -${closes}) | ${line.trim().substring(0, 50)}\n`;
}
fs.writeFileSync('log.txt', out);
console.log('Final depth: ' + depth);
