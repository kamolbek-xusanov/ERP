import { useMemo, useState } from 'react';
import { AdminPayments, Debtor } from '../../../api/types';
import { PaymentForm, PaymentPreset } from '../../../components/PaymentForm';
import { Button, ErrorBox, Input, Modal, Query, Select } from '../../../components/ui';
import { useGet } from '../../../hooks/useApi';
import { norm } from '../../../hooks/useSearchIndex';
import { useText } from './text';

export function PaymentModal({ preset, onClose }: { preset?: PaymentPreset; onClose: () => void }) {
  const { x } = useText();
  const q = useGet<AdminPayments>('/admin/payments');
  return (
    <Modal title={x.pay} onClose={onClose}>
      <Query q={q}>{(d) => <PaymentForm groups={d.groups} preset={preset} />}</Query>
    </Modal>
  );
}

export function DebtorsModal({ groupId, onClose, onPay }: { groupId?: string; onClose: () => void; onPay: (d: Debtor) => void }) {
  const { x, money } = useText();
  const q = useGet<Debtor[]>('/admin/debtors');
  const [search, setSearch] = useState('');
  const [group, setGroup] = useState(groupId ?? '');
  const groups = useMemo(() => [...new Map(q.data?.map((d) => [d.groupId, d.groupName]))].sort((a, b) => a[1].localeCompare(b[1])), [q.data]);
  const rows = useMemo(() => {
    const text = norm(search);
    const digits = search.replace(/\D/g, '');
    return (q.data ?? []).filter(
      (d) => (!group || d.groupId === group) && (!text || norm(d.fullName).includes(text) || (digits.length > 2 && !!d.phone?.replace(/\D/g, '').includes(digits))),
    );
  }, [q.data, search, group]);

  return (
    <Modal title={x.debtors} onClose={onClose}>
      <div className="dx-filters" data-no-i18n>
        <Input type="search" placeholder={x.search} aria-label={x.search} value={search} onChange={(e) => setSearch(e.target.value)} />
        <Select aria-label={x.allGroups} value={q.data ? group : ''} onChange={(e) => setGroup(e.target.value)}>
          <option value="">{x.allGroups}</option>
          {groups.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </Select>
      </div>
      <ErrorBox error={q.error} />
      {q.isLoading && <div className="dx-skeleton" style={{ height: 220 }} />}
      {q.data && <p className="dx-found">{rows.length ? x.found(rows.length, money(rows.reduce((sum, d) => sum + d.debt, 0))) : x.nothing}</p>}
      <ul className="dx-list dx-debtors">
        {rows.map((d) => (
          <li key={d.studentId + d.groupId} className="dx-row">
            <span className="dx-who">
              <strong>{d.fullName}</strong>
              <span>
                {d.groupName}
                {d.former && ` (${x.former})`}, {x.late(d.daysLate)}
              </span>
              {d.phone && (
                <a href={`tel:${d.phone.replace(/[^\d+]/g, '')}`} aria-label={x.call(d.fullName)}>
                  {d.phone}
                </a>
              )}
            </span>
            <span className="dx-owes">
              <strong className="dx-sum">{money(d.debt)}</strong>
              <Button className="btn-sm" onClick={() => onPay(d)}>
                {x.pay}
              </Button>
            </span>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
