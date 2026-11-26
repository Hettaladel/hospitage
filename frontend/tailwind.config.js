/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{vue,js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                primary: {
                    light: '#6ee7b7', // example based on green
                    DEFAULT: '#10b981', // emerald 500
                    dark: '#047857',
                }
            }
        },
    },
    plugins: [],
}
