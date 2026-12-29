#!/usr/bin/env node
/**
 * Verifikasi identitas commit sesuai aturan CI.
 *
 * Setiap commit yang diperiksa WAJIB memiliki:
 *   - Author name     : Delta-Polder-Indonesia
 *   - Author email    : Anakkostbgusop2@gmail.com
 *   - Committer name  : Delta-Polder-Indonesia
 *   - Committer email : Anakkostbgusop2@gmail.com
 *
 * Pengecualian committer (sempit): author tetap wajib persis tanpa
 * pengecualian. Committer boleh berupa identitas noreply GitHub
 * (`noreply@github.com` / `*@users.noreply.github.com`) karena GitHub
 * yang menetapkannya otomatis saat PR di-merge (rebase/squash/merge) —
 * committer seperti itu di luar kendali author commit. Committer manusia
 * lain (email biasa milik orang lain) tetap GAGAL.
 *
 * Dilarang mencantumkan nama/email AI, bot, Arena, dsb. serta trailer
 * `Co-authored-by:` apa pun pada pesan commit.
 *
 * Cara pakai:
 *   node scripts/verify-git-identity.mjs                    # commit baru sejak origin/main (fallback: HEAD)
 *   node scripts/verify-git-identity.mjs origin/main..HEAD  # rentang eksplisit
 *   node scripts/verify-git-identity.mjs <sha-commit>       # satu commit saja
 *   VERIFY_BASE_SHA=<sha> node scripts/verify-git-identity.mjs
 *
 * Exit code 0 bila semua commit yang diperiksa cocok, 1 bila ada yang tidak.
 */
import { execFileSync } from "node:child_process";

// Identitas pemilik repository — JANGAN dilonggarkan (sesuai aturan CI).
const EXPECTED_NAME = "Delta-Polder-Indonesia";
const EXPECTED_EMAIL = "Anakkostbgusop2@gmail.com";

// Pola yang dilarang pada baris trailer pesan commit (mis. Signed-off-by bot).
const FORBIDDEN_TRAILER_PATTERN =
  /^(?:Co-authored-by|Signed-off-by|Generated-by|Authored-by):.*\b(bot|arena|chatgpt|openai|claude|copilot|github-actions|dependabot|ai-generated)\b/im;

function git(args, options = {}) {
  return execFileSync("git", args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    ...options,
  }).trim();
}

function revList(spec) {
  const out = git(["rev-list", spec]);
  return out ? out.split("\n").filter(Boolean) : [];
}

function revListSingleCommit(sha) {
  try {
    return revList(`${sha}^..${sha}`);
  } catch {
    // Commit root tidak punya parent — verifikasi commit itu sendiri.
    return [git(["rev-parse", sha])];
  }
}

function resolveCommits() {
  const args = process.argv.slice(2).filter((a) => !a.startsWith("-"));

  if (args.length > 0) {
    const commits = [];
    for (const arg of args) {
      commits.push(...(arg.includes("..") ? revList(arg) : revListSingleCommit(arg)));
    }
    return { commits, label: args.join(", ") };
  }

  const baseSha = process.env.VERIFY_BASE_SHA;
  if (baseSha) {
    return { commits: revList(`${baseSha}..HEAD`), label: `${baseSha}..HEAD` };
  }

  // Tanpa argumen: periksa commit-commit baru pada branch ini terhadap main.
  for (const base of ["origin/main", "main"]) {
    try {
      git(["rev-parse", "--verify", "-q", base]);
      const commits = revList(`${base}..HEAD`);
      if (commits.length > 0) {
        return { commits, label: `${base}..HEAD` };
      }
    } catch {
      // Ref tidak ada — lanjut ke kandidat berikutnya.
    }
  }

  // Tidak ada rentang branch (mis. di tip main) — periksa HEAD saja.
  return { commits: revListSingleCommit("HEAD"), label: "HEAD" };
}

function readCommit(sha) {
  const raw = execFileSync(
    "git",
    ["show", "-s", "--format=%an%x00%ae%x00%cn%x00%ce%x00%B", sha],
    { encoding: "utf8" },
  );
  const parts = raw.split("\0");
  return {
    sha,
    authorName: parts[0],
    authorEmail: parts[1],
    committerName: parts[2],
    committerEmail: parts[3],
    message: parts.slice(4).join("\0"),
  };
}

// Committer yang ditetapkan GitHub secara otomatis saat PR di-merge
// (web-flow / akun merger) selalu berupa alamat noreply GitHub.
function isGitHubMergeCommitter(email) {
  const normalized = email.trim().toLowerCase();
  return (
    normalized === "noreply@github.com" ||
    normalized.endsWith("@users.noreply.github.com")
  );
}

function verifyCommit(commit) {
  const errors = [];
  const warnings = [];
  const check = (field, actual, expected) => {
    if (actual !== expected) {
      errors.push(
        `  - ${field}: "${actual}" (wajib persis: "${expected}")`,
      );
    }
  };

  // Author wajib persis identitas pemilik — tanpa pengecualian.
  check("author name", commit.authorName, EXPECTED_NAME);
  check("author email", commit.authorEmail, EXPECTED_EMAIL);

  // Committer wajib persis identitas pemilik, kecuali identitas noreply
  // GitHub yang ditetapkan otomatis saat PR di-merge (lihat header file).
  if (
    commit.committerName === EXPECTED_NAME &&
    commit.committerEmail === EXPECTED_EMAIL
  ) {
    // Committer persis pemilik — tidak ada catatan.
  } else if (isGitHubMergeCommitter(commit.committerEmail)) {
    warnings.push(
      `  ⚠ committer "${commit.committerName} <${commit.committerEmail}>" adalah identitas noreply GitHub hasil merge PR (author tetap wajib pemilik)`,
    );
  } else {
    check("committer name", commit.committerName, EXPECTED_NAME);
    check("committer email", commit.committerEmail, EXPECTED_EMAIL);
  }

  if (/^Co-authored-by\s*:/im.test(commit.message)) {
    errors.push(
      "  - pesan commit mengandung trailer `Co-authored-by:` (dilarang)",
    );
  }
  if (FORBIDDEN_TRAILER_PATTERN.test(commit.message)) {
    errors.push(
      "  - pesan commit mengandung trailer pihak AI/bot (dilarang)",
    );
  }

  return { errors, warnings };
}

function main() {
  let resolved;
  try {
    resolved = resolveCommits();
  } catch (err) {
    console.error(
      `Gagal membaca commit dari git: ${err.stderr?.toString() ?? err.message}`,
    );
    process.exit(1);
  }

  const { commits, label } = resolved;

  if (commits.length === 0) {
    console.error(`Tidak ada commit untuk diverifikasi pada: ${label}`);
    process.exit(1);
  }

  console.log(`Memverifikasi ${commits.length} commit (${label})...`);
  console.log(
    `Identitas wajib: ${EXPECTED_NAME} <${EXPECTED_EMAIL}> (author & committer)`,
  );

  let failures = 0;
  for (const sha of commits) {
    const commit = readCommit(sha);
    const { errors, warnings } = verifyCommit(commit);
    if (errors.length > 0) {
      failures++;
      console.error(`\n✗ ${sha.slice(0, 12)} TIDAK cocok:`);
      for (const line of errors) console.error(line);
      for (const line of warnings) console.error(line);
    } else {
      console.log(
        `✓ ${sha.slice(0, 12)}  ${commit.authorName} <${commit.authorEmail}>`,
      );
      for (const line of warnings) console.log(line);
    }
  }

  if (failures > 0) {
    console.error(
      `\nVerifikasi identitas GAGAL: ${failures} dari ${commits.length} commit tidak cocok.`,
    );
    console.error(
      "Hentikan proses: jangan commit/push. Samakan author & committer dengan identitas pemilik repository.",
    );
    process.exit(1);
  }

  console.log(
    `\nVerifikasi identitas berhasil: semua ${commits.length} commit cocok.`,
  );
}

main();
