import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, KeyRound, LockKeyhole, Skull, Target, Zap } from 'lucide-react';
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
  const completed = SECRET_MISSIONS.filter(mission => state.claimed[mission.id]).length;

  return (
    <div className="fixed inset-0 overflow-y-auto bg-[#010604] text-green-50" style={{ fontFamily: "'Press Start 2P', system-ui, sans-serif" }}>
      <div className="relative min-h-full overflow-hidden px-3 py-4 sm:px-6 sm:py-6">
        <div className="pointer-events-none absolute inset-0 opacity-40 [background-image:linear-gradient(rgba(15,55,35,.35)_1px,transparent_1px),linear-gradient(90deg,rgba(15,55,35,.22)_1px,transparent_1px)] [background-size:34px_34px]" />
        <div className="pointer-events-none absolute left-1/2 top-[-18rem] h-[38rem] w-[42rem] -translate-x-1/2 rounded-full bg-green-900/20 blur-3xl" />

        <div className="relative mx-auto max-w-7xl">
          <header className="flex items-center justify-between border-b-2 border-emerald-950 pb-4">
            <button onClick={onBack} className="group flex items-center gap-2 border-2 border-emerald-800 bg-[#06130d] px-3 py-2 text-[8px] text-emerald-300 transition hover:border-emerald-400 hover:text-emerald-100">
              <ArrowLeft className="h-4 w-4 transition group-hover:-translate-x-1" /> MENU
            </button>
            <div className="text-center">
              <p className="text-[7px] tracking-[.25em] text-emerald-600">CASTELO DA INVASÃO</p>
              <h1 className="mt-2 text-sm tracking-wider text-emerald-100 drop-shadow-[0_0_8px_rgba(74,222,128,.35)] sm:text-xl">ALA DAS SOMBRAS</h1>
            </div>
            <div className="flex items-center gap-2 border-2 border-yellow-700/70 bg-[#161307] px-3 py-2 text-[8px] text-yellow-200 sm:text-[10px]">
              <KeyRound className="h-4 w-4 text-yellow-400" /> {state.keys} CHAVES
            </div>
          </header>

          <section className="mt-5 border-2 border-emerald-950 bg-[#06130c]/90 p-3 shadow-[0_18px_55px_rgba(0,0,0,.5)] sm:p-5">
            <div className="mb-4 flex items-end justify-between gap-3 border-b border-emerald-950 pb-3">
              <div><p className="text-[7px] tracking-[.24em] text-emerald-600">NÍVEL INFERIOR</p><h2 className="mt-2 text-[11px] text-emerald-100 sm:text-sm">OS PRISIONEIROS</h2></div>
              <span className="text-right text-[7px] leading-4 text-emerald-500">NOVE CELAS<br />NOVE DESTINOS</span>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
              {roster.map((id, index) => <PrisonCell key={`${id}-${index}`} id={id} index={index} profile={profile} />)}
            </div>
          </section>

          <section className="mt-5 border-2 border-emerald-950 bg-[#06130c]/90 p-3 shadow-[0_18px_55px_rgba(0,0,0,.5)] sm:p-5">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-emerald-950 pb-3">
              <div><p className="text-[7px] tracking-[.24em] text-emerald-600">REGISTRO DE OBJETIVOS</p><h2 className="mt-2 text-[11px] text-emerald-100 sm:text-sm">AS NOVE MISSÕES</h2></div>
              <div className="flex items-center gap-2 text-[8px] text-emerald-400"><Zap className="h-4 w-4" /> {completed}/9 CONCLUÍDAS</div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {SECRET_MISSIONS.map(mission => {
                const progress = Math.min(mission.target, Number(state.progress[mission.id]) || 0);
                return <MissionCard key={mission.id} title={mission.title} description={mission.description} progress={progress} target={mission.target} done={!!state.claimed[mission.id]} />;
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function PrisonCell({ id, index, profile }: { id: string; index: number; profile: CloudProfile }) {
  const unlocked = isCharacterUnlocked(profile as any, id as any);
  return <div className="group relative min-h-[180px] overflow-hidden border-2 border-emerald-950 bg-[#020a06] px-1 pb-2 pt-3 shadow-[inset_0_0_20px_rgba(0,0,0,.9)] sm:min-h-[235px]">
    <div className="absolute inset-x-2 top-5 bottom-11 rounded-t-[45%] border border-emerald-900/80 bg-[radial-gradient(ellipse_at_center,rgba(22,101,52,.22),transparent_70%)]" />
    <div className="absolute inset-x-3 top-7 bottom-12 z-20 flex justify-around opacity-40">{[0,1,2,3,4].map(bar => <i key={bar} className="h-full w-px bg-emerald-300" />)}</div>
    <div className="absolute left-1/2 top-1 h-2 w-9 -translate-x-1/2 rounded-full bg-emerald-950" />
    <img src={PORTRAITS[id]} alt={NAMES[id] ?? id} className={`relative z-10 mx-auto h-[112px] w-full object-contain transition group-hover:scale-105 sm:h-[160px] ${unlocked ? '' : 'brightness-[.42] grayscale-[.3]'}`} />
    <div className="relative z-30 mt-1 text-center"><p className="truncate text-[7px] text-emerald-200">{NAMES[id] ?? id}</p><p className="mt-1 text-[6px] text-emerald-700">CELA {String(index + 1).padStart(2, '0')}</p></div>
    {unlocked ? <Check className="absolute right-1 top-1 z-30 h-3 w-3 text-emerald-400" /> : <LockKeyhole className="absolute right-1 top-1 z-30 h-3 w-3 text-emerald-700" />}
  </div>;
}

function MissionCard({ title, description, progress, target, done }: { title: string; description: string; progress: number; target: number; done: boolean }) {
  const pct = Math.round(progress / target * 100);
  return <article className={`relative overflow-hidden border-2 p-3 ${done ? 'border-yellow-600 bg-yellow-950/20' : 'border-emerald-950 bg-[#020a06]'}`}>
    <div className="flex items-center justify-between gap-2"><h3 className="text-[8px] text-emerald-100">{title}</h3>{done ? <span className="flex items-center gap-1 text-[7px] text-yellow-300"><KeyRound className="h-3 w-3" /> +1</span> : <Skull className="h-3 w-3 text-emerald-700" />}</div>
    <p className="mt-2 min-h-8 text-[7px] leading-4 text-emerald-500">{description}</p>
    <div className="mt-2 flex items-center gap-2"><div className="h-2 flex-1 bg-emerald-950"><div className={`h-full ${done ? 'bg-yellow-500' : 'bg-emerald-500'}`} style={{ width: `${pct}%` }} /></div><Target className="h-3 w-3 shrink-0 text-emerald-700" /></div>
    <p className="mt-2 text-right text-[7px] text-emerald-400">{progress.toLocaleString()} / {target.toLocaleString()}</p>
  </article>;
}
