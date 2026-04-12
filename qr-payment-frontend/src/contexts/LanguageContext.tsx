import { createContext, useContext, useState, ReactNode } from 'react';

type Language = 'tr' | 'en';

interface Translations {
  // Bill View
  table: string;
  yourBill: string;
  payYourBill: string;
  splitBill: string;
  payRemaining: string;
  
  // Split Options
  splitBillTitle: string;
  payForItems: string;
  divideEqually: string;
  customAmount: string;
  
  // Divide Equally
  totalAmount: string;
  numberOfPeople: string;
  perPerson: string;
  splitAmong: string;
  billBreakdown: string;
  subtotal: string;
  taxLabel: string;
  service: string;
  // Custom Amount
  remainingBalance: string;
  enterAmount: string;
  clear: string;
  payAmount: string;
  invalidAmount: string;
  amountTooLow: string;
  amountTooHigh: string;
  
  // Item Selection
  payForItemsTitle: string;
  total: string;
  confirm: string;
  
  // Messages
  comingSoon: string;
  divideEquallySoon: string;
  customAmountSoon: string;
  
  // Welcome
  welcomeTitle: string;
  welcomeDesc: string;
  
  // Loading/Error
  loading: string;
  error: string;
  scanAgain: string;
}

const translations: Record<Language, Translations> = {
  tr: {
    table: 'Masa',
    yourBill: 'HESABIN',
    payYourBill: 'Hesabını öde',
    splitBill: 'Hesabı böl',
    payRemaining: 'Kalanı öde',
    
    splitBillTitle: 'Hesabı böl',
    payForItems: 'Kendi ürünlerini öde',
    divideEqually: 'Eşit böl',
    customAmount: 'Özel tutar öde',
    
    totalAmount: 'Toplam Tutar',
    numberOfPeople: 'Kişi Sayısı',
    perPerson: 'Kişi Başı',
    splitAmong: 'kişi arasında eşit bölünecek',
    billBreakdown: 'Hesap Detayı',
    subtotal: 'Ara Toplam',
    taxLabel: 'Vergi',
    service: 'Servis',
    proceedToPayment: 'Ödemeye Geç',
    
    remainingBalance: 'Kalan Bakiye',
    enterAmount: 'Tutar Girin',
    clear: 'Temizle',
    payAmount: 'Öde',
    invalidAmount: 'Lütfen geçerli bir tutar girin',
    amountTooLow: 'Tutar 0\'dan büyük olmalı',
    amountTooHigh: 'Tutar kalan bakiyeden fazla olamaz',
    
    payForItemsTitle: 'Kendi ürünlerini öde',
    total: 'Toplam',
    confirm: 'Onayla',
    
    comingSoon: 'Yakında',
    divideEquallySoon: 'Eşit bölme özelliği yakında eklenecek',
    customAmountSoon: 'Özel tutar özelliği yakında eklenecek',
    
    welcomeTitle: 'QR Ödeme Sistemi',
    welcomeDesc: 'Restoranda QR kodu okutarak ödeme yapın',
    
    loading: 'Hesap yükleniyor...',
    error: 'Bir hata oluştu',
    scanAgain: 'Hesap yüklenemedi. Lütfen QR kodu tekrar okutun.',
  },
  en: {
    table: 'Table',
    yourBill: 'YOUR BILL',
    payYourBill: 'Pay your bill',
    splitBill: 'Split the bill',
    payRemaining: "Pay what's left",
    
    splitBillTitle: 'Split the bill',
    payForItems: 'Pay for your items',
    divideEqually: 'Divide the bill equally',
    customAmount: 'Pay a custom amount',
    
    totalAmount: 'Total Amount',
    numberOfPeople: 'Number of People',
    perPerson: 'Per Person',
    splitAmong: 'people',
    billBreakdown: 'Bill Breakdown',
    subtotal: 'Subtotal',
    taxLabel: 'Tax',
    service: 'Service',
    proceedToPayment: 'Proceed to Payment',
    
    remainingBalance: 'Remaining Balance',
    enterAmount: 'Enter Amount',
    clear: 'Clear',
    payAmount: 'Pay',
    invalidAmount: 'Please enter a valid amount',
    amountTooLow: 'Amount must be greater than 0',
    amountTooHigh: 'Amount cannot exceed remaining balance',
    
    payForItemsTitle: 'Pay for your items',
    total: 'Total',
    confirm: 'Confirm',
    
    comingSoon: 'Coming soon',
    divideEquallySoon: 'Divide equally feature coming soon',
    customAmountSoon: 'Custom amount feature coming soon',
    
    welcomeTitle: 'QR Payment System',
    welcomeDesc: 'Scan QR code at restaurant to pay',
    
    loading: 'Loading bill...',
    error: 'An error occurred',
    scanAgain: 'Could not load bill. Please scan QR code again.',
  },
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: Translations;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>('tr');

  const value = {
    language,
    setLanguage,
    t: translations[language],
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
