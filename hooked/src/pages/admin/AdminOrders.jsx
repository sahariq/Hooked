import { Fragment, useEffect, useState } from 'react';
import { api } from '../../api/client';
import { formatRs, isManualPayment, paymentLabel } from '../../lib/payments';

const STATUSES = ['pending', 'paid', 'in_progress', 'shipped', 'completed', 'cancelled'];
const TO_CHECK = '__payments_to_check';

const awaitingCheck = (o) => isManualPayment(o.paymentMethod) && o.status === 'pending' && o.paymentStatus === 'unpaid' && !!o.paymentClaimedAt;
const awaitingTransfer = (o) => isManualPayment(o.paymentMethod) && o.status === 'pending' && o.paymentStatus === 'unpaid' && !o.paymentClaimedAt;

function PaymentCell({ o }) {
  let state = o.paymentStatus;
  if (awaitingCheck(o)) state = 'to check';
  else if (awaitingTransfer(o)) state = 'waiting for transfer';
  return (
    <>
      {paymentLabel(o.paymentMethod)}
      <br />
      <span className={`pill-status ${o.paymentStatus === 'paid' ? 'paid' : awaitingCheck(o) ? 'pending' : ''}`} style={{ marginTop: 4 }}>
        {state}
      </span>
      {o.paymentReference && <div className="admin-subtle">TID: <strong>{o.paymentReference}</strong></div>}
    </>
  );
}

function OrderDetails({ o }) {
  const a = o.shippingAddress || {};
  return (
    <div className="order-details">
      <div>
        <h4>Ship to</h4>
        <p>
          {o.customerName}<br />
          {[a.line1, a.line2].filter(Boolean).join(', ')}<br />
          {[a.city, a.state, a.zip].filter(Boolean).join(', ')}<br />
          <strong>{a.country || o.countryCode}</strong>
          {a.phone && <><br />Phone: {a.phone}</>}
        </p>
      </div>
      <div>
        <h4>Payment</h4>
        <p>
          {paymentLabel(o.paymentMethod)} · <strong>{formatRs(o.total)}</strong><br />
          {o.paymentReference && <>Transaction ID: <strong>{o.paymentReference}</strong><br /></>}
          {o.paymentSender && <>Sent from: {o.paymentSender}<br /></>}
          {o.paymentClaimedAt && <>Reported: {new Date(o.paymentClaimedAt).toLocaleString()}<br /></>}
          {awaitingTransfer(o) && o.paymentDueAt && <>Released if unpaid by: {new Date(o.paymentDueAt).toLocaleString()}<br /></>}
          {o.paidAt && <>Paid: {new Date(o.paidAt).toLocaleString()}</>}
        </p>
      </div>
      {o.notes && (
        <div>
          <h4>Notes</h4>
          <p>{o.notes}</p>
        </div>
      )}
    </div>
  );
}

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [expanded, setExpanded] = useState(null);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const reload = () => setReloadKey((k) => k + 1);

  useEffect(() => {
    let cancelled = false;
    const params = filter === TO_CHECK ? { awaiting: 'payment' } : { status: filter };
    api.adminOrders(params)
      .then((rows) => { if (!cancelled) setOrders(rows); })
      .catch((err) => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [filter, reloadKey]);

  function changeFilter(value) {
    setLoading(true);
    setFilter(value);
  }

  async function handleStatusChange(id, status) {
    setError(null);
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
    try {
      await api.adminUpdateOrderStatus(id, status);
    } catch (err) {
      setError(err.message);
    }
    reload();
  }

  async function handlePayment(o, action) {
    const question = action === 'confirm'
      ? `Confirm you received ${formatRs(o.total)} for ${o.orderNumber}? The customer will get a confirmation email.`
      : `Mark the payment for ${o.orderNumber} as not received? The customer will be asked to check their transaction ID.`;
    if (!window.confirm(question)) return;
    setBusy(o.id);
    setError(null);
    try {
      await (action === 'confirm' ? api.adminConfirmPayment(o.id) : api.adminRejectPayment(o.id));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(null);
      reload();
    }
  }

  return (
    <div>
      <div className="admin-header">
        <div>
          <h1>Orders</h1>
          <p>
            {orders.length} order{orders.length === 1 ? '' : 's'}
            {filter === TO_CHECK ? ' · payments to check' : filter ? ` · ${filter.replace('_', ' ')}` : ''}
          </p>
        </div>
        <select className="status-select" value={filter} onChange={(e) => changeFilter(e.target.value)}>
          <option value="">All orders</option>
          <option value={TO_CHECK}>Payments to check</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>

      {error && <p style={{ color: 'var(--cherry-dark)', marginBottom: 14 }}>{error}</p>}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Order #</th>
              <th>Customer</th>
              <th>Items</th>
              <th>Total</th>
              <th>Payment</th>
              <th>Placed</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: 30, color: '#7a7161' }}>Loading…</td></tr>
            ) : orders.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: 30, color: '#7a7161' }}>
                {filter === TO_CHECK ? 'No payments waiting to be checked.' : 'No orders yet.'}
              </td></tr>
            ) : orders.map((o) => (
              <Fragment key={o.id}>
                <tr>
                  <td>
                    <button type="button" className="order-toggle" onClick={() => setExpanded(expanded === o.id ? null : o.id)} aria-expanded={expanded === o.id}>
                      {expanded === o.id ? '▾' : '▸'} {o.orderNumber}
                    </button>
                  </td>
                  <td>{o.customerName}<br /><span className="admin-subtle">{o.customerEmail}</span></td>
                  <td>{o.itemCount ?? '-'}</td>
                  <td>{formatRs(o.total)}<br /><span className="admin-subtle">{o.countryCode}</span></td>
                  <td>
                    <PaymentCell o={o} />
                    {awaitingCheck(o) && (
                      <div className="row-actions payment-actions">
                        <button type="button" className="confirm" disabled={busy === o.id} onClick={() => handlePayment(o, 'confirm')}>Confirm payment</button>
                        <button type="button" disabled={busy === o.id} onClick={() => handlePayment(o, 'reject')}>Not received</button>
                      </div>
                    )}
                    {awaitingTransfer(o) && (
                      <div className="row-actions payment-actions">
                        <button type="button" disabled={busy === o.id} onClick={() => handlePayment(o, 'confirm')}>Mark as paid</button>
                      </div>
                    )}
                  </td>
                  <td>{new Date(o.createdAt).toLocaleDateString()}</td>
                  <td>
                    <select
                      className="status-select"
                      value={o.status}
                      disabled={o.status === 'cancelled'}
                      onChange={(e) => handleStatusChange(o.id, e.target.value)}
                    >
                      {STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </td>
                </tr>
                {expanded === o.id && (
                  <tr className="order-details-row">
                    <td colSpan={7}><OrderDetails o={o} /></td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
