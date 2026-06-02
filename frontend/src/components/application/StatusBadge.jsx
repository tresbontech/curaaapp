const config = {
  pending:   { label: 'Pending',   classes: 'bg-amber-100 text-amber-800' },
  approved:  { label: 'Approved',  classes: 'bg-green-100 text-green-800' },
  declined:  { label: 'Declined',  classes: 'bg-rose-100 text-rose-800' },
  withdrawn: { label: 'Withdrawn', classes: 'bg-gray-100 text-gray-600' },
  draft:     { label: 'Draft',     classes: 'bg-gray-100 text-gray-600' },
  available: { label: 'Available', classes: 'bg-green-100 text-green-800' },
  rented:    { label: 'Rented',    classes: 'bg-blue-100 text-blue-800' },
  maintenance: { label: 'Maintenance', classes: 'bg-orange-100 text-orange-800' },
}

export function StatusBadge({ status }) {
  const { label, classes } = config[status] || { label: status, classes: 'bg-gray-100 text-gray-600' }
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${classes}`}>
      {label}
    </span>
  )
}
