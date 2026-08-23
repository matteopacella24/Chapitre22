
const SB_URL='https://rvzzyvtfjfrdcospiyzq.supabase.co';
const SB_KEY='sb_publishable_pqcRnxnD9_8hBdlV5eQBJw_6JszJexU';
const sb=supabase.createClient(SB_URL,SB_KEY);
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const screens=$$('.screen');
let room=null,me=null,isHost=false,accessory='',photoData=null,channel=null,roundStarted=0,roundTimer=null,roundDone=false,lastRenderedKey='';
const accessories=['','👑','⭐','😈','😇','🕶️','🎩','💋'];
const games=[
 {name:'MOST WANTED',rules:'5 manches · 15 secondes · vote secret · +20 points si tu votes comme la majorité.',type:'players',points:20,qs:[
  'Qui est le plus susceptible de disparaître d’une soirée sans dire au revoir ?','Qui est le plus susceptible de devenir célèbre ?','Qui est le plus susceptible d’envoyer un message à son ex ce soir ?','Qui est le plus susceptible d’arriver avec une heure de retard ?','Qui survivrait le mieux à une semaine sans téléphone ?']},
 {name:'QUI A DIT ÇA ?',rules:'Choisis la personne qui correspond le mieux à la phrase. La majorité rapporte quelques points.',type:'players',points:15,qs:[
  '« Je viens juste pour un verre. »','« Promis, demain je me lève tôt. »','« J’ai rien acheté, c’était en promo. »','« Je réponds dans deux minutes. »','« Cette fois je ne me couche pas tard. »']},
 {name:'TRIBUNAL',rules:'Coupable ou innocent ? La réponse majoritaire rapporte quelques points.',type:'binary',points:15,qs:[
  'Coupable d’avoir déjà stalké quelqu’un beaucoup trop loin.','Coupable d’avoir déjà inventé une excuse pour annuler au dernier moment.','Coupable d’avoir déjà menti sur l’heure à laquelle il est rentré.','Coupable d’avoir déjà lu un message sans répondre volontairement.','Coupable d’avoir déjà gardé un secret beaucoup trop longtemps.']},
 {name:'BLIND TEST',rules:'Un extrait musical est joué sur l’écran host. Écris le titre ou l’artiste.',type:'blind',points:20,qs:['POP','ANNÉES 2000','ANNÉES 2010','FILMS / SÉRIES','DISNEY']},
 {name:'DERNIER MOT',rules:'Réponds librement. Pas de classement affiché avant le podium final.',type:'text',points:0,qs:[
  'Quel mot décrit le mieux cette soirée ?','Qui organiserait le mieux le prochain Chapitre ?','Quel pays devrait accueillir la prochaine soirée ?','Quel est le meilleur souvenir du groupe ?','Écris un dernier mot avant le podium.']}
];

function go(id){screens.forEach(x=>x.classList.remove('active'));$('#'+id).classList.add('active')}
function toast(t){let x=$('#toast');x.textContent=t;x.classList.add('show');setTimeout(()=>x.classList.remove('show'),2200)}
$$('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
$('#hostOpen').onclick=()=>go('setup'); $('#joinOpen').onclick=()=>go('join');
accessories.forEach(a=>{let b=document.createElement('button');b.textContent=a||'—';b.onclick=()=>{$$('#accessories button').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');accessory=a};$('#accessories').appendChild(b)});
$('#photo').onchange=e=>{let f=e.target.files[0];if(!f)return;let r=new FileReader();r.onload=()=>{photoData=r.result;$('#preview').src=photoData;$('#preview').hidden=false;$('#previewEmpty').hidden=true};r.readAsDataURL(f)};
function code(){return Math.random().toString(36).slice(2,8).toUpperCase()}
async function uploadPhoto(roomCode,name){
  if(!photoData)return null;
  let blob=await(await fetch(photoData)).blob(), ext=blob.type.includes('png')?'png':'jpg',
      path=`${roomCode}/${Date.now()}-${name.replace(/[^a-z0-9]/gi,'')}.${ext}`;
  let {error}=await sb.storage.from('avatars').upload(path,blob,{contentType:blob.type,upsert:false});
  if(error){console.warn('avatar upload',error);return null}
  return sb.storage.from('avatars').getPublicUrl(path).data.publicUrl
}
async function createHostPlayer(){
  let name=$('#hostName').value.trim()||'Host';
  let p=await sb.rpc('join_room',{p_code:room.code,p_name:name,p_photo_url:null,p_accessory:'👑'});
  if(p.error)throw p.error; me=p.data
}
$('#createRoom').onclick=async()=>{
  try{
    let c=code(),r=await sb.rpc('create_room',{p_code:c}); if(r.error)throw r.error;
    room=r.data; isHost=true;
    localStorage.setItem('c22_host',JSON.stringify({id:room.id,token:room.host_token,code:room.code}));
    await createHostPlayer(); await enterLobby()
  }catch(e){console.error(e);toast('Impossible de créer la partie')}
};
$('#joinRoom').onclick=async()=>{
  try{
    let c=$('#joinCode').value.trim().toUpperCase(),name=$('#joinName').value.trim();
    if(!c||!name)return toast('Entre le code et ton prénom');
    let found=await sb.from('rooms').select('*').eq('code',c).maybeSingle();
    if(found.error||!found.data)return toast('Code introuvable');
    room=found.data;
    let url=await uploadPhoto(c,name);
    let p=await sb.rpc('join_room',{p_code:c,p_name:name,p_photo_url:url,p_accessory:accessory});
    if(p.error)throw p.error; me=p.data;
    localStorage.setItem('c22_player',JSON.stringify({id:me.id,token:me.player_token,room:room.id,code:c}));
    await enterLobby()
  }catch(e){console.error(e);toast('Impossible de rejoindre')}
};
const qp=new URLSearchParams(location.search);if(qp.get('room')){$('#joinCode').value=qp.get('room').toUpperCase();go('join')}

async function enterLobby(){
  go('lobby'); $('#roomCode').textContent=room.code; $('#startGame').hidden=!isHost;
  let url=location.origin+location.pathname+'?room='+room.code;
  try{QRCode.toCanvas($('#qr'),url,{width:220,margin:1})}catch(e){console.warn(e)}
  await refreshPlayers(); subscribe()
}
async function getPlayers(){let {data}=await sb.from('players').select('*').eq('room_id',room.id).order('joined_at');return data||[]}
async function refreshPlayers(){
  if(!room)return; let data=await getPlayers(),box=$('#players');box.innerHTML='';
  data.forEach(p=>{let d=document.createElement('div');d.className='person';
    d.innerHTML=(p.photo_url?`<img src="${p.photo_url}">`:`<div class="initial">${p.name[0]}</div>`)+(p.accessory?`<b>${p.accessory}</b>`:'')+`<footer>${p.name}</footer>`;
    box.appendChild(d)
  })
}
function subscribe(){
  if(channel)sb.removeChannel(channel);
  channel=sb.channel('room-'+room.id)
    .on('postgres_changes',{event:'*',schema:'public',table:'players',filter:'room_id=eq.'+room.id},refreshPlayers)
    .on('postgres_changes',{event:'UPDATE',schema:'public',table:'rooms',filter:'id=eq.'+room.id},p=>{
      room={...room,...p.new};
      if(!isHost)syncRoomState()
    }).subscribe()
}
async function hostState(status,gi,ri,questionOverride){
  let g=games[gi],q=questionOverride ?? g?.qs[ri] ?? '';
  let r=await sb.rpc('host_set_state',{p_room:room.id,p_token:room.host_token,p_status:status,p_game_index:gi,p_round_index:ri,p_game:g?.name||'',p_question:q});
  if(r.error){console.error(r.error);toast('Erreur de synchronisation');return false}
  room={...r.data,host_token:room.host_token}; return true
}
$('#startGame').onclick=async()=>{if(await hostState('playing',0,0))cinematic(0,0)}
function syncRoomState(){
  if(room.status==='playing'){
    const key=room.game_index+'-'+room.round_index+'-'+room.current_question;
    if(lastRenderedKey!==key){lastRenderedKey=key;cinematic(room.game_index,room.round_index)}
  }else if(room.status==='finished')showPodium()
}
function cinematic(gi,ri){
  clearInterval(roundTimer);roundDone=false;
  let g=games[gi];go('cinema');$('#cinemaTitle').textContent=g.name;$('#cinemaRules').textContent=g.rules;
  $('.cinema-door').classList.remove('open');setTimeout(()=>$('.cinema-door').classList.add('open'),100);
  setTimeout(()=>renderGame(gi,ri),2100)
}
function ensureRoundChrome(){
  if(!$('#roundTools')){
    const box=document.createElement('div');box.id='roundTools';box.className='roundTools';
    box.innerHTML='<div class="timerRing"><span id="timerSec">15</span></div><div id="voteProgress">0/0 réponses</div>';
    $('#game main').insertBefore(box,$('#answerArea'))
  }
}
function startCountdown(gi,ri){
  clearInterval(roundTimer);ensureRoundChrome();let left=15;$('#timerSec').textContent=left;
  const tick=async()=>{
    if(roundDone)return;
    let ps=await getPlayers(),vc=await sb.rpc('vote_count',{p_room:room.id,p_game_index:gi,p_round_index:ri});
    let count=vc.data||0;$('#voteProgress').textContent=`${count}/${ps.length} réponses`;
    if(isHost && count>=ps.length){roundDone=true;clearInterval(roundTimer);await finalizeRound(gi,ri)}
  };
  tick();
  roundTimer=setInterval(async()=>{left--;$('#timerSec').textContent=Math.max(left,0);await tick();if(left<=0&&!roundDone){roundDone=true;clearInterval(roundTimer);if(isHost)await finalizeRound(gi,ri);else $('#waitText').textContent='Temps écoulé — attente de la révélation…'}},1000)
}
async function renderGame(gi,ri){
  let g=games[gi];go('game');roundStarted=Date.now();roundDone=false;
  $('#gameCount').textContent=`JEU ${gi+1}/${games.length}`;$('#roundCount').textContent=`MANCHE ${ri+1}/${g.qs.length}`;
  $('#gameName').textContent=g.name;$('#question').textContent=room.current_question||g.qs[ri];$('#waitText').textContent='';$('#nextRound').hidden=true;
  let area=$('#answerArea');area.innerHTML=''; ensureRoundChrome();
  if(g.type==='players'){
    let ps=await getPlayers(),wrap=document.createElement('div');wrap.className='answers';
    ps.forEach(p=>{let b=document.createElement('button');b.className='answer';b.innerHTML=`<div class="photo">${p.photo_url?`<img src="${p.photo_url}">`:`<div class="initial">${p.name[0]}</div>`}${p.accessory?`<i>${p.accessory}</i>`:''}</div><strong>${p.name}</strong>`;
      b.onclick=()=>submitAnswer({player:p.id,name:p.name},b);wrap.appendChild(b)});area.appendChild(wrap)
  }else if(g.type==='binary'){
    let w=document.createElement('div');w.className='binary';['COUPABLE','INNOCENT'].forEach(v=>{let b=document.createElement('button');b.textContent=v;b.onclick=()=>submitAnswer({value:v},b);w.appendChild(b)});area.appendChild(w)
  }else if(g.type==='blind'){
    await renderBlindTest(gi,ri,area)
  }else{
    let inp=document.createElement('input');inp.className='textAnswer';inp.placeholder='Ta réponse…';
    let b=document.createElement('button');b.className='primary';b.textContent='VALIDER';b.onclick=()=>{if(inp.value.trim())submitAnswer({text:inp.value.trim()},b)};
    area.append(inp,document.createElement('br'),b)
  }
  startCountdown(gi,ri)
}
async function renderBlindTest(gi,ri,area){
  const theme=games[gi].qs[ri];
  if(isHost){
    let track=room.settings?.blind_track;
    if(!track || track.round!==ri){
      track=await fetchTrack(theme,ri);
      if(track){
        let upd=await sb.rpc('host_update_settings',{p_room:room.id,p_token:room.host_token,p_settings:{blind_track:{...track,round:ri}}});
        if(!upd.error)room={...upd.data,host_token:room.host_token}
      }
    }
    if(track?.previewUrl){
      const audio=document.createElement('audio');audio.controls=true;audio.autoplay=true;audio.src=track.previewUrl;audio.className='blindAudio';area.appendChild(audio);
      $('#question').textContent=`${theme} — reconnais le morceau`
    }else area.innerHTML='<p>Impossible de charger un extrait. Passe à la manche suivante.</p>'
  }else{
    const inp=document.createElement('input');inp.className='textAnswer';inp.placeholder='Titre ou artiste…';
    const b=document.createElement('button');b.className='primary';b.textContent='VALIDER';b.onclick=()=>{if(inp.value.trim())submitAnswer({text:inp.value.trim()},b)};
    area.append(inp,document.createElement('br'),b)
  }
}
async function fetchTrack(theme,seed){
  const pools={
    'POP':['Dua Lipa','Lady Gaga','Harry Styles','The Weeknd','Taylor Swift','Ariana Grande'],
    'ANNÉES 2000':['Britney Spears','Beyonce','Rihanna','Usher','Nelly Furtado','Coldplay'],
    'ANNÉES 2010':['Adele','Bruno Mars','Katy Perry','Imagine Dragons','Sia','Ed Sheeran'],
    'FILMS / SÉRIES':['Hans Zimmer','John Williams','Lana Del Rey soundtrack','The Greatest Showman'],
    'DISNEY':['Disney Frozen','Disney Encanto','Disney Aladdin','Disney Moana','Disney Lion King']
  };
  const term=(pools[theme]||pools.POP)[seed%(pools[theme]||pools.POP).length];
  try{
    const r=await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&limit=25&country=FR`);
    const j=await r.json(); const candidates=(j.results||[]).filter(x=>x.previewUrl);
    if(!candidates.length)return null;
    const x=candidates[Math.floor(Math.random()*candidates.length)];
    return {title:x.trackName,artist:x.artistName,previewUrl:x.previewUrl}
  }catch(e){console.warn('itunes',e);return null}
}
async function submitAnswer(answer,button){
  if(!me)return toast('Profil joueur introuvable');if(roundDone)return;
  $$('.answer,.binary button').forEach(x=>x.classList.remove('selected'));button?.classList.add('selected');
  let r=await sb.rpc('cast_vote',{p_room:room.id,p_player:me.id,p_token:me.player_token,p_game_index:room.game_index,p_round_index:room.round_index,p_answer:answer,p_elapsed:Date.now()-roundStarted});
  if(r.error){console.error(r.error);return toast('Vote non envoyé')}
  $('#waitText').textContent='Réponse enregistrée ✓';toast('Réponse envoyée')
}
async function finalizeRound(gi,ri){
  const g=games[gi];
  if(g.type==='players'||g.type==='binary'){
    let f=await sb.rpc('host_finalize_majority',{p_room:room.id,p_token:room.host_token,p_game_index:gi,p_round_index:ri,p_points:g.points});
    if(f.error){console.error(f.error);return toast('Erreur de révélation')}
    await revealMajority(f.data,gi)
  }else if(g.type==='blind'){
    await scoreBlind(gi,ri);showHostNext()
  }else showHostNext()
}
async function revealMajority(result,gi){
  let ps=await getPlayers(), winner=result?.winner, target=ps.find(p=>p.id===winner);
  const area=$('#answerArea');area.innerHTML='';
  const card=document.createElement('div');card.className='revealCard';
  if(target){
    card.innerHTML=`<div class="revealPhoto">${target.photo_url?`<img src="${target.photo_url}">`:`<div class="initial">${target.name[0]}</div>`}${target.accessory?`<i>${target.accessory}</i>`:''}</div><h2>${target.name}</h2><p>${result.count} vote${result.count>1?'s':''}</p>${(result.tied||[]).length>1?'<small>Égalité départagée au vote le plus rapide</small>':''}`;
  }else card.innerHTML='<h2>Aucun vote</h2>';
  area.appendChild(card);$('#waitText').textContent='';showHostNext()
}
async function scoreBlind(gi,ri){
  const track=room.settings?.blind_track;if(!track)return;
  let v=await sb.rpc('host_get_votes',{p_room:room.id,p_token:room.host_token,p_game_index:gi,p_round_index:ri}); if(v.error)return;
  const norm=s=>(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,'').trim();
  const t=norm(track.title),a=norm(track.artist);
  const good=(v.data||[]).filter(x=>{const z=norm(x.answer?.text);return z&&(t.includes(z)||z.includes(t)||a.includes(z)||z.includes(a))}).sort((x,y)=>(x.elapsed_ms||999999)-(y.elapsed_ms||999999));
  if(good.length){const awards={};good.forEach((x,i)=>awards[x.player_id]=Math.max(5,20-i*5));await sb.rpc('host_add_scores',{p_room:room.id,p_token:room.host_token,p_awards:awards})}
  $('#answerArea').innerHTML=`<div class="revealCard"><h2>${track.title}</h2><p>${track.artist}</p><small>${good.length} bonne${good.length>1?'s':''} réponse${good.length>1?'s':''}</small></div>`
}
function showHostNext(){if(isHost){$('#nextRound').hidden=false;$('#nextRound').textContent=room.round_index===4?'JEU SUIVANT':'QUESTION SUIVANTE'}else $('#waitText').textContent='En attente du host…'}
$('#nextRound').onclick=async()=>{
  if(!isHost)return;clearInterval(roundTimer);let gi=room.game_index,ri=room.round_index;
  if(ri<games[gi].qs.length-1){ri++;await hostState('playing',gi,ri);renderGame(gi,ri)}
  else if(gi<games.length-1){gi++;ri=0;await hostState('playing',gi,ri);cinematic(gi,ri)}
  else{await hostState('finished',gi,ri);await showPodium()}
}
async function showPodium(){
  go('podium');let ps=await getPlayers();ps.sort((a,b)=>(b.score||0)-(a.score||0));let top=ps.slice(0,3),order=top.length===3?[top[1],top[0],top[2]]:top;
  let box=$('#podiumList');box.innerHTML='';
  order.forEach(p=>{let rank=top.indexOf(p)+1,d=document.createElement('div');d.className='podiumCard';
    d.innerHTML=(p.photo_url?`<img src="${p.photo_url}">`:`<div class="initial">${p.name[0]}</div>`)+`<b>${rank===1?'👑 ':''}${p.name}</b><small>#${rank} · ${p.score||0} pts</small>`;box.appendChild(d)})
}
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
