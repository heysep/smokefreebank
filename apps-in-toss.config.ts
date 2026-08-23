import { defineConfig } from '@apps-in-toss/web-framework/config';

export default defineConfig({
  // src/config.ts APP_NAME과 문자 단위 동일. 딥링크 intoss://smokefreebank.
  appName: 'smokefreebank',

  brand: {
    displayName: '금연 기록',
    primaryColor: '#2C9C3E',
    icon: 'https://static.toss.im/appsintoss/61245/06197f17-606d-4a03-be83-5233ad69ce37.png',
  },

  permissions: [],
  webBundleDir: 'dist'
});
