// vite.config.ts
import { defineConfig } from "file:///C:/Users/Haroon%20Zafar/Desktop/intern/node_modules/vite/dist/node/index.js";
import react from "file:///C:/Users/Haroon%20Zafar/Desktop/intern/node_modules/@vitejs/plugin-react/dist/index.mjs";
var vite_config_default = defineConfig({
  plugins: [react()],
  optimizeDeps: {
    exclude: ["lucide-react"]
  }
});
export {
  vite_config_default as default
};
