import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base '/staff-documents/' is for GitHub Pages project sites; adjust to your repo name.
export default defineConfig({
  plugins: [react()],
  base: '/staff-documents/',
});
