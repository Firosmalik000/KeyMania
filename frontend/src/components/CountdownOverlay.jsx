export default function CountdownOverlay({ value }) {
  if (value === null || value === undefined) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-slate-950/20">
      <div className="text-center">
        <div className="text-[10px] font-bold uppercase tracking-[0.45em] text-cyan-300/80">
          Get ready
        </div>
        <div className="mt-2 font-mono text-8xl font-black leading-none text-white drop-shadow-[0_0_30px_rgba(34,211,238,0.8)] sm:text-9xl">
          {value}
        </div>
      </div>
    </div>
  );
}
