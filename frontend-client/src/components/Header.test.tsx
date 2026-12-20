import React, { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import Header, { Page } from './Header';

describe('Header navigation', () => {
  let container: HTMLDivElement;
  let root: Root;
  let onNavigate: jest.Mock<void, [Page]>;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    onNavigate = jest.fn();
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it('TC-FRONT-011 opens the mobile menu and closes it after navigation', () => {
    act(() => root.render(<Header currentPage="overview" onNavigate={onNavigate} userId={null} />));

    const menuButton = container.querySelector<HTMLButtonElement>('.mobile-menu-button');
    expect(menuButton?.getAttribute('aria-expanded')).toBe('false');

    act(() => menuButton?.click());
    expect(menuButton?.getAttribute('aria-expanded')).toBe('true');

    const budgetsLink = Array.from(container.querySelectorAll<HTMLAnchorElement>('.nav-link'))
      .find((link) => link.textContent?.includes('Budgets'));
    act(() => budgetsLink?.click());

    expect(onNavigate).toHaveBeenCalledWith('budgets');
    expect(container.querySelector<HTMLButtonElement>('.mobile-menu-button')?.getAttribute('aria-expanded')).toBe('false');
  });
});
