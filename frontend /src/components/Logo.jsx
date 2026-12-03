export default function Logo({ small = false, dark = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <svg viewBox="0 0 48 48" width="38" height="38" className="shrink-0">
        <path d="M24 42S6 31 6 18.5C6 12 11 8 16 8c3.5 0 6.5 2 8 5 1.5-3 4.5-5 8-5 5 0 10 4 10 10.5C42 31 24 42 24 42z" fill="#2563EB" />
        <path d="M21 17h6v5h5v6h-5v5h-6v-5h-5v-6h5z" fill="#fff" />
      </svg>
      {!small && (
        <div className="leading-tight">
          <p className={`text-xl font-extrabold tracking-tight ${dark ? 'text-white' : 'text-slate-900'}`}>MediMate</p>
          <p className={`text-[11px] font-medium ${dark ? 'text-blue-100' : 'text-slate-500'}`}>Hospital Management</p>
        </div>
      )}
    </div>
  );
}
