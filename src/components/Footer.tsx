import { Fragment } from 'react';
import { footerLinks } from './links';

interface FooterProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export default function Footer({ theme, onToggleTheme }: FooterProps) {
  return (
    <footer className="bg-white dark:bg-gray-900 py-4 pb-[calc(1rem+var(--spacing-safe-bottom,0px))] mt-auto border-t border-gray-100 dark:border-gray-800 transition-colors duration-300">
      <div className="container mx-auto px-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-xs text-gray-500 dark:text-gray-400">
        <span className="font-mono">© {new Date().getFullYear()} LouisVolant.com. All rights reserved.</span>

        {footerLinks.map((link) => (
          <Fragment key={link.href}>
            <span className="text-gray-300 dark:text-gray-700">|</span>
            <a href={link.href} className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
              {link.label}
            </a>
          </Fragment>
        ))}

        <button
          onClick={onToggleTheme}
          className="ml-1 px-3 py-1 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-all font-medium border border-gray-200 dark:border-gray-700 cursor-pointer"
        >
          {theme === 'light' ? '🌙 Dark' : '☀️ Light'} Mode
        </button>
      </div>
    </footer>
  );
}
