import { useState, useCallback } from 'react';
import GameCanvas from '../components/GameCanvas';
import CharacterSelect from '../components/CharacterSelect';
import { CharacterId } from '../game/types';
import { UserProfile, addCoinsToBank } from '../game/accounts';

const Index = () => {
  const [selectedCharacter, setSelectedCharacter] = useState<CharacterId | null>(null);
  const [currentProfile, setCurrentProfile] = useState<UserProfile | null>(null);

  const handleSelect = useCallback((char: CharacterId) => {
    setSelectedCharacter(char);
  }, []);

  const handleBack = useCallback(() => {
    setSelectedCharacter(null);
  }, []);

  const handleGameEnd = useCallback((tempCoins: number) => {
    if (currentProfile && currentProfile.id !== 'guest' && tempCoins > 0) {
      const updated = addCoinsToBank(currentProfile.id, tempCoins);
      setCurrentProfile(updated);
    }
  }, [currentProfile]);

  if (selectedCharacter) {
    return (
      <GameCanvas
        selectedCharacter={selectedCharacter}
        onBackToSelect={handleBack}
        onGameEnd={handleGameEnd}
      />
    );
  }

  return (
    <CharacterSelect
      onSelect={handleSelect}
      currentProfile={currentProfile}
      onProfileChange={setCurrentProfile}
    />
  );
};

export default Index;
