import { useState } from 'react';
import { ArrowLeft, Plus, Minus, X } from 'lucide-react';
import type { Bill, BillItem } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import './ItemSelection.css';

interface ItemSelectionProps {
  bill: Bill;
  onBack: () => void;
  onConfirm: (selectedItems: Array<{ itemId: string; quantity: number }>) => void;
}

export default function ItemSelection({ bill, onBack, onConfirm }: ItemSelectionProps) {
  const { t } = useLanguage();
  const [selectedItems, setSelectedItems] = useState<Map<string, number>>(new Map());

  const handleAddItem = (itemId: string): void => {
    const item = bill.items.find((i) => i.id === itemId);
    if (!item) return;

    const currentQty = selectedItems.get(itemId) || 0;
    if (currentQty < item.quantity) {
      setSelectedItems(new Map(selectedItems.set(itemId, currentQty + 1)));
    }
  };

  const handleRemoveItem = (itemId: string): void => {
    const currentQty = selectedItems.get(itemId) || 0;
    if (currentQty > 0) {
      const newMap = new Map(selectedItems);
      if (currentQty === 1) {
        newMap.delete(itemId);
      } else {
        newMap.set(itemId, currentQty - 1);
      }
      setSelectedItems(newMap);
    }
  };

  const calculateTotal = (): number => {
    let total = 0;
    selectedItems.forEach((qty, itemId) => {
      const item = bill.items.find((i) => i.id === itemId);
      if (item) {
        total += (item.totalPrice / item.quantity) * qty;
      }
    });
    return total;
  };

  const formatPrice = (price: number): string => {
    if (isNaN(price) || price === null || price === undefined) {
      return '₺0.00';
    }
    return `₺${price.toFixed(2)}`;
  };

  const handleConfirm = (): void => {
    const items = Array.from(selectedItems.entries()).map(([itemId, quantity]) => ({
      itemId,
      quantity,
    }));
    onConfirm(items);
  };

  return (
    <div className="item-selection">
      <div className="selection-header">
        <button className="back-button" onClick={onBack}>
          <ArrowLeft size={24} />
        </button>
        <h2 className="selection-title">{t.payForItemsTitle}</h2>
        <button className="close-button" onClick={onBack}>
          <X size={24} />
        </button>
      </div>

      <div className="items-container">
        {bill.items.map((item) => {
          const selectedQty = selectedItems.get(item.id) || 0;
          const unitPrice = item.totalPrice / item.quantity;

          return (
            <div key={item.id} className="selectable-item">
              <div className="item-details">
                <div className="item-name">{item.name}</div>
                <div className="item-price">{formatPrice(unitPrice)}</div>
              </div>
              <div className="item-controls">
                {selectedQty > 0 && (
                  <>
                    <button
                      className="qty-button"
                      onClick={() => handleRemoveItem(item.id)}
                    >
                      <Minus size={16} />
                    </button>
                    <span className="qty-display">{selectedQty}</span>
                  </>
                )}
                <button
                  className="qty-button add"
                  onClick={() => handleAddItem(item.id)}
                  disabled={selectedQty >= item.quantity}
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="selection-footer">
        <div className="total-section">
          <span>{t.total}</span>
          <span className="total-amount">{formatPrice(calculateTotal())}</span>
        </div>
        <button
          className="confirm-button"
          onClick={handleConfirm}
          disabled={selectedItems.size === 0}
        >
          {t.confirm}
        </button>
      </div>
    </div>
  );
}
