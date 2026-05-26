'use client';

import { useBooking } from './BookingProvider';

// STUB (WP-F заменит на полный 6-шаговый флоу: Servizio→Operatore→Data→Ora→Dati→Fatto,
// вызовы /api/availability и /api/bookings, экран Done со ссылкой управления).
export function BookingModal() {
  const { open, close, serviceSlug, barberSlug } = useBooking();
  if (!open) return null;

  return (
    <div className="modal open" onClick={close} role="dialog" aria-modal="true">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>
            Prenota <small>online · 60 secondi</small>
          </h3>
          <button className="close-x" onClick={close} aria-label="Chiudi">
            ✕
          </button>
        </div>
        <div className="modal-body">
          <h4>Booking flow — placeholder (WP-F)</h4>
          <p className="body">
            Qui andrà il flusso di prenotazione completo.
            {serviceSlug ? ` · servizio: ${serviceSlug}` : ''}
            {barberSlug ? ` · operatore: ${barberSlug}` : ''}
          </p>
        </div>
      </div>
    </div>
  );
}
