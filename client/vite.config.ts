import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const target = env.VITE_API_TARGET || 'http://localhost:3001';

  return {
    plugins: [react()],
    server: {
      fs: { allow: ['..'] },
      port: 5273,
      proxy: {
        '/api': { target, changeOrigin: true },
        '/samples': { target, changeOrigin: true },
      },
    },
  };
});
