interface Props {
  onBack: () => void;
}

export default function SecretMissions({ onBack }: Props) {
  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center gap-5 bg-[#03150b] px-6 text-center text-white"
      style={{ fontFamily: "'Press Start 2P', system-ui, sans-serif" }}>
      <div className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-green-300 bg-[#071b11] text-8xl leading-none text-green-100 shadow-[0_0_32px_rgba(74,222,128,0.45)]">?</div>
      <h1 className="text-xl text-green-300">MISSÕES SECRETAS</h1>
      <p className="max-w-xl text-[10px] leading-5 text-green-100/80">
        O Homem Sombrio está observando. As missões secretas serão reveladas aqui.
      </p>
      <button onClick={onBack} className="rounded border-2 border-green-300 bg-[#0a2b18] px-4 py-3 text-[10px] text-green-100 shadow-lg">
        ← MENU
      </button>
    </div>
  );
}
