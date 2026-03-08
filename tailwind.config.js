// tailwind.config.js
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}', // 確保這裡包含了所有 app/ 目錄下的檔案
  ],
  theme: {
    extend: {
      // ...
    },
  },
  plugins: [],
};
