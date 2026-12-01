import React, { useState, useEffect } from 'react';
import LandingPage from './pages/LandingPage';
import { fetchPOIs, fetchPackages } from './services/api';

export default function App() {
  const [pois, setPois] = useState([]);
  const [packages, setPackages] = useState([]);

  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem('safargo_theme');
      if (saved === 'dark' || saved === 'light') return saved;
      return 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    try {
      const root = document.documentElement;
      if (theme === 'dark') {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
      localStorage.setItem('safargo_theme', theme);
    } catch {}
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  useEffect(() => {
    async function loadTouristData() {
      const [poisData, packagesData] = await Promise.all([
        fetchPOIs(),
        fetchPackages(),
      ]);
      setPois(poisData);
      setPackages(packagesData);
    }
    loadTouristData();
  }, []);

  return (
    <div className={`m-0 p-0 ${theme === 'dark' ? 'dark' : ''}`}>
      <LandingPage
        pois={pois}
        packages={packages}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
    </div>
  );
}
