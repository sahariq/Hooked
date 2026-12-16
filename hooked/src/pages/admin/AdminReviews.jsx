import { useEffect, useState } from 'react';
import { api } from '../../api/client';
import { Stars } from '../../components/Reviews';

const today = () => new Date().toISOString().slice(0, 10);
const EMPTY = { id: null, product: '', authorName: '', rating: 5, body: '', source: 'instagram', reviewedAt: today(), isPublished: true };
const SOURCES = ['instagram', 'whatsapp', 'website', 'in person', 'other'];

export default function AdminReviews() {
  const [reviews, setReviews] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const reload = () => setReloadKey((k) => k + 1);

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.adminReviews(), api.getProducts({ limit: 200 })])
      .then(([r, p]) => { if (!cancelled) { setReviews(r); setProducts(p); } })
      .catch((err) => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [reloadKey]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  function openEdit(r) {
    setError(null);
    setForm({ ...EMPTY, ...r, product: r.productSlug || '', source: r.source || '' });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const body = {
      product: form.product || null,
      authorName: form.authorName,
      rating: Number(form.rating),
      body: form.body,
      source: form.source || null,
      reviewedAt: form.reviewedAt,
      isPublished: form.isPublished,
    };
    try {
      await (form.id ? api.adminUpdateReview(form.id, body) : api.adminCreateReview(body));
      setForm(null);
      reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function togglePublished(r) {
    setError(null);
    try {
      await api.adminUpdateReview(r.id, { isPublished: !r.isPublished });
    } catch (err) {
      setError(err.message);
    }
    reload();
  }

  async function handleDelete(r) {
    if (!window.confirm(`Delete the review by ${r.authorName}? This can't be undone - use "Hide" to take it off the site instead.`)) return;
    setError(null);
    try {
      await api.adminDeleteReview(r.id);
    } catch (err) {
      setError(err.message);
    }
    reload();
  }

  return (
    <div>
      <div className="admin-header">
        <div>
          <h1>Reviews</h1>
          <p>{reviews.length} review{reviews.length === 1 ? '' : 's'} · product ratings are worked out from these automatically</p>
        </div>
        {!form && <button className="btn btn-solid" onClick={() => { setError(null); setForm({ ...EMPTY, reviewedAt: today() }); }}>+ Add Review</button>}
      </div>

      {error && <p style={{ color: 'var(--cherry-dark)', marginBottom: 14 }}>{error}</p>}

      {form && (
        <form className="admin-product-form" onSubmit={handleSubmit}>
          <label>Product
            <select value={form.product} onChange={set('product')}>
              <option value="">Whole shop (shown on the home page)</option>
              {products.map((p) => <option key={p.id} value={p.slug}>{p.name}</option>)}
            </select>
          </label>
          <label>Customer name (as they'd like it shown)
            <input value={form.authorName} onChange={set('authorName')} required maxLength={80} placeholder="e.g. Ayesha K." />
          </label>
          <label>Rating
            <select value={form.rating} onChange={set('rating')}>
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)}{'☆'.repeat(5 - n)} ({n})</option>)}
            </select>
          </label>
          <label>Where they said it
            <select value={form.source} onChange={set('source')}>
              <option value="">-</option>
              {SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label className="full">Review
            <textarea rows={4} value={form.body} onChange={set('body')} required maxLength={2000} placeholder="Paste their words exactly" />
          </label>
          <label>Date they wrote it
            <input type="date" value={form.reviewedAt} onChange={set('reviewedAt')} required max={today()} />
          </label>
          <label style={{ flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'end' }}>
            <input type="checkbox" checked={form.isPublished} onChange={set('isPublished')} /> Show on the site
          </label>
          <div className="form-actions">
            <button type="button" className="btn" onClick={() => setForm(null)}>Cancel</button>
            <button type="submit" className="btn btn-solid" disabled={saving}>{saving ? 'Saving…' : form.id ? 'Save Changes' : 'Add Review'}</button>
          </div>
        </form>
      )}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Rating</th>
              <th>Review</th>
              <th>For</th>
              <th>Date</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: 30, color: '#7a7161' }}>Loading…</td></tr>
            ) : reviews.length === 0 ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: 30, color: '#7a7161' }}>No reviews yet - add your first one above.</td></tr>
            ) : reviews.map((r) => (
              <tr key={r.id} style={r.isPublished ? undefined : { opacity: 0.55 }}>
                <td>{r.authorName}<br /><span className="admin-subtle">{r.source || ''}{r.isPublished ? '' : ' · hidden'}</span></td>
                <td style={{ whiteSpace: 'nowrap' }}><Stars value={r.rating} /></td>
                <td style={{ maxWidth: 360 }}>{r.body.length > 140 ? `${r.body.slice(0, 140)}…` : r.body}</td>
                <td>{r.productName || <em>Whole shop</em>}</td>
                <td style={{ whiteSpace: 'nowrap' }}>{r.reviewedAt}</td>
                <td>
                  <div className="row-actions">
                    <button onClick={() => openEdit(r)}>Edit</button>
                    <button onClick={() => togglePublished(r)}>{r.isPublished ? 'Hide' : 'Show'}</button>
                    <button onClick={() => handleDelete(r)}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
