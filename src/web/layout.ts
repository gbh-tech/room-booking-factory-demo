const svg = (body: string) =>
  `<svg class="nav-icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

const NAV: { path: string; label: string; icon?: string }[] = [
  { path: '/rooms', label: 'Rooms', icon: svg('<rect x="4" y="3" width="16" height="18" rx="2"></rect><path d="M9 21v-6h6v6"></path>') },
  { path: '/schedule', label: 'Schedule', icon: svg('<rect x="3" y="5" width="18" height="16" rx="2"></rect><path d="M3 10h18M8 3v4M16 3v4"></path>') },
  { path: '/my-bookings', label: 'My bookings', icon: svg('<path d="M6 3h12v18l-6-4-6 4z"></path>') },
];

export function renderLayout(root: HTMLElement): void {
  root.innerHTML = `
    <header class="app-header">
      <div class="brand">
        <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><rect class="brand-mark" x="2" y="2" width="24" height="24" rx="7"></rect><path class="brand-glyph" d="M9 19V9h10v10M14 9v10" stroke-width="2" fill="none" stroke-linecap="round"></path></svg>
        <span>Rooms</span>
      </div>
      <nav class="main-nav" aria-label="Main">
        ${NAV.map((n) => `<a class="nav-link" href="#${n.path}" data-path="${n.path}">${n.icon ?? ''}<span class="nav-label">${n.label}</span></a>`).join('')}
      </nav>
      <a class="btn btn-primary" href="#/book" data-path="/book">
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path></svg>Book<span class="book-rest"> a room</span></a>
    </header>
    <main id="page" class="page"></main>`;
}

/** Marks the header control for `path` as the current page. */
export function setCurrent(path: string): void {
  document.querySelectorAll<HTMLElement>('.app-header [data-path]').forEach((el) => {
    if (el.dataset.path === path) el.setAttribute('aria-current', 'page');
    else el.removeAttribute('aria-current');
  });
}
