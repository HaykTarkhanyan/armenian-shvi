// Packs src/ into one self-contained page, docs/index.html (GitHub Pages serves docs/).
// Run: npm run build (under 1 s)
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { build } from "esbuild";

const read = (path, enc = "utf8") => readFileSync(new URL(path, import.meta.url), enc);

const bundle = await build({
  entryPoints: ["src/main.jsx"],
  jsx: "automatic",
  jsxImportSource: "preact",
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2022",
  legalComments: "none",
  write: false,
});
const js = bundle.outputFiles[0].text.replaceAll("</script", "<\\/script");

const fonts = [400, 700, 800].map((w) => {
  const data = read(`node_modules/@fontsource/alegreya-sans/files/alegreya-sans-latin-${w}-normal.woff2`, "base64");
  return `@font-face{font-family:"Alegreya Sans";font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${data}) format("woff2")}`;
});

const page = read("src/index.html")
  .replace("/*CSS*/", () => fonts.join("\n") + "\n" + read("src/style.css"))
  .replace("/*JS*/", () => js);

mkdirSync(new URL("docs/", import.meta.url), { recursive: true });
writeFileSync(new URL("docs/index.html", import.meta.url), page);
console.log(`docs/index.html: ${(page.length / 1024).toFixed(0)} KB`);
