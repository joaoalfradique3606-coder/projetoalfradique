import shadowManSpriteUrl from '../assets/enemies/shadow-man.png';

interface Props {
  onBack: () => void;
}

export default function SecretMissions({ onBack }: Props) {
  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center gap-5 bg-[#03150b] px-6 text-center text-white"
      style={{ fontFamily: "'Press Start 2P', system-ui, sans-serif" }}>
      <div className="relative h-28 w-28 overflow-hidden rounded-full border-4 border-green-300 bg-[#071b11] shadow-[0_0_32px_rgba(74,222,128,0.45)]">
        <img src={shadowManSpriteUrl} alt="Rosto encapuzado do Homem Sombrio" className="absolute left-1/2 top-[-4%] h-[145%] w-[145%] max-w-none -translate-x-1/2 object-contain object-top" style={{ filter: 'brightness(.3) contrast(1.55)' }} />
      </div>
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
