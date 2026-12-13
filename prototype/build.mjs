import {readFileSync,writeFileSync} from 'node:fs';
const read = file=>readFileSync(new URL(file,import.meta.url),'utf8');
const lines=JSON.parse(read('../voice/lines.json'));
const voiceBank=Object.fromEntries(Object.keys(lines).map(id=>{
  if(!/^[a-z0-9]+$/i.test(id))throw Error('Invalid voice id');
  const clip=readFileSync(new URL('../voice/clips/'+id+'.mp3',import.meta.url));
  if(clip.length<1000)throw Error('Invalid clip: '+id);
  return [id,clip.toString('base64')];
}));
const engine=read('vendor/three.min.js');
const scripts=['art','cat','garden','lake','sound','questions','online','slots','shell','pinStore','parent','saveFile','saveDesk','fishing','family','night','festival','guide','motion','cat3d','pond3d','trails','adventure','room','toys','house','bowl','pals','powers','moveArt','movePlay','album','worldLife','kitchen','angler','clouds','river','nightwalk','park','pursuit','bowlingRules','bowlingArt','bowling','atlas','postcard','firefly','shellbeach','ferry','book','trailschool','coursewalk','ruler','clockbay','stock','chants','puzzle','comic','facts','claw','carnival','fair','survey','harbor','picnicIcons','picnic','picnicCat','welcome','game'].map(name=>read(name+'.js')).join('\n');
new Function(scripts);
writeFileSync(new URL('../喵爪奇遇岛.html', import.meta.url), `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#159984">
<title>喵爪奇遇岛 · 猫咪小岛</title>
<style>${read('game.css')}\n${read('home.css')}\n${read('catch.css')}\n${read('festival.css')}\n${read('retry.css')}\n${read('family.css')}
${read('parent.css')}
${read('kitty.css')}
${read('motion.css')}
${read('guide.css')}
${read('adventure.css')}
${read('house.css')}
${read('album.css')}\n${read('powers.css')}
${read('kitchen.css')}
${read('angler.css')}
${read('clouds.css')}
${read('river.css')}
${read('nightwalk.css')}
${read('park.css')}
${read('bowling.css')}
${read('atlas.css')}
${read('postcard.css')}
${read('shellbeach.css')}
${read('ferry.css')}
${read('book.css')}
${read('coursewalk.css')}
${read('ruler.css')}
${read('clockbay.css')}
${read('stock.css')}
${read('chants.css')}
${read('puzzle.css')}
${read('comic.css')}
${read('facts.css')}
${read('claw.css')}
${read('carnival.css')}
${read('fair.css')}
${read('survey.css')}
${read('harbor.css')}
${read('welcome.css')}${read('saveDesk.css')}</style></head>
<body>
<div id="frame">
 <svg id="backdrop" viewBox="0 0 1200 750" aria-hidden="true"></svg>
 <main id="scene"></main>
 <button type="button" class="round" id="sound"></button>
 <div id="sheet" hidden></div>
 <div id="note" role="status"></div>
 <div id="pal-toast" role="status" hidden></div>
 <div id="fx" aria-hidden="true"></div>
</div>
<div class="rotate">横过平板，一起冒险吧！</div>
<script>/* ${read('vendor/three.LICENSE')} */\n${engine}</script>
<script>'use strict';\nconst voiceBank=${JSON.stringify(voiceBank)};\n${scripts}</script>
</body></html>`);
