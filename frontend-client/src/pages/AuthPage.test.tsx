import React, { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import AuthPage from './AuthPage';

jest.mock('./LoginPage', () => ({
  __esModule: true,
  default: ({ onSwitchToRegister }: { onSwitchToRegister: () => void }) => (
    <button type="button" onClick={onSwitchToRegister}>Create account</button>
  ),
}));

describe('AuthPage registration', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it('TC-FRONT-010 validates weak passwords and uses an explicit submit button type', () => {
    act(() => root.render(<AuthPage onLoginSuccess={jest.fn()} />));
    const switchButton = container.querySelector('button');
    act(() => switchButton?.click());

    const submit = container.querySelector<HTMLButtonElement>('.auth-submit');
    expect(submit?.type).toBe('submit');
    const form = container.querySelector('form');
    act(() => form?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));

    expect(container.querySelector('[role="alert"]')?.textContent).toContain('Use at least 8 characters');
  });
});
