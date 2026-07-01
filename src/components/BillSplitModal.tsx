import { useState, type FormEvent } from 'react';
import { Modal } from './Modal';
import { setBill, markPaid } from '../services/sessionService';
import type { Session, Member } from '../types';

interface Props {
  session: Session;
  members: Member[];
  currentUid: string;
  isHost: boolean;
  onClose: () => void;
}

function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('91') && digits.length === 12) return digits;
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

function buildWhatsAppMessage(name: string, amount: number, restaurant: string, upiId: string): string {
  const amountStr = `₹${amount.toFixed(2)}`;
  const parts = [
    `Hey ${name}! 🍽️`,
    `Your share for today's lunch at *${restaurant}* is *${amountStr}*.`,
    upiId ? `Please pay on UPI: *${upiId}*` : '',
    'Thanks! — via Kya Khayein',
  ];
  return parts.filter(Boolean).join('\n');
}

export function BillSplitModal({ session, members, currentUid, isHost, onClose }: Props) {
  const [total, setTotal] = useState(session.bill?.total?.toString() ?? '');
  const [upiId, setUpiId] = useState(session.bill?.upiId ?? '');
  const [saving, setSaving] = useState(false);

  const bill = session.bill;
  const restaurantName = session.winner?.name ?? session.groupName;
  const perPerson = bill?.perPerson ?? (total ? Math.round((parseFloat(total) / members.length) * 100) / 100 : 0);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    const t = parseFloat(total);
    if (!t || isNaN(t)) return;
    setSaving(true);
    try {
      await setBill(session.id, t, members.length, upiId.trim());
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePaid(member: Member) {
    await markPaid(session.id, member.uid, !member.paid);
  }

  function waLink(member: Member): string {
    const msg = buildWhatsAppMessage(member.name, perPerson, restaurantName, upiId || bill?.upiId || '');
    return `https://wa.me/${normalizePhone(member.phone)}?text=${encodeURIComponent(msg)}`;
  }

  const paidCount = members.filter((m) => m.paid).length;

  return (
    <Modal title="Split Bill" onClose={onClose}>
      {/* Setup form — host only, or re-edit */}
      {(isHost || !bill) && (
        <form onSubmit={handleSave} style={{ marginBottom: 20 }}>
          <label htmlFor="bill-total">Total bill amount (₹)</label>
          <input
            id="bill-total"
            type="number"
            inputMode="decimal"
            value={total}
            onChange={(e) => setTotal(e.target.value)}
            placeholder="e.g. 1500"
            min="1"
            step="0.01"
          />
          <label htmlFor="bill-upi">Your UPI ID (optional)</label>
          <input
            id="bill-upi"
            value={upiId}
            onChange={(e) => setUpiId(e.target.value)}
            placeholder="e.g. rahul@upi or 9876543210@paytm"
          />
          {total && (
            <div style={{
              background: 'var(--accent-soft)',
              border: '1px solid rgba(192,211,253,0.2)',
              borderRadius: 12,
              padding: '12px 14px',
              marginBottom: 14,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}>
              <span className="muted" style={{ fontSize: 13 }}>Per person ({members.length} people)</span>
              <span style={{ fontWeight: 800, fontSize: 20, color: 'var(--accent)' }}>₹{perPerson.toFixed(2)}</span>
            </div>
          )}
          <button type="submit" disabled={saving || !total}>
            {saving ? 'Saving…' : bill ? 'Update bill' : 'Set bill'}
          </button>
        </form>
      )}

      {bill && (
        <>
          {/* Summary */}
          <div style={{
            background: 'var(--card-raised)',
            borderRadius: 14,
            padding: '14px 16px',
            marginBottom: 20,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
            <div>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 2 }}>Total bill</div>
              <div style={{ fontWeight: 800, fontSize: 22 }}>₹{bill.total.toFixed(2)}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 2 }}>Per person</div>
              <div style={{ fontWeight: 800, fontSize: 22, color: 'var(--accent)' }}>₹{bill.perPerson.toFixed(2)}</div>
            </div>
          </div>

          {/* Paid progress */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--muted)', marginBottom: 6 }}>
              <span>Settled</span>
              <span style={{ fontWeight: 700, color: paidCount === members.length ? 'var(--green)' : 'var(--text)' }}>
                {paidCount}/{members.length}
              </span>
            </div>
            <div style={{ height: 6, background: 'var(--border)', borderRadius: 100, overflow: 'hidden' }}>
              <div style={{
                height: '100%',
                width: `${(paidCount / members.length) * 100}%`,
                background: 'var(--green)',
                borderRadius: 100,
                transition: 'width 0.4s ease',
              }} />
            </div>
          </div>

          {/* Member list */}
          {members.map((m) => {
            const isMe = m.uid === currentUid;
            return (
              <div key={m.uid} style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 0',
                borderBottom: '1px solid var(--border)',
              }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>
                    {m.name} {isMe && <span style={{ color: 'var(--muted)', fontSize: 12 }}>(you)</span>}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>₹{bill.perPerson.toFixed(2)}</div>
                </div>
                {/* WhatsApp reminder — host or self */}
                {(isHost || isMe) && !isMe && (
                  <a
                    href={waLink(m)}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '6px 10px',
                      background: 'rgba(37,211,102,0.12)',
                      border: '1px solid rgba(37,211,102,0.25)',
                      borderRadius: 8,
                      color: '#25d366',
                      fontSize: 12,
                      fontWeight: 700,
                      textDecoration: 'none',
                    }}
                  >
                    WhatsApp
                  </a>
                )}
                {/* Paid toggle */}
                <button
                  type="button"
                  onClick={() => handleTogglePaid(m)}
                  style={{
                    width: 'auto',
                    padding: '6px 12px',
                    borderRadius: 8,
                    fontSize: 12,
                    fontWeight: 700,
                    background: m.paid ? 'rgba(74,222,128,0.15)' : 'var(--card-raised)',
                    border: `1.5px solid ${m.paid ? 'rgba(74,222,128,0.4)' : 'var(--border-light)'}`,
                    color: m.paid ? 'var(--green)' : 'var(--muted)',
                  }}
                >
                  {m.paid ? '✓ Paid' : 'Mark paid'}
                </button>
              </div>
            );
          })}

          {/* Send all reminders */}
          {isHost && paidCount < members.length && (
            <div style={{ marginTop: 16 }}>
              <p className="muted" style={{ fontSize: 12, marginBottom: 10 }}>
                Open WhatsApp reminders for unpaid members one by one
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {members.filter((m) => !m.paid && m.uid !== currentUid).map((m) => (
                  <a
                    key={m.uid}
                    href={waLink(m)}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      padding: '12px',
                      background: 'rgba(37,211,102,0.10)',
                      border: '1px solid rgba(37,211,102,0.2)',
                      borderRadius: 12,
                      color: '#25d366',
                      fontWeight: 700,
                      fontSize: 14,
                      textDecoration: 'none',
                    }}
                  >
                    📱 Remind {m.name} on WhatsApp
                  </a>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </Modal>
  );
}
