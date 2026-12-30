const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
let db,uid,moi,preds=[],filtre='all',edition=null,boards=[],board,coches=[],minuteur,file=Promise.resolve();
function msg(t){$('msg').textContent=t;clearTimeout(minuteur);minuteur=setTimeout(()=>$('msg').textContent='',4000)}
async function q(p){const{data,error}=await p;if(error)throw error;return data}
function erreur(e){console.error(e);msg(e.code==='23505'?'Ce pseudo est déjà pris.':e.code==='P0001'?e.message:'Ça n’a pas marché. Vérifie la connexion et réessaie.')}
const sur=f=>async e=>{e?.preventDefault?.();try{await f(e)}catch(x){erreur(x)}};

function voir(v){for(const s of['profil','predictions','bingo'])$(s).hidden=s!==v}
async function demarrer(){
  if(CONFIG.url.includes('VOTRE'))return $('charge').textContent='Espace pas encore configuré : renseignez config.js.';
  db=supabase.createClient(CONFIG.url,CONFIG.cle);
  const{session}=await q(db.auth.getSession());
  uid=session?.user.id;
  if(uid)moi=await q(db.from('guest_profiles').select('*').eq('id',uid).maybeSingle());
  $('charge').hidden=true;
  if(moi)await entrer();else voir('profil');
}
async function entrer(){
  $('menu').hidden=$('sortir').hidden=false;
  $('titre').textContent='Salut '+moi.nickname;$('rejoindre').textContent='Enregistrer';
  $('pseudo').value=moi.nickname;$('prenom').value=moi.first_name||'';
  voir('predictions');
  const recharger=()=>sur(async()=>{await invites();await mur();await grilles()})();
  const canal=db.channel('soiree');
  for(const table of['feed_signal','guest_profiles','bingo_boards'])canal.on('postgres_changes',{event:'*',schema:'public',table},recharger);
  canal.subscribe(s=>{if(s==='SUBSCRIBED')recharger()});
  // Secours si le temps réel est coupé (téléphone en veille)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)recharger()});
  await invites();await mur();await grilles();
}
$('fp').onsubmit=sur(async()=>{
  $('rejoindre').disabled=true;
  try{
    if(!uid)uid=(await q(db.auth.signInAnonymously())).user.id;
    const p={nickname:$('pseudo').value.trim(),first_name:$('prenom').value.trim()||null};
    const nouveau=!moi;
    moi=await q((nouveau?db.from('guest_profiles').insert({id:uid,...p}):db.from('guest_profiles').update(p).eq('id',uid)).select().single());
    if(nouveau)await entrer();else{$('titre').textContent='Salut '+moi.nickname;await mur()}
    msg(nouveau?'Bienvenue dans la soirée !':'Profil enregistré.');
  }finally{$('rejoindre').disabled=false}
});
$('sortir').onclick=sur(async()=>{
  if(!confirm('Déconnexion définitive : tu ne pourras plus retrouver tes prédictions ni tes grilles. Continuer ?'))return;
  await q(db.auth.signOut());location.reload();
});
$('menu').onclick=e=>{const v=e.target.dataset.v;if(v)voir(v)};

async function invites(){
  const l=await q(db.from('guest_profiles').select('id,nickname').neq('id',uid).order('nickname'));
  const choix=$('invite').value;
  $('invite').innerHTML=l.map(g=>`<option value="${g.id}">${esc(g.nickname)}</option>`).join('');
  if(l.some(g=>g.id===choix))$('invite').value=choix;
}
function champs(){$('invite').hidden=$('type').value!=='guest';$('nom').hidden=$('type').value!=='external';$('nom').required=!$('nom').hidden;$('invite').required=!$('invite').hidden}
$('type').onchange=champs;
function raz(){edition=null;$('fd').reset();champs();$('annuler').hidden=true;$('publier').textContent='Publier'}
$('annuler').onclick=raz;
$('fd').onsubmit=sur(async()=>{
  const t=$('type').value;
  const p={content:$('texte').value.trim(),target_type:t,target_user_id:t==='guest'?$('invite').value:null,target_name:t==='external'?$('nom').value.trim():null,is_anonymous:!!$('anon').value};
  $('publier').disabled=true;
  try{
    const r=await q((edition?db.from('predictions').update(p).eq('id',edition):db.from('predictions').insert(p)).select('id').single());
    const neuf=!edition;raz();await mur(neuf?r.id:null);msg(neuf?'Prédiction scellée ✨':'Prédiction modifiée.');
  }finally{$('publier').disabled=false}
});
async function mur(neuf){preds=await q(db.rpc('get_predictions'));dessinerMur(neuf)}
function dessinerMur(neuf){
  const l=preds.filter(p=>filtre==='all'||(filtre==='me'&&p.about_me)||(filtre==='others'&&!p.about_me)||(filtre==='mine'&&p.mine));
  $('mur').innerHTML=l.map(p=>`<article class="carte${p.id===neuf?' neuf':''}"><p>${esc(p.content)}</p><small>Concerne : ${esc(p.target_label)}<br>${esc(p.author||'Anonyme')}, le ${new Date(p.created_at).toLocaleDateString('fr-FR')}</small>${p.mine?`<button class="btn petit" data-m="${p.id}">Modifier</button> <button class="btn petit" data-s="${p.id}">Supprimer</button>`:''}</article>`).join('')||'<p class="carte">Rien ici pour l’instant.</p>';
}
$('filtres').onclick=e=>{if(!e.target.dataset.f)return;filtre=e.target.dataset.f;for(const b of $('filtres').children)b.setAttribute('aria-pressed',b===e.target);dessinerMur()};
$('mur').onclick=sur(async e=>{
  const{m,s}=e.target.dataset;
  if(s&&confirm('Supprimer cette prédiction ?')){await q(db.from('predictions').delete().eq('id',s));if(edition===s)raz();await mur();msg('Prédiction supprimée.')}
  if(m){
    const p=await q(db.from('predictions').select('*').eq('id',m).single());
    edition=m;$('texte').value=p.content;$('type').value=p.target_type;$('invite').value=p.target_user_id||'';$('nom').value=p.target_name||'';$('anon').value=p.is_anonymous?'1':'';
    champs();$('annuler').hidden=false;$('publier').textContent='Enregistrer';$('fd').scrollIntoView();
  }
});

async function grilles(){
  boards=await q(db.from('bingo_boards').select('*').eq('is_active',true).order('title'));
  $('grilles').innerHTML=boards.map(b=>`<button class="btn" data-b="${b.id}">${esc(b.title)}</button>`).join('');
  await ouvrir(board?.id||boards[0]?.id);
}
async function ouvrir(id){
  await file;
  board=boards.find(b=>b.id===id)||boards[0];
  if(!board)return $('plateau').innerHTML='<p>Aucune grille active pour le moment.</p>';
  const r=await q(db.from('bingo_progress').select('checked_cells').eq('board_id',board.id).eq('user_id',uid).maybeSingle());
  coches=r?.checked_cells||[];grille();
}
function lignes(){
  const n=board.configuration.size,r=[...Array(n).keys()];
  const l=[...r.map(i=>r.map(j=>i*n+j)),...r.map(j=>r.map(i=>i*n+j)),r.map(i=>i*n+i),r.map(i=>i*n+n-1-i)];
  return l.filter(x=>x.every(i=>coches.includes(i))).length;
}
function grille(dernier,gagne){
  const{size,cells}=board.configuration,l=lignes(),plein=coches.length===cells.length;
  $('plateau').innerHTML=`<p>${esc(board.description)}</p><div class="grille" style="grid-template-columns:repeat(${size},minmax(0,1fr))">${cells.map((t,i)=>`<button class="case${i===dernier?' neuf':''}" data-i="${i}" aria-pressed="${coches.includes(i)}">${esc(t)}</button>`).join('')}</div><p>${coches.length} / ${cells.length} cases cochées</p><p class="gros${gagne?' victoire':''}">${plein?'BINGO COMPLET ! 🏆':l?`${l} ligne${l>1?'s':''} ! 🎉`:''}</p>`;
}
$('grilles').onclick=sur(async e=>{if(e.target.dataset.b)await ouvrir(e.target.dataset.b)});
$('plateau').onclick=e=>{
  const c=e.target.closest('[data-i]');if(!c)return;
  const i=+c.dataset.i,avant=lignes(),id=board.id;
  coches=coches.includes(i)?coches.filter(x=>x!==i):[...coches,i];
  grille(i,lignes()>avant);
  const copie=[...coches];
  // Sauvegardes en série pour qu’un appui rapide n’écrase pas le suivant
  file=file.then(()=>q(db.from('bingo_progress').upsert({user_id:uid,board_id:id,checked_cells:copie},{onConflict:'user_id,board_id'}))).catch(x=>{erreur(x);setTimeout(()=>ouvrir(id))});
};
sur(demarrer)().then(()=>{if(!$('charge').hidden&&!CONFIG.url.includes('VOTRE'))$('charge').textContent='Connexion impossible. Recharge la page.'});
