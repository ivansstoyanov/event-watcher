import * as fs from 'fs';
import * as path from 'path';

// Create abis directory if it doesn't exist
const abisDir = path.join(__dirname, '../abis');
if (!fs.existsSync(abisDir)) {
  fs.mkdirSync(abisDir, { recursive: true });
}

// Read all JSON files from assets/abis directory
const assetsAbisDir = path.join(__dirname, '../assets/abis');

if (fs.existsSync(assetsAbisDir)) {
  const jsonFiles = fs.readdirSync(assetsAbisDir).filter(file => path.extname(file) === '.json');

  for (const file of jsonFiles) {
    const fileName = path.basename(file, '.json');
    const filePath = path.join(assetsAbisDir, file);

    // Convert file name to camelCase for export variable
    const exportName = fileName.replace(/(?:^\w|[A-Z]|\b\w)/g, (word, index) => {
      return index === 0 ? word.toLowerCase() : word.toUpperCase();
    }).replace(/\s+/g, '');

    // Read the JSON content
    const abiContentString = fs.readFileSync(filePath, 'utf8');

    // Validate it's valid JSON before parsing
    let abiContent;
    try {
      abiContent = JSON.parse(abiContentString);
    } catch (error) {
      console.error(`Error parsing JSON file ${file}:`, error);
      continue; // Skip this file and continue with others
    }

    // Generate TypeScript export
    const tsContent = `// Auto-generated ABI export from ${file}\nexport const ${exportName}ABI = ${JSON.stringify(abiContent, null, 2)};\n`;

    // Write the TypeScript file
    const tsFilePath = path.join(abisDir, `${fileName}.ts`);
    fs.writeFileSync(tsFilePath, tsContent);

    console.log(`Generated ${tsFilePath} from ${file}`);
  }

  // Generate the combined export file
  if (jsonFiles.length > 0) {
    let exportContent = '// Auto-generated ABI exports\n';
    for (const file of jsonFiles) {
      const fileName = path.basename(file, '.json');
      const exportName = fileName.replace(/(?:^\w|[A-Z]|\b\w)/g, (word, index) => {
        return index === 0 ? word.toLowerCase() : word.toUpperCase();
      }).replace(/\s+/g, '');
      exportContent += `export { ${exportName}ABI } from './${fileName}';\n`;
    }

    const exportFilePath = path.join(abisDir, 'abiExports.ts');
    fs.writeFileSync(exportFilePath, exportContent);
    console.log(`Generated ${exportFilePath} with all ABI exports`);
  }
} else {
  console.log('No assets/abis directory found, skipping ABI conversion.');
}