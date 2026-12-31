'use strict';
// YouTube-Player unter der Uhr (erreichbar durch Scrollen). Pausiert waehrend der Show von 23:55 bis 00:05 Uhr.
{
const $=i=>document.getElementById(i);
const FEST=['PLm90DCMQmtll5CrRUFqb50Z07q1JDMVmf','PLvysJ3owf66c4iISHyrw4cCMazXkJptfL','PL4XEaAqy-O3tWzruLLQLdb0wEttGyduN0'].map(list=>({list}));
const istListe=x=>/^[\w-]{10,64}$/.test(x||'')&&!/^(RD|WL|LL)/.test(x),istVideo=x=>/^[\w-]{11}$/.test(x||'');
const melde=t=>{$('meldung').textContent=t;};

// Aus eingefuegtem Text Playlist oder Video lesen; {fehler} erklaert, warum es nicht geht
function lesen(text){
  text=text.trim();const m=text.match(/(?:https?:\/\/)?(?:[\w-]+\.)*(?:youtube(?:-nocookie)?\.com|youtu\.be)\/[^\s<>"]*/i);
  if(!m)return istVideo(text)?{video:text}:/^(PL|OL|UU|FL)/.test(text)&&istListe(text)?{list:text}:{fehler:'Das ist kein YouTube-Link. Bitte in YouTube auf „Teilen“ und „Link kopieren“ tippen.'};
  let u;try{u=new URL(/^https?:/i.test(m[0])?m[0]:'https://'+m[0]);}catch{return{fehler:'Dieser Link ist unvollständig.'};}
  const list=u.searchParams.get('list'),teile=u.pathname.split('/').filter(Boolean);
  const video=u.searchParams.get('v')||(/youtu\.be$/i.test(u.hostname)?teile[0]:/^(shorts|embed|live|v)$/.test(teile[0]||'')?teile[1]:'');
  if(istListe(list))return{list};if(istVideo(video))return{video};
  return{fehler:list?'YouTube-Mixe, „Später ansehen“ und „Videos, die ich mag“ gehen hier nicht. Bitte eine normale Playlist nehmen.':'In diesem Link steckt keine Playlist und kein Video.'};
}
const url=new URLSearchParams(location.search);
let eigene=istListe(url.get('list'))?{list:url.get('list')}:istVideo(url.get('v'))?{video:url.get('v')}:null;
if(!eigene)try{const g=JSON.parse(localStorage.getItem('musik'));if(g&&(istListe(g.list)||istVideo(g.video)))eigene=istListe(g.list)?{list:g.list}:{video:g.video};}catch{}
const LISTEN=()=>eigene?[eigene,...FEST]:FEST;
const adresse=()=>location.origin+location.pathname+(eigene?'?'+(eigene.list?'list='+eigene.list:'v='+eigene.video):'');
function merken(x){eigene=x;try{x?localStorage.setItem('musik',JSON.stringify(x)):localStorage.removeItem('musik');}catch{}try{history.replaceState(null,'',adresse());}catch{}$('eigenes').hidden=!x;}
$('eigenes').hidden=!eigene;

let p=null,bereit=false,an=false,nr=0,fehler=0,ruhe=false,gemischt=false,wann=0,offen=false;
const roll=y=>scrollTo({top:y,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}),runter=()=>roll($('radio').offsetTop);
const zeig=x=>{for(const i of['lied','weiter','weiter2'])$(i).hidden=!x;$('spotify').hidden=x;$('youtube').textContent=x?'Musik ausschalten':'Musik starten (YouTube)';document.body.className=x?'spielt':'';};
const imShow=t=>t>=-1&&t<600;
const songs=()=>p.getPlaylist()||[];
function laden(n){
  if(imShow(window.SHOWZEIT())){offen=true;nr=n;return;}
  const l=LISTEN();nr=n%l.length;offen=gemischt=false;wann=Date.now();const x=l[nr];
  if(x.list)p.loadPlaylist({list:x.list,listType:'playlist',index:0});else p.loadVideoById(x.video);
}
const letzter=()=>LISTEN()[nr].video||p.getPlaylistIndex()>=songs().length-1;
const naechste=()=>{if(letzter())laden(nr+1);else p.nextVideo();};
const eigeneKaputt=()=>{melde('Dein Link lässt sich hier nicht abspielen. Vielleicht ist er privat oder YouTube erlaubt ihn nur in der eigenen App. Es läuft die Partymusik.');merken(null);laden(0);};
// Ohne Zustimmung wird nichts von YouTube geladen
let zugestimmt=false;try{zugestimmt=localStorage.getItem('youtube-ok')==='1';}catch{}
$('ja').onclick=()=>{zugestimmt=true;try{localStorage.setItem('youtube-ok','1');}catch{}$('frage').close();start();};
$('nein').onclick=()=>$('frage').close();
function start(){
  if(!zugestimmt){if(!$('frage').open)$('frage').showModal();return;}
  window.TONAN();an=true;zeig(true);runter();
  if(p){if(bereit&&!imShow(window.SHOWZEIT()))p.playVideo();return;}
  window.onYouTubeIframeAPIReady=()=>{p=new YT.Player('yt',{playerVars:{playsinline:1,rel:0,origin:location.origin},events:{
    onReady:()=>{bereit=true;laden(0);},
    onStateChange:e=>{if(e.data===1){fehler=0;if(eigene&&nr===0)wann=0;if(!gemischt&&LISTEN()[nr].list){gemischt=true;p.setShuffle(true);}}
      if(e.data===0&&letzter())laden(nr+1);},
    // gesperrte Titel ueberspringen
    onError:()=>{if(++fehler>25){$('lied').firstChild.textContent='YouTube spielt hier nichts ab. Bitte Spotify nutzen.';return;}
      if(eigene&&nr===0&&letzter())return eigeneKaputt();setTimeout(naechste,400);}}});};
  const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>{$('lied').firstChild.textContent='YouTube ist nicht erreichbar.';melde('YouTube ist nicht erreichbar.');};document.head.append(s);
}
function neu(){fehler=0;if(!an){nr=0;const war=bereit;start();if(war)laden(0);}else if(bereit)laden(0);}
$('youtube').onclick=()=>{if(!an)return start();an=false;if(bereit)p.pauseVideo();zeig(false);roll(0);};
$('weiter').onclick=$('weiter2').onclick=()=>{if(bereit&&!imShow(window.SHOWZEIT()))naechste();};
$('lied').onclick=runter;$('hoch').onclick=()=>roll(0);
$('wahl').onclick=()=>{$('link').focus({preventScroll:true});runter();};
$('eigen').onsubmit=e=>{e.preventDefault();const x=lesen($('link').value);if(x.fehler)return melde(x.fehler);
  merken(x);$('link').value='';$('link').blur();melde(imShow(window.SHOWZEIT())?'Gespeichert. Läuft nach der Show.':x.list?'Deine Playlist läuft zuerst, danach die Partymusik.':'Dein Video läuft zuerst, danach die Partymusik.');neu();};
$('standard').onclick=()=>{merken(null);melde('Es läuft wieder die Partymusik.');neu();};
$('teilen').onclick=async()=>{try{await navigator.clipboard.writeText(adresse());melde('Link kopiert. Wer ihn öffnet, hört deine Musik zuerst.');}catch{melde('Kopieren ging nicht. Der Link steht oben in der Adresszeile.');}};
setInterval(()=>{if(!bereit||!an)return;const t=window.SHOWZEIT(),still=imShow(t);
  if(still){if(!ruhe)roll(0);if(!ruhe||p.getPlayerState()===1)p.pauseVideo();}
  else{if(ruhe||offen){p.setVolume(100);if(offen)laden(nr);else p.playVideo();}else if(t>-9&&t<0)p.setVolume(Math.max(0,Math.round((-1-t)*12.5)));
    // private Playlist: YouTube meldet oft keinen Fehler, die Liste bleibt nur leer
    if(eigene&&nr===0&&eigene.list&&wann&&Date.now()-wann>12000&&!songs().length&&p.getPlayerState()!==1)eigeneKaputt();}
  ruhe=still;$('lied').hidden=still;
  const d=p.getVideoData&&p.getVideoData();if(d&&d.title&&fehler<=25)$('lied').firstChild.textContent=d.title;
},250);
}
