import { Globe } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import './LanguageSwitcher.css';

export default function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="language-switcher">
      <button
        className={`lang-button ${language === 'tr' ? 'active' : ''}`}
        onClick={() => setLanguage('tr')}
      >
        TR
      </button>
      <Globe size={16} className="globe-icon" />
      <button
        className={`lang-button ${language === 'en' ? 'active' : ''}`}
        onClick={() => setLanguage('en')}
      >
        EN
      </button>
    </div>
  );
}
