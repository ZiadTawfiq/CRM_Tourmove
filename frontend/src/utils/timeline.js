import { STATUS_META, STATUS } from '../types/crmConstants';

const STATUS_NAME_MAP = {
  FreshLead: STATUS_META[STATUS.FreshLead]?.label || 'جديد (Fresh)',
  FollowUp: STATUS_META[STATUS.FollowUp]?.label || 'متابعة',
  Orientation: STATUS_META[STATUS.Orientation]?.label || 'معاينة',
  ConfirmedReservation: STATUS_META[STATUS.ConfirmedReservation]?.label || 'حجز مؤكد',
  Cancellation: STATUS_META[STATUS.Cancellation]?.label || 'ملغي',
};

function formatStatusName(val) {
  if (!val) return '—';
  return STATUS_NAME_MAP[val] || val;
}

export function buildTimelineEvents(lead, historyItems = []) {
  if (!lead) return [];

  const apiHistory = (historyItems || []).map((h, idx) => {
    const isCreate = h.action === 0 || h.action === 'Create';
    let actionText = '';

    if (isCreate) {
      actionText = `إضافة عميل جديد (${h.newValueDisplay || h.newValue || lead.name})`;
    } else if (h.propertyName === 'DuplicateAssign') {
      actionText = `تم إسناد العميل للموظف ${h.newValueDisplay || h.newValue || 'غير معيّن'} عن طريق ${h.oldValueDisplay || h.oldValue || '—'}`;
    } else if (h.propertyName === 'EmployeeId') {
      if (h.oldValueDisplay || h.oldValue) {
        actionText = `تم إسناد العميل من ${h.oldValueDisplay || h.oldValue} إلى ${h.newValueDisplay || h.newValue || 'غير معيّن'}`;
      } else {
        actionText = `تم إسناد العميل للموظف ${h.newValueDisplay || h.newValue || 'غير معيّن'}`;
      }
    } else if (h.propertyName === 'Channel') {
      actionText = `تغيير القناة من ${h.oldValueDisplay || h.oldValue || '—'} إلى ${h.newValueDisplay || h.newValue || '—'}`;
    } else if (h.propertyName === 'Status' || STATUS_NAME_MAP[h.newValue]) {
      actionText = `تغيير الحالة من ${formatStatusName(h.oldValueDisplay || h.oldValue)} إلى ${formatStatusName(h.newValueDisplay || h.newValue)}`;
    } else {
      actionText = `تحديث ${h.propertyName || 'البيانات'}: ${h.oldValueDisplay || h.oldValue || '—'} ← ${h.newValueDisplay || h.newValue || '—'}`;
    }

    return {
      id: `hist-${h.id || idx}`,
      date: h.changedAt,
      action: actionText,
      by: h.changedByName || 'النظام',
    };
  });

  const hasCreate = (historyItems || []).some((h) => h.action === 0 || h.action === 'Create');
  const hasAssign = (historyItems || []).some((h) => h.propertyName === 'EmployeeId');

  return [
    ...(lead.history || []),
    ...apiHistory,
    ...(!hasCreate && lead.created
      ? [
          {
            id: 'evt-created',
            date: lead.created,
            action: `إضافة عميل جديد (${lead.name})`,
            by: lead.createdByName || 'النظام',
          },
        ]
      : []),
    ...(!hasCreate && !hasAssign && lead.assigned
      ? [
          {
            id: 'evt-assigned',
            date: lead.assigned,
            action: `تم تعيين الليد للموظف ${lead.employeeName || 'مسؤول المبيعات'}`,
            by: 'النظام',
          },
        ]
      : []),
  ].sort((a, b) => new Date(b.date) - new Date(a.date));
}
