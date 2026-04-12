import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { Bill } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import './BillView.css';

interface BillViewProps {
  bill: Bill;
  onSplitBill: () => void;
  onPayRemaining: () => void;
}

export default function BillView({ bill, onSplitBill, onPayRemaining }: BillViewProps) {
  const { t } = useLanguage();
  
  const formatPrice = (price: number): string => {
    if (isNaN(price) || price === null || price === undefined) {
      return '₺0.00';
    }
    return `₺${price.toFixed(2)}`;
  };

  return (
    <div className="bill-view">
      <div className="bill-header">
        <div className="url-bar">qrPayTheBill.app</div>
        {bill.restaurantImage && (
          <img src={bill.restaurantImage} alt={bill.restaurantName} className="restaurant-image" />
        )}
      </div>

      <div className="bill-content">
        <div className="bill-info">
          <span className="table-number">{t.table} {bill.tableNumber}</span>
          <span className="bill-id">{bill.id.slice(0, 8)}</span>
        </div>

        <div className="account-section">
          <h1 className="account-title">{t.yourBill}</h1>
          <div className="total-amount">{formatPrice(bill.remainingBalance)}</div>
        </div>

        <div className="items-list">
          {bill.items.map((item) => (
            <div key={item.id} className="bill-item">
              <div className="item-info">
                <span className="item-quantity">{item.quantity}</span>
                <span className="item-name">{item.name}</span>
              </div>
              <span className="item-price">{formatPrice(item.totalPrice)}</span>
            </div>
          ))}
        </div>

        <div className="action-section">
          <div className="action-label">{t.payYourBill}</div>
          <button className="action-button primary" onClick={onSplitBill}>
            {t.splitBill}
          </button>
          <button className="action-button secondary" onClick={onPayRemaining}>
            {t.payRemaining}
          </button>
        </div>
      </div>
    </div>
  );
}
