import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.zencalorie.clone',
  appName: 'Zencalorie',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
