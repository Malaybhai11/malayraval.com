import { build } from "esbuild";
import { createCipheriv, pbkdf2Sync } from "node:crypto";
import { resolve } from "node:path";

// Public test vector ONLY. Fixed salt/IV keep its public-only build byte reproducible.
// Never use this function, key, IV or password to encrypt a real vault.
const password = "public-fixture-only";
const salt = Buffer.alloc(32, 7), iv = Buffer.alloc(12, 4);
const cipher = createCipheriv("aes-256-gcm", pbkdf2Sync(password, salt, 100000, 32, "sha256"), iv);
const ciphertext = cipher.update(JSON.stringify([
  {provider:"OpenAI",key:"not-a-key-primary"},
  {provider:"Groq",key:"not-a-key-fallback"},
]));
const demoVault = "KK_VAULT_"+Buffer.concat([salt,iv,ciphertext,cipher.final(),cipher.getAuthTag()]).toString("base64");
await build({
  entryPoints:["app/labs/ask/preview.ts"], outfile:"public/ask-malay-demo.js",
  bundle:true, platform:"browser", format:"iife", target:"es2022", minify:true,
  inject:[resolve("scripts/mock-providers.ts")],
  define:{DEMO_VAULT:JSON.stringify(demoVault),DEMO_PASSWORD:JSON.stringify(password),"process.env":"{}"},
});
