export default function AnimatedBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#f5f5f7]">
      <div className="absolute -top-48 -left-40 h-[36rem] w-[36rem] rounded-full bg-[#0071e3]/10 blur-3xl" />
      <div className="absolute top-1/4 -right-40 h-[34rem] w-[34rem] rounded-full bg-[#af52de]/8 blur-3xl" />
      <div className="absolute -bottom-48 left-1/3 h-[32rem] w-[32rem] rounded-full bg-[#5ac8fa]/10 blur-3xl" />
      <div className="absolute inset-0 bg-linear-to-b from-white/60 via-transparent to-white/40" />
    </div>
  );
}
