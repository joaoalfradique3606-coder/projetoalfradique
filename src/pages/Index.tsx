import { useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { CloudProfile, loadCurrentProfile, signOut, addCoins, addSpins, guestProfile } from '../game/cloudProfile';
import { CharacterId } from '../game/types';
import { LevelData, listLevels, listProgress } from '../game/levels';
import { unlockSecretMissions, recordSecretMissionRun } from '../game/secretMissions';
import { setActiveLevelMap, setActiveLevelTime } from '../game/level';
import { stop as stopMusic, playTrack } from '../game/music';
import { readAllyBirdPreference, writeAllyBirdPreference, readHatchedBirdPreference } from '../game/allyBirdPrefs';
import { readAdminUnlimitedLivesPreference, writeAdminUnlimitedLivesPreference } from '../game/adminLivesPrefs';

import EmailAuthScreen from '../components/EmailAuthScreen';
import MainMenu from '../components/MainMenu';
import CharacterSelect from '../components/CharacterSelect';
import LevelSelect from '../components/LevelSelect';
import GameCanvas from '../components/GameCanvas';
import LevelEditor from '../components/LevelEditor';
import SettingsScreen from '../components/SettingsScreen';
import WorldMap from '../components/WorldMap';
import StoryMode from '../components/StoryMode';
import RewardScreen from '../components/RewardScreen';
import IntroCutscene from '../components/IntroCutscene';
import PostLoginParade from '../components/PostLoginParade';
import SecretMissions from '../components/SecretMissions';

type View = 'title' | 'auth' | 'menu' | 'chars' | 'levels' | 'world' | 'game' | 'editor' | 'roleta' | 'settings' | 'story' | 'reward' | 'intro' | 'postLoginParade' | 'secretMissions';


const INTRO_SEEN_KEY = 'gato_intro_seen_v1';

const Index = () => {
  const [view, setView] = useState<View>('auth');
  const [profile, setProfile] = useState<CloudProfile | null>(null);
  const [character, setCharacter] = useState<CharacterId>('jp');
  const [activeLevel, setActiveLevel] = useState<LevelData | null>(null);
  const [secretMissionsUnlocked, setSecretMissionsUnlocked] = useState(false);
  const [allyBirdEnabled, setAllyBirdEnabled] = useState(false);
  const [adminUnlimitedLives, setAdminUnlimitedLives] = useState(false);

  useEffect(() => {
    setAllyBirdEnabled(readAllyBirdPreference(profile?.id, !!profile?.isAdmin));
  }, [profile?.id, profile?.isAdmin]);

  useEffect(() => {
    setAdminUnlimitedLives(readAdminUnlimitedLivesPreference(profile?.id, !!profile?.isAdmin));
  }, [profile?.id, profile?.isAdmin]);

  const handleAllyBirdChange = useCallback((enabled: boolean) => {
    if (!profile?.isAdmin) return;
    writeAllyBirdPreference(profile.id, profile.isAdmin, enabled);
    setAllyBirdEnabled(enabled);
  }, [profile]);

  const handleUnlimitedLivesChange = useCallback((enabled: boolean) => {
    if (!profile?.isAdmin) return;
    writeAdminUnlimitedLivesPreference(profile.id, profile.isAdmin, enabled);
    setAdminUnlimitedLives(enabled);
  }, [profile]);

  // Auth listener
  useEffect(() => {
    let alive = true;
    const { data: listener } = supabase.auth.onAuthStateChange((_e, session) => {
      if (!alive) return;
      if (!session) { setProfile(null); return; }
      loadCurrentProfile().then(p => { if (alive && p) { setProfile(p); setView(v => v === 'auth' ? 'postLoginParade' : v); } });
    });
    loadCurrentProfile().then(p => { if (alive && p) { setProfile(p); setView(v => v === 'auth' ? 'postLoginParade' : v); } });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);

  // Menu soundtrack for every non-game view
  useEffect(() => {
    if (view === 'game' || view === 'world' || view === 'intro' || view === 'postLoginParade') return; // those views own their soundtrack
    if (view === 'title') return; // title waits for first user interaction (autoplay policies)
    playTrack('menu');
  }, [view]);

  useEffect(() => {
    if (!profile) return;
    let alive = true;
    (async () => {
      const [levels, progress] = await Promise.all([listLevels(), listProgress(profile.id)]);
      const finished = profile.isAdmin || (levels.length > 0 && levels.every(level => progress.has(level.id)));
      if (!alive) return;
      if (finished) { unlockSecretMissions(profile.id); setSecretMissionsUnlocked(true); }
      else setSecretMissionsUnlocked(false);
    })();
    return () => { alive = false; };
  }, [profile?.id, view]);


  const handleLogout = useCallback(async () => {
    stopMusic(); await signOut(); setAllyBirdEnabled(false); setProfile(null); setView('auth');
  }, []);

  const rewardPending = useRef(false);
  const introReturn = useRef<View>('world');
  const firstWin = useRef(false);

  const handleGameEnd = useCallback(async (tempCoins: number, gotStar: boolean) => {
    if (gotStar) {
      try {
        const key = `jp-roulette-wins-v1:${profile?.id ?? 'guest'}`;
        const wins = Number(localStorage.getItem(key) || 0);
        localStorage.setItem(key, String(Math.max(0, wins) + 1));
      } catch {}
    }
    if (gotStar && firstWin.current) rewardPending.current = true;
    if (gotStar) firstWin.current = false;
    if (!profile) return;
    let p = profile;
    if (tempCoins > 0) p = await addCoins(p, tempCoins);
    if (gotStar) p = await addSpins(p, 1);
    setProfile(p);
  }, [profile]);


  if (view === 'auth' || !profile) return <EmailAuthScreen onAuthed={(localProfile) => { if (localProfile) setProfile(localProfile); setView('postLoginParade'); }} onGuest={() => { setProfile(guestProfile()); setView('postLoginParade'); }} />;

  if (view === 'postLoginParade') return <PostLoginParade onContinue={() => setView('story')} />;

  if (view === 'menu') return (
    <MainMenu profile={profile}
      onSelectCharacter={() => setView('chars')}
      onStory={() => setView('story')}
      onSettings={() => setView('settings')}
      onSecretMissions={() => setView('secretMissions')}
      secretMissionsUnlocked={secretMissionsUnlocked}
      onContinue={() => setView('world')}
      onLogout={handleLogout}
    />
  );

  if (view === 'secretMissions' && secretMissionsUnlocked) return <SecretMissions profile={profile} onProfileChange={setProfile} onBack={() => setView('menu')} />;

  if (view === 'story') return (
    <StoryMode onBack={() => setView('menu')} onSelectChapter={() => {
      let seen = false;
      try { seen = localStorage.getItem(INTRO_SEEN_KEY) === '1'; } catch {}
      if (seen) { setView('world'); return; }
      introReturn.current = 'world';
      stopMusic();
      setView('intro');
    }} />
  );

  if (view === 'intro') return (
    <IntroCutscene onDone={() => {
      try { localStorage.setItem(INTRO_SEEN_KEY, '1'); } catch {}
      stopMusic();
      setView(introReturn.current);
    }} />
  );

  if (view === 'reward') return (
    <RewardScreen profile={profile} onDone={() => { rewardPending.current = false; setView('world'); }} />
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
      onSelect={(lvl) => { firstWin.current = false; setActiveLevel(lvl); setActiveLevelMap(lvl.map_data); setActiveLevelTime((lvl as any).time_of_day); setView('game'); }}
      onBack={() => setView('menu')}
    />
  );

  if (view === 'world') return (
    <WorldMap
      profile={profile}
      character={character}
      allyBirdEnabled={(profile.isAdmin && allyBirdEnabled) || readHatchedBirdPreference(profile.id)}
      onProfileChange={setProfile}
      onEnterLevel={(lvl, done) => { firstWin.current = !done; setActiveLevel(lvl); setActiveLevelMap(lvl.map_data); setActiveLevelTime((lvl as any).time_of_day); setView('game'); }}
      onBack={() => setView('menu')}
    />
  );

  if (view === 'editor') return <LevelEditor onBack={() => setView('settings')} />;
  if (view === 'settings') return (
    <SettingsScreen profile={profile} onBack={() => setView('menu')}
      allyBirdEnabled={profile.isAdmin && allyBirdEnabled}
      onAllyBirdChange={profile.isAdmin ? handleAllyBirdChange : undefined}
      unlimitedLivesEnabled={profile.isAdmin && adminUnlimitedLives}
      onUnlimitedLivesChange={profile.isAdmin ? handleUnlimitedLivesChange : undefined}
      onOpenEditor={profile.isAdmin ? () => setView('editor') : undefined}
      onOpenClassicLevels={() => setView('levels')}
      onWatchIntro={() => { introReturn.current = 'settings'; stopMusic(); setView('intro'); }} />
  );

  if (view === 'game') return (
    <GameCanvas
      selectedCharacter={character}
      isAdmin={profile.isAdmin}
      unlimitedLivesEnabled={profile.isAdmin && adminUnlimitedLives}
      allyBirdEnabled={profile.isAdmin && allyBirdEnabled}
      onBackToSelect={() => {
        setActiveLevel(null); setActiveLevelMap(null);
        setView(rewardPending.current ? 'reward' : 'world');
      }}
      onGameEnd={(coins, star, stats) => {
        if (secretMissionsUnlocked) recordSecretMissionRun(profile.id, { ...stats, coins, gotStar: !!star });
        return handleGameEnd(coins, !!star);
      }}
      currentProfileId={profile.id}
      activeLevelId={activeLevel?.id}
    />
  );


  return null;
};

export default Index;
