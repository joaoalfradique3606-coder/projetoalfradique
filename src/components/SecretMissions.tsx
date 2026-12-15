import { useEffect, useMemo, useState } from 'react';
import { KeyRound, LockKeyhole, Skull, Target } from 'lucide-react';
import type { CloudProfile } from '../game/cloudProfile';
import { WORLD_CHARACTERS } from '../game/worldSprites';
import {
  SECRET_MISSIONS, isCharacterUnlocked, loadSecretMissionState, unlockSecretMissions, secretPrisonRoster,
  type SecretMissionState,
} from '../game/secretMissions';
import jp from '../assets/select-icons/jp.png.asset.json';
import henry from '../assets/select-icons/henry.png.asset.json';
import andrey from '../assets/select-icons/andrey.png.asset.json';
import larissa from '../assets/select-icons/larissa.png.asset.json';
import davi from '../assets/select-icons/davi.png.asset.json';
import emily from '../assets/select-icons/emily.png.asset.json';
import isabella from '../assets/select-icons/isabella.png.asset.json';
import sther from '../assets/select-icons/sther.png.asset.json';
import davisantos from '../assets/select-icons/davisantos.png.asset.json';
import mariane from '../assets/select-icons/mariane.png.asset.json';
import pedro from '../assets/select-icons/pedro.png.asset.json';
import joaomiguel from '../assets/select-icons/joaomiguel.png.asset.json';
import bernardo from '../assets/select-icons/bernardo.png.asset.json';
import jean from '../assets/select-icons/jean.png.asset.json';
import joaopaulo from '../assets/select-icons/joaopaulo.png.asset.json';
import wallace from '../assets/select-icons/wallace.png.asset.json';
import violonista from '../assets/select-icons/violonista.png.asset.json';
import calendario from '../assets/select-icons/calendario.png.asset.json';

interface Props { profile: CloudProfile; onBack: () => void; }

const PORTRAITS: Record<string, string> = {
  jp: jp.url, henry: henry.url, andrey: andrey.url, larissa: larissa.url, davi: davi.url,
  emily: emily.url, isabella: isabella.url, sther: sther.url, davisantos: davisantos.url,
  mariane: mariane.url, pedro: pedro.url, joaomiguel: joaomiguel.url, bernardo: bernardo.url,
  jean: jean.url, joaopaulo: joaopaulo.url, wallace: wallace.url, violonista: violonista.url,
  calendario: calendario.url,
};
const NAMES: Record<string, string> = {
  jp: 'JOÃO', henry: 'HENNRY', andrey: 'ANDREY', larissa: 'LARISSA', davi: 'DAVI', emily: 'EMILY',
  isabella: 'IVAN', sther: 'STHER', davisantos: 'DAVI SANTOS', mariane: 'MARIANE', pedro: 'PEDRO',
  joaomiguel: 'JOÃO MIGUEL', bernardo: 'BERNARDO', jean: 'JEAN', joaopaulo: 'JOÃO PAULO',
  wallace: 'WALLACE', violonista: 'THÉO', calendario: 'CALEBE',
};

export default function SecretMissions({ profile, onBack }: Props) {
  const [state, setState] = useState<SecretMissionState>(() => profile.isAdmin ? unlockSecretMissions(profile.id) : loadSecretMissionState(profile.id));
  useEffect(() => setState(profile.isAdmin ? unlockSecretMissions(profile.id) : loadSecretMissionState(profile.id)), [profile.id, profile.isAdmin]);
  const roster = useMemo(() => secretPrisonRoster(profile.id, profile as any, WORLD_CHARACTERS), [profile]);

  return (
    <div className="fixed inset-0 overflow-auto bg-[#020b07] text-green-50" style={{ fontFamily: "'Press Start 2P', system-ui, sans-serif" }}>
      <div className="min-h-full bg-[radial-gradient(ellipse_at_top,rgba(22,101,52,.38),transparent_58%),linear-gradient(180deg,#071d13_0%,#020806_100%)] px-3 py-4 sm:px-6">
        <header className="mx-auto flex w-full max-w-7xl items-center justify-between border-b-4 border-green-950 pb-3">
          <div>
            <p className="text-[9px] text-green-400">CASTELO — ALA SUBTERRÂNEA</p>
            <h1 className="mt-2 text-base text-green-100 sm:text-xl">MISSÕES SECRETAS</h1>
          </div>
          <div className="flex items-center gap-2 rounded border-2 border-yellow-500/70 bg-black/50 px-3 py-2 text-[10px] text-yellow-200">
            <KeyRound className="h-4 w-4" /> {state.keys} CHAVES
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl py-4">
          <section className="grid grid-cols-3 gap-1 border-4 border-green-950 bg-[#03140c]/90 p-1 sm:grid-cols-5 lg:grid-cols-9">
            {roster.map((id, index) => {
              const unlocked = isCharacterUnlocked(profile as any, id);
              return (
                <div key={`${id}-${index}`} className="relative flex min-h-[170px] flex-col items-center justify-end overflow-hidden border-2 border-green-950 bg-[linear-gradient(90deg,#07150e,#102c1b,#06120c)] px-1 pb-2 pt-3 shadow-[inset_0_0_16px_rgba(0,0,0,.8)] sm:min-h-[220px]">
                  <div className="absolute left-1/2 top-2 h-2 w-10 -translate-x-1/2 rounded-full bg-green-950" />
                  <div className="absolute inset-x-2 top-5 bottom-12 border border-green-900/80 bg-black/20" />
                  <img src={PORTRAITS[id]} alt={NAMES[id] ?? id} className={`relative z-10 max-h-28 w-full object-contain pixelated sm:max-h-36 ${unlocked ? '' : 'brightness-[.48] grayscale-[.25]'}`} />
                  <span className="relative z-10 mt-1 max-w-full truncate text-center text-[7px] text-green-200">{NAMES[id] ?? id}</span>
                  <span className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[7px] text-green-700">CELA {index + 1}</span>
                  {!unlocked && <LockKeyhole className="absolute right-1 top-1 z-20 h-3 w-3 text-green-500" />}
                </div>
              );
            })}
          </section>

          <div className="mt-4 flex flex-col gap-2 border-y-2 border-green-950 bg-black/25 p-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-3xl text-[8px] leading-4 text-green-200/80 sm:text-[10px]">Os que não foram libertados durante a campanha permanecem presos. O administrador pode ver qualquer prisioneiro.</p>
            <button className="border-2 border-green-400 bg-green-900/70 px-4 py-3 text-[9px] text-green-100 shadow-[0_0_14px_rgba(34,197,94,.25)]">
              PEDIR UMA FASE
            </button>
          </div>

          <section className="mt-4 border-4 border-green-950 bg-[#03140c]/90 p-3">
            <div className="mb-3 flex items-center gap-2 text-green-300"><Target className="h-4 w-4" /><h2 className="text-[11px]">NOVE MISSÕES</h2></div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {SECRET_MISSIONS.map(mission => {
                const progress = Math.min(mission.target, Number(state.progress[mission.id]) || 0);
                const done = !!state.claimed[mission.id];
                return <MissionCard key={mission.id} title={mission.title} description={mission.description} progress={progress} target={mission.target} done={done} />;
              })}
            </div>
          </section>
        </main>
        <button onClick={onBack} className="mx-auto mb-4 block border-2 border-green-500 bg-[#062114] px-4 py-3 text-[9px] text-green-100">← MENU</button>
      </div>
    </div>
  );
}

function MissionCard({ title, description, progress, target, done }: { title: string; description: string; progress: number; target: number; done: boolean }) {
  const pct = Math.round(progress / target * 100);
  return <article className={`border-2 p-3 ${done ? 'border-yellow-500 bg-yellow-950/20' : 'border-green-900 bg-black/20'}`}>
    <div className="flex items-center justify-between gap-2"><h3 className="text-[8px] text-green-100">{title}</h3>{done ? <span className="text-[8px] text-yellow-300">+1 CHAVE</span> : <Skull className="h-3 w-3 text-green-600" />}</div>
    <p className="mt-2 text-[7px] leading-4 text-green-200/70">{description}</p>
    <div className="mt-2 h-2 border border-green-900 bg-black"><div className="h-full bg-green-500" style={{ width: `${pct}%` }} /></div>
    <p className="mt-1 text-right text-[7px] text-green-400">{progress.toLocaleString()} / {target.toLocaleString()}</p>
  </article>;
}
