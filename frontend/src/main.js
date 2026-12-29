import { createApp } from 'vue';
import App from './App.vue';
import { router } from './router';

import '@fontsource/cinzel/500.css';
import '@fontsource/cinzel/700.css';
import './assets/fonts/instrument-sans.css';
import './styles/base.css';

createApp(App).use(router).mount('#app');
