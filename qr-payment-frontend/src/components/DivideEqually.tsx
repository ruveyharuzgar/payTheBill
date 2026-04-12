import { useState } from 'react';
import { ArrowLeft, Users, X } from 'lucide-react';
import type { Bill } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import './DivideEqually.css';

interface DivideEquallyProps {
  bill: Bill;
  onBack: () => void;
  onConfirm: (numberOfPeople: number, amountPerPerson: number) => void;
}

export default function DivideEqually({ bill, onBack, onConfirm }: DivideEquallyProps) {
  const { t, language } = useLanguage();
  const [numberOfPeople, setNumberOfPeople] = useState<number>(2);

  const calculatePerPerson = (): number => {
    return bill.remainingBalance / numberOfPeople;
  };

  const formatPrice = (price: number): string => {
    if (isNaN(price) || price === null || price === undefined) {
      return '₺0.00';
    }
    return `₺${price.toFixed(2)}`;
  };

  const handleIncrement = (): void => {
    if (numberOfPeople < 20) {
      setNumberOfPeople(numberOfPeople + 1);
    }
  };

  const handleDecrement = (): void => {
    if (numberOfPeople > 2) {
      setNumberOfPeople(numberOfPeople - 1);
    }
  };

  const handleConfirm = (): void => {
    onConfirm(numberOfPeople, calculatePerPerson());
  };

  return (
    <div className="divide-equally">
      <div className="divide-header">
        <button className="back-button" onClick={onBack}>
          <ArrowLeft size={24} />
        </button>
        <h2 className="divide-title">{t.divideEqually}</h2>
        <button className="close-button" onClick={onBack}>
          <X size={24} />
        </button>
      </div>

      <div className="divide-content">
        <div className="total-section">
          <div className="total-label">{language === 'tr' ? 'Toplam Tutar' : 'Total Amount'}</div>
          <div className="total-amount">{formatPrice(bill.remainingBalance)}</div>
        </div>

        <div className="people-selector">
          <Users size={48} className="people-icon" />
          <div className="people-label">{language === 'tr' ? 'Kişi Sayısı' : 'Number of People'}</div>
          
          <div className="people-controls">
            <button 
              className="control-button" 
              onClick={handleDecrement}
              disabled={numberOfPeople <= 2}
            >
              −
            </button>
            <div className="people-count">{numberOfPeople}</div>
            <button 
              className="control-button" 
              onClick={handleIncrement}
              disabled={numberOfPeople >= 20}
            >
              +
            </button>
          </div>
        </div>

        <div className="per-person-section">
          <div className="per-person-label">
            {language === 'tr' ? 'Kişi Başı' : 'Per Person'}
          </div>
          <div className="per-person-amount">{formatPrice(calculatePerPerson())}</div>
          <div className="per-person-note">
            {language === 'tr' 
              ? `${numberOfPeople} kişi arasında eşit bölünecek`
              : `Split equally among ${numberOfPeople} people`
            }
          </div>
        </div>

        <div className="breakdown-section">
          <div className="breakdown-title">
            {language === 'tr' ? 'Hesap Detayı' : 'Bill Breakdown'}
          </div>
          <div className="breakdown-item">
            <span>{language === 'tr' ? 'Ara Toplam' : 'Subtotal'}</span>
            <span>{formatPrice(bill.subtotal)}</span>
          </div>
          <div className="breakdown-item">
            <span>{language === 'tr' ? 'Vergi' : 'Tax'}</span>
            <span>{formatPrice(bill.tax)}</span>
          </div>
          <div className="breakdown-item">
            <span>{language === 'tr' ? 'Servis' : 'Service'}</span>
            <span>{formatPrice(bill.serviceCharge)}</span>
          </div>
          <div className="breakdown-divider"></div>
          <div className="breakdown-item total">
            <span>{language === 'tr' ? 'Toplam' : 'Total'}</span>
            <span>{formatPrice(bill.grandTotal)}</span>
          </div>
        </div>
      </div>

      <div className="divide-footer">
        <button className="confirm-button" onClick={handleConfirm}>
          {language === 'tr' ? 'Ödemeye Geç' : 'Proceed to Payment'}
        </button>
      </div>
    </div>
  );
}
