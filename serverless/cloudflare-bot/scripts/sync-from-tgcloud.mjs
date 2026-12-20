import { readdir, copyFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const project = path.resolve(here, "..");
const sourceRoot = path.resolve(project, "..", "tgcloud");
const targets = [
  { source: path.join(sourceRoot, "handlers"), target: path.join(project, "src", "handlers") },
  { source: path.join(sourceRoot, "lib"), target: path.join(project, "src", "lib"), exclude: new Set(["d1_client.js"]) },
];

for (const item of targets) {
  await mkdir(item.target, { recursive: true });
  const entries = await readdir(item.source, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith(".js") || item.exclude?.has(entry.name)) continue;
    await copyFile(path.join(item.source, entry.name), path.join(item.target, entry.name));
  }
}

process.stdout.write("Synced Telegram Serverless handlers and libraries into the Cloudflare Worker project.\n");
