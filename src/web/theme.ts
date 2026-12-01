export type Theme = 'light' | 'dark';

const KEY = 'theme';

function saved(): Theme | null {
  try {
    const value = localStorage.getItem(KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

/** The saved choice, or the device setting when none is saved. */
export function getTheme(): Theme {
  const choice = saved();
  if (choice) return choice;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** Switches to the other theme, remembers it when storage allows, and returns it. */
export function toggleTheme(): Theme {
  const next: Theme = getTheme() === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // Storage unavailable: the page still switches, the choice is not remembered.
  }
  return next;
}
