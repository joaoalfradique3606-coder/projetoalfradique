import { useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { CloudProfile, loadCurrentProfile, signOut, addCoins, addSpins } from '../game/cloudProfile';
import { CharacterId } from '../game/types';
import { LevelData } from '../game/levels';
import { setActiveLevelMap, setActiveLevelTime } from '../game/level';
import { stop as stopMusic, playTrack } from '../game/music';

import TitleScreen from '../components/TitleScreen';
import EmailAuthScreen from '../components/EmailAuthScreen';
import MainMenu from '../components/MainMenu';
import CharacterSelect from '../components/CharacterSelect';
import LevelSelect from '../components/LevelSelect';
import GameCanvas from '../components/GameCanvas';
import LevelEditor from '../components/LevelEditor';
import Roleta from '../components/Roleta';
import SettingsScreen from '../components/SettingsScreen';
import WorldMap from '../components/WorldMap';
import StoryMode from '../components/StoryMode';
import RewardScreen from '../components/RewardScreen';

type View = 'title' | 'auth' | 'menu' | 'chars' | 'levels' | 'world' | 'game' | 'editor' | 'roleta' | 'settings' | 'story' | 'reward';


const Index = () => {
  const [view, setView] = useState<View>('title');
  const [profile, setProfile] = useState<CloudProfile | null>(null);
  const [character, setCharacter] = useState<CharacterId>('jp');
  const [activeLevel, setActiveLevel] = useState<LevelData | null>(null);

  // Auth listener
  useEffect(() => {
    supabase.auth.onAuthStateChange((_e, session) => {
      if (!session) { setProfile(null); return; }
      loadCurrentProfile().then(p => { if (p) { setProfile(p); setView(v => v === 'auth' ? 'menu' : v); } });
    });
    loadCurrentProfile().then(p => { if (p) setProfile(p); });
  }, []);

  // Menu soundtrack for every non-game view
  useEffect(() => {
    if (view === 'game' || view === 'world') return; // those views own their soundtrack
    if (view === 'title') return; // title waits for first user interaction (autoplay policies)
    playTrack('menu');
  }, [view]);

  const goAuthOrMenu = useCallback(() => setView(profile ? 'menu' : 'auth'), [profile]);

  const handleLogout = useCallback(async () => {
    stopMusic(); await signOut(); setProfile(null); setView('title');
  }, []);

  const rewardPending = useRef(false);

  const handleGameEnd = useCallback(async (tempCoins: number, gotStar: boolean) => {
    if (gotStar) rewardPending.current = true;
    if (!profile) return;
    let p = profile;
    if (tempCoins > 0) p = await addCoins(p, tempCoins);
    if (gotStar) p = await addSpins(p, 1);
    setProfile(p);
  }, [profile]);


  if (view === 'title') return <TitleScreen onStart={goAuthOrMenu} />;
  if (view === 'auth' || !profile) return <EmailAuthScreen onAuthed={() => setView('menu')} />;

  if (view === 'menu') return (
    <MainMenu profile={profile}
      onSelectCharacter={() => setView('chars')}
      onStory={() => setView('story')}
      onSettings={() => setView('settings')}
      onLogout={handleLogout}
    />
  );

  if (view === 'story') return (
    <StoryMode onBack={() => setView('menu')} onSelectChapter={() => setView('world')} />
  );

  if (view === 'reward') return (
    <RewardScreen onClaim={() => setView('roleta')} />
  );


  if (view === 'chars') return (
    <CharacterSelect
      pickerMode
      selectedCharacter={character}
      currentProfile={profile as any}
      onProfileChange={(p) => p && setProfile(p as CloudProfile)}
      onPick={(c) => { setCharacter(c); setView('menu'); }}
      onLogout={() => setView('menu')}
      onSelect={() => {}}
    />
  );

  if (view === 'levels') return (
    <LevelSelect
      currentProfile={profile as any}
      onSelect={(lvl) => { setActiveLevel(lvl); setActiveLevelMap(lvl.map_data); setActiveLevelTime((lvl as any).time_of_day); setView('game'); }}
      onBack={() => setView('menu')}
    />
  );

  if (view === 'world') return (
    <WorldMap
      profile={profile}
      character={character}
      onProfileChange={setProfile}
      onEnterLevel={(lvl) => { setActiveLevel(lvl); setActiveLevelMap(lvl.map_data); setActiveLevelTime((lvl as any).time_of_day); setView('game'); }}
      onBack={() => setView('menu')}
    />
  );

  if (view === 'editor') return <LevelEditor onBack={() => setView('settings')} />;
  if (view === 'roleta') return (
    <Roleta profile={profile} onProfileChange={setProfile}
      onBack={() => { const back = rewardPending.current; rewardPending.current = false; setView(back ? 'world' : 'menu'); }} />
  );
  if (view === 'settings') return (
    <SettingsScreen profile={profile} onBack={() => setView('menu')}
      onOpenEditor={profile.isAdmin ? () => setView('editor') : undefined}
      onOpenClassicLevels={() => setView('levels')} />
  );

  if (view === 'game') return (
    <GameCanvas
      selectedCharacter={character}
      onBackToSelect={() => {
        setActiveLevel(null); setActiveLevelMap(null);
        setView(rewardPending.current ? 'reward' : 'world');
      }}
      onGameEnd={(coins, star) => handleGameEnd(coins, !!star)}
      currentProfileId={profile.id}
      activeLevelId={activeLevel?.id}
    />
  );


  return null;
};

export default Index;
