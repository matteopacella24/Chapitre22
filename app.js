
const SB_URL='https://rvzzyvtfjfrdcospiyzq.supabase.co';
const SB_KEY='sb_publishable_pqcRnxnD9_8hBdlV5eQBJw_6JszJexU';
const sb=supabase.createClient(SB_URL,SB_KEY);
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const screens=$$('.screen');
let room=null,me=null,isHost=false,photoData=null,accessory='',channel=null,roomPoll=null,selectedCount=5,alcohol=false,selectedGames=new Set(),roundTimer=null,roundStarted=0,roundDone=false,lastKey='',lastGameIndex=-1;
const catalog=[
{id:'most',name:'Most Wanted',sub:'Vote entre les joueurs',type:'players',points:20,qs:['Qui est le plus susceptible d’arriver en retard ?','Qui est le plus susceptible de devenir célèbre ?','Qui est le plus susceptible de perdre son téléphone ce soir ?','Qui pourrait partir en voyage sur un coup de tête ?','Qui survivrait le mieux sans téléphone pendant une semaine ?']},
{id:'said',name:'Qui a dit ça ?',sub:'Trouve la personne',type:'players',points:15,qs:['« Je viens juste pour un verre. »','« Demain je me lève tôt. »','« Je réponds dans deux minutes. »','« J’ai rien acheté, c’était en promo. »','« Cette fois je rentre tôt. »']},
{id:'did',name:'Qui a fait ça ?',sub:'Dossiers & anecdotes',type:'players',points:15,qs:['Qui a déjà envoyé un message à la mauvaise personne ?','Qui a déjà oublié où il avait garé sa voiture ?','Qui a déjà quitté une soirée sans dire au revoir ?','Qui a déjà inventé une excuse pour annuler ?','Qui a déjà perdu quelque chose le soir même ?']},
{id:'speed',name:'Speed Run',sub:'Réponds avant les autres',type:'text',points:25,qs:['Cite le plus de marques de fast-food possible.','Cite des capitales européennes.','Cite des artistes connus.']},
{id:'tribunal',name:'Tribunal',sub:'Coupable ou innocent',type:'binary',points:15,qs:['Coupable d’avoir déjà stalké quelqu’un trop loin.','Coupable d’avoir déjà menti sur l’heure de retour.','Coupable d’avoir déjà lu sans répondre volontairement.','Coupable d’avoir annulé au dernier moment.','Coupable d’avoir gardé un secret trop longtemps.']},
{id:'blind',name:'Blind Test',sub:'Extraits Apple / iTunes',type:'blind',points:20,qs:['POP','ANNÉES 2000','ANNÉES 2010','FILMS / SÉRIES','DISNEY']},
{id:'dossiers',name:'Dossiers',sub:'Photos & souvenirs',type:'players',points:15,qs:['À qui appartient ce dossier ?','Qui serait le plus gêné par une vieille photo ?','Qui a le plus de photos compromettantes ?','Qui garde tous les screenshots ?','Qui pourrait ressortir un dossier de 2019 ?']},
{id:'mission',name:'Mission',sub:'Défis secrets',type:'text',points:30,qs:['Fais dire “licorne” à quelqu’un.','Fais quelqu’un te servir un verre.','Fais prendre une photo à trois personnes.']},
{id:'majorite',name:'Majorité',sub:'Pense comme le groupe',type:'binary',points:15,qs:['Boîte plutôt que maison ?','Mer plutôt que montagne ?','Vocal plutôt que message ?','Soirée improvisée plutôt qu’organisée ?','Grasse matinée plutôt que réveil tôt ?']},
{id:'roue',name:'La Roue',sub:'Bonus, duel ou défi',type:'text',points:20,qs:['Défi : écris le nom du joueur choisi par le groupe.','Bonus : donne une réponse en 5 secondes.','Duel : choisis ton adversaire.']}
];
catalog.slice(0,5).forEach(g=>selectedGames.add(g.id));

function go(id){screens.forEach(x=>x.classList.remove('active'));$('#'+id).classList.add('active')}
function toast(t){let x=$('#toast');x.textContent=t;x.classList.add('show');setTimeout(()=>x.classList.remove('show'),2000)}

const SESSION_KEY='chapter22_session_v1';
function saveSession(){
  if(isHost && room?.id && room?.host_token){
    localStorage.setItem(SESSION_KEY,JSON.stringify({role:'host',room_id:room.id,host_token:room.host_token,code:room.code}));
  }else if(me?.id && me?.player_token && room?.id){
    localStorage.setItem(SESSION_KEY,JSON.stringify({role:'player',room_id:room.id,player_id:me.id,player_token:me.player_token,code:room.code}));
  }
}
function clearSession(){ localStorage.removeItem(SESSION_KEY) }
async function restoreSession(){
  let raw=localStorage.getItem(SESSION_KEY); if(!raw)return false;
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

$$('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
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

async function fetchLatestRoomState(){
  if(isHost || !me?.id || !me?.player_token) return;
  try{
    const r=await sb.rpc('get_player_room_state',{p_player:me.id,p_token:me.player_token});
    if(r.error || !r.data) return;
    const fresh=r.data;
    const prevKey=`${room?.status}|${room?.game_index}|${room?.round_index}|${room?.current_game}|${room?.current_question}`;
    const nextKey=`${fresh.status}|${fresh.game_index}|${fresh.round_index}|${fresh.current_game}|${fresh.current_question}`;
    room={...room,...fresh};
    if(prevKey!==nextKey) await syncState();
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
function gameList(){let ids=room.settings?.selectedGames||[...selectedGames];return ids.map(id=>catalog.find(g=>g.id===id)).filter(Boolean)}
async function hostState(status,gi,ri){
  let list=gameList(),g=list[gi],q=g?.qs[ri]||'';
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
  $('#gameName').textContent=g.name;
  $('#question').textContent=room.current_question||g.qs[ri];
  $('#waitText').textContent='';$('#nextRound').hidden=true;$('#nextRound').style.display='none';
  let area=$('#answerArea');area.innerHTML='';
  if(isHost){
    area.innerHTML='<div class="hostTV"><span>ÉCRAN HOST</span><p>Les joueurs répondent sur leur téléphone.</p></div>';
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
    });area.appendChild(wrap)
  } else if(g.type==='binary'){
    let w=document.createElement('div');w.className='binary';
    ['OUI','NON'].forEach(v=>{let b=document.createElement('button');b.textContent=v;b.onclick=()=>submit({value:v},b);w.appendChild(b)});
    area.appendChild(w)
  } else {
    let inp=document.createElement('input');inp.className='textAnswer';inp.placeholder='Ta réponse…';
    let b=document.createElement('button');b.className='primary';b.textContent='VALIDER';
    b.onclick=()=>{if(inp.value.trim())submit({text:inp.value.trim()},b)};
    area.append(inp,document.createElement('br'),b)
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
    $('#voteProgress').textContent=`${count}/${expected} réponse${expected>1?'s':''}`;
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
  if(g.type==='players'||g.type==='binary'){
    let f=await sb.rpc('host_finalize_majority',{p_room:room.id,p_token:room.host_token,p_game_index:gi,p_round_index:ri,p_points:g.points});
    if(!f.error){
      let res=f.data,ps=await getPlayers(),target=ps.find(p=>p.id===res.winner),area=$('#answerArea');area.innerHTML='';
      let d=document.createElement('div');d.className='revealCard';
      if(g.type==='players'){
        d.innerHTML=target?`<div class="revealPhoto">${target.photo_url?`<img src="${target.photo_url}">`:`<div class="initial">${target.name[0]}</div>`}</div><h3>${target.name}</h3><p>${res.count} vote${res.count>1?'s':''}</p>${(res.tied||[]).length>1?'<small>Égalité départagée par le vote le plus rapide</small>':''}`:'<h3>Aucun vote</h3>';
      }else{
        d.innerHTML=res.winner?`<h3>${res.winner}</h3><p>${res.count} vote${res.count>1?'s':''}</p>${(res.tied||[]).length>1?'<small>Égalité départagée par la réponse la plus rapide</small>':''}`:'<h3>Aucune réponse</h3>';
      }
      area.appendChild(d)
    }
  }
  if(isHost){$('#nextRound').hidden=false;$('#nextRound').style.display='inline-block';$('#nextRound').textContent=ri===g.qs.length-1?'JEU SUIVANT':'QUESTION SUIVANTE'}else{$('#nextRound').hidden=true;$('#nextRound').style.display='none'}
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
