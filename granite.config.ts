import { defineConfig } from '@apps-in-toss/web-framework/config';

export default defineConfig({
  // src/config.ts APP_NAME과 문자 단위 동일. 딥링크 intoss://smokefreebank.
  appName: 'smokefreebank',
  brand: {
    displayName: '금연 저금통',
    primaryColor: '#2C9C3E',
    // 콘솔에 아이콘을 먼저 업로드한 뒤 그 URL로 교체할 것 (로컬 경로 금지)
    icon: 'https://static.toss.im/appsintoss/61245/06197f17-606d-4a03-be83-5233ad69ce37.png',
  },
  web: { host: 'localhost', port: 5173, commands: { dev: 'vite', build: 'vite build' } },
  permissions: [],
  outdir: 'dist',
});
