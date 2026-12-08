export default function Button({
  children,
  type = "button",
  variant = "primary",
  onClick,
  disabled = false,
  className = "",
}) {
  const variants = {
    primary:
      "bg-[#0071e3] hover:bg-[#0077ed] text-white font-medium shadow-sm active:scale-[0.98]",
    secondary:
      "bg-white/80 hover:bg-white text-[#1d1d1f] border border-black/10 shadow-sm active:scale-[0.98]",
    danger:
      "bg-[#fff1f0] hover:bg-[#ffe5e3] text-[#d70015] border border-[#d70015]/15 active:scale-[0.98]",
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-full px-5 py-2.5 text-sm transition-all duration-150 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
}
