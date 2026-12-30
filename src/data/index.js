import alchemy from './professions/alchemy.json' with { type: 'json' };
import enchanting from './professions/enchanting.json' with { type: 'json' };

// Register each profession file here. The first profession and its first
// recipe are selected when the app opens.
export const professions = [alchemy, enchanting];
