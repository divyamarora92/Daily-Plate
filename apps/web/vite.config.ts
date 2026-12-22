import { defineConfig } from "vite";
export default defineConfig({
  server: { fs: { allow: [".", "../../design"] } },
  build: {
    outDir: "dist",
    rolldownOptions: {
      output: {
        codeSplitting: { groups: [{ name: "food-data", test: /usda\.json/ }] },
      },
    },
  },
  plugins: [
    {
      name: "font-licences",
      async generateBundle() {
        const { readFile } = await import("node:fs/promises");
        for (const fileName of ["fraunces-OFL.txt", "dm-sans-OFL.txt"]) {
          this.emitFile({
            type: "asset",
            fileName,
            source: await readFile("../../design/fonts/" + fileName),
          });
        }
      },
    },
  ],
});
