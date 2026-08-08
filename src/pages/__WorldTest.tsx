import WorldMap from '../components/WorldMap';
export default function WorldTest() {
  const p: any = { id: 'guest', name: 'T', coinBank: 999, spins: 0, isAdmin: false, hennryUnlocked: false, andreyUnlocked: false, larissaUnlocked: false };
  return <WorldMap profile={p} character="jp" onEnterLevel={() => {}} onProfileChange={() => {}} onBack={() => {}} />;
}
