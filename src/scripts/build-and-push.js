
import { execFileSync, spawnSync } from "node:child_process";

function run(command, args) {
    execFileSync(command, args, { stdio: "inherit" });
}

try {
    console.log("\n[1/3] Building website...");
    run("node", ["scripts/generate.js"]);

    console.log("\n[2/3] Preparing Git...");
    run("git", ["add", "-A"]);

    const changes = spawnSync(
        "git",
        ["diff", "--cached", "--quiet"]
    );

    if (changes.status === 1) {
        run("git", ["commit", "-m", "Update website"]);
    } else if (changes.status !== 0) {
        throw new Error("Git status check failed.");
    } else {
        console.log("No changes to commit.");
    }

    console.log("\n[3/3] Publishing...");
    run("git", ["push", "origin", "main"]);

    console.log("\nWebsite successfully published!");

} catch (error) {
    console.error("\nBuild failed:", error.message);
    process.exit(1);
}
