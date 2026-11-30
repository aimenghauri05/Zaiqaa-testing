(async function(){
  let C;
  try{C=await (await fetch('content.json',{cache:'no-cache'})).json()}
  catch(e){document.body.insertAdjacentHTML('afterbegin','<p style="padding:2rem">Could not load content.json. Open the site through its web address or a local server.</p>');return}  
  const get=(o,p)=>p.split('.').reduce((a,k)=>a&&a[k],o);
  document.querySelectorAll('[data-t]').forEach(el=>el.textContent=get(C,el.dataset.t)||'');
  const $=id=>document.getElementById(id), esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const D=C.delivery||{}, money=n=>'Rs. '+n.toLocaleString('en-PK')+'/-';

  /* ---- closed-for-today check (Pakistan time) ---- */
  const isLate=()=>{
    const h=+new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Karachi',hour:'2-digit',hour12:false}).format(new Date());
    return h>=(D.cutoff_hour||24);
  };
  const refreshClosed=()=>{
    const late=isLate();
    $('closedBar').hidden=!late||!D.closed_banner;
    $('closedTxt').textContent=D.closed_banner||'';
  };
  refreshClosed();
  setInterval(refreshClosed,60000);

  /* ---- payment methods (shown in the info card and the order form) ---- */
  const methods=C.payment_methods||[];
  const methodsHTML=()=>methods.length?`<ul class="pay-list">${methods.map(m=>`<li>${esc(m)}</li>`).join('')}</ul>`:'';

  $('heroImg').src=C.hero.image;
  [...C.hero.title].forEach((ch,i)=>{const s=document.createElement('span');s.textContent=ch;s.style.animationDelay=(.15+i*.12)+'s';$('title').append(s)});
  $('marq').innerHTML=[...Array(2)].map(()=>C.marquee.map(w=>`<span>${esc(w)}</span><i>✦</i>`).join('')).join('');
  $('deliv').innerHTML=`<span>Delivery in ${esc(D.area)} only</span><i>✦</i><span>Orders till ${esc(D.cutoff)}</span><i>✦</i><span>Delivered ${esc(D.window)}</span>`;
  const qty=C.menu.map(()=>0);
  $('cards').innerHTML=C.menu.map((m,i)=>`<article class="card"><div class="ph"><img src="${esc(m.image)}" alt="${esc(m.name)}" loading="lazy"></div><div class="in"><h3>${esc(m.name)}</h3><p class="serves">Serves ${esc(m.serves)}</p><p>${esc(m.desc)}</p><div class="row"><span class="price">${money(m.price)}</span><div class="step"><button data-i="${i}" data-d="-1" aria-label="Remove one ${esc(m.name)}">−</button><b id="q${i}">0</b><button data-i="${i}" data-d="1" aria-label="Add one ${esc(m.name)}">+</button></div></div></div></article>`).join('');
  $('steps').innerHTML=C.steps.map(s=>`<li>${esc(s)}</li>`).join('');
  $('infoCards').innerHTML=((C.info&&C.info.cards)||[]).map(c=>`<div class="info-card"><h3>${esc(c.heading)}</h3><p>${esc(c.text)}</p>${c.show_methods?methodsHTML():''}</div>`).join('');
  $('evPics').innerHTML=(C.events.images||[]).map(s=>`<div class="evp"><img src="${esc(s)}" alt="ZAIQA snacks for events" loading="lazy"></div>`).join('');
  $('evBtn').href=`https://wa.me/${C.whatsapp}?text=${encodeURIComponent(C.events.message||'')}`;
  $('revs').innerHTML=C.reviews.length?C.reviews.map(r=>`<blockquote class="rev"><div class="stars">${'★'.repeat(r.stars||5)}</div><p>${esc(r.text)}</p><cite>${esc(r.name)}</cite></blockquote>`).join(''):`<div class="rev empty"><p>${esc(C.reviews_empty)}</p></div>`;
  const ch=$('chBtn'); if(C.channel.url){ch.href=C.channel.url;$('chLink').href=C.channel.url}else{ch.setAttribute('aria-disabled','true');$('chLink').remove()}
  if(C.social&&C.social.instagram)$('ig').href=C.social.instagram;else $('ig').remove();

  /* ---- totals, fees, order type ---- */
  const total=()=>qty.reduce((a,q,i)=>a+q*C.menu[i].price,0), count=()=>qty.reduce((a,b)=>a+b,0);
  const lines=()=>C.menu.map((m,i)=>qty[i]?`• ${qty[i]} x ${m.name} (${money(m.price*qty[i])})`:'').filter(Boolean);
  const radio=v=>document.querySelector(`input[name=mode][value=${v}]`);
  const mode=()=>document.querySelector('input[name=mode]:checked').value;
  const rushOK=()=>C.menu.some((m,i)=>qty[i]&&(D.rush_items||[]).includes(m.name));
  const fee=()=>{const m=mode();if(m==='pickup')return 0;if(m==='rush')return D.rush_fee||0;return total()>=(D.free_from||0)?0:(D.fee||0)};
  const feeText=()=>{const m=mode(),f=fee();
    if(m==='rush')return 'Rush charges: '+money(f);
    if(m==='pickup')return 'Pickup: Free';
    return f?'Delivery charges: '+money(f):'Delivery: Free'};

  function update(){
    const n=count(),f=fee(),m=mode();
    $('bar').hidden=!n;
    $('barCount').textContent=n+(n===1?' item':' items');
    const tag=m==='pickup'?' · pickup':m==='rush'?` · incl. ${money(f)} rush`:(f?` · incl. ${money(f)} delivery`:' · free delivery');
    $('barTotal').textContent=money(total()+f)+tag;
  }

  function renderForm(){
    if(!rushOK()&&mode()==='rush')radio('delivery').checked=true;
    const m=mode(),ok=rushOK();
    radio('rush').disabled=!ok;
    $('rushLbl').classList.toggle('off',!ok);
    $('addrWrap').hidden=m!=='delivery';
    $('addr').required=m==='delivery';
    let note='';
    if(m==='delivery'){const f=fee();note=(f?`Delivery charges ${money(f)} apply on orders below ${money(D.free_from)}. Add ${money(D.free_from-total())} more for free delivery.`:`Free delivery on orders of ${money(D.free_from)} or more.`)+` Delivery time: ${D.window}.`}
    else if(m==='pickup')note='Same-day pickup is available for orders placed till '+D.cutoff+'. We will share the pickup details on WhatsApp.';
    else note='Rush orders are pickup only (no delivery). Rush charges: '+money(D.rush_fee)+'.';
    if(!ok)note+=' Rush needs at least one '+(D.rush_items||[]).join(' or ')+' in your order.';
    $('modeNote').textContent=note;
    $('sum').innerHTML=lines().map(l=>`<li>${esc(l.slice(2))}</li>`).join('')+`<li>${esc(feeText())}</li><li class="tot">Total: ${money(total()+fee())}</li>`;
    update();
  }

  $('cards').addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i;
    qty[i]=Math.max(0,qty[i]+ +b.dataset.d);const q=$('q'+i);q.textContent=qty[i];q.classList.remove('bump');void q.offsetWidth;q.classList.add('bump');update();
  });

  /* ---- order form ---- */
  const dlg=$('dlg');
  $('mode').addEventListener('change',renderForm);
  $('barBtn').onclick=()=>{
    radio('delivery').checked=true;
    renderForm();
    $('dnote').textContent=D.note||'';
    $('payNote').textContent=D.payment_note||'';
    $('payList').innerHTML=methods.map(m=>`<li>${esc(m)}</li>`).join('');
    $('payBox').hidden=!(D.payment_note||methods.length);
    const late=isLate();$('late').hidden=!late;$('late').textContent=D.late_note||'';
    $('form').hidden=false;
    $('thanks').hidden=true;
    dlg.showModal();
  };
  $('dx').onclick=()=>dlg.close();
  $('tx').onclick=$('tdone').onclick=()=>dlg.close();
  dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
  dlg.addEventListener('close',()=>{radio('delivery').checked=true;update()});
  $('form').addEventListener('submit',e=>{
    e.preventDefault();const f=new FormData(e.target),v=k=>(f.get(k)||'').toString().trim(),m=mode();
    const type=m==='delivery'?'Delivery':m==='rush'?'Rush pickup':'Pickup (same day)';
    const msg=`${C.order_greeting}\n${lines().join('\n')}\nSubtotal: ${money(total())}\n${feeText()}\nTotal: ${money(total()+fee())}\n\nOrder type: ${type}\nName: ${v('name')}\nPhone: ${v('phone')}\n${m==='delivery'?'Address: '+v('address')+'\n':''}Notes: ${v('notes')||'-'}`;
    const url=`https://wa.me/${C.whatsapp}?text=${encodeURIComponent(msg)}`;

    /* ---- log the order to the Google Sheet (never blocks WhatsApp) ---- */
    if(C.orders_sheet_url){
      try{
        fetch(C.orders_sheet_url,{
          method:'POST',mode:'no-cors',keepalive:true,
          headers:{'Content-Type':'text/plain'},
          body:JSON.stringify({
            secret:C.orders_secret||'',
            name:v('name'),phone:v('phone'),type,
            address:m==='delivery'?v('address'):'',
            items:lines().map(l=>l.slice(2)).join('; '),
            subtotal:total(),fee:fee(),total:total()+fee(),
            notes:v('notes')
          })
        }).catch(()=>{});
      }catch(err){}
    }

    if(!window.open(url,'_blank'))location.href=url;
    $('waAgain').href=url;
    $('form').hidden=true;
    $('thanks').hidden=false;
    /* clear the cart */
    qty.fill(0);
    qty.forEach((_,i)=>{$('q'+i).textContent=0});
    update();
  });
  $('fHours').innerHTML=((C.footer_info&&C.footer_info.hours)||[]).map(esc).join('<br>');
  $('fWa').href='https://wa.me/'+C.whatsapp;$('fWa').textContent='Whatsapp Chat';
  $('fFind').textContent=D.area||'';
  update();
})();
