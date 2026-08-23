const SB_URL='https://rvzzyvtfjfrdcospiyzq.supabase.co';
const SB_KEY='sb_publishable_pqcRnxnD9_8hBdlV5eQBJw_6JszJexU';
const sb=supabase.createClient(SB_URL,SB_KEY);
const $=s=>document.querySelector(s), screens=[...document.querySelectorAll('.tvScreen')];
const code=new URLSearchParams(location.search).get('room')?.toUpperCase();
let room=null,lastState='',lastGame=-1,transitionTimer=null;

const catalog=[
{id:'most',name:'Most Wanted',sub:'Vote secret entre les joueurs',qs:[
 {q:'Qui est le plus susceptible d’arriver en retard ?',img:'https://source.unsplash.com/900x450/?clock,late'},
 {q:'Qui est le plus susceptible de devenir célèbre ?',img:'https://source.unsplash.com/900x450/?red-carpet,celebrity'},
 {q:'Qui est le plus susceptible de perdre son téléphone ce soir ?',img:'https://source.unsplash.com/900x450/?smartphone,party'},
 {q:'Qui pourrait partir en voyage sur un coup de tête ?',img:'https://source.unsplash.com/900x450/?airport,travel'},
 {q:'Qui survivrait le mieux sans téléphone pendant une semaine ?',img:'https://source.unsplash.com/900x450/?nature,cabin'}]},
{id:'said',name:'Qui a dit ça ?',sub:'Vote secret',qs:[]},
{id:'did',name:'Qui a fait ça ?',sub:'Dossiers & anecdotes',qs:[]},
{id:'speed',name:'Speed Run',sub:'Réponse exacte + rapidité',qs:[]},
{id:'hotseat',name:'Hot Seat',sub:'Choix impossible',qs:[]},
{id:'blind',name:'Blind Test',sub:'Extraits Apple / iTunes',qs:[]},
{id:'dossiers',name:'Dossiers',sub:'Souvenirs & révélations',qs:[]},
{id:'mission',name:'Mission',sub:'Défis secrets',qs:[]},
{id:'majorite',name:'Majorité',sub:'Pense comme le groupe',qs:[]},
{id:'roue',name:'La Roue',sub:'Bonus, duel ou défi',qs:[]}
];
function show(id){screens.forEach(x=>x.classList.remove('active'));$('#'+id).classList.add('active')}
function gameList(){const ids=room?.settings?.selectedGames||[];return ids.map(id=>catalog.find(g=>g.id===id)).filter(Boolean)}
async function players(){if(!room)return[];const r=await sb.rpc('get_room_players',{p_room:room.id});return r.data||[]}
async function renderLobby(){
  show('tvLobby');$('#tvCode').textContent=room.code;
  const join=`${location.origin}${location.pathname.replace(/tv\\.html$/,'')}?room=${room.code}`;
  $('#tvQr').src='https://quickchart.io/qr?size=500&margin=1&text='+encodeURIComponent(join);
  const ps=await players(),box=$('#tvPlayers');box.innerHTML='';
  ps.forEach(p=>{const d=document.createElement('div');d.className='tvPlayer';d.innerHTML=(p.photo_url?`<img src="${p.photo_url}">`:`<div class="initial">${p.name[0]}</div>`)+(p.accessory?`<b>${p.accessory}</b>`:'')+`<footer>${p.name}</footer>`;box.appendChild(d)})
}
async function renderGame(){
  const list=gameList(),g=list[room.game_index];
  if(!g)return;
  if(lastGame!==room.game_index){
    lastGame=room.game_index;
    show('tvTransition');
    $('#tvTransitionTitle').textContent=g.name;$('#tvTransitionSub').textContent=g.sub||'';
    clearTimeout(transitionTimer);transitionTimer=setTimeout(()=>drawGame(g),1600);
  }else drawGame(g)
}
async function drawGame(g){
  show('tvGame');
  $('#tvGameCount').textContent=`JEU ${room.game_index+1}/${gameList().length}`;
  const rounds=(g.qs&&g.qs.length)||5;
  $('#tvRoundCount').textContent=`MANCHE ${room.round_index+1}/${rounds}`;
  $('#tvGameName').textContent=room.current_game||g.name;
  $('#tvQuestion').textContent=room.current_question||'';
  $('#tvReveal').innerHTML='';
  const obj=g.qs?.[room.round_index];
  if(obj?.img){$('#tvImage').src=obj.img;$('#tvVisual').hidden=false}else $('#tvVisual').hidden=true;
  const ps=await players();
  const vc=await sb.rpc('vote_count',{p_room:room.id,p_game_index:room.game_index,p_round_index:room.round_index});
  $('#tvProgress').textContent=`${vc.data||0}/${ps.length} ont répondu`;
  await renderResult(g,ps)
}
async function renderResult(g,ps){
  const r=await sb.from('round_results').select('result').eq('room_id',room.id).eq('game_index',room.game_index).eq('round_index',room.round_index).maybeSingle();
  if(r.error||!r.data?.result)return;
  const res=r.data.result,box=$('#tvReveal');$('#tvProgress').textContent='RÉVÉLATION';
  if(res.winner){
    const target=ps.find(p=>p.id===res.winner);
    if(target){
      box.innerHTML=`<div class="reveal"><div class="revealPhoto">${target.photo_url?`<img src="${target.photo_url}">`:`<div class="initial">${target.name[0]}</div>`}</div><div class="revealText"><h2>${target.name}</h2><p>${res.count||0} vote${(res.count||0)>1?'s':''} · le plus voté</p></div></div>`;
    }else{
      box.innerHTML=`<div class="reveal"><div class="revealText"><h2>${res.winner}</h2><p>${res.count||0} vote${(res.count||0)>1?'s':''}</p></div></div>`;
    }
  }else if(res.kind==='validated'){
    box.innerHTML=`<div class="reveal"><div class="revealText"><h2>${res.answer||''}</h2><p>Bonne réponse · ${res.good||0} joueur${(res.good||0)>1?'s':''}</p></div></div>`;
  }
}
async function renderPodium(){
  show('tvPodium');const ps=await players();ps.sort((a,b)=>(b.score||0)-(a.score||0));const top=ps.slice(0,3),order=top.length===3?[top[1],top[0],top[2]]:top,box=$('#tvPodiumList');box.innerHTML='';
  order.forEach(p=>{const rank=top.indexOf(p)+1,d=document.createElement('div');d.className='podiumCard';d.innerHTML=(p.photo_url?`<img src="${p.photo_url}">`:`<div class="initial">${p.name[0]}</div>`)+`<b>${rank===1?'👑 ':''}${p.name}</b><small>#${rank} · ${p.score||0} pts</small>`;box.appendChild(d)})
}
async function tick(){
  if(!code)return;
  const r=await sb.from('rooms').select('*').eq('code',code).maybeSingle();if(r.error||!r.data)return;
  room=r.data;const state=`${room.status}|${room.game_index}|${room.round_index}|${room.current_game}|${room.current_question}`;
  if(room.status==='lobby'){await renderLobby()}
  else if(room.status==='playing'){if(state!==lastState)await renderGame();else if($('#tvGame').classList.contains('active'))await drawGame(gameList()[room.game_index])}
  else if(room.status==='finished')await renderPodium();
  lastState=state;
}
tick();setInterval(tick,700);
document.addEventListener('dblclick',()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.()});
