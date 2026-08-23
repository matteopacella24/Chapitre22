
const SB_URL='https://rvzzyvtfjfrdcospiyzq.supabase.co';
const SB_KEY='sb_publishable_pqcRnxnD9_8hBdlV5eQBJw_6JszJexU';
const sb=supabase.createClient(SB_URL,SB_KEY);
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const screens=$$('.screen');
let room=null,me=null,isHost=false,photoData=null,accessory='',channel=null,roomPoll=null,selectedCount=5,alcohol=false,selectedGames=new Set(),roundTimer=null,roundStarted=0,roundDone=false,lastKey='',lastGameIndex=-1;
const catalog=[
{id:'most',name:'Most Wanted',sub:'Vote secret entre les joueurs',type:'players',points:20,qs:[
 {q:'Qui est le plus susceptible d’arriver en retard ?',img:'https://source.unsplash.com/900x450/?clock,late'},
 {q:'Qui est le plus susceptible de devenir célèbre ?',img:'https://source.unsplash.com/900x450/?red-carpet,celebrity'},
 {q:'Qui est le plus susceptible de perdre son téléphone ce soir ?',img:'https://source.unsplash.com/900x450/?smartphone,party'},
 {q:'Qui pourrait partir en voyage sur un coup de tête ?',img:'https://source.unsplash.com/900x450/?airport,travel'},
 {q:'Qui survivrait le mieux sans téléphone pendant une semaine ?',img:'https://source.unsplash.com/900x450/?nature,cabin'}
]},
{id:'said',name:'Qui a dit ça ?',sub:'Vote secret',type:'players',points:15,qs:[
 {q:'« Je viens juste pour un verre. »',img:'https://source.unsplash.com/900x450/?cocktail,party'},
 {q:'« Demain je me lève tôt. »',img:'https://source.unsplash.com/900x450/?alarm-clock,morning'},
 {q:'« Je réponds dans deux minutes. »',img:'https://source.unsplash.com/900x450/?message,phone'},
 {q:'« J’ai rien acheté, c’était en promo. »',img:'https://source.unsplash.com/900x450/?shopping,bags'},
 {q:'« Cette fois je rentre tôt. »',img:'https://source.unsplash.com/900x450/?night,city'}
]},
{id:'did',name:'Qui a fait ça ?',sub:'Dossiers & anecdotes',type:'players',points:15,qs:[
 {q:'Qui a déjà envoyé un message à la mauvaise personne ?',img:'https://source.unsplash.com/900x450/?texting,phone'},
 {q:'Qui a déjà oublié où il avait garé sa voiture ?',img:'https://source.unsplash.com/900x450/?parking,car'},
 {q:'Qui a déjà quitté une soirée sans dire au revoir ?',img:'https://source.unsplash.com/900x450/?party,door'},
 {q:'Qui a déjà inventé une excuse pour annuler ?',img:'https://source.unsplash.com/900x450/?calendar,cancel'},
 {q:'Qui a déjà perdu quelque chose le soir même ?',img:'https://source.unsplash.com/900x450/?keys,lost'}
]},
{id:'speed',name:'Speed Run',sub:'Réponse exacte + rapidité',type:'validated',points:25,qs:[
 {q:'Quelle marque a pour logo des arches dorées ?',answers:['mcdonalds','mcdonald’s','mcdonald s','mcdo'],reveal:"McDonald's",img:'https://source.unsplash.com/900x450/?fast-food,burger'},
 {q:'Quel réseau social est connu pour son fantôme jaune ?',answers:['snapchat','snap'],reveal:'Snapchat',img:'https://source.unsplash.com/900x450/?social-media,phone'},
 {q:'Quelle ville est la capitale de l’Italie ?',answers:['rome','roma'],reveal:'Rome',img:'https://source.unsplash.com/900x450/?rome,italy'},
 {q:'Quel chanteur interprète “Blinding Lights” ?',answers:['the weeknd','weeknd'],reveal:'The Weeknd',img:'https://source.unsplash.com/900x450/?concert,singer'},
 {q:'Dans quel film trouve-t-on le personnage de Jack Sparrow ?',answers:['pirates des caraibes','pirates des caraïbes','pirates of the caribbean'],reveal:'Pirates des Caraïbes',img:'https://source.unsplash.com/900x450/?pirate,ship'}
]},
{id:'hotseat',name:'Hot Seat',sub:'Choix impossible',type:'choice',points:15,qs:[
 {q:'Tu préfères : ne plus jamais mentir OU entendre toutes les pensées sur toi ?',choices:['NE PLUS JAMAIS MENTIR','ENTENDRE LES PENSÉES'],img:'https://source.unsplash.com/900x450/?mask,choice'},
 {q:'Tu préfères : perdre ton téléphone OU perdre toutes tes photos ?',choices:['PERDRE LE TÉLÉPHONE','PERDRE LES PHOTOS'],img:'https://source.unsplash.com/900x450/?phone,photos'},
 {q:'Tu préfères : être célèbre mais détesté OU inconnu mais adoré ?',choices:['CÉLÈBRE MAIS DÉTESTÉ','INCONNU MAIS ADORÉ'],img:'https://source.unsplash.com/900x450/?spotlight,crowd'},
 {q:'Tu préfères : 1 million maintenant OU 5 millions dans 10 ans ?',choices:['1 MILLION MAINTENANT','5 MILLIONS DANS 10 ANS'],img:'https://source.unsplash.com/900x450/?money,luxury'},
 {q:'Tu préfères : soirée énorme OU dîner à 6 personnes ?',choices:['SOIRÉE ÉNORME','DÎNER À 6'],img:'https://source.unsplash.com/900x450/?dinner,party'}
]},
{id:'blind',name:'Blind Test',sub:'Extraits Apple / iTunes',type:'blind',points:20,qs:[
 {q:'POP',img:'https://source.unsplash.com/900x450/?pop,music'},
 {q:'ANNÉES 2000',img:'https://source.unsplash.com/900x450/?headphones,music'},
 {q:'ANNÉES 2010',img:'https://source.unsplash.com/900x450/?music,festival'},
 {q:'FILMS / SÉRIES',img:'https://source.unsplash.com/900x450/?cinema,movie'},
 {q:'DISNEY',img:'https://source.unsplash.com/900x450/?castle,fantasy'}
]},
{id:'dossiers',name:'Dossiers',sub:'Souvenirs & révélations',type:'players',points:15,qs:[
 {q:'Qui serait le plus gêné par une vieille photo ?',img:'https://source.unsplash.com/900x450/?polaroid,photo'},
 {q:'Qui a le plus de photos compromettantes ?',img:'https://source.unsplash.com/900x450/?camera,party'},
 {q:'Qui garde tous les screenshots ?',img:'https://source.unsplash.com/900x450/?phone,screenshot'},
 {q:'Qui pourrait ressortir un dossier de 2019 ?',img:'https://source.unsplash.com/900x450/?archive,photos'},
 {q:'Qui connaît le plus de secrets du groupe ?',img:'https://source.unsplash.com/900x450/?whisper,secret'}
]},
{id:'mission',name:'Mission',sub:'Défis secrets',type:'text',points:0,qs:[
 {q:'Fais dire “licorne” à quelqu’un.',img:'https://source.unsplash.com/900x450/?party,challenge'},
 {q:'Fais quelqu’un te servir un verre.',img:'https://source.unsplash.com/900x450/?drink,party'},
 {q:'Fais prendre une photo à trois personnes.',img:'https://source.unsplash.com/900x450/?friends,selfie'}
]},
{id:'majorite',name:'Majorité',sub:'Pense comme le groupe',type:'choice',points:15,qs:[
 {q:'Boîte ou maison ?',choices:['BOÎTE','MAISON'],img:'https://source.unsplash.com/900x450/?nightclub,home'},
 {q:'Mer ou montagne ?',choices:['MER','MONTAGNE'],img:'https://source.unsplash.com/900x450/?beach,mountain'},
 {q:'Vocal ou message ?',choices:['VOCAL','MESSAGE'],img:'https://source.unsplash.com/900x450/?microphone,message'},
 {q:'Soirée improvisée ou organisée ?',choices:['IMPROVISÉE','ORGANISÉE'],img:'https://source.unsplash.com/900x450/?party,calendar'},
 {q:'Grasse matinée ou réveil tôt ?',choices:['GRASSE MATINÉE','RÉVEIL TÔT'],img:'https://source.unsplash.com/900x450/?bed,sunrise'}
]},
{id:'roue',name:'La Roue',sub:'Bonus, duel ou défi',type:'text',points:0,qs:[
 {q:'Défi : écris le nom du joueur choisi par le groupe.',img:'https://source.unsplash.com/900x450/?wheel,game'},
 {q:'Bonus : donne une réponse en 5 secondes.',img:'https://source.unsplash.com/900x450/?timer,game'},
 {q:'Duel : choisis ton adversaire.',img:'https://source.unsplash.com/900x450/?versus,game'}
]}
];
catalog.slice(0,5).forEach(g=>selectedGames.add(g.id));

function go(id){screens.forEach(x=>x.classList.remove('active'));$('#'+id).classList.add('active')}
function toast(t){let x=$('#toast');x.textContent=t;x.classList.add('show');setTimeout(()=>x.classList.remove('show'),2000)}

const SESSION_KEY='chapter22_session_v1';
function saveSession(){
  if(isHost && room?.id && room?.host_token){
    sessionStorage.setItem(SESSION_KEY,JSON.stringify({role:'host',room_id:room.id,host_token:room.host_token,code:room.code}));
  }else if(me?.id && me?.player_token && room?.id){
    sessionStorage.setItem(SESSION_KEY,JSON.stringify({role:'player',room_id:room.id,player_id:me.id,player_token:me.player_token,code:room.code}));
  }
}
function clearSession(){ sessionStorage.removeItem(SESSION_KEY) }

function exitToHome(){
  try{
    clearInterval(roundTimer);
    if(roomPoll) clearInterval(roomPoll);
    if(channel) sb.removeChannel(channel);
  }catch(e){}
  clearSession();
  room=null;me=null;isHost=false;channel=null;roomPoll=null;
  lastKey='';lastGameIndex=-1;roundDone=false;
  go('home');
  history.replaceState({},'',location.pathname);
}
$$('[data-exit-game]').forEach(b=>b.onclick=exitToHome);

async function restoreSession(){
  let raw=sessionStorage.getItem(SESSION_KEY); if(!raw)return false;
  let s; try{s=JSON.parse(raw)}catch{clearSession();return false}
  try{
    if(s.role==='host'){
      const r=await sb.rpc('restore_host_session',{p_room:s.room_id,p_token:s.host_token});
      if(r.error||!r.data){clearSession();return false}
      room=r.data;isHost=true;saveSession();me=null;
      subscribe();startRoomPolling();
      await routeRestoredSession();
      return true;
    }
    if(s.role==='player'){
      const pr=await sb.rpc('restore_player_session',{p_player:s.player_id,p_token:s.player_token});
      if(pr.error||!pr.data){clearSession();return false}
      me=pr.data;isHost=false;
      const rr=await sb.from('rooms').select('*').eq('id',s.room_id).maybeSingle();
      if(rr.error||!rr.data){clearSession();return false}
      room=rr.data;
      if(room.status!=='lobby'){subscribe();startRoomPolling()}
      await routeRestoredSession();
      return true;
    }
  }catch(e){console.warn('restore session',e)}
  return false;
}
async function routeRestoredSession(){
  if(!room)return;
  if(room.status==='lobby'){
    await enterLobby();
  }else if(room.status==='playing'){
    lastGameIndex=room.game_index;
    lastKey='';
    await renderGame(room.game_index,room.round_index);
  }else if(room.status==='finished'){
    await showPodium();
  }else{
    go('home');
  }
}

$$('[data-go]').forEach(b=>b.onclick=()=>{if(b.dataset.go==='home')clearSession();go(b.dataset.go)});
$('#hostOpen').onclick=()=>{clearSession();go('hostSetup')};
$('#joinOpen').onclick=()=>{clearSession();go('join')};

function renderPicker(){
  let box=$('#gamePicker');box.innerHTML='';
  catalog.forEach(g=>{
    let b=document.createElement('button');
    b.className='gamePick'+(selectedGames.has(g.id)?' sel':'');
    b.innerHTML=`<b>${g.name}</b><small>${g.sub}</small>`;
    b.onclick=()=>{
      if(selectedGames.has(g.id))selectedGames.delete(g.id);else selectedGames.add(g.id);
      selectedCount=selectedGames.size||1;syncCount();renderPicker()
    };
    box.appendChild(b)
  });
  $('#selectionHint').textContent=`${selectedGames.size} sélectionné${selectedGames.size>1?'s':''}`;
  $('#countLabel').textContent=`${selectedCount} jeu${selectedCount>1?'x':''}`
}
function syncCount(){
  let n=selectedGames.size;
  if([1,3,5,10].includes(n)){selectedCount=n;$$('#countChoices button').forEach(b=>b.classList.toggle('sel',+b.dataset.count===n))}
  else $$(`#countChoices button`).forEach(b=>b.classList.remove('sel'))
}
$$('#countChoices button').forEach(b=>b.onclick=()=>{
  selectedCount=+b.dataset.count;
  selectedGames=new Set(catalog.slice(0,selectedCount).map(x=>x.id));
  $$(`#countChoices button`).forEach(x=>x.classList.toggle('sel',x===b));
  renderPicker()
});
$$('#alcoholChoices button').forEach(b=>b.onclick=()=>{
  alcohol=b.dataset.v==='on';
  $$(`#alcoholChoices button`).forEach(x=>x.classList.toggle('sel',x===b))
});
renderPicker();

['','👑','⭐','😈','😇','🕶️','🎩','💋','🐰'].forEach(a=>{
  let b=document.createElement('button');
  b.textContent=a||'—';
  b.onclick=()=>{
    accessory=a;
    $$(`#accessories button`).forEach(x=>x.classList.toggle('sel',x===b));
    $('#previewAcc').textContent=a
  };
  $('#accessories').appendChild(b)
});

async function prepareImageFile(file){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onerror=()=>reject(new Error('read_error'));
    reader.onload=()=>{
      const img=new Image();
      img.onload=()=>{
        try{
          const max=1400;
          let w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
          if(!w||!h) throw new Error('image_error');
          const scale=Math.min(1,max/Math.max(w,h));
          w=Math.max(1,Math.round(w*scale)); h=Math.max(1,Math.round(h*scale));
          const canvas=document.createElement('canvas');
          canvas.width=w; canvas.height=h;
          const ctx=canvas.getContext('2d');
          ctx.drawImage(img,0,0,w,h);
          resolve(canvas.toDataURL('image/jpeg',0.84));
        }catch(err){reject(err)}
      };
      img.onerror=()=>reject(new Error('image_error'));
      img.src=reader.result;
    };
    reader.readAsDataURL(file);
  })
}
$('#photo').onchange=async e=>{
  const f=e.target.files?.[0]; if(!f)return;
  try{
    toast('Préparation de la photo…');
    photoData=await prepareImageFile(f);
    $('#preview').src=photoData;
    $('#preview').hidden=false;
    $('#previewEmpty').hidden=true;
  }catch(err){
    console.error(err);
    photoData=null;
    $('#preview').hidden=true;
    $('#previewEmpty').hidden=false;
    toast('Cette photo ne peut pas être utilisée');
  }finally{
    e.target.value='';
  }
};

function makeCode(){return Math.random().toString(36).slice(2,8).toUpperCase()}
async function uploadPhoto(c,n,data=photoData){
  if(!data) return null;
  const blob=await(await fetch(data)).blob();
  const safe=(n||'player').replace(/[^a-z0-9]/gi,'').slice(0,24)||'player';
  const path=`${c}/${Date.now()}-${safe}.jpg`;
  let u=await sb.storage.from('avatars').upload(path,blob,{contentType:'image/jpeg',cacheControl:'3600'});
  if(u.error){
    console.warn('avatar upload',u.error);
    const path2=`${c}/${Date.now()+1}-${safe}.jpg`;
    u=await sb.storage.from('avatars').upload(path2,blob,{contentType:'image/jpeg',cacheControl:'3600'});
    if(u.error) throw new Error('photo_upload');
    return sb.storage.from('avatars').getPublicUrl(path2).data.publicUrl;
  }
  return sb.storage.from('avatars').getPublicUrl(path).data.publicUrl
}

$('#createRoom').onclick=async()=>{
  try{
    if(!selectedGames.size)return toast('Choisis au moins un jeu');
    let settings={selectedGames:[...selectedGames],alcohol,gameCount:selectedGames.size};
    let r=await sb.rpc('create_room',{p_code:makeCode()});if(r.error)throw r.error;
    room=r.data;isHost=true;saveSession();
    let upd=await sb.rpc('host_update_settings',{p_room:room.id,p_token:room.host_token,p_settings:settings});
    if(!upd.error)room={...upd.data,host_token:room.host_token};saveSession();
    await enterLobby()
  }catch(e){console.error(e);toast('Impossible de créer la partie')}
};

$('#joinRoom').onclick=async()=>{
  try{
    let c=$('#joinCode').value.trim().toUpperCase(),n=$('#joinName').value.trim();
    if(!c||!n)return toast('Entre le code et ton prénom');
    if(!photoData)return toast('Prends ou choisis une photo');
    let f=await sb.from('rooms').select('*').eq('code',c).maybeSingle();
    if(f.error||!f.data)return toast('Code introuvable');
    room=f.data;
    let url=await uploadPhoto(c,n);
    let p=await sb.rpc('join_room',{p_code:c,p_name:n,p_photo_url:url,p_accessory:accessory});
    if(p.error)throw p.error;
    me=p.data;saveSession();await enterLobby()
  }catch(e){console.error(e);toast('Impossible de rejoindre')}
};

const qp=new URLSearchParams(location.search);
(async()=>{
  const restored=await restoreSession();
  if(restored)return;
  if(qp.get('room')){$('#joinCode').value=qp.get('room').toUpperCase();go('join')}
})();

async function enterLobby(){
  go('lobby');$('#roomCode').textContent=room.code;$('#startGame').hidden=!isHost;
  let joinUrl=location.origin+location.pathname+'?room='+room.code;
  $('#qrImg').src='https://quickchart.io/qr?size=240&margin=1&text='+encodeURIComponent(joinUrl);
  $('#copyCode').onclick=async()=>{try{await navigator.clipboard.writeText(room.code);toast('Code copié')}catch{toast(room.code)}};
  $('#openTV').onclick=()=>{
    const url=`${location.origin}${location.pathname.replace(/index\.html$/,'')}tv.html?room=${encodeURIComponent(room.code)}`;
    window.open(url,'chapter22-tv','noopener,noreferrer');
  };
  let ids=room.settings?.selectedGames||[...selectedGames];
  $('#roomPrefs').textContent=`${ids.length} jeu${ids.length>1?'x':''} · ${room.settings?.alcohol?'avec alcool':'sans alcool'}`;
  await refreshPlayers();subscribe();startRoomPolling();if(isHost)updateHostLobby()
}

async function getPlayers(){
  if(!room?.id){console.error('room id missing');return []}
  let r=await sb.rpc('get_room_players',{p_room:room.id});
  if(r.error){
    console.error('get players',r.error);
    await new Promise(x=>setTimeout(x,350));
    r=await sb.rpc('get_room_players',{p_room:room.id});
  }
  return r.data||[]
}
async function refreshPlayers(){
  let ps=await getPlayers(),box=$('#players');box.innerHTML='';
  ps.forEach(p=>{
    let d=document.createElement('div');d.className='person';
    d.innerHTML=(p.photo_url?`<img src="${p.photo_url}">`:`<div class="initial">${p.name[0]}</div>`)+(p.accessory?`<b>${p.accessory}</b>`:'')+`<footer>${p.name}</footer>`;
    box.appendChild(d)
  });
  if(isHost)updateHostLobby(ps)
}
function updateHostLobby(ps){
  if(!ps)return getPlayers().then(updateHostLobby);
  $('#roomPrefs').textContent=`${gameList().length} jeu${gameList().length>1?'x':''} · ${room.settings?.alcohol?'avec alcool':'sans alcool'} · ${ps.length} joueur${ps.length>1?'s':''}`;
  $('#startGame').textContent='COMMENCER LA PARTIE';
  $('#startGame').disabled=false;
}


async function fetchRoundResult(){
  if(isHost || !room?.id || room.status!=='playing') return;
  try{
    const r=await sb.from('round_results').select('result').eq('room_id',room.id).eq('game_index',room.game_index).eq('round_index',room.round_index).maybeSingle();
    if(r.error||!r.data?.result)return;
    if($('#waitText').dataset.revealed==='1')return;
    const g=gameList()[room.game_index],res=r.data.result,area=$('#answerArea');
    $('#waitText').dataset.revealed='1';
    if(g.type==='players'){
      let ps=await getPlayers(),target=ps.find(p=>p.id===res.winner);
      if(target){
        area.innerHTML=`<div class="revealCard"><div class="revealPhoto">${target.photo_url?`<img src="${target.photo_url}">`:`<div class="initial">${target.name[0]}</div>`}</div><h3>${target.name}</h3><p class="revealSub">${res.count} vote${res.count>1?'s':''} · le plus voté</p></div>`;
      }
    }else if(g.type==='choice'){
      area.innerHTML=`<div class="revealCard"><div class="eyebrow">CHOIX MAJORITAIRE</div><div class="revealAnswer">${res.winner||''}</div><p class="revealSub">${res.count||0} vote${(res.count||0)>1?'s':''}</p></div>`;
    }else if(res.kind==='validated'){
      area.innerHTML=`<div class="revealCard"><div class="eyebrow">BONNE RÉPONSE</div><div class="revealAnswer">${res.answer||''}</div><p class="revealSub">${res.good||0} bonne${(res.good||0)>1?'s':''} réponse${(res.good||0)>1?'s':''}</p></div>`;
    }
  }catch(e){console.warn('round result',e)}
}

async function fetchLatestRoomState(){
  if(isHost || !me?.id || !me?.player_token) return;
  try{
    const r=await sb.rpc('get_player_room_state',{p_player:me.id,p_token:me.player_token});
    if(r.error || !r.data) return;
    const fresh=r.data;
    const prevKey=`${room?.status}|${room?.game_index}|${room?.round_index}|${room?.current_game}|${room?.current_question}`;
    const nextKey=`${fresh.status}|${fresh.game_index}|${fresh.round_index}|${fresh.current_game}|${fresh.current_question}`;
    room={...room,...fresh};
    if(prevKey!==nextKey) await syncState(); else await fetchRoundResult();
  }catch(e){console.warn('hard sync',e)}
}
function startRoomPolling(){
  if(roomPoll) clearInterval(roomPoll);
  if(isHost) return;
  fetchLatestRoomState();
  roomPoll=setInterval(fetchLatestRoomState,500);
}

function subscribe(){
  if(channel)sb.removeChannel(channel);
  channel=sb.channel('r'+room.id)
    .on('postgres_changes',{event:'*',schema:'public',table:'players',filter:'room_id=eq.'+room.id},refreshPlayers)
    .on('postgres_changes',{event:'UPDATE',schema:'public',table:'rooms',filter:'id=eq.'+room.id},p=>{
      if(!isHost)fetchLatestRoomState()
    }).subscribe()
}

function qObj(g,ri){
  const raw=g?.qs?.[ri];
  return typeof raw==='string'?{q:raw}:raw||{q:''};
}
function normalizeAnswer(s){
  return (s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
}
function renderQuestionVisual(obj){
  const box=$('#questionVisual'),img=$('#questionImage');
  if(obj?.img){
    img.src=obj.img;
    img.alt=obj.q||'Illustration de la question';
    box.hidden=false;
  }else{
    box.hidden=true;img.removeAttribute('src');
  }
}

function gameList(){let ids=room.settings?.selectedGames||[...selectedGames];return ids.map(id=>catalog.find(g=>g.id===id)).filter(Boolean)}
async function hostState(status,gi,ri){
  let list=gameList(),g=list[gi],q=qObj(g,ri).q||'';
  let r=await sb.rpc('host_set_state',{p_room:room.id,p_token:room.host_token,p_status:status,p_game_index:gi,p_round_index:ri,p_game:g?.name||'',p_question:q});
  if(r.error){console.error(r.error);toast('Erreur de synchro');return false}
  room={...r.data,host_token:room.host_token};saveSession();return true
}
$('#startGame').onclick=async()=>{
  let ps=await getPlayers();
  if(ps.length<1)return toast('Aucun joueur n’a encore rejoint');
  if(await hostState('playing',0,0))showTransition(0,0)
}
async function syncState(){
  if(room.status==='playing'){
    const targetGame=Number(room.game_index||0);
    const targetRound=Number(room.round_index||0);
    const visible=$('#game').classList.contains('active');
    const shownGame=Number((($('#gameCount').textContent||'').match(/JEU\s+(\d+)/)||[])[1]||0)-1;
    const shownRound=Number((($('#roundCount').textContent||'').match(/MANCHE\s+(\d+)/)||[])[1]||0)-1;
    const sameQuestion=($('#question').textContent||'').trim()===(room.current_question||'').trim();

    if(targetGame!==lastGameIndex){
      lastGameIndex=targetGame;
      lastKey=`${targetGame}-${targetRound}-${room.current_question||''}`;
      showTransition(targetGame,targetRound);
      return;
    }

    if(!visible || shownGame!==targetGame || shownRound!==targetRound || !sameQuestion){
      lastKey=`${targetGame}-${targetRound}-${room.current_question||''}`;
      await renderGame(targetGame,targetRound);
    }
  }else if(room.status==='finished'){
    clearInterval(roundTimer);
    await showPodium();
  }
}
function showTransition(gi,ri){
  clearInterval(roundTimer);lastGameIndex=gi;
  let g=gameList()[gi];
  go('transition');$('#transitionTitle').textContent=g.name;$('#transitionRules').textContent=g.sub;
  setTimeout(()=>renderGame(gi,ri),1700)
}
async function renderGame(gi,ri){
  clearInterval(roundTimer);lastGameIndex=gi;lastKey=`${gi}-${ri}-${room.current_game}-${room.current_question}`;let list=gameList(),g=list[gi];go('game');
  roundStarted=Date.now();roundDone=false;
  $('#gameCount').textContent=`JEU ${gi+1}/${list.length}`;
  $('#roundCount').textContent=`MANCHE ${ri+1}/${g.qs.length}`;
  const qo=qObj(g,ri);
  $('#gameName').textContent=g.name;
  $('#question').textContent=room.current_question||qo.q;
  renderQuestionVisual(qo);
  $('#waitText').textContent='';$('#waitText').dataset.revealed='0';$('#nextRound').hidden=true;$('#nextRound').style.display='none';
  let area=$('#answerArea');area.innerHTML='';
  if(isHost){
    area.innerHTML='<div class="hostTV"><span>ÉCRAN HOST</span><p>Les joueurs répondent sur leur téléphone.</p></div>';
    startTimer(gi,ri,g);return;
  }
  if(isHost){
    area.innerHTML='<div class="hostTV"><span>RÉPONSES SECRÈTES</span><p>Les réponses restent cachées jusqu’à la révélation.</p></div>';
    startTimer(gi,ri,g);return;
  }

  if(g.type==='players'){
    let ps=await getPlayers();
    if(!ps.length){
      area.innerHTML='<div class="hostTV"><p>Synchronisation des joueurs…</p></div>';
      setTimeout(()=>{if(!isHost&&room.game_index===gi&&room.round_index===ri)renderGame(gi,ri)},700);
      return;
    }
    let wrap=document.createElement('div');wrap.className='answers';
    ps.forEach(p=>{
      let b=document.createElement('button');b.className='answer';
      b.innerHTML=`<div class="photo">${p.photo_url?`<img src="${p.photo_url}">`:`<div class="initial">${p.name[0]}</div>`}${p.accessory?`<i>${p.accessory}</i>`:''}</div><strong>${p.name}</strong>`;
      b.onclick=()=>submit({player:p.id,name:p.name},b);wrap.appendChild(b)
    });
    area.appendChild(wrap);
  }else if(g.type==='choice'){
    const qo=qObj(g,ri),w=document.createElement('div');w.className='binary';
    (qo.choices||[]).forEach(v=>{let b=document.createElement('button');b.textContent=v;b.onclick=()=>submit({value:v},b);w.appendChild(b)});
    area.appendChild(w);
  }else if(g.type==='validated'){
    let inp=document.createElement('input');inp.className='textAnswer';inp.placeholder='Ta réponse…';
    let b=document.createElement('button');b.className='primary';b.textContent='VALIDER';
    b.onclick=()=>{if(inp.value.trim())submit({text:inp.value.trim()},b)};
    area.append(inp,document.createElement('br'),b);
  }else if(g.type==='blind'){
    let inp=document.createElement('input');inp.className='textAnswer';inp.placeholder='Titre ou artiste…';
    let b=document.createElement('button');b.className='primary';b.textContent='VALIDER';
    b.onclick=()=>{if(inp.value.trim())submit({text:inp.value.trim()},b)};
    area.append(inp,document.createElement('br'),b);
  }else{
    let inp=document.createElement('input');inp.className='textAnswer';inp.placeholder='Ta réponse…';
    let b=document.createElement('button');b.className='primary';b.textContent='VALIDER';
    b.onclick=()=>{if(inp.value.trim())submit({text:inp.value.trim()},b)};
    area.append(inp,document.createElement('br'),b);
  }
  startTimer(gi,ri,g)
}
async function startTimer(gi,ri,g){
  clearInterval(roundTimer);let left=15;$('#timerSec').textContent=left;
  let knownPlayers=await getPlayers();
  let expected=Math.max(knownPlayers.length,1);
  let tick=async()=>{
    let ps=await getPlayers();
    if(ps.length){knownPlayers=ps;expected=ps.length}
    let c=await sb.rpc('vote_count',{p_room:room.id,p_game_index:gi,p_round_index:ri});
    let count=c.error?0:(c.data||0);
    if(isHost){
      $('#voteProgress').textContent=`${count}/${expected} ont répondu`;
    }else{
      $('#voteProgress').textContent='Réponse secrète';
    }
    if(isHost&&expected>0&&count>=expected&&!roundDone){roundDone=true;clearInterval(roundTimer);await finishRound(gi,ri,g)}
  };
  await tick();
  roundTimer=setInterval(async()=>{
    left--;$('#timerSec').textContent=Math.max(left,0);await tick();
    if(left<=0&&!roundDone){clearInterval(roundTimer);if(isHost){roundDone=true;await finishRound(gi,ri,g)}else{$('#waitText').textContent='Temps écoulé — attente du host…'}}
  },1000)
}
async function submit(ans,b){
  if(!me||roundDone)return;
  $$('.answer,.binary button').forEach(x=>x.classList.remove('sel'));b?.classList.add('sel');
  let r=await sb.rpc('cast_vote',{p_room:room.id,p_player:me.id,p_token:me.player_token,p_game_index:room.game_index,p_round_index:room.round_index,p_answer:ans,p_elapsed:Date.now()-roundStarted});
  if(r.error){console.error(r.error);return toast('Vote non envoyé')}
  $('#waitText').textContent='Réponse enregistrée ✓'
}
async function finishRound(gi,ri,g){
  const qo=qObj(g,ri);
  const area=$('#answerArea');area.innerHTML='';

  if(g.type==='players' || g.type==='choice'){
    let f=await sb.rpc('host_finalize_majority',{p_room:room.id,p_token:room.host_token,p_game_index:gi,p_round_index:ri,p_points:g.points});
    if(!f.error){
      let res=f.data,ps=await getPlayers(),target=ps.find(p=>p.id===res.winner);
      let d=document.createElement('div');d.className='revealCard';
      if(g.type==='players'){
        d.innerHTML=target
          ?`<div class="revealPhoto">${target.photo_url?`<img src="${target.photo_url}">`:`<div class="initial">${target.name[0]}</div>`}</div><h3>${target.name}</h3><p class="revealSub">${res.count} vote${res.count>1?'s':''} · le plus voté</p>`
          :'<h3>Aucun vote</h3>';
      }else{
        d.innerHTML=res.winner
          ?`<div class="eyebrow">CHOIX MAJORITAIRE</div><div class="revealAnswer">${res.winner}</div><p class="revealSub">${res.count} vote${res.count>1?'s':''}</p>`
          :'<h3>Aucune réponse</h3>';
      }
      area.appendChild(d);
    }
  }else if(g.type==='validated'){
    let v=await sb.rpc('host_get_votes',{p_room:room.id,p_token:room.host_token,p_game_index:gi,p_round_index:ri});
    const accepted=(qo.answers||[]).map(normalizeAnswer);
    const rows=(v.data||[]);
    const good=rows.filter(x=>accepted.includes(normalizeAnswer(x.answer?.text))).sort((a,b)=>(a.elapsed_ms||999999)-(b.elapsed_ms||999999));
    if(good.length){
      const awards={};
      good.forEach((x,i)=>awards[x.player_id]=Math.max(5,g.points-i*5));
      await sb.rpc('host_add_scores',{p_room:room.id,p_token:room.host_token,p_awards:awards});
    }
    await sb.rpc('host_set_round_result',{p_room:room.id,p_token:room.host_token,p_game_index:gi,p_round_index:ri,p_result:{kind:'validated',answer:qo.reveal||qo.answers?.[0]||'',good:good.length}});
    const d=document.createElement('div');d.className='revealCard';
    d.innerHTML=`<div class="eyebrow">BONNE RÉPONSE</div><div class="revealAnswer">${qo.reveal||qo.answers?.[0]||''}</div><p class="revealSub">${good.length} bonne${good.length>1?'s':''} réponse${good.length>1?'s':''}</p>`;
    area.appendChild(d);
  }else{
    const d=document.createElement('div');d.className='revealCard';
    d.innerHTML='<div class="eyebrow">MANCHE TERMINÉE</div><div class="revealAnswer">Réponses enregistrées</div>';
    area.appendChild(d);
  }

  if(isHost){
    $('#nextRound').hidden=false;
    $('#nextRound').style.display='inline-block';
    $('#nextRound').textContent=ri===g.qs.length-1?'JEU SUIVANT':'QUESTION SUIVANTE';
  }
}
$('#nextRound').onclick=async()=>{
  if(!isHost)return;
  const btn=$('#nextRound');btn.disabled=true;
  try{
    let list=gameList(),gi=Number(room.game_index||0),ri=Number(room.round_index||0),g=list[gi];
    if(ri<g.qs.length-1){
      ri++;
      if(await hostState('playing',gi,ri)) await renderGame(gi,ri);
    }else if(gi<list.length-1){
      gi++;ri=0;
      if(await hostState('playing',gi,ri)) showTransition(gi,ri);
    }else{
      if(await hostState('finished',gi,ri)) await showPodium();
    }
  }finally{btn.disabled=false}
}
async function showPodium(){
  go('podium');let ps=await getPlayers();
  ps.sort((a,b)=>(b.score||0)-(a.score||0));
  let top=ps.slice(0,3),order=top.length===3?[top[1],top[0],top[2]]:top,box=$('#podiumList');box.innerHTML='';
  order.forEach(p=>{
    let rank=top.indexOf(p)+1,d=document.createElement('div');d.className='podiumCard';
    d.innerHTML=(p.photo_url?`<img src="${p.photo_url}">`:`<div class="initial">${p.name[0]}</div>`)+`<b>${rank===1?'👑 ':''}${p.name}</b><small>#${rank} · ${p.score||0} pts</small>`;
    box.appendChild(d)
  })
}
