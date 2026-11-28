/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        prisma: {
          blue: '#2563EB',
          dark: '#0B132B',
          bg: '#F4F6F9',
        },
      },
    },
  },
  plugins: [],
};
