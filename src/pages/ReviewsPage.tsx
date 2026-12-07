import React, { useMemo, useState } from 'react';
import { useSite } from '../context/SiteContext';
import { useReviews } from '../hooks/useCatalog';
import { submitPublicReview } from '../lib/api';
import { formatDate } from '../utils/format';
import PageMeta from '../components/PageMeta';

export default function ReviewsPage() {
  const { settings, rooms } = useSite();
  const { reviews, loading, error, reload } = useReviews(false);
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [customerName, setCustomerName] = useState('');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [consent, setConsent] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const categories = useMemo(
    () => [
      'All',
      ...Array.from(
        new Set(reviews.map((r) => r.project_or_category).filter(Boolean) as string[])
      ),
    ],
    [reviews]
  );

  const shown = useMemo(
    () =>
      categoryFilter === 'All'
        ? reviews
        : reviews.filter((r) => r.project_or_category === categoryFilter),
    [reviews, categoryFilter]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(false);
    if (!customerName.trim() || !reviewText.trim()) {
      setSubmitError('Please fill in your name and your review.');
      return;
    }

    setSubmitting(true);
    try {
      await submitPublicReview({
        customer_name: customerName.trim(),
        has_name_consent: consent,
        location: location.trim() || undefined,
        project_or_category: category.trim() || undefined,
        review_text: reviewText.trim(),
      });
      setSubmitSuccess(true);
      setCustomerName('');
      setLocation('');
      setCategory('');
      setReviewText('');
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to submit review right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageMeta
        title={`Customer Experiences & Reviews — ${settings.business_name}`}
        description="Read verified homeowner feedback shared with consent and submit your own experience with KJL Furniture."
      />

      <section className="page-banner">
        <div className="container">
          <div className="eyebrow">
            <span className="eyebrow__line" />
            <span>Client Reflections</span>
          </div>
          <h1>
            Built on Trust. <em>Remembered for Generations.</em>
          </h1>
          <p>
            Every review below is genuine homeowner feedback approved for publication with client
            consent.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {categories.length > 1 && (
            <div className="filter-pills">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`pill ${categoryFilter === cat ? 'is-active' : ''}`}
                  onClick={() => setCategoryFilter(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {error ? (
            <div className="state-panel">
              <h3>Unable to Load Reviews</h3>
              <p>{error}</p>
              <button type="button" className="btn btn--walnut" onClick={() => void reload()}>
                Retry
              </button>
            </div>
          ) : loading ? (
            <div className="state-panel">
              <p>Loading customer reviews…</p>
            </div>
          ) : shown.length === 0 ? (
            <div className="state-panel" style={{ marginBottom: 48 }}>
              <h3>No Published Customer Reviews Yet</h3>
              <p>
                We publish only authentic customer reviews approved by our team — never fabricated
                testimonials. If KJL Furniture has crafted pieces for your home, we welcome your
                feedback below.
              </p>
            </div>
          ) : (
            <div className="reviews-grid" style={{ marginBottom: 56 }}>
              {shown.map((rev) => (
                <article className="review-card" key={rev.id}>
                  {rev.photo_url && (
                    <div className="review-card__photo">
                      <img
                        src={rev.photo_url}
                        alt={`Furniture crafted for ${rev.customer_name}`}
                        loading="lazy"
                      />
                    </div>
                  )}
                  <p className="review-card__quote">“{rev.review_text}”</p>
                  <div className="review-card__foot">
                    <div>
                      <div className="review-card__author">
                        {rev.has_name_consent ? rev.customer_name : 'Verified Homeowner'}
                      </div>
                      <div className="review-card__meta">
                        {[rev.project_or_category, rev.location].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                    {rev.review_date && (
                      <span className="review-card__meta">{formatDate(rev.review_date)}</span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Genuine Review Submission Form */}
          <div className="container--narrow" style={{ marginInline: 'auto' }}>
            <form className="enquiry-panel" onSubmit={handleSubmit} style={{ display: 'grid', gap: 18 }}>
              <div>
                <h2 style={{ fontSize: '2rem', marginBottom: 6 }}>Share Your Experience</h2>
                <p style={{ color: 'var(--muted)', fontSize: '0.92rem' }}>
                  Submissions are reviewed by our team before appearing publicly.
                </p>
              </div>

              <div className="form-grid-2">
                <div className="field">
                  <label className="field__label" htmlFor="rev-name">
                    Your Name *
                  </label>
                  <input
                    id="rev-name"
                    className="input"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label className="field__label" htmlFor="rev-loc">
                    City / Neighbourhood (Optional)
                  </label>
                  <input
                    id="rev-loc"
                    className="input"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Navi Mumbai"
                  />
                </div>
              </div>

              <div className="field">
                <label className="field__label" htmlFor="rev-cat">
                  Room or Furniture Category (Optional)
                </label>
                <input
                  id="rev-cat"
                  list="review-cats"
                  className="input"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="e.g. Bedroom Wardrobe, Dining Table, Living Room"
                />
                <datalist id="review-cats">
                  {rooms.map((r) => (
                    <option key={r.id} value={r.name} />
                  ))}
                </datalist>
              </div>

              <div className="field">
                <label className="field__label" htmlFor="rev-text">
                  Your Review *
                </label>
                <textarea
                  id="rev-text"
                  className="textarea"
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  placeholder="Tell us about your furniture, sizing experience, finish, and craftsmanship…"
                  required
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.9rem' }}>
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                />
                <span>I give permission to display my name alongside this review.</span>
              </label>

              {submitSuccess && (
                <div className="notice-banner notice-banner--success">
                  Thank you — your review has been submitted and is awaiting approval by our team.
                </div>
              )}
              {submitError && (
                <div className="notice-banner notice-banner--error">{submitError}</div>
              )}

              <button type="submit" className="btn btn--walnut" disabled={submitting}>
                {submitting ? 'Submitting…' : 'Submit Review for Approval'}
              </button>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
