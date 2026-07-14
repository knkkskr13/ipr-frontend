export type IprWorkflowAction = 'CREATED' | 'UPDATED' | 'SUBMITTED' | 'FORWARDED' | 'APPROVED' | 'RETURNED' | 'DELETED';

export const ACTION_META: Record<
  IprWorkflowAction,
  { label: string; dot: string; text: string; bg: string }
> = {
  CREATED: {
    label: 'Created',
    dot: 'bg-gray-400',
    text: 'text-gray-600',
    bg: 'bg-gray-50 border-gray-200',
  },
  UPDATED: {
    label: 'Updated',
    dot: 'bg-indigo-500',
    text: 'text-indigo-600',
    bg: 'bg-indigo-50 border-indigo-100',
  },
  SUBMITTED: {
    label: 'Submitted',
    dot: 'bg-blue-500',
    text: 'text-blue-600',
    bg: 'bg-blue-50 border-blue-100',
  },
  FORWARDED: {
    label: 'Forwarded',
    dot: 'bg-teal-500',
    text: 'text-teal-600',
    bg: 'bg-teal-50 border-teal-100',
  },
  APPROVED: {
    label: 'Approved',
    dot: 'bg-green-500',
    text: 'text-green-600',
    bg: 'bg-green-50 border-green-100',
  },
  RETURNED: {
    label: 'Returned',
    dot: 'bg-amber-500',
    text: 'text-amber-600',
    bg: 'bg-amber-50 border-amber-100',
  },
  DELETED: {
    label: 'Deleted',
    dot: 'bg-red-500',
    text: 'text-red-600',
    bg: 'bg-red-50 border-red-100',
  },
};
