import { useState } from 'react';
import { ArrowLeft, DollarSign, X } from 'lucide-react';
import type { Bill } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import './CustomAmount.css';

interface CustomAmountProps {
  bill: Bill;
  onBack: () => void;
  onConfirm: (amount: number) => void;
}

export default function CustomAmount({ bill, onBack, onConfirm }: CustomAmountProps) {
  const { t, language } = useLanguage();
  const [amount, setAmount] = useState<string>('');
  const [error, setError] = useState<string>('');

  const formatPrice = (price: number): string => {
    if (isNaN(price) || price === null || price === undefined) {
      return '₺0.00';
    }
    return `₺${price.toFixed(2)}`;
  };

  const handleAmountChange = (value: string): void => {
    // Sadece sayı ve nokta kabul et
    const sanitized = value.replace(/[^0-9.]/g, '');
    
    // Birden fazla nokta olmasını engelle
    const parts = sanitized.split('.');
    if (parts.length > 2) {
      return;
    }
    
    // Ondalık kısmı 2 basamakla sınırla
    if (parts.length === 2 && parts[1].length > 2) {
      return;
    }
    
    setAmount(sanitized);
    setError('');
  };

  const handleNumberClick = (num: string): void => {
    if (amount === '0' && num !== '.') {
      setAmount(num);
    } else {
      handleAmountChange(amount + num);
    }
  };

  const handleBackspace = (): void => {
    setAmount(amount.slice(0, -1));
    setError('');
  };

  const handleClear = (): void => {
    setAmount('');
    setError('');
  };

  const validateAndConfirm = (): void => {
    const numAmount = parseFloat(amount);
    
    if (!amount || isNaN(numAmount)) {
      setError(language === 'tr' ? 'Lütfen geçerli bir tutar girin' : 'Please enter a valid amount');
      return;
    }
    
    if (numAmount <= 0) {
      setError(language === 'tr' ? 'Tutar 0\'dan büyük olmalı' : 'Amount must be greater than 0');
      return;
    }
    
    if (numAmount > bill.remainingBalance) {
      setError(language === 'tr' ? 'Tutar kalan bakiyeden fazla olamaz' : 'Amount cannot exceed remaining balance');
      return;
    }
    
    onConfirm(numAmount);
  };

  const displayAmount = amount || '0';
  const numAmount = parseFloat(amount) || 0;

  return (
    <div className="custom-amount">
      <div className="custom-header">
        <button className="back-button" onClick={onBack}>
          <ArrowLeft size={24} />
        </button>
        <h2 className="custom-title">{t.customAmount}</h2>
        <button className="close-button" onClick={onBack}>
          <X size={24} />
        </button>
      </div>

      <div className="custom-content">
        <div className="balance-info">
          <div className="balance-label">
            {language === 'tr' ? 'Kalan Bakiye' : 'Remaining Balance'}
          </div>
          <div className="balance-amount">{formatPrice(bill.remainingBalance)}</div>
        </div>

        <div className="amount-display">
          <div className="currency-symbol">₺</div>
          <div className="amount-value">{displayAmount}</div>
        </div>

        {error && (
          <div className="error-message">{error}</div>
        )}

        <div className="quick-amounts">
          <button 
            className="quick-button"
            onClick={() => handleAmountChange((bill.remainingBalance * 0.25).toFixed(2))}
          >
            25%
          </button>
          <button 
            className="quick-button"
            onClick={() => handleAmountChange((bill.remainingBalance * 0.5).toFixed(2))}
          >
            50%
          </button>
          <button 
            className="quick-button"
            onClick={() => handleAmountChange((bill.remainingBalance * 0.75).toFixed(2))}
          >
            75%
          </button>
          <button 
            className="quick-button"
            onClick={() => handleAmountChange(bill.remainingBalance.toFixed(2))}
          >
            100%
          </button>
        </div>

        <div className="numpad">
          <button className="num-button" onClick={() => handleNumberClick('1')}>1</button>
          <button className="num-button" onClick={() => handleNumberClick('2')}>2</button>
          <button className="num-button" onClick={() => handleNumberClick('3')}>3</button>
          
          <button className="num-button" onClick={() => handleNumberClick('4')}>4</button>
          <button className="num-button" onClick={() => handleNumberClick('5')}>5</button>
          <button className="num-button" onClick={() => handleNumberClick('6')}>6</button>
          
          <button className="num-button" onClick={() => handleNumberClick('7')}>7</button>
          <button className="num-button" onClick={() => handleNumberClick('8')}>8</button>
          <button className="num-button" onClick={() => handleNumberClick('9')}>9</button>
          
          <button className="num-button" onClick={() => handleNumberClick('.')}>.</button>
          <button className="num-button" onClick={() => handleNumberClick('0')}>0</button>
          <button className="num-button backspace" onClick={handleBackspace}>⌫</button>
        </div>

        <button className="clear-button" onClick={handleClear}>
          {language === 'tr' ? 'Temizle' : 'Clear'}
        </button>
      </div>

      <div className="custom-footer">
        <button 
          className="confirm-button" 
          onClick={validateAndConfirm}
          disabled={!amount || numAmount <= 0}
        >
          {language === 'tr' ? `${formatPrice(numAmount)} Öde` : `Pay ${formatPrice(numAmount)}`}
        </button>
      </div>
    </div>
  );
}
