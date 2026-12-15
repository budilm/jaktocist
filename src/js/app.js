  /* ================= RENDER ================= */
  var titleEl=document.getElementById('titleNames');
  var selectorEl=document.getElementById('selector');
  var profilesEl=document.getElementById('profiles');
  var mirrorWrap=document.getElementById('mirrorWrap');
  var legendTools=document.getElementById('legendTools');
  var root=document.getElementById('timelineRoot');

  function selPersons(){return ORDER.filter(function(k){return sel.indexOf(k)>-1;});}
  function grad(keys){
    var cs=keys.map(function(k){return PERSONS[k].color;});
    return 'linear-gradient(90deg,'+cs.join(',')+')';
  }
  function gradText(g){
    return 'background:'+g+';-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent';
  }
  /* Popisek osoby: příjmení, a když je na ose stejné příjmení víckrát, celé jméno.
     Bez toho by dvojice bratrů Okamurových vyšla jako „Okamura × Okamura“. */
  function label(k){
    var p=PERSONS[k];
    for(var i=0;i<ORDER.length;i++){
      if(ORDER[i]!==k&&PERSONS[ORDER[i]].surname===p.surname)return p.name;
    }
    return p.surname;
  }
  function eraOf(y){
    var yr=Math.floor(y);
    for(var i=0;i<ERAS.length;i++){if(yr>=ERAS[i].from&&yr<=ERAS[i].to)return i;}
    return yr<ERAS[0].from?0:ERAS.length-1;
  }
  function visible(ev){
    if(flt)return !!flt.ids[ev.id];
    if(Array.isArray(ev.w)){
      var n=0;ev.w.forEach(function(k){if(sel.indexOf(k)>-1)n++;});
      return sel.length===1?n>=1:n>=2;
    }
    return sel.indexOf(ev.w)>-1;
  }

  function renderSelector(){
    var nq=nameTokens();
    selectorEl.innerHTML=ORDER.map(function(k){
      var p=PERSONS[k];var on=sel.indexOf(k)>-1;
      /* hledání jména skryje neshodná jména, vybraná zůstanou vždy vidět */
      var hide=nq.length&&!on&&!nameMatch(k,nq,true);
      return '<button class="chip" data-person="'+k+'" aria-pressed="'+on+'"'+(hide?' hidden':'')+'><span class="dot" style="background:'+p.color+'"></span>'+p.name+'</button>';
    }).join('')
    +(sel.length?'<button class="chip-clear" type="button" title="Odznačit všechny osobnosti"><span class="x" aria-hidden="true">×</span>Zrušit výběr</button>':'');
  }

  function render(){
    var ps=selPersons();var n=ps.length;var duel=(n===2);var solo=(n===1);
    var single=solo;   /* jednosloupcové rozvržení má jen samostatný profil */
    var L=Math.ceil(n/2),Rr=n-L;
    function side(k,inner){return '<div class="side" style="--k:'+k+'">'+(inner||'')+'</div>';}

    /* title */
    titleEl.innerHTML=ps.map(function(k){
      return '<span style="color:'+PERSONS[k].color+'">'+label(k)+'</span>';
    }).join(solo?'':' <span class="x" style="'+gradText(grad(ps))+'">×</span> ');
    if(!n)titleEl.textContent='Paralelní životy';
    titleEl.classList.toggle('small',n>2);
    titleEl.classList.toggle('tiny',n>3);

    /* profiles */
    profilesEl.innerHTML=ps.map(function(k){
      var p=PERSONS[k];
      return '<div class="profile" style="--pc:'+p.color+'"><h2>'+p.name+'</h2><div class="born">'+p.born+'</div><div class="arc">'+p.arc+'</div><p class="sum">'+p.sum+'</p></div>';
    }).join('');

    /* comparison matrix */
    document.getElementById('cmpTitle').textContent=solo?'Profil v pěti osách':'Srovnání profilů';
    var head='<thead><tr><th class="rowlab"></th>'+ps.map(function(k){
      return '<th style="color:'+PERSONS[k].color+'">'+PERSONS[k].name+'</th>';
    }).join('')+'</tr></thead>';
    var body='<tbody>'+THEMES.map(function(th){
      return '<tr><th class="rowlab">'+th.label+'</th>'+ps.map(function(k){
        return '<td>'+((FACTS[k]||{})[th.k]||'—')+'</td>';
      }).join('')+'</tr>';
    }).join('')+'</tbody>';
    document.getElementById('cmpTable').innerHTML=head+body;
    mirrorWrap.hidden=!n;

    /* legend */
    /* Samostatný seznam jmen v liště odpadá: na desktopu je nese ukotvené
       záhlaví sloupců, na mobilu jmenovka na každé kartě – obojí i s barvou. */
    legendTools.innerHTML=
     '<span class="zoomseg" role="group" aria-label="Úroveň zobrazení">'
    +'<button class="zoombtn" data-zoom="detail" aria-pressed="'+(zoom==='detail')+'">Detail</button>'
    +'<button class="zoombtn" data-zoom="out" aria-pressed="'+(zoom==='out')+'">Přehled</button>'
    +'</span>'
    +'<span class="hint">Kliknutím na událost otevřeš článek</span>';

    /* prázdný výběr – místo osy výzva k novému výběru */
    if(!n){
      root.className='timeline';
      applyWidth(0);
      root.innerHTML='<div class="empty"><h3>Není vybrána žádná osobnost</h3>'
        +'<p>Vyber jméno nahoře – jedna osobnost ukáže samostatný životopis, víc jich osa srovná vedle sebe. Osobnosti vybere i hledání v liště.</p></div>';
      syncLegend();
      return;
    }

    /* timeline */
    var evs=EVENTS.filter(visible).sort(function(a,b){return a.y-b.y;});
    var html='';
    if(solo){
      html+='<div class="spine" aria-hidden="true" style="background:'+PERSONS[ps[0]].color+'"></div>';
    }else{
      var left=ps.slice(0,L),right=ps.slice(L);
      var sg=left.length&&right.length
        ? 'linear-gradient(90deg,'+PERSONS[left[left.length-1]].color+' 50%,'+PERSONS[right[0]].color+' 50%)'
        : PERSONS[ps[0]].color;
      html+='<div class="spine" aria-hidden="true" style="background:'+sg+'"></div>';
    }
    function lh(k){
      return '<div class="lh" style="--pc:'+PERSONS[k].color+'">'+PERSONS[k].name+'</div>';
    }
    html+='<div class="lanehead" style="--n:'+n+'">'
      +(solo?lh(ps[0])
            :side(L,ps.slice(0,L).map(lh).join(''))+'<div></div>'+side(Rr,ps.slice(L).map(lh).join('')))
      +'</div>';
    var eraIdx=-1;
    evs.forEach(function(ev){
      var e=eraOf(ev.y);
      if(e!==eraIdx){
        eraIdx=e;var er=ERAS[e];
        html+='<div class="era reveal"><div class="range">'+er.range+'</div><h3>'+er.title+'</h3><p>'+er.text+'</p></div>';
      }
      if(Array.isArray(ev.w)){
        var inSel=ORDER.filter(function(k){return ev.w.indexOf(k)>-1&&sel.indexOf(k)>-1;});
        var multi=inSel.length>1;
        var g=multi?grad(inSel):'';
        var one=PERSONS[(inSel[0]||ev.w[0])].color;
        var bst=multi?'border-top:5px solid transparent;border-image:'+g+' 1':'border-top:5px solid '+one;
        var tst=multi?gradText(g):'color:'+one;
        var cast='<span class="cast">'+ORDER.filter(function(k){return ev.w.indexOf(k)>-1;}).map(function(k){
          return '<span><i style="background:'+PERSONS[k].color+'"></i>'+label(k)+'</span>';
        }).join('')+'</span>';
        html+='<div class="row r-shared reveal"><div class="card c-shared" role="button" tabindex="0" data-art="'+ev.id+'" style="'+bst+'">'
          +'<span class="yr">'+ev.yl+'</span>'
          +'<h4 style="'+tst+'">'+ev.t+'</h4>'
          +cast
          +'<p>'+ev.s+'</p>'
          +'<span class="more" style="'+tst+'">Číst článek →</span>'
          +'</div></div>';
      }else{
        var p=PERSONS[ev.w];var i=ps.indexOf(ev.w);
        var card='<div class="card" role="button" tabindex="0" data-art="'+ev.id+'" style="--pc:'+p.color+'">'
          +'<span class="who">'+label(ev.w)+'</span>'
          +'<h4><span class="yr-inline">'+ev.yl+'</span>'+ev.t+'</h4>'
          +'<p>'+ev.s+'</p>'
          +'<span class="more">Číst článek →</span>'
          +'</div>';
        if(single){
          html+='<div class="lrow reveal" style="--n:1"><div style="grid-column:1">'+card+'</div></div>';
        }else{
          var onLeft=i<L;
          var cell='<div style="grid-column:'+(onLeft?i+1:i-L+1)+'">'+card+'</div>';
          html+='<div class="lrow reveal">'
            +side(L,onLeft?cell:'')
            +'<div class="mid"><span class="yr">'+ev.yl+'</span></div>'
            +side(Rr,onLeft?'':cell)
            +'</div>';
        }
      }
    });
    root.className='timeline '+(flt?'filtered ':'')
      +(solo?'mode-solo':'mode-rail')
      +(n>3?' dense':'')+(zoom==='out'?' zoom-out':'');
    applyWidth(n);

    root.innerHTML=html;
    if(flt)root.querySelectorAll('.card').forEach(function(c){highlight(c,flt.qs);});
    observeReveals();
    syncLegend();
  }

  function syncLegend(){
    var l=document.querySelector('.legend');
    if(l)document.documentElement.style.setProperty('--legendh',l.offsetHeight+'px');
  }
  window.addEventListener('resize',syncLegend);

  /* ================= VYHLEDÁVÁNÍ JAKO FILTR OSY ================= */
  var qEl=document.getElementById('q');
  var chip=document.getElementById('fltchip');
  var note=document.getElementById('fltnote');
  var nameHint=document.getElementById('nameHint');
  var IDX=null, flt=null, baseCache={};

  /* normalizace zachovávající délku (diakritika pryč, indexy sedí) */
  function baseChar(c){
    if(baseCache[c]!==undefined)return baseCache[c];
    var d=c.toLowerCase();
    if(d.normalize){var n=d.normalize('NFD');if(n)d=n.charAt(0);}
    baseCache[c]=d;return d;
  }
  function norm(x){var o='',i;for(i=0;i<x.length;i++)o+=baseChar(x.charAt(i));return o;}
  function toks(x){return norm(x).split(/[^a-z0-9]+/).filter(function(t){return t.length>1;});}
  function uniq(a){
    var seen={},out=[],i;
    for(i=0;i<a.length;i++){if(a[i].length>1&&!seen[a[i]]){seen[a[i]]=1;out.push(a[i]);}}
    return out;
  }
  function lcp(a,b){
    var i=0,m=Math.min(a.length,b.length);
    while(i<m&&a.charAt(i)===b.charAt(i))i++;
    return i;
  }
  /* tolerance ke skloňování: předpona slova, nebo dost dlouhá společná předpona.
     Prahy jsou schválně přísné – volnější pravidlo spojovalo „dluhopisy“ s „dluhu“. */
  function wordHit(q,w){
    if(w.indexOf(q)===0)return true;
    if(q.length<4||w.length<4)return false;
    var need=Math.max(4,Math.ceil(Math.max(q.length,w.length)*0.75));
    return lcp(q,w)>=need;
  }

  /* jeden dokument = jedna událost i s textem svého článku */
  function buildIndex(){
    if(IDX)return;
    var texts={},arts=document.querySelectorAll('.artsrc'),i;
    for(i=0;i<arts.length;i++)
      texts[arts[i].id.replace(/^art-/,'')]=arts[i].textContent.replace(/\s+/g,' ');
    IDX=EVENTS.map(function(e){
      var who=Array.isArray(e.w)?e.w:[e.w];
      var names=who.map(function(k){return PERSONS[k]?PERSONS[k].name+' '+PERSONS[k].arc:'';}).join(' ');
      var full=norm(e.yl+' '+e.t+' '+e.s+' '+names+' '+(texts[e.id]||''));
      return {id:e.id,w:who,words:uniq(full.split(/[^a-z0-9]+/))};
    });
  }

  /* porovnává se po slovech, ne přes celý text – hledání uvnitř slov
     dávalo nesmysly („OKD“ se našlo v „málokdo“) */
  function matches(d,qs){
    for(var i=0;i<qs.length;i++){
      var q=qs[i],hit=false;
      for(var j=0;j<d.words.length;j++){if(wordHit(q,d.words[j])){hit=true;break;}}
      if(!hit)return false;
    }
    return true;
  }

  /* zvýraznění podle stejných pravidel jako filtr – po slovech a s tolerancí
     ke skloňování; normalizace zachovává délku, takže indexy sedí v původním textu */
  function highlight(el,qs){
    var walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,null,false),nodes=[],t,n=0;
    while((t=walker.nextNode())){if(t.parentNode.nodeName!=='MARK')nodes.push(t);}
    nodes.forEach(function(node){
      var txt=node.nodeValue,re=/[a-z0-9]+/g,low=norm(txt),m,last=0,frag=null;
      while((m=re.exec(low))){
        var w=m[0],hit=false;
        for(var i=0;i<qs.length;i++){if(wordHit(qs[i],w)){hit=true;break;}}
        if(!hit)continue;
        if(!frag)frag=document.createDocumentFragment();
        if(m.index>last)frag.appendChild(document.createTextNode(txt.slice(last,m.index)));
        var mk=document.createElement('mark');
        mk.className='hl';mk.textContent=txt.slice(m.index,m.index+w.length);
        frag.appendChild(mk);last=m.index+w.length;n++;
      }
      if(!frag)return;
      if(last<txt.length)frag.appendChild(document.createTextNode(txt.slice(last)));
      node.parentNode.replaceChild(frag,node);
    });
    return n;
  }

  /* výsledek dotazu bez zásahu do osy – sdílí ho filtr i náhled před Enterem */
  function topicResult(raw){
    buildIndex();
    var qs=toks(raw);
    var ids={},people={},nEv=0;
    if(qs.length)IDX.forEach(function(d){
      if(!matches(d,qs))return;
      ids[d.id]=1;nEv++;
      d.w.forEach(function(k){if(ORDER.indexOf(k)>-1)people[k]=1;});
    });
    return {qs:qs,ids:ids,nEv:nEv,ps:ORDER.filter(function(k){return people[k];})};
  }

  function applyFilter(){
    var raw=qEl.value.trim();
    if(raw.length<2){clearFilter(true);return;}
    var r=topicResult(raw);
    if(!r.qs.length){clearFilter(true);return;}
    var qs=r.qs,ids=r.ids,nEv=r.nEv,ps=r.ps;
    if(!ps.length){
      note.className='fltnote';note.textContent='Nic nenalezeno';note.hidden=false;syncLegend();
      setTimeout(function(){note.hidden=true;syncLegend();},2600);
      return;
    }
    note.hidden=true;nameHint.hidden=true;
    flt={q:raw,qs:qs,ids:ids,nEv:nEv,nP:ps.length};
    sel=ps;
    renderSelector();render();
    drawChip();
    var top=root.getBoundingClientRect().top+window.pageYOffset
            -(document.querySelector('.legend').offsetHeight+14);
    window.scrollTo({top:top,behavior:'smooth'});
  }

  function drawChip(){
    if(!flt){chip.hidden=true;return;}
    chip.innerHTML='⌕ '+flt.q.replace(/[<>&]/g,'')+
      ' <span class="cnt2">'+flt.nP+'\u00a0'+plural(flt.nP,'osobnost','osobnosti','osobností')+
      ' · '+flt.nEv+'\u00a0'+plural(flt.nEv,'událost','události','událostí')+'</span>'+
      '<span class="x" aria-hidden="true">×</span>';
    chip.title='Zrušit filtr – vybrané osobnosti zůstanou';
    chip.setAttribute('aria-label','Zrušit filtr hledání, vybrané osobnosti zůstanou');
    chip.hidden=false;
  }
  function plural(n,a,b,c){return n===1?a:(n<5?b:c);}

  /* zrušení filtru ponechá výběr osobností beze změny */
  function clearFilter(silent){
    if(!silent)qEl.value='';
    preview();
    if(!flt){chip.hidden=true;return;}
    flt=null;chip.hidden=true;
    render();
  }

  /* ---------- náhled před Enterem a nabídka osobnosti ----------
     Při psaní se ukáže, co Enter udělá („Enter: 12 událostí · 5 osobností“).
     Vypadá-li dotaz jako jméno dosud nevybrané osobnosti, nabídne se i její výběr –
     hledání tématu tím jménem ale funguje dál. */
  var pvTimer=null;
  function preview(){
    clearTimeout(pvTimer);
    var raw=qEl.value.trim();
    drawNameHint(raw);
    if(raw.length<2||(flt&&raw===flt.q)){note.hidden=true;syncLegend();return;}
    var r=topicResult(raw);
    if(!r.qs.length){note.hidden=true;syncLegend();return;}
    note.className=r.nEv?'fltnote pv':'fltnote';
    note.textContent=r.nEv
      ?'Enter: '+r.nEv+' '+plural(r.nEv,'událost','události','událostí')
        +' · '+r.ps.length+' '+plural(r.ps.length,'osobnost','osobnosti','osobností')
      :'Nic nenalezeno';
    note.hidden=false;syncLegend();
  }
  function drawNameHint(raw){
    var qs=nameTokens(raw),ks=[];
    /* jen zjevná jména: 1–3 slova, každé aspoň 3 znaky, nejvýš tři shody */
    if(qs.length&&qs.length<4&&qs.every(function(q){return q.length>2;}))
      ks=ORDER.filter(function(k){return sel.indexOf(k)<0&&nameMatch(k,qs,false);});
    if(!ks.length||ks.length>3){nameHint.hidden=true;nameHint.innerHTML='';return;}
    nameHint.innerHTML='Osobnost:'+ks.map(function(k){
      return '<button type="button" data-person="'+k+'" title="Přidat do výběru"><span class="dot" style="background:'
        +PERSONS[k].color+'"></span>'+PERSONS[k].name+'</button>';
    }).join('');
    nameHint.hidden=false;
  }
  nameHint.addEventListener('click',function(e){
    var b=e.target.closest('button');if(!b)return;
    var k=b.getAttribute('data-person');
    if(sel.indexOf(k)<0)sel.push(k);
    qEl.value='';
    selectionChanged();
  });

  qEl.addEventListener('focus',function(){if(!IDX)setTimeout(buildIndex,0);});
  qEl.addEventListener('input',function(){clearTimeout(pvTimer);pvTimer=setTimeout(preview,140);});
  qEl.addEventListener('keydown',function(e){
    if(e.key==='Enter'){e.preventDefault();clearTimeout(pvTimer);applyFilter();}
    else if(e.key==='Escape'){e.preventDefault();qEl.value='';clearFilter(true);qEl.blur();}
  });
  qEl.addEventListener('search',function(){if(!qEl.value.trim())clearFilter(true);});
  chip.addEventListener('click',function(){clearFilter(false);qEl.focus();});
  document.addEventListener('keydown',function(e){
    if(e.key!=='/'||e.metaKey||e.ctrlKey||e.altKey)return;
    var t=e.target.tagName;
    if(t==='INPUT'||t==='TEXTAREA'||overlay.classList.contains('open'))return;
    e.preventDefault();qEl.focus();qEl.select();
  });

  /* ---------- šířka osy podle počtu sloupců ----------
     Sloupec nesmí klesnout pod čitelnou šířku. Pokud se osa do okna nevejde,
     roztáhne se přes celou šířku dokumentu a stránka se posouvá vodorovně;
     záhlaví se jmény je součástí osy, takže se posouvá spolu se sloupci. */
  var LANE_MIN=152, LANE_MIN_COMPACT=118, RAIL=92, GUTTER=20;
  function applyWidth(n){
    root.style.width='';root.style.marginLeft='';
    root.classList.remove('overflowing');
    legendWidth(null);
    var avail=document.documentElement.clientWidth;   /* bez svislého posuvníku */
    if(n<2||avail<=760)return;
    var gap=n>3?12:18,
        need=n*(zoom==='out'?LANE_MIN_COMPACT:LANE_MIN)+RAIL+Math.max(0,n-2)*gap,
        base=n>4?Math.min(avail*0.94,1640):1060;
    if(need<=base){
      if(n>4)setWidth(Math.round(base),avail);
      return;
    }
    setWidth(Math.round(need),avail);
  }
  /* Osu odsadíme o její skutečnou vzdálenost od levého okraje dokumentu.
     Vejde-li se do okna, zůstane vystředěná; jinak začne u levého okraje
     s malým okrajem a stránka se posouvá vodorovně. */
  function setWidth(w,avail){
    var left=root.getBoundingClientRect().left+window.pageXOffset;
    root.style.width=w+'px';
    if(w<=avail-2*GUTTER){
      root.style.marginLeft=Math.round((avail-w)/2-left)+'px';
      legendWidth(null);
    }else{
      root.style.marginLeft=Math.round(GUTTER-left)+'px';
      root.classList.add('overflowing');
      legendWidth(w+2*GUTTER);
    }
    syncLegend();   /* změna šířky lišty může změnit její výšku, podle níž se lepí záhlaví */
  }
  /* Lepicí lišta je široká jako okno. Jakmile se stránka posouvá vodorovně,
     její neprůhledné pozadí přestane stačit a karty pod ní prosvítají – proto
     ji roztáhneme na šířku osy a obsah zarovnáme vlevo, aby zůstal viditelný. */
  function legendWidth(px){
    var bar=document.querySelector('.legend');
    if(!bar)return;
    var wrap=bar.querySelector('.wrap');
    bar.style.width=px?px+'px':'';
    if(wrap){
      wrap.style.marginLeft=px?GUTTER+'px':'';
      wrap.style.marginRight=px?'0':'';
    }
  }
  var wTimer=null;
  window.addEventListener('resize',function(){
    clearTimeout(wTimer);
    wTimer=setTimeout(function(){applyWidth(selPersons().length);syncLegend();},150);
  });

  /* ruční změna výběru (tlačítko, hledání jména, nabídka v liště) ruší filtr tématu;
     vybrané osobnosti zůstanou */
  function selectionChanged(){
    if(flt){flt=null;chip.hidden=true;qEl.value='';}
    preview();
    renderSelector();render();drawNameNote();
  }

  /* ================= HLEDÁNÍ OSOBNOSTI =================
     Pole nad tlačítky se jmény skrývá neshodná jména (vybraná zůstávají vidět).
     Každé slovo dotazu musí být začátkem slova ve jméně nebo ve stručné dráze
     (arc), bez ohledu na diakritiku – „premiér“ najde všechny premiéry. */
  var nameEl=document.getElementById('nameQ');
  var nameNote=document.getElementById('nameNote');
  function nameTokens(x){
    return norm(x===undefined?nameEl.value:x).split(/[^a-z0-9]+/).filter(Boolean);
  }
  function nameMatch(k,qs,withArc){
    var p=PERSONS[k];
    var ws=norm(p.name+(withArc?' '+p.arc:'')).split(/[^a-z0-9]+/);
    return qs.every(function(q){return ws.some(function(w){return w.indexOf(q)===0;});});
  }
  /* Enter vybere první shodu, která ještě vybraná není */
  function nameNext(){
    var qs=nameTokens();if(!qs.length)return null;
    var ks=ORDER.filter(function(k){return sel.indexOf(k)<0&&nameMatch(k,qs,true);});
    return ks.length?ks[0]:null;
  }
  function drawNameNote(){
    var qs=nameTokens();
    if(!qs.length){nameNote.textContent='';nameNote.className='namenote';return;}
    var n=ORDER.filter(function(k){return nameMatch(k,qs,true);}).length,nx=nameNext();
    nameNote.className='namenote'+(n?'':' none');
    nameNote.textContent=!n?'Nic nenalezeno'
      :n+' '+plural(n,'shoda','shody','shod')+(nx?' · Enter přidá: '+PERSONS[nx].name:' · vše už vybráno');
  }
  nameEl.addEventListener('input',function(){renderSelector();drawNameNote();});
  nameEl.addEventListener('search',function(){if(!nameEl.value){renderSelector();drawNameNote();}});
  nameEl.addEventListener('keydown',function(e){
    if(e.key==='Enter'){
      e.preventDefault();
      var k=nameNext();if(!k)return;
      sel.push(k);nameEl.value='';
      selectionChanged();
    }else if(e.key==='Escape'){
      e.preventDefault();nameEl.value='';renderSelector();drawNameNote();
    }else if(e.key==='ArrowDown'){
      var first=selectorEl.querySelector('.chip:not([hidden])');
      if(first){e.preventDefault();first.focus();}
    }
  });

  /* výběr osobností; prázdný výběr je platný stav – osa pak vyzve k novému výběru */
  selectorEl.addEventListener('click',function(e){
    var clr=e.target.closest('.chip-clear'),b=e.target.closest('.chip');
    if(!clr&&!b)return;
    if(clr){
      sel=[];
    }else{
      var k=b.getAttribute('data-person');
      if(sel.indexOf(k)>-1)sel=sel.filter(function(x){return x!==k;});
      else sel.push(k);
    }
    selectionChanged();
    /* tlačítko se po vyprázdnění skryje – fokus přejde na první jméno */
    if(clr)selectorEl.querySelector('.chip:not([hidden])').focus();
  });

  /* scroll reveal */
  var io=null;
  function observeReveals(){
    var els=document.querySelectorAll('.reveal:not(.in)');
    if(!('IntersectionObserver' in window)){
      els.forEach(function(el){el.classList.add('in');});return;
    }
    if(io)io.disconnect();
    io=new IntersectionObserver(function(es){
      es.forEach(function(en){
        if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target);}
      });
    },{threshold:.12});
    els.forEach(function(el){io.observe(el);});
  }

  /* ================= ARTICLE MODAL ================= */
  var overlay=document.getElementById('overlay');
  var box=document.getElementById('articleBox');
  var content=document.getElementById('articleContent');
  var closeBtn=document.getElementById('closeBtn');
  var PREFIX={w:'cerveny',q:'grolich',p:'pavel',b:'babis',t:'turek',f:'fiala',o:'okamura',m:'macinka',d:'decroix',k:'klempir',u:'bartha',z:'zeman',r:'rehka',j:'rajchl',a:'schillerova',v:'klaus',l:'mala',n:'vachatova',i:'rakusan',e:'bartos',h:'havlicek',y:'okamurah',g:'pekarova',c:'kupka'};

  function openArticle(id){
    var src=document.getElementById('art-'+id);
    if(!src)return;
    content.innerHTML=src.innerHTML;
    if(flt)highlight(content,flt.qs);
    var pref=id.split('-')[0];
    if(PREFIX[pref]){
      box.style.borderImage='';
      box.style.borderTop='6px solid '+PERSONS[PREFIX[pref]].color;
    }else{
      var ev=null;
      for(var i=0;i<EVENTS.length;i++){if(EVENTS[i].id===id){ev=EVENTS[i];break;}}
      var g=grad(ev&&Array.isArray(ev.w)?ev.w:['pavel','babis']);
      box.style.borderTop='6px solid transparent';
      box.style.borderImage=g+' 1';
    }
    var h2=content.querySelector('h2');
    if(h2)h2.id='artTitle';
    overlay.classList.add('open');
    document.body.classList.add('locked');
    overlay.scrollTop=0;
    closeBtn.focus();
    /* je-li první výskyt mimo obrazovku, článek se k němu posune */
    var first=flt?content.querySelector('mark.hl'):null;
    if(first){
      var r=first.getBoundingClientRect();
      if(r.bottom>overlay.clientHeight*.85)overlay.scrollTop=r.top-overlay.clientHeight*.3;
    }
  }
  function closeArticle(){
    overlay.classList.remove('open');
    document.body.classList.remove('locked');
  }

  document.addEventListener('click',function(e){
    var c=e.target.closest('.card[data-art]');
    if(c)openArticle(c.getAttribute('data-art'));
  });
  document.addEventListener('keydown',function(e){
    if((e.key==='Enter'||e.key===' ')&&e.target.classList&&e.target.classList.contains('card')&&e.target.getAttribute('data-art')){
      e.preventDefault();openArticle(e.target.getAttribute('data-art'));
    }
    if(e.key==='Escape'&&overlay.classList.contains('open'))closeArticle();
  });
  closeBtn.addEventListener('click',function(e){e.stopPropagation();closeArticle();});
  overlay.addEventListener('click',function(e){if(e.target===overlay)closeArticle();});

  document.addEventListener('click',function(e){
    var zb=e.target.closest('.zoombtn');
    if(!zb)return;
    zoom=zb.getAttribute('data-zoom');
    root.classList.toggle('zoom-out',zoom==='out');
    applyWidth(selPersons().length);
    document.querySelectorAll('.zoombtn').forEach(function(b){
      b.setAttribute('aria-pressed',String(b.getAttribute('data-zoom')===zoom));
    });
  });

  /* razítko v patičce se odvozuje z protokolu oprav, aby data existovala
     v dokumentu jen na jednom místě: „Ověřeno“ je poslední audit celé osy
     (<li data-audit>), „upraveno“ nejnovější záznam – dílčí kontrola
     jednotlivých článků se za ověření celé osy nevydává */
  (function(){
    var stamp=document.getElementById('aboutStamp'),
        last=document.querySelector('.ab-log time'),
        audit=document.querySelector('.ab-log li[data-audit] time'),
        n=document.querySelectorAll('.ab-log li').length;
    if(!stamp||!last)return;
    var parts=[];
    if(audit)parts.push('Ověřeno '+audit.textContent.trim());
    if(audit!==last)parts.push((audit?'upraveno ':'Upraveno ')+last.textContent.trim());
    parts.push(n+' '+(n===1?'revize':(n<5?'revize':'revizí')));
    stamp.textContent=parts.join(' · ');
  })();

  /* init */
  renderSelector();
  render();
