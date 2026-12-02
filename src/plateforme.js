// Touche de raccourci à afficher dans les infobulles : ⌘ sur Mac, Ctrl ailleurs
export const EST_MAC = /Mac/i.test(navigator.platform);
export const MOD = EST_MAC ? '⌘' : 'Ctrl';
