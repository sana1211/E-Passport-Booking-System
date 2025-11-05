// src/components/TextInput.jsx
export default function TextInput({
    label,
    type = "text",
    value,
    onChange,
    error,
    placeholder,
    className = "",
  }) {
    return (
      <div className={className}>
        {label && <label className="block text-sm font-medium mb-1">{label}</label>}
        <input
          type={type}
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          className={
            "w-full rounded-xl border px-3 py-2 outline-none " +
            (error
              ? "border-rose-400 focus:ring-2 focus:ring-rose-300"
              : "border-slate-300 focus:ring-2 focus:ring-indigo-300")
          }
          placeholder={placeholder}
        />
        {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
      </div>
    );
  }
  