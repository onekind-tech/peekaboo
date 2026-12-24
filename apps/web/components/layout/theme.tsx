import { Button } from '@/components/ui/button';
import { MoonIcon } from 'lucide-react';

export function toggleTheme() {
  const dark = document.documentElement.classList.toggle('dark');
  localStorage.theme = dark ? 'dark' : 'light';
}

export const ThemeLabel = () => (
  <>
    <span className="dark:hidden">Dark theme</span>
    <span className="hidden dark:inline">Light theme</span>
  </>
);

export const ThemeButton = () => (
  <Button variant="ghost" size="icon" className="size-11 desk:size-9" onClick={toggleTheme}>
    <MoonIcon />
    <span className="sr-only">
      <ThemeLabel />
    </span>
  </Button>
);
