// Fails fast with a readable message instead of a cryptic Tailwind/Prisma
// "require() of ES Module" crash on Node versions without require(esm).
const [major, minor] = process.versions.node.split(".").map(Number);
const ok = major > 22 || (major === 22 && minor >= 12) || (major === 20 && minor >= 19);

if (!ok) {
  console.error(
    `\n✖ Node ${process.versions.node} is too old for this project (needs >= 22.12, recommended 24).\n` +
      `  You're running: ${process.execPath}\n` +
      `  Fix: put a newer Node first on PATH (export PATH="/opt/homebrew/bin:$PATH") or run \`nvm use\`.\n`,
  );
  process.exit(1);
}
