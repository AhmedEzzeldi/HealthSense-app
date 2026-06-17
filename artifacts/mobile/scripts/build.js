const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const projectRoot = path.resolve(__dirname, "..");
const distDir = path.join(projectRoot, "dist");

function main() {
  console.log("Exporting static Expo web build...");

  if (fs.existsSync(distDir)) {
    fs.rmSync(distDir, { recursive: true, force: true });
  }

  const result = spawnSync(
    "pnpm",
    ["exec", "expo", "export", "--platform", "web", "--output-dir", "dist"],
    {
      cwd: projectRoot,
      stdio: "inherit",
      env: { ...process.env, NODE_ENV: "production" },
    },
  );

  if (result.status !== 0) {
    console.error("Expo web export failed");
    process.exit(result.status || 1);
  }

  const indexPath = path.join(distDir, "index.html");
  if (!fs.existsSync(indexPath)) {
    console.error("Build did not produce dist/index.html");
    process.exit(1);
  }

  console.log("Web build complete:", distDir);
}

main();
