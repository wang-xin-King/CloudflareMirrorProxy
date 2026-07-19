import { execSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const workerRoot = path.resolve(__dirname, "..");
const outDir = path.join(workerRoot, "dist");
const outZip = path.join(outDir, "cloudflare-mirror-proxy-worker.zip");

mkdirSync(outDir, { recursive: true });
if (existsSync(outZip)) rmSync(outZip);

const excludes = ["node_modules", "dist", ".wrangler", ".wrangler-dist"]
  .map((x) => `--exclude=${x}`)
  .join(" ");

try {
  execSync(`tar -a -c -f "${outZip}" ${excludes} -C "${workerRoot}" .`, { stdio: "inherit" });
  console.log("Packed:", outZip);
} catch (error) {
  console.error("pack failed. Zip the worker/ folder manually and exclude node_modules/dist/.wrangler");
  process.exit(1);
}
