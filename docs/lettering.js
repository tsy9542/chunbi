// Hand-drawn brush outlines. The same 春 is used in the title and as a removable copybook.
const springPath = [
  'M21 20Q27 22 45 18L62 14Q66 12 73 15L76 18Q75 22 68 22Q51 23 31 28Q25 29 22 25L19 21Z',
  'M27 33Q32 34 42 31L60 27Q66 25 69 28Q73 31 69 33L64 34Q51 34 35 39Q30 40 27 36L25 33Z',
  'M8 46Q14 48 27 45L55 40L78 37Q83 35 89 40L91 44Q90 47 82 46Q67 44 56 46Q29 49 18 54Q14 56 8 50L6 47Z',
  'M46 3C49 0 60 4 60 9L57 14Q51 36 43 49Q33 66 16 73L4 77L8 73L2 76Q25 63 35 42Q43 27 46 13Q48 7 43 5Z',
  'M53 43Q59 45 65 51C76 59 87 63 98 66L94 68L97 69Q81 73 76 71Q70 68 65 61L53 46L50 44Z',
  'M29 62Q34 61 40 64L41 73Q43 91 40 97Q36 100 34 94L32 88Q32 70 29 62Z',
  'M34 64L53 60Q60 58 63 56Q66 55 73 61Q74 63 71 67L69 85Q68 95 62 98Q60 99 59 95L56 89L58 86Q62 68 60 64Q54 65 40 69L35 68Z',
  'M38 75L50 72Q55 71 57 74Q57 77 51 78L39 80Z',
  'M38 88Q47 85 54 85L61 86L63 90L57 91L40 93L37 91Z',
  'M26 27L44 23L32 26Z M68 21L77 19L74 21Z M19 53L33 49L23 53Z M78 44L90 46L87 47Z M29 61Q21 72 5 76Q20 70 29 61 M57 9L57 18L44 46Q52 28 57 9 M69 60Q72 73 67 90Q74 68 69 60 M73 68L91 70L83 72Z'
].join(' ');
const yi = 'M4 52Q19 55 51 48L75 43Q81 40 88 45Q94 48 94 53Q93 57 88 57Q61 54 26 62L16 66Q10 67 5 61L2 55L6 57Z M12 66Q37 58 65 56Q36 60 12 66M47 50L72 44L82 43Q77 45 47 50 M80 56L93 57L91 59Z';
const bi = 'M22 4Q28 1 34 7L33 13Q23 26 7 32Q18 21 23 10Z M22 18Q39 12 42 14Q49 17 44 20L25 24Z M30 22Q41 22 39 30Q36 34 33 29Z M55 3C60 2 69 7 66 11Q58 22 44 28Q57 13 55 3 M58 15L78 10Q87 10 88 15L84 17L60 21Z M68 20Q78 19 78 24L70 30L66 29Q69 25 68 20 M21 37Q27 37 40 34L62 31L70 28Q76 28 81 35L77 39L71 53Q69 57 65 54Q52 53 30 60L24 56L65 49L69 35L32 42Q25 44 21 37 M7 47Q25 47 51 42L84 38Q94 38 95 44Q94 46 88 46Q59 44 25 52L14 55Q10 55 7 47 M21 65Q34 65 61 59Q71 57 76 61Q79 64 70 65L32 71Q25 72 21 65 M9 76Q29 75 53 71L78 68Q88 67 91 73Q93 76 83 76Q55 75 17 83Q12 82 9 76 M42 25Q49 23 55 29L52 47L50 84L47 96L44 100L43 87L44 36Z M14 80L32 76L18 81Z M48 95L50 70L50 88Z M37 53L66 48L60 51Z';
const ying = 'M12 16Q27 16 28 26Q26 33 20 30Q14 21 9 17Z M6 45Q12 46 20 40Q24 37 29 42Q31 44 27 49L20 57Q28 60 24 66L16 76L11 78Q18 68 16 61L13 60L18 47L11 51Q7 51 6 45 M2 78Q11 77 17 74Q23 72 36 75Q71 81 97 78L93 82L100 81Q92 90 80 92Q68 93 39 83C25 78 17 79 11 86Q6 90 2 78 M45 10Q53 11 55 18L40 28L39 47L53 41Q51 46 39 56Q34 61 30 53Q34 45 33 24Q36 26 45 16Z M53 21L60 23L76 18Q81 16 88 23Q83 28 82 45Q81 55 74 57L66 46L72 48Q75 48 76 25L62 29L60 64Q60 74 55 75L52 67Q56 36 53 21Z M16 84L8 89L6 87Z M44 83L75 93L64 91Z M84 81L98 79L91 82Z';
function logo() {
  document.getElementById('brand').innerHTML = `<svg viewBox="-3 -3 436 114" role="img" aria-label="一筆迎春">
    <defs><filter id="edges" x="-8%" y="-10%" width="116%" height="125%" color-interpolation-filters="sRGB"><feTurbulence baseFrequency="0.34" type="fractalNoise" numOctaves="3" seed="16" result="noise"/><feDisplacementMap scale="2.5" in="SourceGraphic" in2="noise" xChannelSelector="R" yChannelSelector="B"/></filter></defs>
    <g filter="url(#edges)" fill="#2f2019">
      <path style="transform-box:fill-box" transform="translate(1 -3) scale(.89 1.04)" d="${yi}"/>
      <path transform="translate(90 7) skewX(-5) scale(1 .97)" d="${bi}"/>
      <path transform="translate(187 8) skewX(-4) scale(.98 .98)" d="${ying}"/>
      <path transform="translate(281 0) skewX(-3) scale(1.08 1.03)" d="${springPath}"/>
      <g transform="translate(392 45) rotate(4)"><rect width="36" height="40" x="0" y="0" rx="5" fill="#b83220"/>
        <path fill="none" stroke="#fff3d8" stroke-width="2" d="M6 7H28Q30 7 30 10V33H6ZM10 12L13 15 M8 17H15L12 22V31M12 21L16 24M18 11H28M19 14H27V18H19ZM18 21H28V30H18ZM23 21V30M18 25.5H28"/>
      </g>
    </g></svg>`;
}
logo();
function finishIntro(){
  document.body.classList.remove('entering');
  for(const name of ['pointerdown','keydown'])document.removeEventListener(name,finishIntro,true);
}
if(matchMedia('(prefers-reduced-motion: reduce)').matches)finishIntro();
else {
  for(const name of ['pointerdown','keydown'])document.addEventListener(name,finishIntro,true);
  setTimeout(finishIntro,1700);
}
