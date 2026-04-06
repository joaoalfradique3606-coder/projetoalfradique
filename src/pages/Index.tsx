import { useState, useCallback } from 'react';
import GameCanvas from '../components/GameCanvas';
import CharacterSelect from '../components/CharacterSelect';
import LoginScreen from '../components/LoginScreen';
import MultiplayerLobby from '../components/MultiplayerLobby';
import { CharacterId } from '../game/types';
import { UserProfile, addCoinsToBank } from '../game/accounts';
import { RoomData } from '../game/multiplayer';

const Index = () => {
  const [selectedCharacter, setSelectedCharacter] = useState<CharacterId | null>(null);
  const [currentProfile, setCurrentProfile] = useState<UserProfile | null>(null);
  const [showMultiplayer, setShowMultiplayer] = useState(false);
  const [multiplayerRoom, setMultiplayerRoom] = useState<RoomData | null>(null);
  const [isPlayer1, setIsPlayer1] = useState(false);

  const handleSelect = useCallback((char: CharacterId) => {
    setSelectedCharacter(char);
  }, []);

  const handleBack = useCallback(() => {
    setSelectedCharacter(null);
    setMultiplayerRoom(null);
    setShowMultiplayer(false);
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
  }, []);

  const handleMultiplayerStart = useCallback((char: CharacterId, room: RoomData, p1: boolean) => {
    setSelectedCharacter(char);
    setMultiplayerRoom(room);
    setIsPlayer1(p1);
    setShowMultiplayer(false);
  }, []);

  // Login screen first
  if (!currentProfile) {
    return <LoginScreen onLogin={setCurrentProfile} />;
  }

  // Multiplayer lobby
  if (showMultiplayer) {
    return (
      <MultiplayerLobby
        currentProfile={currentProfile}
        onStartGame={handleMultiplayerStart}
        onBack={() => setShowMultiplayer(false)}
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
    />
  );
};

export default Index;
