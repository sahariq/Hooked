import { useEffect, useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { api } from '../api/client';
import { formatRs, isManualPayment, paymentLabel } from '../lib/payments';
import Lift from '../components/Lift';
import './OrderConfirmation.css';

function CopyValue({ label, value }) {
  const [copied, setCopied] = useState(false);
  if (!value) return null;
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch { /* clipboard blocked - the value is still selectable */ }
  }
  return (
    <div className="pay-detail">
      <span className="pay-detail-label">{label}</span>
      <span className="pay-detail-value">{value}</span>
      <button type="button" className="pay-copy" onClick={copy} aria-label={`Copy ${label}`}>{copied ? 'Copied' : 'Copy'}</button>
    </div>
  );
}

function PaymentInstructions({ order, token, onClaimed }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const { label, referenceLabel, details } = order.paymentInstructions;
  const canClaim = order.customerEmail !== undefined; // full view = we hold the token or own the order
  const due = order.paymentDueAt ? new Date(order.paymentDueAt) : null;

  async function handleSubmit(e) {
    e.preventDefault();
    const form = new FormData(e.target);
    setSubmitting(true);
    setError(null);
    try {
      const updated = await api.claimPayment(order.id, { reference: form.get('reference'), sender: form.get('sender') || undefined }, token);
      onClaimed(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="pay-block">
      <p>Your order is reserved. To confirm it, send <strong>{formatRs(order.total)}</strong> by {label} to:</p>
      <div className="pay-details">
        <CopyValue label="Account title" value={details.accountTitle} />
        <CopyValue label={order.paymentMethod === 'easypaisa' ? 'Easypaisa number' : 'Account no.'} value={details.accountNumber} />
        <CopyValue label="Bank" value={details.bankName} />
        <CopyValue label="IBAN" value={details.iban} />
        <CopyValue label="SWIFT" value={details.swift} />
        <CopyValue label="Amount" value={String(order.total)} />
        <CopyValue label="Reference / note" value={order.orderNumber} />
      </div>
      {details.notes && <p className="pay-note">{details.notes}</p>}
      {due && <p className="pay-note">Please pay by <strong>{due.toLocaleString()}</strong> Unpaid orders are released after that.</p>}

      {canClaim ? (
        <form className="claim-form" onSubmit={handleSubmit}>
          <p>Sent it? Enter the {referenceLabel} from your receipt so we can match your payment.</p>
          <input name="reference" placeholder={referenceLabel} required minLength={4} maxLength={64} autoComplete="off" />
          <input name="sender" placeholder={order.paymentMethod === 'easypaisa' ? 'Number you sent from (optional)' : 'Account name you sent from (optional)'} maxLength={100} />
          {error && <p className="claim-error">{error}</p>}
          <button type="submit" className="btn btn-solid btn-lg" disabled={submitting}>
            {submitting ? 'Sending…' : "I've sent the payment"}
          </button>
        </form>
      ) : (
        <p className="pay-note">To report your payment, open this order from the link in your email.</p>
      )}
    </div>
  );
}

/** Shown while order emails aren't switched on: this page's link is the customer's only way back to their order. */
function SaveOrderLink({ reportPayment = false }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window !== 'undefined' ? window.location.href : '';
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard blocked: the link is still selectable below */ }
  }
  return (
    <div className="save-link">
      <p><strong>Save this page.</strong> Its link is how you get back to your order{reportPayment ? ' to report your payment and check when it\'s confirmed' : ' to check on it'}.</p>
      <div className="save-link-row">
        <input readOnly value={url} aria-label="Link to this order" onFocus={(e) => e.target.select()} />
        <button type="button" className="btn btn-sm" onClick={copy}>{copied ? 'Copied' : 'Copy link'}</button>
      </div>
    </div>
  );
}

function StatusMessage({ order }) {
  if (order.status === 'cancelled') {
    return (
      <p className="confirm-status">
        {order.paymentStatus === 'expired'
          ? "This order was released because we didn't receive payment in time. You're welcome to order again!"
          : 'This order has been cancelled.'}
      </p>
    );
  }
  if (order.paymentMethod === 'cod') {
    return <p className="confirm-status">We'll collect {formatRs(order.total)} when your order is delivered.</p>;
  }
  if (order.paymentStatus === 'paid') return <p className="confirm-status">Payment received - thank you!</p>;
  if (order.paymentClaimedAt) {
    return (
      <p className="confirm-status">
        Thanks! We're checking your {paymentLabel(order.paymentMethod)} payment
        {order.paymentReference ? <> (ref <strong>{order.paymentReference}</strong>)</> : null}.
        {order.emailUpdates ? " We'll email you as soon as it's confirmed." : ' Check back on this page to see when it\'s confirmed.'}
      </p>
    );
  }
  return null;
}

export default function OrderConfirmation() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || undefined;
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.getOrder(id, token).then(setOrder).catch((err) => setError(err.message));
  }, [id, token]);

  if (error) {
    return <section className="section"><div className="wrap"><p style={{ textAlign: 'center', padding: '80px 0', color: 'var(--cherry-dark)' }}>{error}</p></div></section>;
  }
  if (!order) {
    return <section className="section"><div className="wrap"><p style={{ textAlign: 'center', padding: '80px 0', color: 'var(--plum-2)' }}>Loading…</p></div></section>;
  }

  const awaitingTransfer = isManualPayment(order.paymentMethod) && order.status === 'pending'
    && order.paymentStatus === 'unpaid' && !order.paymentClaimedAt && order.paymentInstructions;

  return (
    <section className="section confirm-page">
      <div className="wrap">
        <div className="confirm-card">
          <Lift as="h1" lines={[awaitingTransfer ? 'Almost there!' : order.status === 'cancelled' ? 'Order cancelled' : 'Thank you!']} />
          <p className="confirm-order-number">Order <strong>{order.orderNumber}</strong>, paying by {paymentLabel(order.paymentMethod)}</p>

          {awaitingTransfer
            ? <PaymentInstructions order={order} token={token} onClaimed={setOrder} />
            : <StatusMessage order={order} />}

          <div className="confirm-items">
            {order.items.map((item, i) => (
              <div className="confirm-item" key={i}>
                <span>{item.name}{item.color ? ` (${item.color})` : ''} × {item.qty}</span>
                <span>{formatRs(item.price * item.qty)}</span>
              </div>
            ))}
          </div>

          <div className="confirm-totals">
            <div><span>Subtotal</span><span>{formatRs(order.subtotal)}</span></div>
            <div><span>Shipping</span><span>{formatRs(order.shipping)}</span></div>
            <div className="total"><span>Total</span><span>{formatRs(order.total)}</span></div>
          </div>

          {order.customerEmail && (order.emailUpdates
            ? <p className="confirm-email">We've emailed your order details to <strong>{order.customerEmail}</strong>.</p>
            : <SaveOrderLink reportPayment={isManualPayment(order.paymentMethod) && order.paymentStatus !== 'paid' && order.status !== 'cancelled'} />)}
          <Link to="/shop" className="btn">Keep shopping</Link>
        </div>
      </div>
    </section>
  );
}
