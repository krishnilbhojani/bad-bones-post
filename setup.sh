#!/bin/bash
# Run once by the owner: puts the Instagram timer online. Makes the public repository bad-bones-post, stores the
# Bad Bones Page key there as an encrypted secret, and starts the timer. The key is never shown or saved in the files.
set -euo pipefail
cd "$(dirname "$0")"
R=krishnilbhojani/bad-bones-post
[ -s queue.json ] || { echo "Nothing is waiting to be posted. Tell Claude."; exit 1; }
gh repo view "$R" >/dev/null 2>&1 || gh repo create "$R" --public --description "Bad Bones: Instagram posting timer"
node -e 'const k=JSON.parse(require("fs").readFileSync(require("os").homedir()+"/bad-bones/private/keys.json")).meta.page_token;if(!k)process.exit(1);process.stdout.write(k)' | gh secret set IG_PAGE_TOKEN -R "$R"
[ -d .git ] || git init -q -b main
git config user.name "Bad Bones"; git config user.email "bad-bones@users.noreply.github.com"
git remote get-url origin >/dev/null 2>&1 || git remote add origin "git@github.com:$R.git"
git add README.md post.mjs post.test.mjs queue.json setup.sh .github
git diff --cached --quiet || git commit -q -m "Instagram posting timer" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
git push -q -u origin main
echo "Done. Now tell Claude: done"
