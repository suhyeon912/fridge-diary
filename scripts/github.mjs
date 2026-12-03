// GitHub 비공개 저장소 만들기 + 첫 커밋 + push 를 한 번에 해요.
// 사용법 (앱 폴더에서):  node scripts/github.mjs
// 필요: GitHub CLI (처음 한 번)  winget install GitHub.cli  →  gh auth login
import { execSync } from 'node:child_process';
import fs from 'node:fs';

const run = (cmd, opts = {}) => execSync(cmd, { stdio: 'inherit', ...opts });
const ok = (cmd) => {
  try {
    execSync(cmd, { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
};

const name = JSON.parse(fs.readFileSync('package.json', 'utf8')).name;
const desc = JSON.parse(fs.readFileSync('app.json', 'utf8')).expo.name;

if (!ok('gh --version')) {
  console.log('\nGitHub CLI 가 없어요. 처음 한 번만:\n  winget install GitHub.cli\n  (터미널 다시 열고)  gh auth login\n');
  process.exit(1);
}
if (!ok('gh auth status')) {
  console.log('\nGitHub 로그인이 필요해요:  gh auth login\n');
  process.exit(1);
}
if (fs.existsSync('.env') && !fs.readFileSync('.gitignore', 'utf8').split(/\r?\n/).includes('.env')) {
  console.log('\n.gitignore 에 .env 가 없어요. 비밀 값이 올라갈 수 있어서 멈춰요.\n');
  process.exit(1);
}

if (!fs.existsSync('.git')) run('git init -b main');
run('git add .');
if (!ok('git diff --cached --quiet')) run(`git commit -m "Initial commit: ${desc}"`);

if (ok('git remote get-url origin')) {
  run('git push -u origin main');
} else {
  run(`gh repo create ${name} --private --description "${desc}" --source . --remote origin --push`);
}
console.log(`\n✔ https://github.com/${execSync('gh api user --jq .login').toString().trim()}/${name}\n`);
