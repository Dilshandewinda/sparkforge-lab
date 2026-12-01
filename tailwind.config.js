/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        gunmetal: '#070B14',
        slateArmor: '#111827',
        energon: '#00F0FF',
        spark: '#FFB800',
        crimson: '#FF2A5F',
        matrixGreen: '#10B981'
      },
      fontFamily: {
        orbitron: ['Orbitron', 'sans-serif'],
        rajdhani: ['Rajdhani', 'sans-serif'],
        inter: ['Inter', 'Noto Sans Sinhala', 'sans-serif'],
        sinhala: ['Noto Sans Sinhala', 'Inter', 'sans-serif']
      },
      boxShadow: {
        energon: '0 0 20px rgba(0, 240, 255, 0.25)',
        spark: '0 0 20px rgba(255, 184, 0, 0.25)',
        crimson: '0 0 20px rgba(255, 42, 95, 0.25)'
      }
    }
  },
  plugins: []
};
