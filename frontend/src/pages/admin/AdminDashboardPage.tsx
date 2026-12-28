import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AdminDashboard, DashboardStats, Debtor } from '../../api/types';
import { PaymentPreset } from '../../components/PaymentForm';
import { useGet } from '../../hooks/useApi';
import { CenterCard, DebtCard, RecentCard, TopDebtors, Trends, UpcomingCard } from './dashboard/cards';
import { DayScene } from './dashboard/DayScene';
import { DebtorsModal, PaymentModal } from './dashboard/modals';
import { useText } from './dashboard/text';
import './dashboard/dashboard.css';

type Open = { kind: 'pay'; preset?: PaymentPreset } | { kind: 'debtors'; groupId?: string } | null;

const REFRESH = { refetchInterval: 120_000 };

export default function AdminDashboardPage() {
  const { x } = useText();
  const summary = useGet<AdminDashboard>('/admin/dashboard', REFRESH);
  const stats = useGet<DashboardStats>('/admin/dashboard/stats', REFRESH);
  const [open, setOpen] = useState<Open>(null);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => setSlot(document.getElementById('topbar-slot')), []);

  const close = useCallback(() => setOpen(null), []);
  const pay = useCallback(() => setOpen({ kind: 'pay' }), []);
  const payDebt = useCallback((d: Debtor) => setOpen({ kind: 'pay', preset: { studentId: d.studentId, groupId: d.groupId, groupName: d.groupName, amount: d.debt } }), []);
  const debtors = useCallback((groupId?: string) => setOpen({ kind: 'debtors', groupId }), []);

  const failed = stats.error ?? summary.error;
  return (
    <div className="dx" data-no-i18n>
      {slot &&
        createPortal(
          <button type="button" className="dx-pay" onClick={pay} data-no-i18n>
            {x.pay}
          </button>,
          slot,
        )}
      <DayScene groups={stats.data?.groups} onPay={pay} onDebtors={debtors} />
      <div className="dx-wrap">
        {failed && (
          <div className="error-box dx-error" role="alert">
            <span>{failed.message}</span>
            <button
              type="button"
              className="link"
              onClick={() => {
                void stats.refetch();
                void summary.refetch();
              }}
            >
              {x.retry}
            </button>
          </div>
        )}
        <div className="dx-cards">
          {stats.data ? (
            <>
              <DebtCard debts={stats.data.debts} onOpen={() => debtors()} />
              <TopDebtors rows={stats.data.debts.top} onPay={payDebt} />
              <Trends stats={stats.data} />
            </>
          ) : (
            stats.isLoading && [0, 1, 2].map((i) => <div key={i} className="dx-card dx-skeleton" style={{ height: 410 }} role="status" aria-label={x.loading} />)
          )}
          {summary.data && <CenterCard d={summary.data} />}
          {summary.data && <UpcomingCard d={summary.data} />}
          {stats.data && <RecentCard rows={stats.data.recentPayments} />}
        </div>
      </div>
      {open?.kind === 'pay' && <PaymentModal preset={open.preset} onClose={close} />}
      {open?.kind === 'debtors' && <DebtorsModal groupId={open.groupId} onClose={close} onPay={payDebt} />}
    </div>
  );
}
