// Fictional terminal output. Only exact commands in this table have an effect.
const commands = new Map<string, string>([
  ["ls", "projects/   notes/   coffee.png\nYou’re missing the hidden files. Try ls -a."],
  ["ls -a", ".   ..   projects/   notes/   .drawer/\nSomeone left a drawer unlocked."],
  ["cd .drawer", "Found a dusty Git repo. One branch, no README. Classic.\nTry git log."],
  ["git log", "c0ffee  remove secret from source control\nbadc0de  add secret to source control\n\nIf only Git had a way to show an old commit…"],
  ["git show badc0de", "+ const password = \"please\";\n\nA little politeness goes a long way. Try sudo please."],
  ["sudo please", "ACCESS GRANTED\nYou found the one argument Malay forgot to handle.\n\nYou now have permission to close all 47 Stack Overflow tabs."],
  ["git show c0ffee", "− const password = \"please\";\n+ // TODO: rotate this before anyone checks the previous commit."],
  ["git status", "On branch just-one-more-fix\nChanges not staged for commit:\n  modified: sleep-schedule.md"],
  ["git blame", "Every line points to Malay. He’d like to remind you that this is a solo project."],
  ["git push --force", "Bold choice for someone who hasn’t run the tests. Try npm test."],
  ["npm test", "1 passed, 0 failed\n✓ the page exists\n\nMalay calls this end-to-end coverage."],
  ["npm install", "Added 1,408 packages to center a div.\nThe div is still slightly to the left."],
  ["npm run dev", "Port 3000 is busy. So are 3001 through 3016.\nHow many side projects did you start this weekend?"],
  ["works on my machine", "Great. We’ll ship your machine. What’s the tracking number?"],
  ["typeof null", "object\n\nYou came here to roast Malay and JavaScript volunteered."],
  ["0.1 + 0.2", "0.30000000000000004\n\nKeep the change."],
  ["console.log('hello world')", "Hello, world!\nThat’s the last time this project will fit in one file."],
  [":q", "No unsaved changes. You’re free. Tell the others how you got out."],
  [":wq", "Saved. You’ve escaped Vim. Somewhere, a senior engineer just shed a tear."],
  ["whoami", "guest\nYou’re typing shell commands into a portfolio. You tell me."],
  ["pwd", "/home/malay/just-a-quick-redesign/final/final-v2/actually-final"],
  ["418", "I’m a teapot. Malay asked for coffee. We’re working through it."],
  ["404", "Weekend not found. Last seen just before Friday’s deploy."],
  ["roast frontend devs", "Your button has 14 states. One day, one of them will submit the form."],
  ["roast backend devs", "The API returns 200 with { \"success\": false }. A little optimism never hurt anyone."],
  ["roast full stack devs", "You can finally blame both sides of the application without leaving your chair."],
  ["roast devs", "You spent six hours automating a five-minute task. At this rate it pays for itself in 2032.\n\nPick a side: roast frontend devs or roast backend devs."],
  ["roast me", "You found a working keyboard on a portfolio and immediately asked a monitor for emotional damage. Try git blame."],
]);

export function terminalReply(question: string) {
  const command = question.trim().toLowerCase().replace(/\s+/g, " ").replace(/;$/, "");
  if (/^(?:easter eggs?|secret codes?|up up down down left right left right b a|↑↑↓↓←→←→ba)$/.test(command)) {
    return "There’s more in this desk than meets the eye. Start with ls -a.";
  }
  if (/^roast (?:the )?(?:devs?|developers?|programmers?|coders?)$/.test(command)) return commands.get("roast devs");
  return commands.get(command);
}
