import React, { useState, useEffect } from 'react';

export enum GameStatus {
  START = 'START',
  PLAYING = 'PLAYING',
  WON = 'WON',
  LOST = 'LOST'
}

export interface GameState {
  status: GameStatus;
  level: number;
  score: number;
}

export const useGameState = () => {
  const [state, setState] = useState<GameState>({
    status: GameStatus.START,
    level: 1,
    score: 0,
  });

  const startGame = () => setState(prev => ({ ...prev, status: GameStatus.PLAYING }));
  const winGame = () => setState(prev => ({ ...prev, status: GameStatus.WON }));
  const loseGame = () => setState(prev => ({ ...prev, status: GameStatus.LOST }));
  const resetGame = () => setState({ status: GameStatus.START, level: 1, score: 0 });
  const nextLevel = () => setState(prev => ({ ...prev, status: GameStatus.PLAYING, level: prev.level + 1 }));

  return { state, startGame, winGame, loseGame, resetGame, nextLevel };
};
