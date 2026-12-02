// Shared helpers for the scripts in this folder. Plain Node, no extra packages.
import fs from "node:fs";

/** Reads --env <file> (default .env.local) into an object. Never prints values. */
export function loadEnv(argv) {
  const i = argv.indexOf("--env");
  const file = i >= 0 ? argv[i + 1] : ".env.local";
  if (!file || !fs.existsSync(file)) {
    console.error(`Env file not found: ${file}\nUse --env <file>, for example --env .env.production.local`);
    process.exit(1);
  }
  const env = {};
  for (const raw of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!m) continue;
    let v = m[2].trim();
    if (/^(["']).*\1$/.test(v)) v = v.slice(1, -1);
    env[m[1]] = v;
  }
  return { env, file };
}

/** "https://abcd1234.supabase.co" -> "abcd1234" */
export function projectRef(url) {
  try {
    return new URL(url).hostname.split(".")[0];
  } catch {
    return "(unreadable url)";
  }
}

/** Removes flags (and the value after --env) so what is left are the real arguments. */
export function positional(argv) {
  const out = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--env") i++;
    else if (!argv[i].startsWith("--")) out.push(argv[i]);
  }
  return out;
}

export function ask(question) {
  return new Promise((resolve) => {
    process.stdout.write(question);
    process.stdin.setEncoding("utf8");
    process.stdin.resume();
    process.stdin.once("data", (d) => {
      process.stdin.pause();
      resolve(String(d).trim());
    });
  });
}

/** Typed text is not shown. Falls back to the ADMIN_PASSWORD env var when there is no terminal. */
export function askHidden(question) {
  return new Promise((resolve, reject) => {
    const stdin = process.stdin;
    if (!stdin.isTTY) {
      if (process.env.ADMIN_PASSWORD) return resolve(process.env.ADMIN_PASSWORD);
      return reject(new Error("No terminal to type a password in. Set ADMIN_PASSWORD or use --generate."));
    }
    process.stdout.write(question);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    let buf = "";
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === "\r" || ch === "\n") {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off("data", onData);
          process.stdout.write("\n");
          return resolve(buf);
        }
        if (ch === "\u0003") process.exit(130); // Ctrl+C
        if (ch === "\u007f" || ch === "\b") buf = buf.slice(0, -1);
        else buf += ch;
      }
    };
    stdin.on("data", onData);
  });
}

/** Shows which project a script is about to touch and waits for a yes. Skipped with --yes. */
export async function confirmTarget(argv, url, what) {
  const ref = projectRef(url);
  console.log(`\nTarget project: ${ref}  (${url})`);
  if (argv.includes("--yes")) return;
  const a = await ask(`${what}? Type the project id (${ref}) to continue: `);
  if (a !== ref) {
    console.log("Cancelled.");
    process.exit(1);
  }
}
