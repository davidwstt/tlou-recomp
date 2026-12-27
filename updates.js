// what changed in each published version, newest first; the version is the one in release/manifest.json
export const UPDATES = [
  { v: '0.1.1-alpha', d: '2026-12-27',
    en: ['First public test version.', 'Fixed: the game had no sound.', 'Fixed the cause of a crash in the first level (a removed scenery piece was still being asked for).', 'Frame generation can now fill the screen up to 30 frames a second.', '<strong>Known problems:</strong> the sound can stutter, there are dark patches on hair, and the game runs at about 16 to 20 frames a second before frame generation.'],
    pt: ['Primeira versão pública de teste.', 'Corrigido: o jogo estava sem som.', 'Corrigida a causa de uma queda na primeira fase (o jogo pedia uma peça do cenário que tinha sido tirada).', 'O gerador de quadros agora completa a tela até 30 quadros por segundo.', '<strong>Problemas conhecidos:</strong> o som pode picotar, há manchas escuras no cabelo, e o jogo roda a uns 16 a 20 quadros por segundo antes do gerador.'] },
];
