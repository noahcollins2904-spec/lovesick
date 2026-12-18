import { supabase } from "./supabase.js";
(() => {
  const target=document.querySelector('#publicationDetail'),id=new URLSearchParams(location.search).get('id');if(!target)return;
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money=v=>v==null?'Preço a combinar':Number(v).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
  async function load(){
    let item=null,isLive=false;
    try{const {data,error}=await supabase.from('marketplace_listings').select('id,seller_id,listing_type,title,description,price,condition,city,state,image_urls,status,is_sponsored,created_at').eq('id',id).maybeSingle();if(error)throw error;if(data){const p=await supabase.from('profiles').select('username,display_name,avatar_url').eq('id',data.seller_id).maybeSingle();item={id:data.id,seller_id:data.seller_id,tipo:data.listing_type,titulo:data.title,descricao:data.description,preco:data.price,condicao:data.condition,cidade:[data.city,data.state].filter(Boolean).join(', '),imagem:(data.image_urls||[])[0]||'assets/placeholder.svg',vendedor:{nome:p.data?.display_name||p.data?.username||'Vendedor LOVESICK',avatar:p.data?.avatar_url},status:data.status,is_sponsored:data.is_sponsored};isLive=true;}}
    catch(e){console.warn('Detalhe Supabase indisponível:',e);}
    if(!item)item=(window.PUBLICACOES||[]).find(x=>x.id===id);
    if(!item){target.innerHTML='<p class="eyebrow">PUBLICAÇÃO INDISPONÍVEL</p><h1>NÃO ENCONTRAMOS ESTE ANÚNCIO.</h1><p>O anúncio pode ter sido removido, pausado ou o banco ainda não está conectado.</p><a class="button button-black" href="index.html#explorar">VOLTAR AO FEED</a>';return;}
    const {data:{user}}=await supabase.auth.getUser().catch(()=>({data:{user:null}}));
    const isOwner=!!(isLive&&user&&user.id===item.seller_id);
    const typeLabel=item.tipo==='servico'?'SERVIÇO':item.tipo==='divulgacao'?'DIVULGAÇÃO':item.tipo;
    target.innerHTML=`<div class="detail-image"><img src="${esc(item.imagem||'assets/placeholder.svg')}" alt="${esc(item.titulo)}" onerror="this.onerror=null;this.src='assets/placeholder.svg'"></div><div class="detail-copy"><p class="eyebrow">${esc(typeLabel.toUpperCase())} · ${esc(item.cidade||'LOCALIZAÇÃO NÃO INFORMADA')} ${isLive?'· ANÚNCIO PUBLICADO':'· DEMONSTRAÇÃO'}</p><h1>${esc(item.titulo)}</h1><p class="detail-price">${money(item.preco)}</p><p class="detail-description">${esc(item.descricao)}</p><p class="detail-note">Confira as condições diretamente com o responsável pela publicação. A LOVESICK não processa pagamentos nesta versão.</p><div class="detail-seller"><span class="seller-avatar">${esc((item.vendedor?.nome||'V').slice(0,1))}</span><div><strong>${esc(item.vendedor?.nome||'Vendedor LOVESICK')}</strong><p>Perfil do anunciante</p></div></div><div class="contact-actions">${isOwner?'<a class="button button-red" href="painel-vendedor.html">GERENCIAR MEU ANÚNCIO ↗</a>':`<button class="button button-red" id="contactSeller" type="button">ENTRAR EM CONTATO COM O VENDEDOR <span>↗</span></button>`}<a class="button button-black" href="mensagens.html">ABRIR MINHAS MENSAGENS</a></div><p id="contactStatus" class="module-muted" aria-live="polite"></p><p class="detail-disclaimer">LOVESICK é a plataforma de divulgação. A oferta e a negociação são de responsabilidade do anunciante.</p><section class="comments-section"><div class="comments-heading"><p class="eyebrow"><span class="red-line"></span> COMUNIDADE</p><h2>COMENTÁRIOS <span id="commentCount"></span></h2></div><form id="commentForm" class="comment-form"><label for="commentText">Faça uma pergunta sobre este anúncio</label><textarea id="commentText" maxlength="1200" rows="3" placeholder="Escreva sua pergunta ou comentário..." required></textarea><button class="button button-red" type="submit">PUBLICAR COMENTÁRIO ↗</button><p class="comment-disclaimer">Comentários enviados por contas conectadas ficam associados ao seu perfil.</p></form><div id="commentsList" class="comments-list" aria-live="polite"></div></section></div>`;
    $('#contactSeller')?.addEventListener('click',async()=>{
      const status=$('#contactStatus'),button=$('#contactSeller');
      if(!isLive){status.textContent='Este anúncio é apenas demonstrativo. Para falar com o vendedor, abra um anúncio publicado por uma conta conectada.';return;}
      if(!user){location.href=`login.html?returnTo=${encodeURIComponent(`publicacao.html?id=${item.id}`)}`;return;}
      if(user.id===item.seller_id){status.textContent='Este anúncio pertence à sua conta. Acesse Meus anúncios para administrá-lo.';return;}
      button.disabled=true;status.textContent='Conectando ao vendedor…';
      try{
        let conversation;
        const existing=await supabase.from('marketplace_conversations').select('id').eq('listing_id',item.id).eq('buyer_id',user.id).eq('seller_id',item.seller_id).maybeSingle();
        if(existing.error)throw existing.error;conversation=existing.data;
        if(!conversation){const created=await supabase.from('marketplace_conversations').insert({listing_id:item.id,buyer_id:user.id,seller_id:item.seller_id}).select('id').single();if(created.error)throw created.error;conversation=created.data;}
        const greeting=`Olá! Tenho interesse no anúncio “${item.titulo}”. Ainda está disponível?`;
        const sent=await supabase.from('marketplace_messages').insert({conversation_id:conversation.id,sender_id:user.id,body:greeting});if(sent.error)throw sent.error;
        const touched=await supabase.from('marketplace_conversations').update({last_message_at:new Date().toISOString()}).eq('id',conversation.id);if(touched.error)console.warn('Não foi possível atualizar a data da conversa:',touched.error);
        location.href=`mensagens.html?conversation=${encodeURIComponent(conversation.id)}`;
      }catch(e){
        const migrationHint=['42P01','PGRST205'].includes(e.code)?' A estrutura de mensagens não existe: aplique a migração M003.':e.code==='42501'?' O Supabase recusou a operação pelas políticas de acesso (RLS).':' Confira a migração M003, a sessão e as políticas RLS.';
        status.textContent=`Não foi possível iniciar a conversa: ${e.message||'erro de conexão'}.${migrationHint}`;button.disabled=false;
      }
    });
    const commentsList=$('#commentsList'),count=$('#commentCount');
    async function renderComments(){
      if(!isLive){let arr=[];try{arr=JSON.parse(localStorage.getItem(`lovesick-comments-${item.id}`)||'[]')}catch{};commentsList.innerHTML=arr.map(c=>`<article class="comment-item"><strong>${esc(c.author)}</strong><time>${esc(c.date)}</time><p>${esc(c.text)}</p></article>`).join('')||'<p class="comments-empty">Ainda não há comentários.</p>';count.textContent=`(${arr.length})`;return;}
      const result=await supabase.from('marketplace_comments').select('id,user_id,content,created_at').eq('listing_id',item.id).eq('status','visible').order('created_at',{ascending:true});if(result.error){commentsList.innerHTML='<p class="comments-empty">Não foi possível carregar os comentários. Verifique a migração M002.</p>';return;}
      const ids=[...new Set((result.data||[]).map(x=>x.user_id))];let profiles=[];if(ids.length){const p=await supabase.from('profiles').select('id,username,display_name').in('id',ids);if(!p.error)profiles=p.data||[];}
      commentsList.innerHTML=(result.data||[]).map(c=>{const p=profiles.find(x=>x.id===c.user_id)||{};return `<article class="comment-item"><strong>${esc(p.display_name||p.username||'Usuário')}</strong><time>${new Date(c.created_at).toLocaleString('pt-BR')}</time><p>${esc(c.content)}</p>${user?.id===c.user_id?`<button type="button" class="text-action" data-delete-comment="${esc(c.id)}">Excluir meu comentário</button>`:''}</article>`}).join('')||'<p class="comments-empty">Ainda não há comentários. Faça a primeira pergunta.</p>';count.textContent=`(${(result.data||[]).length})`;
    }
    $('#commentForm').addEventListener('submit',async e=>{e.preventDefault();const content=$('#commentText').value.trim();if(!content)return;if(!isLive){const key=`lovesick-comments-${item.id}`;let arr=[];try{arr=JSON.parse(localStorage.getItem(key)||'[]')}catch{};arr.unshift({author:'Visitante',text:content,date:new Date().toLocaleString('pt-BR')});localStorage.setItem(key,JSON.stringify(arr));e.target.reset();renderComments();return;}if(!user){location.href=`login.html?returnTo=${encodeURIComponent(`publicacao.html?id=${item.id}`)}`;return;}const result=await supabase.from('marketplace_comments').insert({listing_id:item.id,user_id:user.id,content});if(result.error){alert(`Comentário não publicado: ${result.error.message}`);return;}e.target.reset();renderComments();});
    commentsList.addEventListener('click',async e=>{const b=e.target.closest('[data-delete-comment]');if(!b||!user)return;if(!confirm('Excluir seu comentário?'))return;const r=await supabase.from('marketplace_comments').delete().eq('id',b.dataset.deleteComment).eq('user_id',user.id);if(r.error)alert(r.error.message);else renderComments();});
    renderComments();
  }
  load();
})();
