// Checks every built film: contract, layout, contrast. Fails on the first film with an error.
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
for (const name of readdirSync("build")) execFileSync("npx", ["hyperframes", "check", `build/${name}`], { stdio: "inherit" });
