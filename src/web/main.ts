import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/space-grotesk/600.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/shell.css';
import { renderLayout } from './layout.ts';
import { startRouter } from './router.ts';

renderLayout(document.getElementById('app')!);
startRouter(document.getElementById('page')!);
