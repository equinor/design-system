/// <reference types="node" />

import { spawnSync } from "child_process";
import path from "path";
import ts from "typescript";
import { defineConfig } from "tsup";

/**
 * The source files that `src/index.ts` reaches through its imports, which is
 * what the package exports. Only these are built, so a folder that nothing
 * exports, such as a component that is not migrated yet, is not published.
 *
 * Every file stays an entry of its own. A single bundle would merge the modules
 * into one scope and rename colliding imports (`useAnimatedStyle2`), and
 * Reanimated's plugin only recognises the original name, so the animations
 * would no longer run on the UI thread.
 *
 * The list is read once when the build starts, so restart `pnpm dev` after
 * exporting a file that was not reachable before. It assumes the build runs
 * from the package folder, which the package scripts do.
 */
const reachableFromIndex = (): string[] => {
    const root = process.cwd();
    const configFile = ts.readConfigFile(
        path.join(root, "tsconfig.json"),
        ts.sys.readFile
    );
    const { options } = ts.parseJsonConfigFileContent(
        configFile.config,
        ts.sys,
        root
    );
    const program = ts.createProgram({
        rootNames: [path.join(root, "src/index.ts")],
        options,
    });
    const src = path.join(root, "src") + path.sep;
    return program
        .getSourceFiles()
        .map((file) => file.fileName)
        .filter((file) => file.startsWith(src) && !file.endsWith(".d.ts"));
};

export default defineConfig((options) => ({
    entry: reachableFromIndex(),
    splitting: true,
    clean: true,
    dts: false,
    format: "esm",
    bundle: true,
    tsconfig: "./tsconfig.json",
    loader: {
        ".otf": "copy",
    },
    esbuildOptions(options) {
        options.assetNames = "assets/fonts/[name]";
    },
    async onSuccess() {
        // In watch mode we will build using this function.
        // If not in watch mode, we run tsc separately
        // to make sure PR validation works
        if (!options.watch) return;
        // eslint-disable-next-line no-console
        console.log("⚙️ Generating typescript declarations..");
        spawnSync("tsc", [
            "--project",
            "tsconfig.json",
            "--emitDeclarationOnly",
            "--declaration",
        ]);
    },
}));
