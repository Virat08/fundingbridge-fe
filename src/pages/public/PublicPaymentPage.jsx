import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Lock, CheckCircle2, ShieldCheck, Copy, Check, ExternalLink, AlertCircle, Smartphone } from 'lucide-react';
import QRCode from 'qrcode';
import api from '../../services/api';
import BrandLogo from '../../components/common/BrandLogo';
import { formatINR, formatISTDate } from '../../utils/formatters';

function loadRazorpayCheckoutScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function PublicPaymentPage() {
  const { requestId } = useParams();
  const [searchParams] = useSearchParams();
  const sig = searchParams.get('sig') || '';

  const [info, setInfo] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [paying, setPaying] = useState(false);
  const [copiedField, setCopiedField] = useState('');

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/public/payment-requests/${encodeURIComponent(requestId)}`, {
        params: { sig },
      });
      const data = res.data.data;
      setInfo(data);
      if (data?.bankDetails?.upiId && data?.amount) {
        const upiUri = `upi://pay?pa=${encodeURIComponent(data.bankDetails.upiId)}&pn=${encodeURIComponent(data.bankDetails.accountName || 'FundingBridge')}&am=${data.amount}&cu=INR&tn=${encodeURIComponent(data.requestId)}`;
        QRCode.toDataURL(upiUri, { margin: 1, width: 180, color: { dark: '#0F2547', light: '#FFFFFF' } })
          .then((url) => setQrDataUrl(url))
          .catch(() => setQrDataUrl(''));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load this payment link. Please request a fresh link from your advisor.');
    } finally {
      setLoading(false);
    }
  }, [requestId, sig]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const copyValue = (key, val) => {
    if (!val) return;
    navigator.clipboard?.writeText(String(val));
    setCopiedField(key);
    setTimeout(() => setCopiedField(''), 1500);
  };

  const handleRazorpayCheckout = async () => {
    if (!info || info.status === 'Paid') return;
    setPaying(true);
    setError('');
    try {
      const scriptReady = await loadRazorpayCheckoutScript();
      if (!scriptReady) {
        setError('Unable to load Razorpay Checkout right now. You may pay using the locked UPI QR or bank transfer details below.');
        setPaying(false);
        return;
      }
      const orderRes = await api.post(`/public/payment-requests/${encodeURIComponent(requestId)}/razorpay-order`, { sig });
      const ord = orderRes.data.data;

      const rzp = new window.Razorpay({
        key: ord.keyId,
        amount: ord.amount,
        currency: ord.currency || 'INR',
        name: info.companyProfile?.companyName || 'FundingBridge Business Solutions',
        description: `${info.description} (${info.requestId})`,
        order_id: ord.orderId,
        prefill: ord.prefill || {},
        theme: { color: '#0B6B82' },
        handler: async (response) => {
          try {
            await api.post(`/public/payment-requests/${encodeURIComponent(requestId)}/verify-razorpay`, {
              sig: ord.sig || sig,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            await loadDetails();
          } catch (vErr) {
            setError(vErr.response?.data?.message || 'Payment verification error. Please contact your advisor.');
          }
        },
      });
      rzp.open();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to initiate Razorpay payment');
    } finally {
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-sm font-medium text-slate-500">Loading verified payment request...</div>
      </div>
    );
  }

  if (error && !info) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm space-y-3">
          <AlertCircle className="h-10 w-10 text-rose-500 mx-auto" />
          <h1 className="text-lg font-bold text-slate-900">Payment Link Unavailable</h1>
          <p className="text-xs text-slate-600 leading-relaxed">{error}</p>
        </div>
      </div>
    );
  }

  const isPaid = info?.status === 'Paid';
  const isClosed = ['Cancelled', 'Expired'].includes(info?.status);
  const upiUri = info?.bankDetails?.upiId
    ? `upi://pay?pa=${encodeURIComponent(info.bankDetails.upiId)}&pn=${encodeURIComponent(info.bankDetails.accountName || 'FundingBridge')}&am=${info.amount}&cu=INR&tn=${encodeURIComponent(info.requestId)}`
    : '';

  return (
    <div className="min-h-screen bg-slate-100 py-8 px-4">
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          {/* Header */}
          <div className="bg-[#0F2547] text-white px-6 py-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs uppercase tracking-widest text-amber-300 font-bold">Official Payment Portal</div>
              <h1 className="text-base sm:text-lg font-extrabold mt-0.5">{info.companyProfile?.companyName}</h1>
              <div className="text-[11px] text-slate-300 font-mono mt-0.5">Ref: {info.requestId}</div>
            </div>
            <div className="bg-white rounded-lg px-3 py-1.5">
              <BrandLogo darkBg={false} />
            </div>
          </div>

          <div className="p-6 space-y-5">
            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</div>
            )}

            {/* Status Banner */}
            {isPaid ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex items-center gap-3">
                <CheckCircle2 className="h-7 w-7 text-emerald-600 shrink-0" />
                <div>
                  <div className="text-sm font-bold text-emerald-900">Payment Completed & Verified</div>
                  <div className="text-xs text-emerald-700">
                    Amount {formatINR(info.amount)} settled{info.paidAt ? ` on ${formatISTDate(info.paidAt, true)}` : ''}. Thank you for your payment!
                  </div>
                </div>
              </div>
            ) : isClosed ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
                <strong>Payment Request {info.status}:</strong> This payment link is no longer active. Please contact FundingBridge for a fresh link.
              </div>
            ) : null}

            {/* Client & Service Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs">
              <div>
                <div className="text-slate-400 uppercase font-semibold text-[10px]">Client / Organization</div>
                <div className="font-bold text-slate-900 text-sm mt-0.5">{info.clientName}</div>
                {info.contactPerson && <div className="text-slate-600">Attn: {info.contactPerson}</div>}
              </div>
              <div>
                <div className="text-slate-400 uppercase font-semibold text-[10px]">Service / Purpose</div>
                <div className="font-semibold text-slate-900 mt-0.5">{info.description}</div>
                {info.expiresAt && !isPaid && (
                  <div className="text-slate-500 mt-0.5">Valid until: {formatISTDate(info.expiresAt)}</div>
                )}
              </div>
            </div>

            {/* Locked Non-Editable Amount Box */}
            <div className="rounded-xl border-2 border-[#0B6B82]/30 bg-teal-50/30 p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#0B6B82] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                  <Lock className="h-3 w-3" /> Fixed CRM Amount (Non-Editable)
                </div>
                <div className="mt-2 text-3xl font-extrabold text-slate-900">{formatINR(info.amount)}</div>
                <div className="mt-1 text-xs text-slate-600 space-x-2">
                  <span>Base Fee: {formatINR(info.baseAmount)}</span>
                  {Number(info.discountAmount) > 0 && <span>· Discount: -{formatINR(info.discountAmount)}</span>}
                  <span>· {Number(info.gstPercent) > 0 ? `GST (${info.gstPercent}%): ${formatINR(info.gstAmount)}` : 'Without GST (0%)'}</span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-white border border-emerald-200 rounded-lg px-3 py-2">
                <ShieldCheck className="h-4 w-4" /> Locked by FundingBridge CRM
              </div>
            </div>

            {!isPaid && !isClosed && (
              <div className="space-y-4">
                {info.razorpayApiEnabled ? (
                  <button
                    type="button"
                    disabled={paying}
                    onClick={handleRazorpayCheckout}
                    className="w-full rounded-xl bg-[#0B6B82] hover:bg-[#09596d] text-white font-bold py-3.5 px-5 text-sm shadow-sm transition flex items-center justify-center gap-2"
                  >
                    <Lock className="h-4 w-4" />
                    {paying ? 'Opening Secure Razorpay Checkout...' : `Pay Fixed Amount ${formatINR(info.amount)} via Razorpay`}
                  </button>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Fixed-Amount UPI QR Code */}
                    <div className="rounded-xl border border-slate-200 p-4 flex flex-col items-center text-center space-y-2.5 bg-white">
                      <div className="text-xs font-bold uppercase text-[#0B6B82]">Scan to Pay Exact {formatINR(info.amount)}</div>
                      {qrDataUrl && (
                        <img src={qrDataUrl} alt="Locked Amount UPI QR" className="h-40 w-40 border border-slate-200 rounded-lg p-1 bg-white" />
                      )}
                      <p className="text-[11px] text-slate-500">
                        Amount <strong>{formatINR(info.amount)}</strong> is auto-filled and locked in GPay / PhonePe / Paytm / BHIM.
                      </p>
                      {upiUri && (
                        <a
                          href={upiUri}
                          className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold py-2 px-3 text-xs transition"
                        >
                          <Smartphone className="h-4 w-4" /> Open UPI App ({formatINR(info.amount)})
                        </a>
                      )}
                    </div>

                    {/* Razorpay Link + Bank Transfer Details */}
                    <div className="rounded-xl border border-slate-200 p-4 space-y-3 bg-slate-50/50 text-xs">
                      <div className="space-y-1.5">
                        <div className="font-bold uppercase text-slate-700">Official Razorpay.me Link (Card / NetBanking / UPI)</div>
                        <a
                          href={info.razorpayMeFallbackUrl || 'https://razorpay.me/@fundingbridgebusinesssolution'}
                          target="_blank"
                          rel="noreferrer"
                          className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0B6B82] hover:bg-[#09596d] text-white font-bold py-2.5 px-3 text-xs transition"
                        >
                          <ExternalLink className="h-4 w-4" /> Pay {formatINR(info.amount)} via Razorpay.me
                        </a>
                        <div className="flex items-center justify-between gap-2 text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded p-2">
                          <span>
                            Enter exact amount <strong>{formatINR(info.amount)}</strong> on Razorpay.me
                          </span>
                          <button
                            type="button"
                            onClick={() => copyValue('amt', String(info.amount))}
                            className="shrink-0 inline-flex items-center gap-1 rounded bg-white border border-amber-300 px-2 py-0.5 text-[10px] font-bold text-amber-900 hover:bg-amber-100"
                          >
                            {copiedField === 'amt' ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                            {copiedField === 'amt' ? 'Copied' : 'Copy Amount'}
                          </button>
                        </div>
                      </div>

                      <div className="border-t border-slate-200 pt-2.5 space-y-1.5">
                        <div className="font-bold uppercase text-slate-700">Bank Transfer (NEFT / IMPS / RTGS)</div>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500">Account No:</span>
                          <button type="button" onClick={() => copyValue('acc', info.bankDetails?.accountNumber)} className="font-mono font-bold text-slate-900 inline-flex items-center gap-1 hover:text-[#0B6B82]">
                            {info.bankDetails?.accountNumber}
                            {copiedField === 'acc' ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3 text-slate-400" />}
                          </button>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500">IFSC Code:</span>
                          <button type="button" onClick={() => copyValue('ifsc', info.bankDetails?.ifsc)} className="font-mono font-bold text-slate-900 inline-flex items-center gap-1 hover:text-[#0B6B82]">
                            {info.bankDetails?.ifsc}
                            {copiedField === 'ifsc' ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3 text-slate-400" />}
                          </button>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Bank:</span>
                          <span className="font-semibold text-slate-800">{info.bankDetails?.bankName}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Account Name:</span>
                          <span className="font-semibold text-slate-800 text-right max-w-[180px] truncate">{info.bankDetails?.accountName}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="text-center text-[11px] text-slate-500 pt-1">
                  After completing payment, please share your transaction reference or screenshot with your FundingBridge advisor.
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
