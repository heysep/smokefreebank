import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

import aitDevtools from "@apps-in-toss/devtools/unplugin";

// 서버 없는 단독 미니앱: 모든 데이터는 localStorage(`smokefree.` 프리픽스)에만 저장.
export default defineConfig({
  plugins: [aitDevtools.vite(), react()],
});
