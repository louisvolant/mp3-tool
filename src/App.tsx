import { useState, useEffect } from 'react';
import AudioEditor from './components/AudioEditor';
import Footer from './components/Footer';

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light' || savedTheme === 'dark') {
      return savedTheme;
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
  };

  return (
    <div className={`${theme} min-h-full flex flex-col flex-1`}>
      <header className="bg-blue-600 dark:bg-blue-800 text-white py-4 shadow-lg">
        <div className="container mx-auto px-4 flex items-center">
          <img
            src="/icon_music.png"
            alt="Mp3 Tool Logo"
            width={32}
            height={32}
            className="h-8 w-8 mr-2"
          />
          <span className="text-2xl font-bold">MP3 Tool</span>
        </div>
      </header>

      <main className="flex-grow">
        <AudioEditor theme={theme} />
      </main>

      <Footer theme={theme} onToggleTheme={toggleTheme} />
    </div>
  );
}
