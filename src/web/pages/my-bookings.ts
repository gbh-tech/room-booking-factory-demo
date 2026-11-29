import '../styles/my-bookings.css';
import type { BookingView } from '../../shared/types.ts';
import { ApiError, apiGet, apiSend, getServerNow } from '../api.ts';
import {
  bannerText,
  dayLabel,
  emptyHtml,
  escapeHtml,
  parseTab,
  rowHtml,
  type Tab,
  timeRange,
} from './my-bookings-view.ts';

const TABS: { scope: Tab; label: string }[] = [
  { scope: 'upcoming', label: 'Upcoming' },
  { scope: 'past', label: 'Past' },
];

const fetchScope = (scope: Tab) => apiGet<BookingView[]>('/me/bookings', { scope });

export async function render(container: HTMLElement, params: URLSearchParams): Promise<void> {
  let tab = parseTab(params);
  let bookedId = params.get('booked');

  container.innerHTML = `<div class="mb">
    <div class="mb-header">
      <div>
        <h1 class="page-title" tabindex="-1">My bookings</h1>
        <p class="muted mb-count"></p>
      </div>
      <div class="mb-tabs" role="tablist" aria-label="Show">
        ${TABS.map((t) => `<button type="button" class="mb-tab" role="tab" id="mb-tab-${t.scope}" aria-controls="mb-panel" data-scope="${t.scope}">${t.label}</button>`).join('')}
      </div>
    </div>
    <div class="mb-banner-slot"></div>
    <div class="mb-alert" role="alert"></div>
    <div class="mb-panel" id="mb-panel" role="tabpanel"><ul class="mb-list"></ul></div>
    <dialog class="mb-dialog" aria-labelledby="mb-dialog-title">
      <h2 id="mb-dialog-title">Cancel this booking?</h2>
      <p class="mb-dialog-line"></p>
      <div class="mb-dialog-actions">
        <button type="button" class="btn mb-keep">Keep booking</button>
        <button type="button" class="btn mb-confirm">Yes, cancel</button>
      </div>
    </dialog>
  </div>`;

  const q = <T extends HTMLElement>(sel: string) => container.querySelector<T>(sel) as T;
  const h1 = q<HTMLElement>('h1');
  const countEl = q<HTMLElement>('.mb-count');
  const alertEl = q<HTMLElement>('.mb-alert');
  const bannerSlot = q<HTMLElement>('.mb-banner-slot');
  const panel = q<HTMLElement>('.mb-panel');
  const list = q<HTMLUListElement>('.mb-list');
  const dialog = q<HTMLDialogElement>('dialog');
  const tabEls = Array.from(container.querySelectorAll<HTMLButtonElement>('[role="tab"]'));

  let now: Date;
  let upcoming: BookingView[];
  let past: BookingView[];
  try {
    [now, upcoming, past] = await Promise.all([getServerNow(), fetchScope('upcoming'), fetchScope('past')]);
  } catch {
    alertEl.textContent = 'Could not load your bookings.';
    return;
  }

  const hashFor = () => {
    const qs = new URLSearchParams();
    if (tab === 'past') qs.set('tab', 'past');
    if (bookedId !== null) qs.set('booked', bookedId);
    const s = qs.toString();
    return `#/my-bookings${s ? `?${s}` : ''}`;
  };
  const syncHash = () => history.replaceState(null, '', hashFor());

  const renderCount = () => {
    countEl.textContent = `${upcoming.length} upcoming`;
  };

  const renderPanel = () => {
    const items = tab === 'upcoming' ? upcoming : past;
    list.innerHTML = items.length > 0 ? items.map((b) => rowHtml(b, tab, now)).join('') : emptyHtml(tab);
    panel.setAttribute('aria-labelledby', `mb-tab-${tab}`);
  };

  const renderTabs = () => {
    for (const el of tabEls) {
      const selected = el.dataset.scope === tab;
      el.setAttribute('aria-selected', String(selected));
      el.tabIndex = selected ? 0 : -1;
    }
  };

  const selectTab = (scope: Tab, focus: boolean) => {
    tab = scope;
    renderTabs();
    renderPanel();
    syncHash();
    if (focus) container.querySelector<HTMLButtonElement>(`#mb-tab-${scope}`)?.focus();
  };

  const renderBanner = () => {
    const match = bookedId === null ? undefined : [...upcoming, ...past].find((b) => String(b.id) === bookedId);
    if (!match) {
      bannerSlot.innerHTML = '';
      return;
    }
    bannerSlot.innerHTML = `<div class="mb-banner" role="status"><span>${escapeHtml(bannerText(match, now))}</span>
      <button type="button" class="mb-dismiss" aria-label="Dismiss"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path></svg></button>
    </div>`;
  };

  // A banner for an id that is not the user's own booking is never shown, so keep it out of the URL state too.
  if (bookedId !== null && ![...upcoming, ...past].some((b) => String(b.id) === bookedId)) bookedId = null;

  renderCount();
  renderBanner();
  renderTabs();
  renderPanel();

  bannerSlot.addEventListener('click', (e) => {
    if (!(e.target as HTMLElement).closest('.mb-dismiss')) return;
    bookedId = null;
    renderBanner();
    syncHash();
  });

  tabEls.forEach((el, i) => {
    el.addEventListener('click', () => selectTab(el.dataset.scope as Tab, false));
    el.addEventListener('keydown', (e) => {
      const next = { ArrowRight: (i + 1) % tabEls.length, ArrowLeft: (i + tabEls.length - 1) % tabEls.length, Home: 0, End: tabEls.length - 1 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      selectTab(TABS[next].scope, true);
    });
  });

  let pending: BookingView | null = null;
  let opener: HTMLElement | null = null;

  list.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('.mb-cancel');
    if (!btn) return;
    const b = upcoming.find((x) => String(x.id) === btn.dataset.id);
    if (!b) return;
    pending = b;
    opener = btn;
    q<HTMLElement>('.mb-dialog-line').textContent = `${b.title}, ${dayLabel(b.date, now)} ${timeRange(b)} in ${b.room_name}`;
    dialog.showModal();
  });

  q<HTMLButtonElement>('.mb-keep').addEventListener('click', () => dialog.close());

  q<HTMLButtonElement>('.mb-confirm').addEventListener('click', async () => {
    const b = pending;
    if (!b) return;
    alertEl.textContent = '';
    try {
      await apiSend('DELETE', `/bookings/${b.id}`);
    } catch (err) {
      dialog.close();
      alertEl.textContent = err instanceof ApiError ? err.message : 'Could not cancel the booking.';
      try {
        upcoming = await fetchScope('upcoming');
      } catch {
        // keep the list we have; the alert already explains the failure
      }
      renderCount();
      if (tab === 'upcoming') renderPanel();
      (list.querySelector<HTMLElement>('.mb-cancel') ?? h1).focus();
      pending = null;
      opener = null;
      return;
    }
    dialog.close();
    const li = list.querySelector(`li[data-id="${b.id}"]`);
    const following = li?.nextElementSibling ?? null;
    upcoming = upcoming.filter((x) => x.id !== b.id);
    li?.remove();
    renderCount();
    if (upcoming.length === 0) list.innerHTML = emptyHtml('upcoming');
    (following?.querySelector<HTMLElement>('.mb-cancel') ?? h1).focus();
    pending = null;
    opener = null;
  });

  dialog.addEventListener('close', () => {
    if (opener?.isConnected) opener.focus();
  });
}
