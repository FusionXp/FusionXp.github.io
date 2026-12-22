// Texts of the game in the three languages of the page.
export const TEXTS = {
  es: {
    play: 'Jugar', again: 'Otra vez', share: 'Compartir', resume: 'Seguir', paused: 'Pausa',
    score: 'Puntos', record: 'Récord', newRecord: '¡Nuevo récord!',
    pause: 'Pausar', soundOn: 'Activar sonido', soundOff: 'Silenciar',
    jump: 'Saltar', slash: 'Cortar',
    keys: 'Espacio salta (dos veces para doble salto). X o clic corta.',
    touch: 'Toca la izquierda para saltar y la derecha para cortar.',
    goal: 'Corta pétalos seguidos para subir el combo. Salta los faroles y corta el bambú.',
    game: 'Sakura Ronin: un ronin corre por un camino japonés. Se juega con el teclado o tocando la pantalla.',
    hintLantern: '¡Salta el farol!', hintBamboo: '¡Corta el bambú!', hintPetals: '¡Corta los pétalos!',
    next: 'Te faltan {points} puntos para {rank}', top: 'Llegaste al rango más alto',
    shareText: 'Hice {score} puntos en Sakura Ronin y soy {rank}. ¿Me ganas?', copied: '¡Copiado! Pégalo donde quieras',
    result: 'Fin del juego. {score} puntos. Rango: {rank}.',
    ranks: ['Aprendiz', 'Samurái sin amo', 'Samurái', 'Maestro de la espada', 'Comandante supremo', 'Leyenda'],
  },
  en: {
    play: 'Play', again: 'Play again', share: 'Share', resume: 'Resume', paused: 'Paused',
    score: 'Score', record: 'Best', newRecord: 'New best!',
    pause: 'Pause', soundOn: 'Turn sound on', soundOff: 'Mute',
    jump: 'Jump', slash: 'Slash',
    keys: 'Space jumps (twice for a double jump). X or click slashes.',
    touch: 'Tap the left side to jump and the right side to slash.',
    goal: 'Slash petals in a row to raise your combo. Jump over lanterns and cut the bamboo.',
    game: 'Sakura Ronin: a ronin runs along a Japanese road. Play with the keyboard or by touching the screen.',
    hintLantern: 'Jump over the lantern!', hintBamboo: 'Cut the bamboo!', hintPetals: 'Slash the petals!',
    next: '{points} points to reach {rank}', top: 'You reached the highest rank',
    shareText: 'I scored {score} in Sakura Ronin and my rank is {rank}. Can you beat me?', copied: 'Copied! Paste it anywhere',
    result: 'Game over. {score} points. Rank: {rank}.',
    ranks: ['Apprentice', 'Masterless samurai', 'Samurai', 'Sword master', 'Supreme commander', 'Legend'],
  },
  ja: {
    play: 'スタート', again: 'もう一度', share: 'シェア', resume: '続ける', paused: '一時停止',
    score: 'スコア', record: '最高記録', newRecord: '新記録！',
    pause: '一時停止', soundOn: '音を出す', soundOff: '音を消す',
    jump: 'ジャンプ', slash: '斬る',
    keys: 'スペースでジャンプ（2回で二段ジャンプ）。Xかクリックで斬る。',
    touch: '左をタップでジャンプ、右をタップで斬る。',
    goal: '花びらを続けて斬るとコンボが上がります。灯籠は飛びこえて、竹は斬ろう。',
    game: '桜浪人：浪人が日本の道を走るゲーム。キーボードか画面のタップで遊べます。',
    hintLantern: '灯籠を飛びこえて！', hintBamboo: '竹を斬って！', hintPetals: '花びらを斬って！',
    next: '{rank}まであと{points}点', top: '最高の位になりました',
    shareText: '桜浪人で{score}点、位は{rank}！勝てる？', copied: 'コピーしました！',
    result: 'ゲーム終了。{score}点。位は{rank}。',
    ranks: ['見ならい', '主のいない侍', '侍', '剣の達人', '将軍', '伝説'],
  },
};

export const RANKS = [
  { points: 0, kanji: '見習い', reading: 'minarai' },
  { points: 400, kanji: '浪人', reading: 'rōnin' },
  { points: 1200, kanji: '侍', reading: 'samurai' },
  { points: 3000, kanji: '剣豪', reading: 'kengō' },
  { points: 6000, kanji: '将軍', reading: 'shōgun' },
  { points: 12000, kanji: '伝説', reading: 'densetsu' },
];

export function getTexts() {
  return TEXTS[document.documentElement.lang] ?? TEXTS.en;
}

export function fillText(text, values) {
  return text.replace(/\{(\w+)\}/g, function (match, name) {
    return values[name];
  });
}
