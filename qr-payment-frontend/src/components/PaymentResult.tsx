import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { CheckCircle, XCircle, Clock, ArrowLeft } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import './PaymentResult.css';

export default function PaymentResult() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const [countdown, setCountdown] = useState(5);

  const status = searchParams.get('status') || 'pending';
  const amount = searchParams.get('amount') || '0';
  const paymentId = searchParams.get('paymentId') || '';

  useEffect(() => {
    if (status === 'success') {
      const timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            navigate('/');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [status, navigate]);

  const getStatusConfig = () => {
    switch (status) {
      case 'success':
        return {
          icon: <CheckCircle size={80} />,
          color: '#22c55e',
          title: language === 'tr' ? 'Ödeme Başarılı!' : 'Payment Successful!',
          message: language === 'tr' 
            ? 'Ödemeniz başarıyla tamamlandı. Teşekkür ederiz!' 
            : 'Your payment has been completed successfully. Thank you!',
        };
      case 'failed':
        return {
          icon: <XCircle size={80} />,
          color: '#ef4444',
          title: language === 'tr' ? 'Ödeme Başarısız' : 'Payment Failed',
          message: language === 'tr'
            ? 'Ödemeniz işlenirken bir hata oluştu. Lütfen tekrar deneyin.'
            : 'An error occurred while processing your payment. Please try again.',
        };
      case 'pending':
      default:
        return {
          icon: <Clock size={80} />,
          color: '#f59e0b',
          title: language === 'tr' ? 'Ödeme Bekleniyor' : 'Payment Pending',
          message: language === 'tr'
            ? 'Ödemeniz işleniyor. Lütfen bekleyin...'
            : 'Your payment is being processed. Please wait...',
        };
    }
  };

  const config = getStatusConfig();

  return (
    <div className="payment-result">
      <div className="result-content">
        <div className="result-icon" style={{ color: config.color }}>
          {config.icon}
        </div>

        <h1 className="result-title">{config.title}</h1>
        <p className="result-message">{config.message}</p>

        <div className="result-details">
          <div className="detail-row">
            <span className="detail-label">
              {language === 'tr' ? 'Tutar' : 'Amount'}
            </span>
            <span className="detail-value">₺{parseFloat(amount).toFixed(2)}</span>
          </div>
          {paymentId && (
            <div className="detail-row">
              <span className="detail-label">
                {language === 'tr' ? 'İşlem No' : 'Transaction ID'}
              </span>
              <span className="detail-value">{paymentId.slice(0, 8)}...</span>
            </div>
          )}
        </div>

        {status === 'success' && (
          <div className="countdown">
            {language === 'tr' 
              ? `${countdown} saniye sonra ana sayfaya yönlendirileceksiniz...`
              : `Redirecting to home page in ${countdown} seconds...`
            }
          </div>
        )}

        <div className="result-actions">
          {status === 'failed' && (
            <button className="action-button primary" onClick={() => navigate(-1)}>
              <ArrowLeft size={20} />
              {language === 'tr' ? 'Tekrar Dene' : 'Try Again'}
            </button>
          )}
          <button className="action-button secondary" onClick={() => navigate('/')}>
            {language === 'tr' ? 'Ana Sayfaya Dön' : 'Back to Home'}
          </button>
        </div>
      </div>
    </div>
  );
}
