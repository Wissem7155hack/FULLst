export default function Input({
  label,
  type = "text",
  value,
  onChange,
  placeholder,
  required = false,
}) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label className="text-[13px] font-medium text-[#6e6e73]">{label}</label>
      )}
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-[15px] text-[#1d1d1f] placeholder-[#a1a1a6] outline-none transition-all duration-150 focus:border-[#0071e3] focus:ring-4 focus:ring-[#0071e3]/15"
      />
    </div>
  );
}
