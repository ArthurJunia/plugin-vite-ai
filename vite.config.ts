import { defineConfig } from 'vite';
import VitePluginIAAnalyzer from './src/vite-plugin-ia-analyzer.ts';

export default defineConfig({
  plugins: [VitePluginIAAnalyzer()]
});