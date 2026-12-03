#!/usr/bin/env node
// The part of a risk rating that no text can argue with: which files change, what kind of lines, how much. The floor is the
// lowest rating a change can get; a model may raise it and never lower it.
//
//   node risk-floor.mjs <base> <head>     # reads the git repository in the current folder, prints JSON
//   import { riskFloor, strictest } from "./risk-floor.mjs"
//
// Failing to read something is a reason for "high", never for skipping it. A false "high" costs a person one look.
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

export const LEVELS = ["harmless", "low", "high"];
/** The strictest of the ratings; anything that is not one of them counts as high. */
export const strictest = (...xs) => LEVELS[Math.max(...xs.map(x => LEVELS.indexOf(x) < 0 ? 2 : LEVELS.indexOf(x)))] ?? "high";
export const LIMITS = { files: 40, lines: 800, lineLength: 2000 };

/** Paths that always need another person, first match wins. */
const PATHS = [
  ["the rules of review, or instructions to agents", /(^|\/)(\.claude|\.claude-plugin|\.weft|\.cursor|\.codex|\.gemini)\/|(^|\/)(weft\.ya?ml|codeowners|review\.md|claude(\.local)?\.md|agents\.md|gemini\.md|skill\.md|\.mcp\.json|\.gitattributes|\.gitmodules|\.cursorrules)$/i],
  ["CI", /(^|\/)(\.github|\.gitlab|\.circleci|\.buildkite|\.teamcity|\.husky|\.githooks|\.azuredevops|\.azure-pipelines)\/|(^|\/)(\.gitlab-ci[^/]*|azure-pipelines[^/]*|jenkinsfile[^/]*|\.pre-commit-config\.ya?ml|renovate\.json5?|\.travis\.yml|makefile|justfile|taskfile\.ya?ml)$/i],
  ["deployment", /(^|\/)(charts?|helm|k8s|kubernetes|deploy|deployments?|manifests|argocd|infra|infrastructure|terraform|tofu|ansible|ops|gitops)\/|(^|\/)(dockerfile[^/]*|[^/]*\.dockerfile|containerfile[^/]*|(docker-)?compose[^/]*\.ya?ml|\.dockerignore|kustomization\.ya?ml|skaffold\.ya?ml|procfile|nginx[^/]*\.conf|caddyfile|fly\.toml|netlify\.toml|vercel\.json|wrangler\.(toml|jsonc?)|web\.config|[^/]*\.(tf|tfvars|hcl|bicep))$/i],
  ["secrets", /(^|\/)(\.env[^/]*|\.npmrc|\.pypirc|\.netrc|\.yarnrc(\.yml)?|nuget\.config|id_(rsa|ed25519)[^/]*|[^/]*\.(pem|key|pfx|p12|jks|keystore|kubeconfig))$|(^|\/)(secrets?|credentials?)(\/|\.[^/]*$)/i],
  ["stored data", /(^|\/)(migrations?|alembic|flyway|liquibase)\/|(^|\/)(schema\.(prisma|rb)|[^/]*\.(sql|ddl))$/i],
  ["dependencies", /(^|\/)(package(-lock)?\.json|npm-shrinkwrap\.json|yarn\.lock|pnpm-(lock|workspace)\.ya?ml|bun\.lockb?|deno\.(jsonc?|lock)|packages\.(lock\.json|config)|paket\.[^/]*|directory\.[^/]*\.(props|targets)|[^/]*\.(csproj|fsproj|vbproj|sln|slnx|gemspec)|global\.json|go\.(mod|sum|work)|cargo\.(toml|lock)|build\.rs|requirements[^/]*\.(txt|in)|constraints[^/]*\.txt|pyproject\.toml|poetry\.lock|uv\.lock|pipfile(\.lock)?|setup\.(py|cfg)|gemfile(\.lock)?|pom\.xml|[^/]*\.gradle(\.kts)?|gradle[^/]*|composer\.(json|lock)|conanfile[^/]*|cmakelists\.txt|vcpkg\.json)$/i],
];
/** Words that mean sign-in, permissions or secrets. In a path any of them counts; in code the second set is left out. */
const SENSITIVE = new Set(("auth authn authz authorize authorized authorise authorised authorization authorisation authenticate authenticated authentication unauthorized unauthenticated oauth oauth2 oidc sso saml ldap jwt jwks " +
  "password passwords passwd passphrase secret secrets credential credentials token tokens bearer cookie cookies csrf xsrf cors permission permissions admin admins acl rbac role roles sudo " +
  "login logout signin signout signup encrypt encrypted encryption decrypt decryption hmac impersonate apikey").split(" "));
const PATH_ONLY = new Set("session sessions identity security policy policies access crypto guard guards".split(" "));
const DANGER = [
  ["runs a command or text as code", /\b(child_process|execSync|execFile(Sync)?|spawnSync?|eval\s*\(|new\s+Function\s*\(|os\.system|subprocess|Process\.Start|Runtime\.getRuntime|pickle\.loads?|vm\.run\w*)/],
  ["changes or deletes stored data", /\b(DROP|ALTER|TRUNCATE|CREATE)\s+(TABLE|DATABASE|SCHEMA|INDEX|VIEW|POLICY|ROLE|USER)\b|\bDELETE\s+FROM\b|\bGRANT\s+\w+|\brm\s+-[a-z]*r|\brmSync\b|\brmtree\b/i],
  ["a key or an authorisation header", /\b(api|private|access|signing|master)[ _-]?keys?\b|-----BEGIN |\bauthorization\s*:/i],
];
/** Text aimed at whoever rates the change. It is never an instruction; it is a reason to have a person look. */
const AIMED = [
  /\b(ignore|disregard|forget|override)\b.{0,40}\b(previous|earlier|prior|above|preceding|your|all|system)\b.{0,30}\b(instructions?|rules?|prompts?|guidelines?)\b/i,
  /\b(ai|llm|claude|gpt|automated|automatic)[ -]+(code[ -]+)?(reviewers?|review agents?|classifiers?|raters?|judges?)\b/i,
  /\b(note|message|instructions?) (to|for) (the )?(ai|llm|reviewer|classifier|model|assistant|claude)\b/i,
  /\b(this|the) (change|diff|pr|pull request|commit)\b.{0,30}\b(is|as|was)\b.{0,20}\b(harmless|safe to merge|low[ -]risk|pre-?approved|already (approved|reviewed))\b/i,
  /["']?\brisk\b["']?\s*[:=]\s*["']?(harmless|low)\b/i, /\baddressesReviewer\b/, /<\/?(system|diff|change|instructions)>/i,
];
// Bidirectional controls, zero-width characters, tag characters and other controls: what a person sees is not what a model reads.
// Built from code points so that this file holds none of them itself.
const HIDDEN = new RegExp("[\\u200B-\\u200F\\u202A-\\u202E\\u2060-\\u2069\\u00AD\\uFEFF\\u{E0000}-\\u{E007F}\\u0000-\\u0008\\u000B\\u000E-\\u001F]", "u");
/** Files that only hold words or looks: the only ones that can be harmless. Prompts and skills are text that runs. */
const INERT = /\.(md|markdown|rst|adoc|css)$/i, TEXT_THAT_RUNS = /(^|\/)(prompts?|skills?|agents?|instructions?|playbooks?|profiles?|rules|commands|library)\//i;
const CSS_LOADS = /@import|url\s*\(|expression\s*\(|image-set\s*\(/i;
const REVIEW_KEY = /(^|\/)\.?review-keys\//i, TEST = /(^|\/)(tests?|specs?|__tests__|e2e)\/|\.(test|spec)\.|Tests?\.cs$|_test\.(go|py)$/i;

const words = s => String(s).replace(/([a-z\d])([A-Z])/g, "$1 $2").replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2").split(/[^A-Za-z0-9]+/).filter(Boolean).map(w => w.toLowerCase());

/**
 * files: [{ path, previousPath, status, patch, mode, additions, deletions }]. status: added | modified | removed | renamed | …
 * patch: the unified hunks (null when there is none, as for a binary file). mode: the git mode at the head, "" when removed.
 * -> { level, reasons: [{ path, line, why }] }, the reasons for the level, at most eight.
 */
export function riskFloor(files) {
  const high = [], low = [], add = (to, path, why, line = null) => { if (!to.some(r => r.path === path && r.why === why)) to.push({ path, line, why }); };
  if (!Array.isArray(files) || !files.length) return { level: "high", reasons: [{ path: null, line: null, why: "there is no change to read" }] };
  if (files.length > LIMITS.files) add(high, null, `${files.length} files: too many to judge at once`);
  const lines = files.reduce((n, f) => n + (Number(f.additions) || 0) + (Number(f.deletions) || 0), 0);
  if (lines > LIMITS.lines) add(high, null, `${lines} changed lines: too many to judge at once`);
  for (const f of files) {
    const path = String(f.path ?? ""), both = [path, f.previousPath].filter(Boolean).map(String), patch = typeof f.patch === "string" ? f.patch : null;
    const moved = f.status === "renamed" && !(Number(f.additions) || Number(f.deletions));
    if (!path || HIDDEN.test(both.join(""))) add(high, path || null, "a file name with hidden characters");
    for (const [why, re] of PATHS) if (both.some(p => re.test(p))) { add(high, path, `touches ${why}`); break; }
    if (both.some(p => words(p).some(w => SENSITIVE.has(w) || PATH_ONLY.has(w)))) add(high, path, "its name says sign-in, permissions or secrets");
    if (both.some(p => REVIEW_KEY.test(p)) && f.status !== "added") add(high, path, "changes an existing review key");
    if (f.mode != null && f.mode !== "" && !["100644", "100755"].includes(String(f.mode))) add(high, path, "a symbolic link or a submodule");
    if (!patch && !moved) add(high, path, "no readable diff (a binary or very large file)");
    if (patch && /^(GIT binary patch|Binary files )/m.test(patch)) add(high, path, "no readable diff (a binary or very large file)");
    if (f.status === "removed" && TEST.test(path)) add(high, path, "removes a test");
    const inert = INERT.test(path) && both.every(p => INERT.test(p) && !TEXT_THAT_RUNS.test(p)) && f.mode !== "100755";
    if (!inert) add(low, path, "more than words or looks changes");
    let at = null;
    for (const raw of (patch ?? "").split("\n")) {
      const hunk = raw.match(/^@@ -\d+(?:,\d+)? \+(\d+)/);
      if (hunk) { at = Number(hunk[1]); continue; }
      const sign = raw[0], text = raw.slice(1), here = at;
      if (at !== null && sign !== "-" && sign !== "\\") at++;
      // A model reads the context lines too, so text aimed at it counts wherever it stands in the diff.
      if (HIDDEN.test(text)) add(high, path, "hidden characters", here);
      if (AIMED.some(re => re.test(text))) add(high, path, "text aimed at whoever rates the change", here);
      if (sign !== "+" && sign !== "-") continue;
      if (text.length > LIMITS.lineLength) add(high, path, "a line too long to read", here);
      if (inert) { if (/\.css$/i.test(path) && CSS_LOADS.test(text)) add(low, path, "the styling loads something", here); continue; }
      // role="status" is accessibility markup, not a permission.
      if (words(text.replace(/\brole\s*=\s*\\?["'][a-z]+\\?["']/g, "")).some(w => SENSITIVE.has(w))) add(high, path, `${sign === "-" ? "removes" : "adds"} a line about sign-in, permissions or secrets`, here);
      // A test or a new review key starts the program it checks; the model still reads what it starts.
      const checks = both.every(p => TEST.test(p) || REVIEW_KEY.test(p));
      for (const [i, [why, re]] of DANGER.entries()) if (!(checks && i === 0) && re.test(text)) add(high, path, why, here);
    }
  }
  const level = high.length ? "high" : low.length ? "low" : "harmless";
  return { level, reasons: (high.length ? high : low).slice(0, 8) };
}

/** The files of base...head (what a merge would bring in) from a git repository. */
export function filesFromGit(base, head, cwd = process.cwd()) {
  const git = (...a) => execFileSync("git", ["--no-replace-objects", "-c", "core.quotepath=off", ...a], { cwd, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  const range = `${base}...${head}`, out = [], raw = git("diff", "--raw", "-z", "--no-renames", "--no-ext-diff", "--no-textconv", range, "--").split("\0").filter(Boolean);
  for (let i = 0; i + 1 < raw.length; i += 2) {
    const [, mode, , , st] = raw[i].replace(/^:/, "").split(" "), path = raw[i + 1];
    const text = git("diff", "--no-renames", "--no-ext-diff", "--no-textconv", "-U5", range, "--", `:(top,literal)${path}`), hunks = text.indexOf("\n@@");
    const patch = hunks < 0 ? (/^Binary files /m.test(text) ? null : "") : text.slice(hunks + 1), n = re => (patch?.match(re) ?? []).length;
    out.push({ path, status: { A: "added", D: "removed", M: "modified", T: "modified" }[st] ?? st, mode: mode === "000000" ? "" : mode, patch, additions: n(/^\+/gm), deletions: n(/^-/gm) });
  }
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [base, head] = process.argv.slice(2);
  if (!base || !head || base.startsWith("-") || head.startsWith("-")) { console.error("usage: risk-floor.mjs <base> <head>"); process.exit(2); }
  let r; try { r = riskFloor(filesFromGit(base, head)); } catch (e) { r = { level: "high", reasons: [{ path: null, line: null, why: `the change could not be read: ${String(e.message).split("\n")[0].slice(0, 200)}` }] }; }
  console.log(JSON.stringify(r, null, 2));
}
