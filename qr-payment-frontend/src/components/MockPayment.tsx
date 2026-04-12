import { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { CreditCard, CheckCircle, XCircle } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import './MockPayment.css';

export default function MockPayment() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const [processing, setProcessing] = useState(false);

  const amount = searchParams.get('amount') || '0';
  const paymentId = searchParams.get('paymentId') || '';

  const handlePayment = async (success: boolean) => {
    setProcessing(true);

    // Simulate payment processing
    await new Promise(resolve => setTimeout(resolve, 2000));

    const status = success ? 'success' : 'failed';
    navigate(`/payment-result?status=${status}&amount=${amount}&paymentId=${paymentId}`);
  };

  return (
    <div className="mock-payment">
      <div className="payment-content">
        <div className="payment-header">
          <CreditCard size={48} />
          <h1 className="payment-title">
            {language === 'tr' ? 'Test Ödeme Sayfası' : 'Test Payment Page'}
          </h1>
          <p className="payment-subtitle">
            {language === 'tr' 
              ? 'Bu bir test ödeme sayfasıdır. Gerçek ödeme yapılmayacaktır.'
              : 'This is a test payment page. No real payment will be made.'}
          </p>
        </div>

        <div className="payment-details">
          <div className="detail-card">
            <div className="detail-label">
              {language === 'tr' ? 'Ödenecek Tutar' : 'Amount to Pay'}
            </div>
            <div className="detail-amount">₺{parseFloat(amount).toFixed(2)}</div>
          </div>

          <div className="detail-info">
            <div className="info-row">
              <span>{language === 'tr' ? 'İşlem No' : 'Transaction ID'}</span>
              <span className="info-value">{paymentId.slice(0, 12)}...</span>
            </div>
            <div className="info-row">
              <span>{language === 'tr' ? 'Durum' : 'Status'}</span>
              <span className="info-value status-pending">
                {language === 'tr' ? 'Bekliyor' : 'Pending'}
              </span>
            </div>
          </div>
        </div>

        <div className="payment-actions">
          <button 
            className="payment-button success"
            onClick={() => handlePayment(true)}
            disabled={processing}
          >
            <CheckCircle size={20} />
            {processing 
              ? (language === 'tr' ? 'İşleniyor...' : 'Processing...')
              : (language === 'tr' ? 'Ödeme Başarılı (Test)' : 'Payment Success (Test)')
            }
          </button>

          <button 
            className="payment-button failure"
            onClick={() => handlePayment(false)}
            disabled={processing}
          >
            <XCircle size={20} />
            {language === 'tr' ? 'Ödeme Başarısız (Test)' : 'Payment Failed (Test)'}
          </button>

          <button 
            className="payment-button cancel"
            onClick={() => navigate(-1)}
            disabled={processing}
          >
            {language === 'tr' ? 'İptal' : 'Cancel'}
          </button>
        </div>

        <div className="payment-note">
          <strong>{language === 'tr' ? 'Not:' : 'Note:'}</strong>{' '}
          {language === 'tr'
            ? 'Bu test ortamıdır. Gerçek bir ödeme işlemi yapılmayacaktır. Başarılı veya başarısız ödeme senaryolarını test edebilirsiniz.'
            : 'This is a test environment. No real payment will be processed. You can test successful or failed payment scenarios.'}
        </div>
      </div>
    </div>
  );
}
