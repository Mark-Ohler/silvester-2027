'use strict';
// YouTube-Player unter der Uhr (erreichbar durch Scrollen). Pausiert waehrend der Show von 23:55 bis 00:05 Uhr.
{
const $=i=>document.getElementById(i);
const eigene=new URLSearchParams(location.search).get('list');
const LISTEN=[...(/^[\w-]{10,64}$/.test(eigene||'')?[eigene]:[]),'PLm90DCMQmtll5CrRUFqb50Z07q1JDMVmf','PLvysJ3owf66c4iISHyrw4cCMazXkJptfL','PL4XEaAqy-O3tWzruLLQLdb0wEttGyduN0'];
let p=null,bereit=false,an=false,nr=0,fehler=0,ruhe=false,gemischt=-1,wann=0;
const roll=y=>scrollTo({top:y,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}),runter=()=>roll($('radio').offsetTop+$('radio').offsetHeight),zeig=x=>{for(const i of['radio','lied','weiter'])$(i).hidden=!x;$('spotify').hidden=x;document.body.className=x?'spielt':'';};
const imShow=t=>t>=-1&&t<600;
const laden=n=>{nr=n%LISTEN.length;wann=Date.now();p.loadPlaylist({list:LISTEN[nr],listType:'playlist',index:0});};
const naechste=()=>{const l=p.getPlaylist()||[];if(!l.length||p.getPlaylistIndex()>=l.length-1)laden(nr+1);else p.nextVideo();};
function start(){
  window.TONAN();an=true;zeig(true);runter();$('youtube').textContent='Musik ausschalten';
  if(p){if(bereit&&!imShow(window.SHOWZEIT()))p.playVideo();return;}
  window.onYouTubeIframeAPIReady=()=>{p=new YT.Player('yt',{playerVars:{playsinline:1,rel:0,origin:location.origin},events:{
    onReady:()=>{bereit=true;laden(0);},
    onStateChange:e=>{if(e.data===1){fehler=0;if(gemischt!==nr){gemischt=nr;p.setShuffle(true);}}
      if(e.data===0){const l=p.getPlaylist()||[];if(p.getPlaylistIndex()>=l.length-1)laden(nr+1);}},
    // gesperrte Titel ueberspringen
    onError:()=>{if(++fehler>25){$('lied').firstChild.textContent='YouTube spielt hier nichts ab. Bitte Spotify nutzen.';return;}setTimeout(naechste,400);}}});};
  const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>{$('lied').firstChild.textContent='YouTube ist nicht erreichbar.';};document.head.append(s);
}
$('youtube').onclick=()=>{if(!an)return start();an=false;if(bereit)p.pauseVideo();zeig(false);roll(0);$('youtube').textContent='Musik starten (YouTube)';};
$('weiter').onclick=$('weiter2').onclick=()=>{if(bereit&&!imShow(window.SHOWZEIT()))naechste();};
$('lied').onclick=runter;$('hoch').onclick=()=>roll(0);
setInterval(()=>{if(!bereit||!an)return;const t=window.SHOWZEIT(),still=imShow(t);
  if(still){if(!ruhe)roll(0);if(!ruhe||p.getPlayerState()===1)p.pauseVideo();}
  else{if(ruhe){p.setVolume(100);p.playVideo();}else if(t>-9&&t<0)p.setVolume(Math.max(0,Math.round((-1-t)*12.5)));}
  ruhe=still;$('lied').hidden=still;
  const d=p.getVideoData&&p.getVideoData();if(d&&d.title&&fehler<=25)$('lied').firstChild.textContent=d.title;
},250);
}
