const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const pairs = [
  ['server/src/db/schema.sql', 'server/dist/db/schema.sql'],
  ['server/src/db/default-data.json', 'server/dist/db/default-data.json'],
  ['server/src/db/public-library.json', 'server/dist/db/public-library.json'],
];

for (const [source, destination] of pairs) {
  const sourcePath = path.join(root, source);
  const destinationPath = path.join(root, destination);
  fs.mkdirSync(path.dirname(destinationPath), { recursive: true });
  fs.copyFileSync(sourcePath, destinationPath);
}
