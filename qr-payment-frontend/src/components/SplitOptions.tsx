import { ArrowLeft, List, Users, Edit3 } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import './SplitOptions.css';

interface SplitOptionsProps {
  onBack: () => void;
  onPayForItems: () => void;
  onDivideEqually: () => void;
  onCustomAmount: () => void;
}

export default function SplitOptions({
  onBack,
  onPayForItems,
  onDivideEqually,
  onCustomAmount,
}: SplitOptionsProps) {
  const { t } = useLanguage();
  
  return (
    <div className="split-options">
      <div className="split-header">
        <button className="back-button" onClick={onBack}>
          <ArrowLeft size={24} />
        </button>
        <h2 className="split-title">{t.splitBillTitle}</h2>
      </div>

      <div className="options-container">
        <button className="option-button" onClick={onPayForItems}>
          <List className="option-icon" size={24} />
          <span>{t.payForItems}</span>
        </button>

        <button className="option-button" onClick={onDivideEqually}>
          <Users className="option-icon" size={24} />
          <span>{t.divideEqually}</span>
        </button>

        <button className="option-button" onClick={onCustomAmount}>
          <Edit3 className="option-icon" size={24} />
          <span>{t.customAmount}</span>
        </button>
      </div>
    </div>
  );
}
