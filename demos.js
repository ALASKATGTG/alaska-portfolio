(function demoController(){
  const dialog=$('#demo'),container=$('#demo-body'),closeButton=$('#exit');
  const icon=id=>`<svg class="icon" aria-hidden="true"><use href="#${id}"/></svg>`;
  let cleanup=()=>{},closing=false;
  for(const card of $$('.project')){
    card.addEventListener('click',()=>{
      const name=card.dataset.demo;
      dialog.className=name;
      $('#demo-title').textContent=card.querySelector('strong').textContent;
      dialog.showModal();
      document.documentElement.classList.add('modal-on');
      cleanup={moka,echo,pulse}[name]() || (()=>{});
      container.scrollTop=0;
    });
  }
  function finish(){
    if(closing||!dialog.open)return;
    closing=true;
    if(motion.matches)return dialog.close();
    dialog.classList.add('closing');
    setTimeout(()=>dialog.close(),210);
  }
  closeButton.onclick=finish;
  dialog.addEventListener('click',e=>{if(e.target===dialog)finish()});
  dialog.addEventListener('cancel',e=>{e.preventDefault();finish()});
  dialog.addEventListener('close',()=>{
    cleanup();
    container.replaceChildren();
    dialog.classList.remove('closing');
    document.documentElement.classList.remove('modal-on');
    closing=false;
    resume();
  });

  function moka(){
    const choices=[
      ['Напиток',['Капучино','Латте','Раф'],[220,250,290]],
      ['Объём',['250 мл','350 мл','450 мл'],[0,50,90]],
      ['Молоко',['Обычное','Овсяное','Кокосовое'],[0,50,60]],
      ['Забрать через',['10 мин','20 мин','30 мин'],[0,0,0]]
    ];
    container.innerHTML=`<div class="coffee">
      <div class="cafe-visual"><span>moka<span>.</span></span><p>Кофе с собой</p></div>
      <form class="order">
        ${choices.map(([name,options],i)=>`<fieldset><legend>${name}</legend>
          <div class="coffee-row">${options.map((el,j)=>`<label><input type="radio" name="choice${i}" value="${j}" ${j===0?'checked':''}><span>${el}</span></label>`).join('')}</div>
        </fieldset>`).join('')}
        <div class="total"><div class="quantity"><button aria-label="На одну чашку меньше" id="less" type="button">−</button><output id="cups">1</output><button aria-label="На одну чашку больше" id="more" type="button">+</button></div><b id="price" aria-live="polite"></b></div>
        <button class="coffee-go" type="submit">Собрать заказ</button>
        <small>Демо без отправки заказа и оплаты</small>
      </form>
    </div>`;
    const form=$('.order');
    let qty=1;
    const selection=()=>choices.map((_,i)=>Number(form.elements['choice'+i].value));
    const total=()=>qty*selection().reduce((sum,n,i)=>sum+choices[i][2][n],0);
    function refresh(){
      $('#cups').textContent=qty;
      $('#less').disabled=qty<=1;
      $('#more').disabled=qty>=9;
      $('#price').textContent=total()+' ₽';
    }
    $('#less').onclick=()=>{qty--;refresh()};
    $('#more').onclick=()=>{qty++;refresh()};
    form.onchange=refresh;
    refresh();
    form.onsubmit=e=>{
      e.preventDefault();
      const [drink,size,milk,time]=selection().map((n,i)=>choices[i][1][n]);
      form.innerHTML=`<div class="receipt" role="status">
        <svg width="54" height="54" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="24" cy="24" r="21"/><path d="m14 24 7 7 13-14"/></svg>
        <h3>Заказ собран</h3>
        <p>${drink} · ${size} × ${qty}<br>${milk} молоко<br>Самовывоз через ${time}</p>
        <b>${total()} ₽</b>
        <small>Это демо. Заказ останется только на экране.</small>
      </div>
      <button class="coffee-go" type="button">Собрать ещё</button>`;
      container.scrollTop=0;
      $('.coffee-go').onclick=()=>{moka();container.scrollTop=0};
      $('.coffee-go').focus({preventScroll:true});
    };
  }

  function echo(){
    container.innerHTML=`<div class="messenger">
      <div class="chat-info"><img src="assets/echo.webp" width="46" height="46" alt=""><div><strong>Echo</strong><small>бот поддержки</small></div>
      <button id="restart">Начать заново</button></div>
      <div id="chat" role="log" aria-live="polite"></div>
      <div class="quick"></div>
      <form id="send"><input type="text" name="text" aria-label="Сообщение" maxlength="400" placeholder="Напиши сообщение…" required autocomplete="off"><button type="submit" aria-label="Отправить сообщение">${icon('tg')}</button></form>
      <small class="note">Демочат. Сообщения остаются в браузере.</small></div>`;
    let mode='default',timer;
    const log=$('#chat'),quick=$('.quick'),form=$('#send'),input=form.elements.text;
    const defaults=['Где заказ?','Доставка','Оператор'];
    const scroll=()=>log.scrollTop=log.scrollHeight;
    function bubble(text,who='bot'){
      const el=document.createElement('p');el.className=who;el.textContent=text;
      log.append(el);scroll();return el;
    }
    function options(items){
      quick.replaceChildren();
      for(const item of items){
        const btn=document.createElement('button');btn.textContent=item;
        btn.onclick=()=>say(item);
        quick.append(btn);
      }
      scroll();
    }
    function answer(raw){
      const str=raw.toLowerCase().replaceAll('ё','е');
      if(/^меню|^\/start|^назад/.test(str)){
        mode='default';return ['Чем ещё помочь?',defaults];
      }
      if(mode==='operator'){
        mode='default';
        return ['Так выглядело бы обращение № 207 в очереди оператора. В демо я никому его не отправляю.',defaults];
      }
      if(/оператор|человек|поддержк|менеджер/.test(str)){
        mode='operator';return ['Опиши вопрос одним сообщением. Покажу, как бот оформит обращение. Личные данные не нужны.',['Меню']];
      }
      const code=str.match(/\b\d{3,8}\b/)?.[0];
      if(code){
        mode='default';
        if(code==='1042')return ['Заказ № 1042 уже у курьера. Ожидай доставку сегодня с 16:00 до 18:00.',['Доставка','Оператор','Меню']];
        if(code==='1057')return ['Заказ № 1057 собирают на складе. Передадим его курьеру завтра до полудня.',['Доставка','Оператор','Меню']];
        return ['Не нашёл этот номер. Попробуй один из демонстрационных заказов.',['№ 1042','№ 1057','Меню']];
      }
      if(/достав|стоим|сколько|тариф/.test(str)&&!/где|статус|мой заказ/.test(str)){
        mode='default';return ['По городу привезём за 1–2 дня. Курьер стоит 250 ₽, для заказов от 2 000 ₽ доставка бесплатная.',['Где заказ?','Оператор','Меню']];
      }
      if(mode==='order'||/заказ|статус|когда|где|посылк/.test(str)){
        mode='order';return ['Введи номер заказа или выбери один из двух примеров.',['№ 1042','№ 1057','Меню']];
      }
      if(/спасибо|благодар/.test(str))return ['Пожалуйста! Если остались вопросы, я здесь.',defaults];
      if(/привет|здравств|добрый|здравствуй/.test(str))return ['Привет! Узнаем, где заказ, или расскажу про доставку?',defaults];
      return ['Я могу проверить заказ, подсказать стоимость доставки или подготовить вопрос для оператора.',defaults];
    }
    function say(text){
      if(timer||!text.trim())return;
      bubble(text.trim(),'me');
      const [reply,buttons]=answer(text.trim());
      options([]);input.value='';form.querySelector('button').disabled=true;
      const typing=bubble('•••','typing');
      timer=setTimeout(()=>{
        timer=null;typing.remove();bubble(reply);options(buttons);form.querySelector('button').disabled=false;
      },motion.matches?0:490);
    }
    form.onsubmit=e=>{e.preventDefault();say(input.value)};
    function start(){
      clearTimeout(timer);timer=null;mode='default';
      log.replaceChildren();input.value='';form.querySelector('button').disabled=false;
      bubble('Привет! Я Echo, бот службы поддержки. Что хочешь узнать?');options(defaults);
    }
    $('#restart').onclick=start;
    start();
    return ()=>clearTimeout(timer);
  }

  function pulse(){
    const resumeAmbient=!background.paused;
    background.pause();
    const tracks=[
      {id:'orbit',name:'Orbit',style:'Lo-fi',time:'0:21'},
      {id:'aurora',name:'Aurora',style:'Ambient',time:'0:27'},
      {id:'neon',name:'Neon',style:'Electronic',time:'0:17'}
    ];
    let current=0,live=true,favs=new Set();
    try {favs=new Set(JSON.parse(localStorage.getItem('pulse.likes')||'[]'))} catch{}
    const audio=new Audio();
    audio.volume=.65;
    audio.preload='metadata';
    container.innerHTML=`<div class="music">
      <div class="album"><img src="assets/pulse.webp" alt=""></div>
      <div class="track-meta"><div><h3 id="now"></h3><span id="genre"></span></div>
        <button id="like" aria-label="В избранное"><svg class="icon" viewBox="0 0 24 24"><path d="M20.7 5.7a5.4 5.4 0 0 0-7.7 0l-1 1-1-1a5.4 5.4 0 0 0-7.7 7.7L12 21.3l8.7-7.9a5.4 5.4 0 0 0 0-7.7Z"/></svg></button>
      </div>
      <input id="seek" aria-label="Позиция в треке" type="range" min="0" max="1000" value="0">
      <div class="timing"><span id="time">0:00</span><span id="end"></span></div>
      <div class="transport">
        <button aria-label="Предыдущий трек" id="previous">${icon('next')}</button>
        <button aria-label="Воспроизвести" id="toggle">${icon('play')}</button>
        <button aria-label="Следующий трек" id="forward">${icon('next')}</button>
      </div>
      <div id="music-alert" role="status"></div>
      <div id="playlist">${tracks.map((t,i)=>`<button data-index="${i}"><span class="bars"><i></i><i></i><i></i><i></i><i></i></span>${t.name}<span class="liked" aria-hidden="true">♥</span><small>${t.time}</small></button>`).join('')}</div>
    </div>`;
    const rows=$$('#playlist button'),toggle=$('#toggle'),like=$('#like'),bar=$('#seek');
    function showTime(){
      if(!live)return;
      const secs=Math.floor(audio.currentTime||0);
      $('#time').textContent='0:'+String(secs).padStart(2,'0');
      bar.value=audio.duration?audio.currentTime/audio.duration*1000:0;
      bar.style.setProperty('--pos',bar.value/10+'%');
      bar.setAttribute('aria-valuetext',$('#time').textContent+' из '+$('#end').textContent);
    }
    function state(){
      if(!live)return;
      toggle.innerHTML=icon(audio.paused?'play':'pause');
      toggle.setAttribute('aria-label',audio.paused?'Воспроизвести':'Пауза');
      rows.forEach((row,i)=>{
        row.classList.toggle('playing',i===current&&!audio.paused);
        row.setAttribute('aria-current',String(i===current));
        row.querySelector('.liked').hidden=!favs.has(tracks[i].id);
      });
      const liked=favs.has(tracks[current].id);
      like.setAttribute('aria-pressed',String(liked));
      like.setAttribute('aria-label',liked?'Убрать из избранного':'В избранное');
      $('.album').classList.toggle('playing',!audio.paused);
    }
    function play(){
      $('#music-alert').textContent='';
      audio.play().catch(e=>{if(live&&e.name!=='AbortError')$('#music-alert').textContent='Не удалось включить трек. Попробуй ещё раз.'});
    }
    function choose(i,start=true){
      current=(tracks.length+i)%tracks.length;
      const track=tracks[current];
      $('#now').textContent=track.name;
      $('#genre').textContent=track.style;
      $('#end').textContent=track.time;
      $('.album').style.setProperty('--hue',[0,-67,46][current]+'deg');
      audio.src='assets/'+track.id+'.mp3';
      audio.load();showTime();state();
      if(start)play();
    }
    rows.forEach((row,i)=>row.onclick=()=>current!==i?choose(i):toggle.click());
    toggle.onclick=()=>audio.paused?play():audio.pause();
    $('#previous').onclick=()=>choose(current-1);
    $('#forward').onclick=()=>choose(current+1);
    like.onclick=()=>{
      const id=tracks[current].id;
      if(favs.has(id))favs.delete(id);else favs.add(id);
      try{localStorage.setItem('pulse.likes',JSON.stringify([...favs]))}catch{}
      state();
    };
    bar.oninput=()=>{if(audio.duration){audio.currentTime=bar.value/1000*audio.duration;showTime()}};
    audio.ontimeupdate=showTime;audio.onpause=audio.onplay=state;audio.onended=()=>choose(current+1);
    choose(0,false);
    return ()=>{
      live=false;
      audio.onended=null;audio.pause();audio.removeAttribute('src');audio.load();
      if(resumeAmbient)background.play().catch(displaySound);
    };
  }
})();
