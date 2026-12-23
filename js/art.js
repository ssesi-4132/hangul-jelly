'use strict';
/* 낱말 그림과 꾸미기 소품. 납작한 벡터 그림을 거리장으로 부풀려 젤리 스티커로 만든다. */
const Art = (() => {
  const c = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  const e = (x, y, rx, ry, f, rot = 0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}/>`;
  const p = (d, f) => `<path d="${d}" fill="${f}"/>`;
  const l = (d, s, w = 4) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const q = (x, y, w, h, r, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
  const INK = '#3a1a26';
  const eye = (x, y, r = 4) => c(x, y, r, INK)+c(x-r*.3, y-r*.35, r*.36, '#fff');
  const eyes = (x, y, g, r) => eye(x-g, y, r)+eye(x+g, y, r);
  const smile = (x, y, w = 6) => l(`M${x-w} ${y}Q${x} ${y+w*1.1} ${x+w} ${y}`, INK, 3);
  const blush = (x, y, g, r = 4.5, f = '#ff9bb0') => e(x-g, y, r*1.25, r*.8, f)+e(x+g, y, r*1.25, r*.8, f);
  const hair = '#5a3426', skin = '#ffd9bd';

  const A = {
    bag: l('M34 34Q34 12 50 12T66 34', '#c23b5a', 7)+q(12,30,76,58,18,'#ff5d7e')+p('M12 50V46Q12 30 30 30H70Q88 30 88 46V50Q88 62 76 62H24Q12 62 12 50Z','#ff87a0')+q(42,52,16,18,6,'#ffd34d')+c(50,61,3,'#c98a00')+q(22,70,14,10,4,'#ff87a0')+q(64,70,14,10,4,'#ff87a0'),
    butterfly: e(28,34,24,22,'#ff9f43',-20)+e(72,34,24,22,'#ff9f43',20)+e(31,68,18,17,'#ff6b9d',15)+e(69,68,18,17,'#ff6b9d',-15)+c(27,33,10,'#ffe08a')+c(73,33,10,'#ffe08a')+c(31,69,7,'#ffd0e0')+c(69,69,7,'#ffd0e0')+l('M47 24Q42 10 34 10M53 24Q58 10 66 10','#6b4231',4)+c(34,10,4,'#6b4231')+c(66,10,4,'#6b4231')+e(50,52,9,30,'#8a5a44')+eyes(50,34,4,2.6)+l('M44 56H56M45 66H55','#6b4231',3),
    squirrel: p('M60 86Q98 84 92 48Q88 16 66 18Q54 20 60 34Q72 44 60 60Z','#b8693a')+l('M70 28Q82 34 80 56Q78 72 68 78','#e8a874',7)+e(42,70,24,22,'#d98a52')+e(42,74,14,15,'#ffe6cc')+c(24,24,8,'#b8693a')+c(52,22,8,'#b8693a')+c(38,38,23,'#d98a52')+e(38,46,15,12,'#ffe6cc')+eyes(38,37,9,4)+e(38,43,3.4,2.6,INK)+smile(38,46,4)+blush(38,46,16,3.6)+e(40,68,8,9,'#8a5230')+p('M30 65Q40 55 50 65Q46 69 40 69T30 65Z','#5f351f'),
    ramen: l('M34 26Q28 18 34 10M52 24Q46 16 52 8M70 26Q64 18 70 10','#ffffff',5)+e(50,48,42,15,'#ffb347')+l('M20 46Q30 38 40 46T60 46T80 46M26 52Q36 45 46 52T66 52T76 51','#ffe39a',5)+e(66,42,12,8,'#fff')+c(66,42,5,'#ffb000')+p('M30 34L38 50L26 50Z','#3fae5a')+p('M8 50Q10 88 36 90H64Q90 88 92 50Q70 62 50 62T8 50Z','#ff5252')+l('M20 68Q50 80 80 68','#ffffff',5),
    mic: p('M40 50H60L56 88Q55 94 50 94T44 88Z','#5b6cff')+q(34,44,32,11,5,'#ffd34d')+c(50,28,22,'#aab4c8')+l('M32 20Q50 28 68 20M29 30Q50 40 71 30M42 8Q38 28 44 49M58 8Q62 28 56 49','#8792aa',2.6)+c(50,68,4,'#fff'),
    banana: p('M18 20Q16 78 74 88Q90 90 92 82Q92 76 84 74Q46 64 36 18Q34 10 26 10T18 20Z','#ffd21f')+p('M18 24Q18 76 74 86Q86 88 91 80Q80 82 66 78Q28 66 24 14Q18 16 18 24Z','#ffb800')+p('M20 6H34L36 18Q26 22 18 18Z','#8a6a2a')+c(90,81,5,'#8a6a2a')+eyes(48,58,7,3.6)+smile(47,64,4),
    apple: l('M50 30Q48 16 56 8','#7a4a2a',6)+p('M54 20Q62 4 82 10Q78 28 54 20Z','#5cc45a')+p('M50 30Q36 18 22 26Q6 36 12 60Q20 92 38 92Q46 92 50 88Q54 92 62 92Q80 92 88 60Q94 36 78 26Q64 18 50 30Z','#ff3b4e')+eyes(50,56,11,4.6)+smile(50,64,6)+blush(50,64,22),
    icecream: p('M28 54L50 96L72 54Z','#f0a955')+l('M36 60L58 80M46 58L64 70M64 60L42 80M54 58L38 70','#d6883a',2.8)+c(33,46,17,'#ff9ac0')+c(67,46,17,'#9be3c2')+c(50,28,20,'#fff0c2')+p('M22 50Q30 62 38 54Q44 64 52 54Q60 64 66 54Q74 62 80 50Q70 58 50 56T22 50Z','#ff7fae')+c(50,8,6,'#ff3b4e')+eyes(50,28,7,3.4)+smile(50,33,4),
    car: p('M22 48Q28 22 46 22H60Q74 22 82 48Z','#ff7a59')+p('M30 46Q34 30 46 30V46Z','#c9f0ff')+p('M52 30H58Q68 30 73 46H52Z','#c9f0ff')+q(6,44,88,32,16,'#ff5436')+e(90,56,4,6,'#ffe27a')+q(40,52,14,4,2,'#ffb09c')+c(26,76,13,'#4a3a48')+c(74,76,13,'#4a3a48')+c(26,76,5.5,'#e8e2ee')+c(74,76,5.5,'#e8e2ee'),
    train: q(20,16,60,62,16,'#2f9bff')+q(14,10,72,12,6,'#ffd34d')+q(28,28,19,18,5,'#d8f5ff')+q(53,28,19,18,5,'#d8f5ff')+c(50,60,9,'#fff3b0')+c(50,60,5,'#ffcf33')+e(29,62,5,4,'#ff9bb0')+e(71,62,5,4,'#ff9bb0')+eyes(50,38,12,3.8)+q(12,74,76,10,5,'#ff5436')+c(30,88,8,'#4a3a48')+c(50,88,8,'#4a3a48')+c(70,88,8,'#4a3a48'),
    camera: q(30,16,30,20,7,'#3ec6b5')+q(8,26,84,58,16,'#48d6c4')+q(8,46,84,18,0,'#2ea899')+c(50,56,23,'#fff')+c(50,56,17,'#38506b')+c(50,56,10,'#6fa8dc')+c(44,50,4.5,'#fff')+c(80,36,4.5,'#ffd34d')+q(16,32,12,7,3.5,'#fff'),
    ostrich: l('M44 72L40 94M56 72L60 94','#ff9f6b',5)+l('M34 94H42M58 94H68','#ff9f6b',5)+e(48,60,30,21,'#6b4a5e')+e(24,56,14,11,'#fff',-25)+e(40,68,16,8,'#543848',10)+l('M68 54Q80 46 72 20','#ffb98f',9)+c(72,18,11,'#ffb98f')+p('M80 16L96 20L80 26Z','#ff8a3d')+eye(74,16,3.8)+l('M68 8L66 2M73 7L74 1','#6b4a5e',3),
    pineapple: p('M50 36Q30 26 26 8Q42 12 46 22Q44 8 50 2Q56 8 54 22Q58 12 74 8Q70 26 50 36Z','#43b85c')+e(50,64,28,31,'#ffc21f')+l('M28 52L62 92M34 42L74 80M46 36L78 66M72 52L38 92M66 42L26 80M54 36L22 66','#e89a00',2.6)+c(39,62,7,'#ffd95e')+c(61,62,7,'#ffd95e')+eyes(50,62,11,4.4)+smile(50,70,5)+blush(50,70,20,4),
    hippo: c(24,24,9,'#8f8fd8')+c(76,24,9,'#8f8fd8')+c(24,24,4.5,'#ffb0c8')+c(76,24,4.5,'#ffb0c8')+e(50,42,32,28,'#a7a7ee')+e(50,68,40,24,'#bcbcf7')+eyes(50,38,14,4.8)+e(37,60,4,5,'#7272bd')+e(63,60,4,5,'#7272bd')+l('M26 74Q50 90 74 74','#5c5ca6',3.6)+q(36,77,8,8,2.5,'#fff')+q(56,77,8,8,2.5,'#fff')+blush(50,54,30,4.6),
    baseball: c(50,50,41,'#fffaf0')+l('M22 20Q40 50 22 80M78 20Q60 50 78 80','#ff4b4b',3.6)+l('M24 32L34 30M29 44L38 43M29 56L38 57M24 68L34 70M76 32L66 30M71 44L62 43M71 56L62 57M76 68L66 70','#ff4b4b',3)+eyes(50,48,7,3.8)+smile(50,56,4.5),
    fishbowl: p('M30 14H70Q74 24 80 30Q96 46 88 68Q80 90 50 90T12 68Q4 46 20 30Q26 24 30 14Z','#d5f3ff')+p('M12 44Q30 38 50 44T89 44Q94 58 88 68Q80 90 50 90T12 68Q6 56 12 44Z','#5cc8ff')+q(26,9,48,9,4.5,'#eafaff')+p('M64 62L80 52V74Z','#ff7a1f')+e(50,62,18,13,'#ff9a3d')+l('M50 52Q56 62 50 73','#fff',4)+eye(42,59,3.6)+c(26,56,3,'#fff')+c(22,48,2.2,'#fff')+p('M20 80Q30 74 40 82T62 82T80 80Q68 90 50 90T20 80Z','#ffe39a'),
    fox: p('M12 10L40 26L16 48Z','#ff8330')+p('M88 10L60 26L84 48Z','#ff8330')+p('M18 18L32 27L20 38Z','#6b3a2a')+p('M82 18L68 27L80 38Z','#6b3a2a')+p('M50 20Q88 20 88 52Q86 66 50 92Q14 66 12 52Q12 20 50 20Z','#ff9340')+p('M12 54Q30 50 50 74Q70 50 88 54Q84 68 50 92Q16 68 12 54Z','#fff6ea')+eyes(50,50,17,4.8)+e(50,78,6,4.6,INK)+blush(50,63,27,4.4),
    duck: e(56,68,36,23,'#ffd21f')+p('M84 60Q98 52 96 42Q82 44 76 54Z','#ffbf00')+e(60,68,20,12,'#ffb800',-8)+c(36,34,22,'#ffd83d')+p('M18 34Q2 34 4 42Q12 50 24 44Z','#ff8a1f')+eye(32,29,4.8)+e(40,40,5,3.4,'#ff9f7a')+l('M36 13Q38 6 44 6','#ffbf00',4),
    yogurt: q(28,20,44,72,12,'#ffe3c2')+q(24,8,52,14,6,'#ff4b5c')+p('M28 40H72V74H28Z','#ff4b5c')+c(50,57,13,'#fff')+eyes(50,55,5,3)+smile(50,60,3.4)+q(26,28,48,6,3,'#ffd0a3')+q(26,80,48,6,3,'#ffd0a3'),
    umbrella: l('M50 46V82Q50 92 60 92T70 82','#8a5a44',6)+p('M6 52Q8 12 50 10Q92 12 94 52Q86 44 78 50Q70 42 64 50Q56 42 50 50Q44 42 36 50Q30 42 22 50Q14 44 6 52Z','#ff5d8f')+p('M36 50Q34 24 50 10Q66 24 64 50Q56 42 50 50Q44 42 36 50Z','#ffd34d')+c(50,8,4,'#8a5a44'),
    ghost: p('M50 8Q84 8 84 46V84Q84 94 74 86Q66 80 60 88Q50 98 42 88Q34 80 26 87Q16 94 16 84V46Q16 8 50 8Z','#f6f0ff')+e(12,56,8,6,'#f6f0ff',-30)+e(88,56,8,6,'#f6f0ff',30)+eyes(50,42,13,5.6)+e(50,60,7,8,INK)+e(50,63,4,4,'#ff6b81')+blush(50,54,25,5),
    lion: [0,1,2,3,4,5,6,7,8,9,10,11].map(i => c(50+33*Math.cos(i*.5236),50+33*Math.sin(i*.5236),14,i%2?'#e07a1f':'#f08c2e')).join('')+c(26,26,7,'#ffc460')+c(74,26,7,'#ffc460')+c(50,51,30,'#ffcb66')+e(50,64,15,11,'#fff3dc')+eyes(50,46,12,4.6)+p('M44 55H56L50 62Z',INK)+p('M42 66Q50 64 58 66Q56 76 50 76T42 66Z','#c9364a')+blush(50,58,22,4.4),
    tooth: p('M50 18Q34 6 20 18Q8 32 18 56Q22 92 32 92Q40 92 42 72Q50 62 58 72Q60 92 68 92Q78 92 82 56Q92 32 80 18Q66 6 50 18Z','#ffffff')+eyes(50,42,13,5)+smile(50,51,6)+blush(50,51,24,5),
    milk: p('M24 34L36 12H76L64 34Z','#d8ecff')+p('M64 34L76 12L84 32V88H64Z','#8fc6f5')+q(34,5,44,10,4,'#5aa9ee')+q(20,32,46,60,6,'#ffffff')+p('M20 62Q32 54 43 62T66 62V86Q66 92 60 92H26Q20 92 20 86Z','#5aa9ee')+eyes(43,47,8,3.8)+smile(43,53,4)+blush(43,53,15,3.2),
    cucumber: `<g transform="rotate(38 50 50)">${q(4,32,92,36,18,'#4fb84a')}${l('M16 42H60M30 56H82M70 42H84','#86d873',4)}${c(24,60,2.4,'#2f8a35')}${c(66,40,2.4,'#2f8a35')}${c(88,60,2.4,'#2f8a35')}</g>`+eyes(50,46,8,4)+smile(50,54,4.6),
    grapes: l('M52 24Q50 12 58 5','#7a4a2a',6)+p('M54 16Q70 2 86 14Q78 30 54 22Z','#5cc45a')+[[30,34],[50,32],[70,34],[22,50],[40,50],[60,50],[78,50],[32,66],[50,66],[68,66],[41,81],[59,81],[50,92]].map(([x,y],i) => c(x,y,i===12?7:11,i%2?'#8d4be0':'#a463f2')+c(x-3.6,y-4,2.4,'#e2c8ff')).join('')+eyes(50,54,9,4)+smile(50,62,4.4),
    hat: e(50,72,45,15,'#ffcf6b')+p('M22 70Q20 26 50 24T78 70Q50 82 22 70Z','#ffdf94')+p('M21 58Q50 72 79 58L79 70Q50 84 21 70Z','#ff6b8b')+c(70,62,8,'#fff')+c(70,62,3.6,'#ffcf33'),
    mom: p('M50 8Q88 8 88 50Q90 84 76 92H24Q10 84 12 50Q12 8 50 8Z',hair)+e(50,54,29,31,skin)+p('M20 50Q24 26 52 26Q78 26 80 50Q68 46 60 32Q48 46 20 50Z',hair)+eyes(50,56,12,4.4)+smile(50,66,7)+blush(50,66,20,4.8)+c(18,70,4,'#ffd34d')+c(82,70,4,'#ffd34d'),
    dad: c(18,54,8,skin)+c(82,54,8,skin)+e(50,54,33,35,skin)+p('M16 46Q12 10 50 10T84 46Q78 30 64 30Q44 34 30 28Q20 32 16 46Z','#3b2a2a')+eyes(50,52,13,4.4)+l('M30 42Q36 38 42 42M58 42Q64 38 70 42','#3b2a2a',4)+smile(50,66,8)+blush(50,63,22,4.8),
    baby: c(17,56,8,skin)+c(83,56,8,skin)+c(50,54,36,'#ffe3cc')+l('M50 20Q42 8 52 6Q60 6 56 13',hair,5)+eyes(50,52,14,5)+blush(50,63,23,5.6)+c(50,68,9,'#7fd0ff')+c(50,68,4.4,'#fff'),
    rabbit: e(34,22,9,22,'#fff',-8)+e(66,22,9,22,'#fff',8)+e(34,24,4,14,'#ffb3c8',-8)+e(66,24,4,14,'#ffb3c8',8)+e(50,62,34,30,'#ffffff')+eyes(50,58,14,5)+e(50,66,4,3,'#ff7f9f')+smile(50,69,5)+blush(50,69,23,5),
    egg: p('M50 4Q86 28 86 60Q84 96 50 96T14 60Q14 28 50 4Z','#fff3d6')+c(34,40,9,'#ff8fb1')+c(66,32,7,'#7ed6ff')+c(68,62,11,'#ffd34d')+c(36,72,10,'#8fe0a8')+c(52,52,6,'#c79bff')+c(24,58,5,'#ffb36b')+c(56,84,6,'#ff8fb1'),
    ...Object.fromEntries([['mochi1','#ff9db8','#ff6d95'],['mochi2','#8fe6c6','#3fc79c'],['mochi3','#ffd766','#ffb020']].map(([k, a, b]) => [k, p('M50 22Q92 22 95 62Q96 90 50 90T5 62Q8 22 50 22Z',a)+eyes(50,55,15,5.4)+smile(50,62,6)+blush(50,63,28,5.4,b)])),
    /* 꾸미기 소품 */
    a_crown: p('M10 84L6 34L28 54L50 16L72 54L94 34L90 84Z','#ffc61f')+q(8,74,84,16,8,'#ffb000')+c(50,18,7,'#ff5d7e')+c(8,34,6,'#5cc8ff')+c(92,34,6,'#5cc8ff')+c(50,82,5,'#ff5d7e')+c(28,82,4,'#7fe0b0')+c(72,82,4,'#7fe0b0'),
    a_ribbon: p('M46 50Q8 14 8 50T46 56Z','#ff5d8f')+p('M54 50Q92 14 92 50T54 56Z','#ff5d8f')+p('M40 58L28 88L48 76Z','#ff87ae')+p('M60 58L72 88L52 76Z','#ff87ae')+c(50,53,13,'#ff9dbd'),
    a_party: p('M50 10L82 88Q50 100 18 88Z','#7a6bff')+l('M38 44L60 50M30 64L70 74','#ffd34d',7)+c(50,11,10,'#ff5d8f')+c(26,88,6,'#fff')+c(42,92,6,'#fff')+c(58,92,6,'#fff')+c(74,88,6,'#fff'),
    a_flower: [0,1,2,3,4,5].map(i => c(50+25*Math.cos(i*1.0472),50+25*Math.sin(i*1.0472),17,'#ff9ac0')).join('')+c(50,50,16,'#ffd34d'),
    a_sprout: l('M50 94V48','#4fb84a',9)+p('M50 52Q44 14 8 22Q12 58 50 52Z','#6fdc6a')+p('M50 52Q56 14 92 22Q88 58 50 52Z','#58c955'),
    a_glasses: c(24,50,22,'#ff5d7e')+c(76,50,22,'#ff5d7e')+l('M44 46Q50 42 56 46','#ff5d7e',8)+c(24,50,14,'#4a3a6a')+c(76,50,14,'#4a3a6a')+l('M17 46L23 40M69 46L75 40','#fff',4),
    a_cat: p('M8 88L14 20L46 62Z','#ffb35c')+p('M92 88L86 20L54 62Z','#ffb35c')+p('M17 72L20 38L36 60Z','#ff8fa8')+p('M83 72L80 38L64 60Z','#ff8fa8')+l('M12 86Q50 50 88 86','#ff9a3d',8),
    a_bunny: e(32,44,13,40,'#ffffff',-10)+e(68,44,13,40,'#ffffff',10)+e(32,46,6,28,'#ffb3c8',-10)+e(68,46,6,28,'#ffb3c8',10)+l('M18 88Q50 66 82 88','#ff87ae',8),
    a_beanie: p('M12 72Q12 22 50 22T88 72Z','#3ec6b5')+l('M32 68Q30 42 42 28M68 68Q70 42 58 28M50 68V28','#2ea899',4)+q(6,66,88,22,11,'#ffe9c9')+c(50,16,13,'#ffe9c9'),
    a_chef: c(26,40,20,'#fff')+c(74,40,20,'#fff')+c(50,28,23,'#fff')+q(22,42,56,46,8,'#ffffff')+q(20,72,60,18,7,'#ffb0b8'),
    a_star: l('M34 92Q30 60 22 42M66 92Q70 60 78 42','#ffb000',6)+[[22,28],[78,28]].map(([x,y]) => `<path d="${Array.from({length:10},(_,i)=>{const r=i%2?9:20,a=-Math.PI/2+i*Math.PI/5;return (i?'L':'M')+(x+r*Math.cos(a)).toFixed(1)+' '+(y+r*Math.sin(a)).toFixed(1)}).join('')}Z" fill="#ffd21f" stroke="#ffd21f" stroke-width="5" stroke-linejoin="round"/>`).join('')+l('M16 92Q50 76 84 92','#ff7a59',8),
    a_phones: l('M14 66Q10 14 50 14T86 66','#5b6cff',9)+q(4,54,22,36,11,'#ff5d8f')+q(74,54,22,36,11,'#ff5d8f'),
  };

  /* [글자, 낱말, 그림, 어떻게 말할지] */
  const WORD = {
    가:['가방','bag'], 나:['나비','butterfly'], 다:['다람쥐','squirrel'], 라:['라면','ramen'], 마:['마이크','mic'], 바:['바나나','banana'], 사:['사과','apple'],
    아:['아이스크림','icecream'], 자:['자동차','car'], 차:['기차','train','칙칙폭폭 기차! 차!'], 카:['카메라','camera'], 타:['타조','ostrich'], 파:['파인애플','pineapple'], 하:['하마','hippo'],
    야:['야구공','baseball'], 어:['어항','fishbowl'], 여:['여우','fox'], 오:['오리','duck'], 요:['요구르트','yogurt'], 우:['우산','umbrella'], 유:['유령','ghost'], 으:['으르렁','lion','으르렁! 사자! 으!'], 이:['이','tooth','하얀 이! 이!'],
  };
  const JN = { ㄱ:['기역','가'], ㄴ:['니은','나'], ㄷ:['디귿','다'], ㄹ:['리을','라'], ㅁ:['미음','마'], ㅂ:['비읍','바'], ㅅ:['시옷','사'], ㅇ:['이응','아'], ㅈ:['지읒','자'], ㅊ:['치읓','차'], ㅋ:['키읔','카'], ㅌ:['티읕','타'], ㅍ:['피읖','파'], ㅎ:['히읗','하'] };
  const WORDS = [['엄마','mom'],['아빠','dad'],['아기','baby'],['우유','milk'],['오이','cucumber'],['나비','butterfly'],['오리','duck'],['사과','apple'],['포도','grapes'],['모자','hat'],['토끼','rabbit']];
  const ACC = ['a_crown','a_ribbon','a_party','a_flower','a_sprout','a_glasses','a_cat','a_bunny','a_beanie','a_chef','a_star','a_phones'];

  function info(ch) {
    if (JN[ch]) { const [nm, sy] = JN[ch], w = WORD[sy]; return { sound: nm, word: w[0], art: w[1], say: `${nm}! ${w[0]}!`, hi: 0 }; }
    const w = WORD[ch]; return w ? { sound: ch, word: w[0], art: w[1], say: w[2] || `${w[0]}! ${ch}!`, hi: Math.max(0, [...w[0]].indexOf(ch)) } : { sound: ch, word: '', art: '', say: ch };
  }

  /* 정확한 거리 변환(Felzenszwalb) */
  function edt(g, n) {
    const INF = 1e9, f = new Float64Array(n), d = new Float64Array(n), v = new Int16Array(n), z = new Float64Array(n+1);
    const run = (o, st) => {
      for (let i = 0; i < n; i++) f[i] = g[o+i*st]; let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
      for (let i = 1; i < n; i++) { let s; do { const r = v[k]; s = (f[i]+i*i-f[r]-r*r)/(2*i-2*r); } while (s <= z[k] && --k > -1); k++; v[k] = i; z[k] = s; z[k+1] = INF; }
      k = 0; for (let i = 0; i < n; i++) { while (z[k+1] < i) k++; d[i] = (i-v[k])*(i-v[k])+f[v[k]]; } for (let i = 0; i < n; i++) g[o+i*st] = d[i];
    };
    for (let x = 0; x < n; x++) run(x, n); for (let y = 0; y < n; y++) run(y*n, 1); return g;
  }
  const blur = (s, n) => { const t = s.slice(); for (let y = 1; y < n-1; y++) for (let x = 1; x < n-1; x++) { const i = y*n+x; t[i] = (s[i]*4+(s[i-1]+s[i+1]+s[i-n]+s[i+n])*2+s[i-n-1]+s[i-n+1]+s[i+n-1]+s[i+n+1])/16; } return t; };
  /* 풍선처럼 부풀린 높이: 윤곽을 0으로 묶고 포아송 방정식을 푼 뒤 제곱근 */
  function inflate(px, n) {
    const solve = (m, f, on, it, w) => { for (let k = 0; k < it; k++) for (let y = 1; y < m-1; y++) for (let x = 1; x < m-1; x++) { const i = y*m+x; if (on[i]) f[i] += w*((f[i-1]+f[i+1]+f[i-m]+f[i+m]+1)/4-f[i]); } };
    const m = n/4, on = new Uint8Array(m*m), f = new Float32Array(m*m); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) on[y*m+x] = px[((y*4+2)*n+x*4+2)*4+3] > 127; solve(m, f, on, 70, 1.9);
    const o2 = new Uint8Array(n*n); let g = new Float32Array(n*n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y*n+x; o2[i] = px[i*4+3] > 127; if (o2[i]) { const u = clamp01((x-2)/4, m), v = clamp01((y-2)/4, m), X = u|0, Y = v|0, p = u-X, q = v-Y; g[i] = 16*((f[Y*m+X]*(1-p)+f[Y*m+X+1]*p)*(1-q)+(f[Y*m+m+X]*(1-p)+f[Y*m+m+X+1]*p)*q); } }
    solve(n, g, o2, 26, 1.0); for (let i = 0; i < g.length; i++) g[i] = Math.sqrt(Math.max(0, g[i]))*1.6/n; for (let i = 0; i < 4; i++) g = blur(g, n); return g;
  }
  const clamp01 = (v, m) => Math.max(0, Math.min(m-1.001, v));
  const AR = .15, cache = {};
  const svg = (id, px) => `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="-15 -15 130 130">${A[id]}</svg>`;
  function get(id) {
    if (cache[id]) return cache[id];
    const o = cache[id] = { ready: false, r: AR };
    if (!A[id]) return o;
    const im = new Image(), n = 256;
    im.onload = () => {
      const cv = document.createElement('canvas'); cv.width = cv.height = n; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, n, n);
      const px = x.getImageData(0, 0, n, n).data, N = n*n, a = new Float64Array(N), b = new Float64Array(N), INF = 1e6;
      for (let i = 0; i < N; i++) { const on = px[i*4+3] > 127; a[i] = on ? INF : 0; b[i] = on ? 0 : INF; }
      edt(a, n); edt(b, n);
      let s = new Float32Array(N); const k = SPAN/n; for (let i = 0; i < N; i++) s[i] = a[i] > 0 ? Math.min(AR, (Math.sqrt(a[i])-.5)*k) : -(Math.sqrt(b[i])-.5)*k;
      for (let i = 0; i < 4; i++) s = blur(s, n);
      const ht = inflate(px, n), data = new Float32Array(N*4); for (let i = 0; i < N; i++) { data[i*4] = Math.min(.4, AR-s[i]); data[i*4+1] = ht[i]; data[i*4+3] = 1; }
      o.tex = { n, data, gen: -1 }; const big = document.createElement('canvas'); big.width = big.height = 512; big.getContext('2d').drawImage(im, 0, 0, 512, 512); o.art = { img: big, gen: -1 }; o.ready = true;
    };
    im.src = 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg(id, 512)); return o;
  }
  return { get, info, WORDS, ACC, ids: Object.keys(A), src: id => A[id] };
})();
