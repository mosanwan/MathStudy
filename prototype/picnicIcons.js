function picnicIcon(name){
 if(!['style','garden','book','claw','park','fish'].includes(name))return '';
 const uid='picnic'+(picnicIcon.serial=(picnicIcon.serial+1)>>>0||1)+'-';
 const ink='#63392d',coffee='#472a26',rim='#fff9e7';
 const palette={
   apricot:['#ffdb85','#ffac4d','#ed692e'],cream:['#fffef0','#fff0ce','#efba8b'],
   milk:['#fffdf3','#fff8e8','#e0c5b3'],pink:['#ffdcdb','#ff96a3','#ed5a73'],
   red:['#ffab80','#ff685c','#c93b41'],peach:['#ffd2aa','#ff9572','#f0684c'],
   honey:['#fff8a0','#ffcd48','#f99229'],aqua:['#c1ffff','#5be1d7','#20a4bd'],
   mint:['#c5f8aa','#74d589','#2d9a6c'],blue:['#b6f0ff','#6ec9ef','#4777c4'],
   sea:['#86e7d0','#36c4b8','#11839c'],wood:['#ffe29b','#efb166','#b76338'],
   violet:['#f4d9ff','#cba3fc','#916dcf'],glass:['#7fcfea','#d4ffef','#71dacf']
 };
 const defs=new Map(),trim=[];
 function color(c){
   if(!palette[c])return c;
   if(!defs.has(c)){
     const [a,b,d]=palette[c];
     defs.set(c,`<linearGradient id="${uid+c}" x1=".37" y1="0" x2=".58" y2="1"><stop stop-color="${a}"/><stop offset=".59" stop-color="${b}"/><stop offset="1" stop-color="${d}"/></linearGradient>`);
   }
   return `url(#${uid+c})`;
 }
 const paint=(fill,w,edge)=>`fill="${color(fill)}"`+(w?` stroke="${color(edge)}" stroke-width="${w}"`:'');
 const p=(d,fill,w=0,edge=ink)=>`<path d="${d}" ${paint(fill,w,edge)}/>`;
 const line=(d,c=ink,w=3)=>p(d,'none',w,c);
 const dot=(x,y,r,c,h=r,w=0,edge=ink)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${h}" ${paint(c,w,edge)}/>`;
 const box=(x,y,w,h,r,c,b=0,edge=ink)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${paint(c,b,edge)}/>`;
 const group=(transform,html)=>`<g transform="${transform}">${html}</g>`;
 // 模切边统一放在图案后面，重叠的玩偶、耳朵和小配件之间没有白缝。
 function layer(transform,draw){
   trim.push(`<g transform="${transform}">`);
   const html=draw();
   trim.push('</g>');
   return group(transform,html);
 }
 function cut(d,c,w=3.6){
   trim.push(p(d,rim,12,rim));
   return p(d,c,w);
 }
 function round(x,y,r,c,h=r,w=3.4){
   trim.push(dot(x,y,r,rim,h,12,rim));
   return dot(x,y,r,c,h,w);
 }
 const eye=(x,y,r=6)=>dot(x,y,r,coffee,r*1.11)+dot(x+r*.15,y+r*.52,r*.53,'#9c5741',r*.29)+
   dot(x-r*.27,y-r*.36,r*.36,'#fffef5')+dot(x+r*.38,y+r*.28,r*.16,'white');
 function star(x,y,scale,angle=0){
   return layer(`translate(${x} ${y}) rotate(${angle}) scale(${scale})`,()=>
     cut('M-4 -16Q0 -26 5 -16L9 -9L18 -8Q27 -7 19 1L13 7L15 16Q16 24 8 20L0 16L-8 20Q-16 24 -15 15L-13 7L-20 0Q-26 -7 -17 -8L-9 -9Z','honey',3.4)+
     line('M-13 -4L-6 -5L-2 -13','#fffce2',3.8)+dot(8,9,2.1,'#ffeba1'));
 }
 function style(){
   function head(milk){
     const outline=milk?
       'M-31 -6Q-31 -25 -25 -25Q-20 -25 -12 -21Q-2 -25 10 -22Q26 -36 30 -27Q33 -21 31 -8C42 17 24 31 0 31C-24 31 -42 16 -31 -6Z':
       'M-30 -10Q-32 -33 -25 -31Q-19 -31 -10 -24Q1 -27 11 -23Q28 -37 30 -27L30 -9C41 14 25 30 1 30C-22 31 -42 16 -30 -10Z';
     const cap=milk?
       p('M10 -20Q24 -32 28 -26Q31 -20 29 -8L32 2Q19 6 13 -4Z','#dda471')+
       p('M-31 12Q-25 19 -14 18Q4 16 16 19Q24 19 31 10Q27 28 1 29Q-23 29 -31 12Z','#fffaf0'):
       p('M-32 10Q-28 -3 -16 0Q-9 1 -5 -8Q1 5 10 5Q26 2 29 15Q22 27 1 28Q-22 30 -32 10Z','milk')+
       p('M-14 -22Q-11 -15 -8 -14L-7 -23M-5 -24Q-2 -11 1 -14L4 -24M6 -23L8 -15Q12 -16 14 -23','#d76630')+
       p('M-31 -6Q-20 -4 -31 -1M-32 0Q-19 1 -32 5M31 -7Q20 -5 32 -2M32 0Q17 2 32 5','#db632d');
     const dx=milk?0:-7;
     return cut(outline,milk?'milk':'apricot')+cap+
       p(milk?'M-26 -10L-26 -20Q-25 -22 -16 -17Z':'M-25 -13L-26 -25Q-24 -27 -15 -19Z','#ff9a91',1.6,'#b65a47')+
       p('M16 -18Q24 -26 25 -24L25 -11Z','#ffa095',1.6,'#b65a47')+
       line('M-9 -19Q-5 -21 -1 -20','#fff9df',2.5)+
       group(`translate(${dx} ${milk?0:-1.7})`,
         dot(-17,11,5.9,'#ffaaa0',3.4)+dot(17,11,5.9,'#ffaaa0',3.4)+
         eye(-11,3,5.7)+eye(11,3,5.7)+
         (milk?p('M-4 13Q-3 23 1 21Q5 21 4 13Z','#fc8494',2):'')+
         line('M-6 12Q-3 16 0 12Q4 16 6 12M0 11V9',ink,2.3)+
         p('M-3 8Q0 7 3 8Q3 11 0 11Q-3 11 -3 8Z','#ba6250',1.5))+
       (milk?line('M-23 8L-31 6M-23 13L-30 15M23 8L31 6M23 13L30 15',ink,2):'');
   }
   return layer('translate(42 43) rotate(-7) scale(.98)',()=>head(false))+
     layer('translate(77 76) rotate(7)',()=>head(true))+
     layer('translate(88 23) rotate(13)',()=>cut('M0 12C-24 -1 -10 -17 0 -7C11 -17 22 -1 0 12Z','pink',3.1)+line('M-8 -3Q-8 -6 -5 -6','#fff3db',2.7));
 }
 function garden(){
   const roof='M12 52L23 42L22 20Q22 11 29 15L44 25L54 17Q60 12 66 17L77 25L91 14Q98 10 98 19L97 42L108 52Q115 59 108 64Q103 67 96 62L60 33L23 63Q15 69 10 61Q7 56 12 52Z';
   const shrub=(x,y,c)=>layer(`translate(${x} ${y})`,()=>
     cut('M-12 6Q-16 -1 -8 -6Q-6 -17 2 -13Q11 -13 10 -4Q18 1 13 7Q10 12 0 11Q-10 12 -12 6Z','mint',3)+
     dot(-3,0,4.9,c)+dot(-3,0,2.1,'#fff9b2')+dot(6,4,2,'#ffffb3'));
   return layer('translate(-1 1) rotate(-3 60 60)',()=>
     cut('M21 54L60 23L99 54L98 95Q98 103 89 103H30Q21 103 21 95Z','wood')+
     p('M25 61L60 33L95 61V91H25Z','#ffe7a5')+
     line('M26 76H95M27 88H95','#eab06b',2.5)+
     box(19,94,82,10,5,'wood',3.1)+
     p('M32 101V79C32 59 61 59 61 79V101Z','sea',3.3)+
     line('M37 80Q36 71 45 70','#c5fadd',3.2)+dot(54,86,3.2,'#ffd961',3.2,1.7)+
     box(68,65,22,22,7,'blue',3.1)+line('M79 66V86M69 76H89',ink,2.4)+
     line('M74 70L72 73','#fff9e1',2)+
     cut(roof,'red')+line('M15 54L55 22Q60 18 65 22L77 31L91 20','#ffdaaa',3.7)+
     p('M28 35L27 20L39 28Z','#ffe290')+p('M82 29L93 20L92 37Z','#ffe290')+
     eye(51,51,2.9)+eye(69,51,2.9)+line('M55 56Q57 60 60 56Q63 60 65 56',ink,2.2)+
     shrub(23,90,'#ff855d')+shrub(96,91,'#fff4be'));
 }
 function book(){
   const cover='M12 32Q11 26 18 26Q43 23 60 34Q78 23 102 26Q110 26 109 34L108 94Q108 101 99 100Q79 96 67 103Q60 108 53 103Q35 96 19 100Q11 101 11 93Z';
   return layer('rotate(5 60 60)',()=>
     cut(cover,'sea')+line('M17 42V91M101 39V89','#adffee',3.6)+
     p('M17 32Q41 29 60 40Q79 28 103 32V90Q83 86 60 97Q41 86 17 90Z','aqua',2.6)+
     p('M20 44V84Q43 81 60 92Q76 81 100 84V36Z','cream',2.6)+
     cut('M20 24Q22 18 31 19Q49 21 60 30Q76 17 98 19Q102 19 101 25V77Q81 74 60 87Q42 74 19 77Z','milk',3.3)+
     p('M58 31L58 83Q52 79 47 78L49 26Z','#f4dbac')+
     line('M60 31V86',ink,3.2)+line('M27 30Q37 30 46 35M28 67Q40 67 49 71','#e6af72',3)+
     group('translate(38 51) rotate(9)',
       p('M-10 4Q-4 -8 3 -4L11 4Q14 13 5 11Q0 9 -4 11Q-16 14 -10 4Z','pink',2.1)+
       dot(-12,-3,3.4,'#e7706b',4.4,1.7)+dot(-5,-10,3.5,'#ed7f76',4.5,1.7)+
       dot(4,-10,3.5,'#ed7f76',4.5,1.7)+dot(12,-3,3.4,'#e7706b',4.4,1.7))+
     line('M69 54Q80 49 92 50M69 64Q83 59 93 60M69 74Q79 70 88 70','#5cb4b1',3.4)+
     cut('M74 24Q81 20 90 20L90 46L82 40L74 47Z','red',2.7)+line('M79 27V34','#ffcbaa',2.6));
 }
 function claw(){
   return layer('rotate(-3 60 60)',()=>
     cut('M22 22Q22 11 35 11H85Q98 11 98 24V77L102 85V98Q102 108 92 108H27Q18 108 18 98V85L22 77Z','pink')+
     box(29,27,62,58,6,'glass',3.1)+
     line('M35 42V60M41 39V47','#fbfff2',3.5)+
     line('M60 29V41M56 41Q46 46 50 52M64 41Q75 46 70 52',ink,3.6)+
     dot(60,40,5,'honey',4.5,2.3)+
     dot(38,73,9,'violet',9,2.5)+dot(36,69,2.4,'#ffffec')+
     dot(82,73,9,'honey',9,2.5)+dot(83,69,2.4,'#ffffec')+
     p('M44 63C39 44 48 42 54 58Q60 56 65 58C71 40 80 46 75 63Q86 79 60 81Q35 79 44 63Z','milk',2.9)+
     line('M47 53L50 60M72 53L69 60','#ff968a',2.8)+
     eye(53,68,3.1)+eye(67,68,3.1)+dot(48,73,3,'#ffa5a1',2)+dot(72,73,3,'#ffa5a1',2)+
     line('M58 72Q60 75 62 72',ink,1.9)+
     cut('M21 22Q22 11 34 11H86Q99 12 99 25L98 31Q96 37 87 34Q79 40 71 34Q61 40 50 34Q42 40 34 34Q21 38 21 30Z','pink',3.5)+
     line('M28 22Q29 17 35 17H49','#fff7ea',3.8)+
     dot(36,26,3.1,'#fff6c4')+dot(84,24,3.1,'#fff6c4')+
     star(60,23,.53,5)+
     p('M23 80H97L102 89H18Z','peach',2.8)+
     box(20,87,80,19,6,'pink',3)+box(47,91,27,11,4,ink)+
     line('M35 83V91',ink,4)+dot(35,81,6.2,'red',6.2,2.6)+dot(33,79,2.3,'#ffe9bc')+
     dot(85,91,7.3,'honey',4.7,2.5)+line('M82 90H87','#fffbd7',2));
 }
 function park(){
   let spokes='',cars='';
   for(let k=0;k<8;k++){
     const angle=45*k;
     spokes+=group(`rotate(${angle} 60 53)`,line('M60 53V17',ink,5.6)+line('M60 53V17','#e7b265',2.6));
     const x=(60+37*Math.sin(k*Math.PI/4)).toFixed(2),y=(53-37*Math.cos(k*Math.PI/4)).toFixed(2);
     const c=['red','honey','sea','pink','blue','red','honey','violet'][k];
     cars+=layer(`translate(${x} ${y}) rotate(${k%2?4:-4})`,()=>
       cut('M-10 -2Q-9 -9 0 -9Q9 -9 10 -2V6Q9 13 0 13Q-10 13 -10 6Z',c,2.9)+
       p('M-6 2V-1Q-6 -5 0 -5Q6 -5 6 -1V2Z','#fff4cb',1.9)+
       line('M-4 8H-1','#fff3ce',2.4));
   }
   return round(60,53,38,'#e2fff1',38,3.6)+dot(60,53,35,'none',35,5,'#f77b62')+
     spokes+cut('M27 101L54 48L66 48L94 101Z','sea',3.2)+p('M43 101L60 66L78 101Z','#e0f8da',3)+
     cut('M25 98H95Q101 98 101 104Q101 109 94 109H26Q19 109 19 104Q19 98 25 98Z','sea',3.1)+
     line('M27 102H43','#9cffe9',2.7)+cars+
     star(60,53,.91,-9)+eye(54,53,2.5)+eye(65,53,2.5)+line('M57 58Q60 61 63 58',ink,1.8);
 }
 function fish(){
   const splash='M14 88Q9 80 18 79Q26 79 35 90Q32 81 40 83Q54 93 73 85Q87 81 91 72Q96 66 100 71Q102 74 98 80Q111 74 110 82Q110 98 80 103Q45 111 21 101Q12 98 14 88Z';
   const body='M35 52C44 29 75 22 94 34Q108 44 103 61Q98 80 71 82Q50 84 35 65Z';
   return cut(splash,'aqua',3.4)+line('M23 91Q41 107 77 96M94 91L102 85','#effffc',4.8)+
     round(18,33,5,'aqua',6,2.8)+dot(17,31,1.8,'#fbfff8')+
     round(96,18,5,'aqua',5,2.7)+
     layer('rotate(-17 60 58)',()=>
       cut('M44 48Q27 29 12 38Q13 51 21 57Q8 65 13 78Q28 82 46 66Z','apricot')+
       line('M21 45L30 52M21 71L31 64','#fff4be',3.7)+
       cut('M51 35Q56 15 73 17L79 32Z','honey',3.3)+
       cut(body,'apricot')+
       p('M42 70Q48 58 69 64Q96 71 102 56Q102 76 75 80Q54 83 42 70Z','#fff4c8')+
       line('M47 42Q55 34 69 34','#fff6b7',4.2)+
       p('M58 57Q39 48 42 61Q45 74 58 66Q65 63 58 57Z','honey',2.6)+
       line('M48 59L54 62','#fffdea',2.6)+
       eye(82,48,8.7)+dot(75,61,6.7,'#ff8478',3.5)+
       line('M90 60Q94 65 100 59',ink,2.8))+
     star(34,21,.39,8);
 }
 const icon=({style,garden,book,claw,park:()=>layer('translate(0 2.5)',park),fish})[name]();
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" aria-hidden="true" focusable="false" stroke-linecap="round" stroke-linejoin="round"><defs>${[...defs.values()].join('')}</defs>${trim.join('')}${icon}</svg>`;
}
