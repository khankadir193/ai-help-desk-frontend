import { useState } from 'react';
import { useAuth } from '../../auth/hooks/useAuth';
import { useSubmitTicketRating } from '../hooks/useTickets';
import { getErrorMessage } from '../../../utils/errorHandler';
import './TicketCsatCard.css';

export default function TicketCsatCard({ ticket }) {
  const { user, role } = useAuth();
  const submitRating = useSubmitTicketRating();
  const [errorMsg, setErrorMsg] = useState('');

  if (!ticket) return null;

  const isCustomer = role === 'CUSTOMER';
  const isOwner = String(ticket.customer_id ?? ticket.customer?.id ?? '') === String(user?.id ?? '');
  const isFinished = ticket.status === 'RESOLVED' || ticket.status === 'CLOSED';

  if (!isCustomer || !isOwner || !isFinished) {
    return null;
  }

  const existingRating = ticket.customer_rating;

  const handleRate = async (stars) => {
    if (submitRating.isPending || existingRating) return;
    setErrorMsg('');
    try {
      await submitRating.mutateAsync({ id: ticket.id, rating: stars });
    } catch (err) {
      setErrorMsg(getErrorMessage(err) || 'Could not save your rating.');
    }
  };

  return (
    <section className="ticket-csat-card" aria-label="Customer satisfaction rating">
      {existingRating ? (
        <div className="ticket-csat-card__submitted">
          <span className="ticket-csat-card__title">Thanks for your feedback</span>
          <span className="ticket-csat-card__score" aria-label={`Rated ${existingRating.rating} out of 5 stars`}>
            {'★'.repeat(existingRating.rating)}
            {'☆'.repeat(Math.max(0, 5 - existingRating.rating))} ({existingRating.rating}/5)
          </span>
        </div>
      ) : (
        <>
          <div className="ticket-csat-card__header">
            <h3 className="ticket-csat-card__title">How was our support?</h3>
            <p className="ticket-csat-card__sub">Select a rating from 1 to 5 stars.</p>
          </div>
          {errorMsg && (
            <p className="ticket-csat-card__error" role="alert">
              {errorMsg}
            </p>
          )}
          <div className="ticket-csat-card__stars" role="group" aria-label="Rate support from 1 to 5 stars">
            {[1, 2, 3, 4, 5].map((stars) => (
              <button
                key={stars}
                type="button"
                className="ticket-csat-card__star-btn"
                onClick={() => handleRate(stars)}
                disabled={submitRating.isPending}
                aria-label={`Rate ${stars} out of 5`}
              >
                <span aria-hidden="true">★</span> {stars}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
