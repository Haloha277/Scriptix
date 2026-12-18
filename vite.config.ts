import {defineConfig} from "vite";
import react from "@vitejs/plugin-react";
import monaco from "@tomjs/vite-plugin-monaco-editor";
import {resolve,dirname} from "node:path";
import {fileURLToPath} from "node:url";
const root=dirname(fileURLToPath(import.meta.url));
export default defineConfig({
  plugins:[react(),monaco({local:true})],
  base:"./",
  build:{
    outDir:"dist",
    emptyOutDir:true,
    rollupOptions:{
      input:{
        dashboard:resolve(root,"index.html"),
        popup:resolve(root,"popup.html"),
        background:resolve(root,"src/background.ts")
      },
      output:{
        entryFileNames:"[name].js",
        chunkFileNames:"assets/[name]-[hash].js",
        assetFileNames:"assets/[name]-[hash][extname]"
      }
    }
  }
});