/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './layout/*.liquid',
    './sections/*.liquid',
    './snippets/*.liquid',
    './templates/**/*.liquid',
    './templates/**/*.json',
    './assets/*.js',
    './src/**/*.css',
  ],
  theme: {
    extend: {
      // Add custom colors, fonts, spacing, etc. here
      colors: {
        // Primary brand colors
        'brand-white': '#FFFFFF',
        'brand-green': '#168935',
        'brand-yellow': '#FFD700',
        'brand-blue': '#2478CC',
        'brand-blue-dark': '#081B27',

        // Gray scales
        'brand-gray-100': '#F6F6F6',
        'brand-gray-200': '#DADADA',
        'brand-gray-300': '#BBBBBB',
        'brand-gray-400': '#767676',
        'brand-gray-500': '#6D6D6D',
        'brand-gray-600': '#525252',
        'brand-gray-700': '#3D3D3D',
        'brand-gray-800': '#212121',

        // Grey scales - exactly the same as the gray scales except with an E
        'brand-grey-100': '#F6F6F6',
        'brand-grey-200': '#DADADA',
        'brand-grey-300': '#BBBBBB',
        'brand-grey-400': '#767676',
        'brand-grey-500': '#6D6D6D',
        'brand-grey-600': '#525252',
        'brand-grey-700': '#3D3D3D',
        'brand-grey-800': '#212121',

        // Blue scales
        'brand-blue-100': '#D3E4F5',
        'brand-blue-200': '#BDD7F0',
        'brand-blue-300': '#A739EB',
        'brand-blue-400': '#92BCE6',
        'brand-blue-500': '#7CAEE0',
        'brand-blue-600': '#66A1DB',
        'brand-blue-700': '#5093D6',
        'brand-blue-800': '#3A86D1',

        // Successes
        'brand-success-100': '#E6F9E6',
        'brand-success-200': '#ABEDC6',
        'brand-success-300': '#77E1A5',
        'brand-success-400': '#45D883',
        'brand-success-500': '#27B965',
        'brand-success-600': '#168935',
        'brand-success-700': '#0A6422',

        // Warnings
        'brand-warning-100': '#F9EDDC',
        'brand-warning-200': '#F2E1C0',
        'brand-warning-300': '#E9D5A4',
        'brand-warning-400': '#E1C988',
        'brand-warning-500': '#D9BD6C',
        'brand-warning-600': '#C29E4F',
        'brand-warning-700': '#A97F32',

        // Errors
        'brand-error-100': '#F8E2DD',
        'brand-error-200': '#EDB7AA',
        'brand-error-300': '#E79A88',
        'brand-error-400': '#DC6E57',
        'brand-error-500': '#CA462A',
        'brand-error-600': '#99351F',
        'brand-error-700': '#662415',
        // 'favorite-color': '#your-color',
        // 'worst-color': '#your-color',
      },
      fontFamily: {
        // Lato font family with fallbacks
        lato: ['Lato', 'system-ui', 'sans-serif'],
        display: ['Lato', 'system-ui', 'sans-serif'],
        body: ['Lato', 'system-ui', 'sans-serif'],
        text: ['Lato', 'system-ui', 'sans-serif'],
      },
      fontWeight: {
        // Lato font weights
        light: '300',
        regular: '400',
        bold: '700',
        black: '900',
      },
      fontSize: {
        // Typography scale based on the specimen
        'display-3xl': ['3.75rem', { lineHeight: '1.2', fontWeight: '300' }], // Display 3xl | Lato 90 Light
        'display-2xl': ['3rem', { lineHeight: '1.2', fontWeight: '700' }], // Display 2xl | Lato 60 Bold
        'display-xl': ['2.25rem', { lineHeight: '1.3', fontWeight: '700' }], // Display xl | Lato 54 Bold
        'display-lg': ['1.875rem', { lineHeight: '1.3', fontWeight: '400' }], // Display lg | Lato 32 Medium
        'display-md': ['1.5rem', { lineHeight: '1.4', fontWeight: '700' }], // Display md | Lato 26 Bold
        'display-sm': ['1.125rem', { lineHeight: '1.4', fontWeight: '700' }], // Display sm | Lato 12 Bold
        'text-2xl': ['1.5rem', { lineHeight: '1.4', fontWeight: '400' }], // Text 24 | Lato 24 Regular
        'text-xl': ['1.375rem', { lineHeight: '1.4', fontWeight: '400' }], // Text xl | Lato 22 Regular
        'text-lg': ['1.125rem', { lineHeight: '1.5', fontWeight: '400' }], // Text lg | Lato 18 Regular
        'text-md': ['0.875rem', { lineHeight: '1.5', fontWeight: '400' }], // Text md | Lato 14 Regular
        'text-sm': ['0.875rem', { lineHeight: '1.5', fontWeight: '400' }], // Text sm | Lato 14 Regular
        'text-xs': ['0.75rem', { lineHeight: '1.5', fontWeight: '400' }], // Text xs | Lato 12 Regular
      },
      spacing: {
        // Example: Add custom spacing values
        // '18': '4.5rem',
        // '88': '22rem',
      },
      screens: {
        // Example: Add custom breakpoints
        // 'xs': '475px',
        // '3xl': '1600px',
      },
      boxShadow: {
        // Custom box shadows
        xs: '0 1px 2px 0 #1018280D',
        sm: '0 1px 2px 0px #1018280F, 0 1px 3px 0px #1018281A',
        md: '0 2px 4px -2px #1018280F, 0 4px 8px -2px #1018281A',
        lg: '0 4px 6px -2px #10182808, 0 12px 16px -4px #10182814, 0 4px 4px 0px #00000040',
        xl: '0 8px 24px 0 #959DA533',
      },
    },
  },
  plugins: [require('@tailwindcss/forms'), require('@tailwindcss/typography')],
};
