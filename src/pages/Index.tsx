import { useState, useCallback } from 'react';
import GameCanvas from '../components/GameCanvas';
import CharacterSelect from '../components/CharacterSelect';
import LoginScreen from '../components/LoginScreen';
import MultiplayerLobby from '../components/MultiplayerLobby';
import LevelEditor from '../components/LevelEditor';
import LevelSelect from '../components/LevelSelect';
import { CharacterId } from '../game/types';
import { UserProfile, addCoinsToBank } from '../game/accounts';
import { RoomData } from '../game/multiplayer';
import { LevelData } from '../game/levels';
import { setActiveLevelMap } from '../game/level';

const Index = () => {
  const [selectedCharacter, setSelectedCharacter] = useState<CharacterId | null>(null);
  const [currentProfile, setCurrentProfile] = useState<UserProfile | null>(null);
  const [showMultiplayer, setShowMultiplayer] = useState(false);
  const [multiplayerRoom, setMultiplayerRoom] = useState<RoomData | null>(null);
  const [isPlayer1, setIsPlayer1] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const [showLevelSelect, setShowLevelSelect] = useState(false);
  const [activeLevel, setActiveLevel] = useState<LevelData | null>(null);

  const handleSelect = useCallback((char: CharacterId) => {
    setSelectedCharacter(char);
    setShowLevelSelect(true);
  }, []);

  const handleBack = useCallback(() => {
    setSelectedCharacter(null);
    setMultiplayerRoom(null);
    setShowMultiplayer(false);
    setActiveLevel(null);
    setActiveLevelMap(null);
  }, []);

  const handleGameEnd = useCallback((tempCoins: number) => {
    if (currentProfile && currentProfile.id !== 'guest' && tempCoins > 0) {
      const updated = addCoinsToBank(currentProfile.id, tempCoins);
      setCurrentProfile(updated);
    }
  }, [currentProfile]);

  const handleLogout = useCallback(() => {
    setCurrentProfile(null);
    setSelectedCharacter(null);
    setShowMultiplayer(false);
    setMultiplayerRoom(null);
    setShowEditor(false);
    setShowLevelSelect(false);
    setActiveLevel(null);
  }, []);

  const handleMultiplayerStart = useCallback((char: CharacterId, room: RoomData, p1: boolean) => {
    setSelectedCharacter(char);
    setMultiplayerRoom(room);
    setIsPlayer1(p1);
    setShowMultiplayer(false);
  }, []);

  const handleLevelChosen = useCallback((lvl: LevelData) => {
    setActiveLevel(lvl);
    setActiveLevelMap(lvl.map_data);
    setShowLevelSelect(false);
  }, []);

  if (!currentProfile) {
    return <LoginScreen onLogin={setCurrentProfile} />;
  }

  if (showEditor) {
    return <LevelEditor onBack={() => setShowEditor(false)} />;
  }

  if (showMultiplayer) {
    return (
      <MultiplayerLobby
        currentProfile={currentProfile}
        onStartGame={handleMultiplayerStart}
        onBack={() => setShowMultiplayer(false)}
      />
    );
  }

  if (showLevelSelect && selectedCharacter) {
    return (
      <LevelSelect
        currentProfile={currentProfile}
        onSelect={handleLevelChosen}
        onBack={() => { setShowLevelSelect(false); setSelectedCharacter(null); }}
      />
    );
  }

  if (selectedCharacter) {
    return (
      <GameCanvas
        selectedCharacter={selectedCharacter}
        onBackToSelect={handleBack}
        onGameEnd={handleGameEnd}
        multiplayerRoom={multiplayerRoom}
        isPlayer1={isPlayer1}
        currentProfileId={currentProfile.id}
        activeLevelId={activeLevel?.id}
      />
    );
  }

  return (
    <CharacterSelect
      onSelect={handleSelect}
      currentProfile={currentProfile}
      onProfileChange={setCurrentProfile}
      onLogout={handleLogout}
      onMultiplayer={() => setShowMultiplayer(true)}
      onOpenEditor={currentProfile.id === 'joao' ? () => setShowEditor(true) : undefined}
    />
  );
};

export default Index;
