import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useParams } from 'react-router-dom';
import { LanguageProvider, useLanguage } from './contexts/LanguageContext';
import BillView from './components/BillView';
import SplitOptions from './components/SplitOptions';
import ItemSelection from './components/ItemSelection';
import DivideEqually from './components/DivideEqually';
import CustomAmount from './components/CustomAmount';
import MockPayment from './components/MockPayment';
import PaymentResult from './components/PaymentResult';
import LanguageSwitcher from './components/LanguageSwitcher';
import { qrApi } from './services/api';
import type { Bill, PaymentType } from './types';
import './App.css';

function PaymentFlow() {
  const { qrToken } = useParams<{ qrToken: string }>();
  const { t } = useLanguage();
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [bill, setBill] = useState<Bill | null>(null);
  const [view, setView] = useState<'bill' | 'split' | 'items' | 'divide' | 'custom'>('bill');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const initSession = async (): Promise<void> => {
      if (!qrToken) {
        setError(t.error);
        setLoading(false);
        return;
      }

      try {
        const session = await qrApi.scanQR(qrToken);
        setSessionToken(session.token);

        const billData = await qrApi.getBill(session.token, session.billId);
        setBill(billData);
      } catch (err) {
        setError(t.scanAgain);
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    initSession();
  }, [qrToken, t]);

  const handlePayRemaining = async (): Promise<void> => {
    if (!sessionToken || !bill) return;

    try {
      const paymentRequest = {
        sessionToken,
        billId: bill.id,
        amount: bill.remainingBalance,
        paymentType: 'FULL' as PaymentType,
        idempotencyKey: crypto.randomUUID(),
      };

      const result = await qrApi.initiatePayment(paymentRequest);
      
      // Redirect to mock payment page for testing
      const params = new URLSearchParams({
        amount: result.amount,
        paymentId: result.paymentId,
        sessionToken: sessionToken,
      });
      window.location.href = `/mock-payment?${params.toString()}`;
    } catch (err) {
      setError(t.error);
      console.error(err);
    }
  };

  const handleDivideConfirm = async (
    numberOfPeople: number,
    amountPerPerson: number
  ): Promise<void> => {
    if (!sessionToken || !bill) return;

    try {
      const paymentRequest = {
        sessionToken,
        billId: bill.id,
        amount: amountPerPerson,
        paymentType: 'SPLIT_EQUALLY' as PaymentType,
        numberOfPeople,
        idempotencyKey: crypto.randomUUID(),
      };

      const result = await qrApi.initiatePayment(paymentRequest);
      
      // Redirect to mock payment page for testing
      const params = new URLSearchParams({
        amount: result.amount,
        paymentId: result.paymentId,
        sessionToken: sessionToken,
      });
      window.location.href = `/mock-payment?${params.toString()}`;
    } catch (err) {
      setError(t.error);
      console.error(err);
    }
  };

  const handleCustomAmountConfirm = async (amount: number): Promise<void> => {
    if (!sessionToken || !bill) return;

    try {
      const paymentRequest = {
        sessionToken,
        billId: bill.id,
        amount,
        paymentType: 'CUSTOM_AMOUNT' as PaymentType,
        idempotencyKey: crypto.randomUUID(),
      };

      const result = await qrApi.initiatePayment(paymentRequest);
      
      // Redirect to mock payment page for testing
      const params = new URLSearchParams({
        amount: result.amount,
        paymentId: result.paymentId,
        sessionToken: sessionToken,
      });
      window.location.href = `/mock-payment?${params.toString()}`;
    } catch (err) {
      setError(t.error);
      console.error(err);
    }
  };

  const handleItemsConfirm = async (
    selectedItems: Array<{ itemId: string; quantity: number }>
  ): Promise<void> => {
    if (!sessionToken || !bill) return;

    try {
      let totalAmount = 0;
      selectedItems.forEach(({ itemId, quantity }) => {
        const item = bill.items.find((i) => i.id === itemId);
        if (item) {
          totalAmount += (item.totalPrice / item.quantity) * quantity;
        }
      });

      const paymentRequest = {
        sessionToken,
        billId: bill.id,
        amount: totalAmount,
        paymentType: 'SELECTED_ITEMS' as PaymentType,
        selectedItems,
        idempotencyKey: crypto.randomUUID(),
      };

      const result = await qrApi.initiatePayment(paymentRequest);
      
      // Redirect to mock payment page for testing
      const params = new URLSearchParams({
        amount: result.amount,
        paymentId: result.paymentId,
        sessionToken: sessionToken,
      });
      window.location.href = `/mock-payment?${params.toString()}`;
    } catch (err) {
      setError(t.error);
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <LanguageSwitcher />
        <div className="spinner"></div>
        <p>{t.loading}</p>
      </div>
    );
  }

  if (error || !bill) {
    return (
      <div className="error-screen">
        <LanguageSwitcher />
        <p>{error || t.error}</p>
      </div>
    );
  }

  return (
    <>
      <LanguageSwitcher />
      {view === 'bill' && (
        <BillView
          bill={bill}
          onSplitBill={() => setView('split')}
          onPayRemaining={handlePayRemaining}
        />
      )}
      {view === 'split' && (
        <SplitOptions
          onBack={() => setView('bill')}
          onPayForItems={() => setView('items')}
          onDivideEqually={() => setView('divide')}
          onCustomAmount={() => setView('custom')}
        />
      )}
      {view === 'items' && (
        <ItemSelection
          bill={bill}
          onBack={() => setView('split')}
          onConfirm={handleItemsConfirm}
        />
      )}
      {view === 'divide' && (
        <DivideEqually
          bill={bill}
          onBack={() => setView('split')}
          onConfirm={handleDivideConfirm}
        />
      )}
      {view === 'custom' && (
        <CustomAmount
          bill={bill}
          onBack={() => setView('split')}
          onConfirm={handleCustomAmountConfirm}
        />
      )}
    </>
  );
}

function WelcomeScreen() {
  const { t } = useLanguage();
  
  return (
    <div className="welcome-screen">
      <LanguageSwitcher />
      <h1>{t.welcomeTitle}</h1>
      <p>{t.welcomeDesc}</p>
    </div>
  );
}

function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/pay/:qrToken" element={<PaymentFlow />} />
          <Route path="/mock-payment" element={<MockPayment />} />
          <Route path="/payment-result" element={<PaymentResult />} />
          <Route path="/" element={<WelcomeScreen />} />
        </Routes>
      </BrowserRouter>
    </LanguageProvider>
  );
}

export default App;
