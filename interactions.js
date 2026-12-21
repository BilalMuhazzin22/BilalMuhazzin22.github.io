(() => {
  'use strict'
  const html = document.documentElement
  const qs = (selector, parent = document) => parent.querySelector(selector)
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  const pointer = window.matchMedia('(hover:hover) and (pointer:fine)')
  // Support opening an extracted project directly, without a development server.
  if (location.protocol === 'file:') {
    for (const a of document.querySelectorAll('a[href]')) {
      const url = new URL(a.href)
      if (url.protocol === 'file:' && url.pathname.endsWith('/')) {
        url.pathname += 'index.html'
        a.href = url.href
      }
    }
  }
  const header = qs('.mast'), menu = qs('.menu-toggle')
  const theme = qs('.scene-toggle')
  if (header) {
    const setScene = day => {
      html.dataset.scene = day ? 'day' : 'dusk'
      theme.setAttribute('aria-pressed', String(day))
      theme.title = day ? 'Switch to dusk mode' : 'Switch to day mode'
      const mainScene = !!qs('.hero')
      qs('meta[name="theme-color"]').content = mainScene ? (day ? '#e8dbff' : '#24183f') : (day ? '#f9f8ff' : '#100e18')
    }
    setScene(html.dataset.scene === 'day')
    theme.addEventListener('click', () => {
      setScene(html.dataset.scene !== 'day')
      try { localStorage.setItem('bilal-sky', html.dataset.scene) } catch {}
    })
    function showMenu(open) {
      header.classList.toggle('open', open)
      menu.setAttribute('aria-expanded', String(open))
      menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation')
      if (open) qs('nav a', header).focus({preventScroll:true})
    }
    menu.addEventListener('click', () => showMenu(!header.classList.contains('open')))
    document.addEventListener('click', event => {
      if (header.classList.contains('open') && !menu.contains(event.target)) showMenu(false)
    })
    header.addEventListener('focusout', event => {
      if (event.relatedTarget && !header.contains(event.relatedTarget)) showMenu(false)
    })
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && header.classList.contains('open')) {
        showMenu(false)
        menu.focus()
      }
    })
    window.addEventListener('pageshow', () => showMenu(false))
  }
  const copy = qs('.copy'), copyStatus = qs('.copy-result')
  let reset
  copy.addEventListener('click', async () => {
    const email = qs('.email-link')
    clearTimeout(reset)
    try {
      await navigator.clipboard.writeText(email.textContent)
      copy.classList.add('copied')
      copyStatus.textContent = 'Email copied'
    } catch {
      const r = document.createRange()
      r.selectNodeContents(email)
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(r)
      copyStatus.textContent = 'Email selected. Copy to save.'
    }
    reset = setTimeout(() => {
      copyStatus.textContent = ''
      copy.classList.remove('copied')
    }, 3000)
  })

  const all = (selector,parent=document) => Array.from(parent.querySelectorAll(selector))
  const hero = qs('.hero'), hub = qs('.compass'), hubMenu = qs('.hub-menu')
  const quick = qs('.get-in-touch'), ask = qs('.get-in-touch>button'), shortcuts = qs('#direct')
  const tabs = all('[data-tab]'), progressLine = qs('.progress')
  const narrow = matchMedia('(max-width: 760px)')
  const isProject = () => !hero || !!qs('#overview[hidden]')
  function goMenu(open) {
    hubMenu.setAttribute('aria-expanded',String(open))
    hub.classList.toggle('is-open',open)
  }
  function goQuick(open) {
    ask.setAttribute('aria-expanded',String(open))
    ask.setAttribute('aria-label',open?'Close contact options':'Show contact options')
    shortcuts.hidden=!open
    if (open) qs('a',shortcuts).focus({preventScroll:true})
  }
  hubMenu.addEventListener('click',()=>goMenu(!hub.classList.contains('is-open')))
  ask.addEventListener('click',()=>goQuick(shortcuts.hidden))
  document.addEventListener('click',e=>{
    if(!hubMenu.contains(e.target))goMenu(false)
    if(!quick.contains(e.target))goQuick(false)
  })
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape')return
    if(hub.classList.contains('is-open')){goMenu(false);hubMenu.focus({preventScroll:true})}
    if(!shortcuts.hidden){goQuick(false);ask.focus({preventScroll:true})}
  })
  hub.addEventListener('focusout',e=>{if(e.relatedTarget && !hub.contains(e.relatedTarget))goMenu(false)})
  quick.addEventListener('focusout',e=>{if(e.relatedTarget && !quick.contains(e.relatedTarget))goQuick(false)})
  window.addEventListener('resize',()=>goMenu(false))
  const clamp01 = n => Math.min(1,Math.max(0,n))
  const areas = ['projects','expertise','about','experience','faq'].map(id=>qs('#'+id))
  const contactZone = qs('.contact'), invitation = qs('.invite'), endSign = qs('.wordmark img')
  const documentBar = qs('meta[name="theme-color"]')
  const statement = qs('.manifesto'), words = all('.manifesto span'), routeBox = qs('.road-map')
  const stops = all('.stop')
  const getCurve = svg => {
    const path = qs('path',svg), point = qs('circle',svg)
    const length = path.getTotalLength(), height = svg.viewBox.baseVal.height
    // Keep the marker near the scroll line. Traverse the loop between steps two and three
    // by arc length, so the point can travel back up without skipping any of the loop.
    const samples = Array.from({length:501},(_,i)=>path.getPointAtLength(length*i/500).y/height)
    if(svg.classList.contains('wide-trail')){
      const start=samples.findIndex(y=>y>=550/height)
      const end=samples.findIndex(y=>y>=780/height)
      for(let i=start+1;i<end;i++){
        samples[i]=samples[start]+(samples[end]-samples[start])*(i-start)/(end-start)
      }
    }
    return progress => {
      let t = 1
      if (progress<1){
        const at = samples.findIndex(y=>y>=progress)
        if (at<1) t = at===0?0:1
        else t=(at-1+(progress-samples[at-1])/(samples[at]-samples[at-1]))/500
      }
      path.style.setProperty('--drawn',t)
      const p = path.getPointAtLength(t*length)
      point.setAttribute('cx',p.x)
      point.setAttribute('cy',p.y)
      point.style.opacity=t===1 || t===0 ? 0:1
    }
  }
  const curves = all('.trail').map(getCurve)
  let frameId=0, activeTab=null
  function updatePage(){
    frameId=0
    const h=innerHeight
    const project=isProject()
    const visible=project || hero.getBoundingClientRect().bottom < h*.65
    const sections = project?[]:areas.map(el=>el.getBoundingClientRect().top)
    const contact = contactZone.getBoundingClientRect().top
    const range = html.scrollHeight-h
    const intro = invitation.getBoundingClientRect()
    const wordsBox = statement?.getBoundingClientRect()
    const box = routeBox?.getBoundingClientRect()
    const reading=reduce.matches
    const current = contact < h*.32 ? -1 : project ? 0 : Math.max(0,sections.filter(s=>s<h*.32).length-1)
    if (current!==activeTab){
      activeTab=current
      tabs.forEach((a,i)=>i===current?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'))
    }
    if (html.classList.toggle('browsing',visible)===false) {
      if(!shortcuts.hidden)goQuick(false)
      if(hub.classList.contains('is-open'))goMenu(false)
    }
    const topColor=visible?'#f9f9f9':html.dataset.scene==='day'?'#e8dbff':'#24183f'
    if(documentBar.content!==topColor) documentBar.content=topColor
    progressLine.style.setProperty('--read',range>0?clamp01(scrollY/range):0)
    if (intro.top<h+120 && intro.bottom>0) {
      const expand=reading?1:clamp01((h-intro.top)/(h*.68))
      invitation.style.setProperty('--cut',((1-expand)**2*35)+'%')
    }
    if (contact<h && intro.bottom>0) endSign.style.setProperty('--spin',reading?'0deg':((h-contact)*.19)+'deg')
    if(project)return
    if(wordsBox.bottom>=-50 && wordsBox.top<=h+50){
      const progress=reading?1:clamp01((h*.94-wordsBox.top)/(h*.44))
      words.forEach((w,i)=>w.style.setProperty('--reveal',(.2+.8*clamp01((progress*(words.length+3)-i)/3)).toFixed(3)))
    }
    if (box.bottom >= -100 && box.top <= h+100 && box.height) {
      const p=reading ? 1:clamp01((h*.72-box.top)/box.height)
      curves[narrow.matches?1:0](p)
      stops.forEach((el,i)=>{
        const here=reading||p>=(narrow.matches?(i+.5)/6:(320+i*230)/1650)-.01
        el.classList.toggle('reached',here)
        el.classList.toggle('waiting',!here)
      })
    }
  }
  function queuePage(){if(!frameId)frameId=requestAnimationFrame(updatePage)}
  for(const evt of ['scroll','resize','pageshow','hashchange'])window.addEventListener(evt,queuePage,{passive:true})
  reduce.addEventListener('change',queuePage)
  if('ResizeObserver' in window)new ResizeObserver(queuePage).observe(document.body)
  html.classList.add('js')
  queuePage()
  if (!hero) return

  const projectIndex = qs('#project-index')
  const views = Array.from(document.querySelectorAll('[data-view]'))
  function chooseView(mode) {
    projectIndex.classList.toggle('list', mode === 'list')
    views.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.view === mode)))
  }
  try { chooseView(sessionStorage.getItem('bilal-layout') === 'list' ? 'list' : 'grid') } catch {}
  for (const btn of views) {
    btn.addEventListener('click', () => {
      if (btn.getAttribute('aria-pressed')==='true') return
      const change = () => chooseView(btn.dataset.view)
      if (!reduce.matches && document.startViewTransition) document.startViewTransition(change)
      else change()
      try { sessionStorage.setItem('bilal-layout', btn.dataset.view) } catch {}
    })
  }
  const filters = Array.from(document.querySelectorAll('[data-filter]'))
  const visibleCount = qs('#filtered-count')
  const cards = Array.from(projectIndex.querySelectorAll('.work-card'))
  function filter(channel, announce = true) {
    if (!filters.some(btn=>btn.dataset.filter === channel)) channel = 'all'
    for (const btn of filters) btn.setAttribute('aria-pressed', String(btn.dataset.filter === channel))
    let count = 0
    for (const card of cards) {
      card.hidden = channel !== 'all' && channel !== card.dataset.channel
      if (!card.hidden) count++
    }
    if (announce) visibleCount.textContent = count + ' recent campaigns shown'
  }
  try { filter(sessionStorage.getItem('bilal-channel'),false) } catch {}
  for (const btn of filters) {
    btn.addEventListener('click', () => {
      if (btn.getAttribute('aria-pressed') === 'true') return
      const change = () => filter(btn.dataset.filter)
      if (!reduce.matches && document.startViewTransition) document.startViewTransition(change)
      else change()
      try { sessionStorage.setItem('bilal-channel',btn.dataset.filter) } catch {}
    })
  }

  // Only stack roles while the complete card can be read in the remaining viewport.
  // Opening a role brings the full list back into normal flow, including for keyboard users.
  const deck = qs('.roles')
  const jobs = Array.from(deck.querySelectorAll('.role-card'))
  const desktopStack = window.matchMedia('(min-width:900px) and (min-height:600px)')
  function checkStack(){
    if(isProject())return
    deck.style.removeProperty('--job-size')
    const reading = deck.querySelector('details[open],summary:focus-visible')
    if (reading || reduce.matches || !desktopStack.matches) {
      deck.classList.remove('can-stack')
      return
    }
    // Give closed cards the same height, so the preceding role never shows
    // under the active one. Recalculate after font loading and resizes.
    const maxHeight = Math.max(...jobs.map(card=>card.offsetHeight))
    const enoughSpace = window.innerHeight > maxHeight + Math.max(210,window.innerHeight*.245)
    if (enoughSpace) deck.style.setProperty('--job-size',maxHeight+'px')
    deck.classList.toggle('can-stack',enoughSpace)
  }
  function preserveJob(event){
    const job = event.target.closest('.role-card')
    if (!job) return
    const before = job.getBoundingClientRect().top
    const stacked = deck.classList.contains('can-stack')
    checkStack()
    if (stacked !== deck.classList.contains('can-stack')) {
      const diff = job.getBoundingClientRect().top - Math.max(before,24)
      if (Math.abs(diff)>2) window.scrollBy({top:diff,behavior:'instant'})
    }
  }
  checkStack()
  deck.addEventListener('focusin',preserveJob)
  deck.addEventListener('focusout',()=>requestAnimationFrame(checkStack))
  deck.addEventListener('toggle',preserveJob,true)
  window.addEventListener('resize',checkStack,{passive:true})
  window.addEventListener('hashchange',()=>requestAnimationFrame(checkStack))
  if (document.fonts) document.fonts.ready.then(checkStack)

  const archive = qs('#archive')
  const openArchive = () => { if(location.hash==='#archive')archive.open=true }
  qs('a[href="#archive"]').addEventListener('click',()=>archive.open=true)
  window.addEventListener('hashchange',openArchive)
  openArchive()

  // A damped pendulum for the pass. Dragging moves the cord, a tap turns the card over.
  const sling = qs('.sling'), badgeButton = qs('.id-pass')
  let angle=-6, angularV=0, targetAngle=-6, swinging=0, lastTick=0, drag=null, dragged=false
  function tickBadge(t){
    const dt=Math.min(1/30,(t-lastTick)/1000 || 1/60)
    lastTick=t
    angularV+=(targetAngle-angle)*dt*72
    angularV*=Math.exp(-dt*6)
    angle+=angularV*dt
    sling.style.setProperty('--tilt',angle.toFixed(3)+'deg')
    swinging=0
    if(Math.abs(targetAngle-angle)>.015 || Math.abs(angularV)>.06) swing()
  }
  function swing(){if (!reduce.matches && !swinging)swinging=requestAnimationFrame(tickBadge)}
  badgeButton.addEventListener('pointerdown',e=>{
    dragged=false
    if(reduce.matches || !e.isPrimary || e.button!==0) return
    drag={x:e.clientX,y:e.clientY,angle}
    badgeButton.setPointerCapture(e.pointerId)
  })
  badgeButton.addEventListener('pointermove',e=>{
    if(!drag || reduce.matches)return
    const dist=e.clientX-drag.x
    if(Math.abs(dist)<6&&!dragged)return
    dragged=true
    targetAngle=Math.min(24,Math.max(-24,drag.angle-dist*.22))
    swing()
  })
  function dropBadge(){drag=null;targetAngle=-6;swing()}
  badgeButton.addEventListener('lostpointercapture',dropBadge)
  badgeButton.addEventListener('pointercancel',dropBadge)
  badgeButton.addEventListener('click',e=>{
    if(dragged && e.detail){dragged=false;return}
    const back=badgeButton.getAttribute('aria-pressed')!=='true'
    badgeButton.setAttribute('aria-pressed',String(back))
    angularV=back?88:-68
    swing()
  })
  if('IntersectionObserver' in window){
    const drop = new IntersectionObserver(entries=>{
      if(entries[0].isIntersecting&&!drag){angularV=95;swing()}
    },{threshold:.5})
    drop.observe(sling)
  }
  reduce.addEventListener('change',()=>{
    if(reduce.matches){cancelAnimationFrame(swinging);swinging=0;sling.style.removeProperty('--tilt');angularV=0;angle=targetAngle=-6}
  })

  // The duplicate row is purely for the loop. Keyboard users have the full, stationary skill index.
  const belt = qs('.tool-belt .train'), duplicate=belt.firstElementChild.cloneNode(true)
  duplicate.setAttribute('aria-hidden','true')
  for(const b of all('button',duplicate))b.tabIndex=-1
  belt.append(duplicate)
  const bank=qs('#skill-bank'), skillMenu=qs('.reveal-skills'), skillCards=all('.skill-card')
  const icons=all('[data-tool]')
  bank.hidden=true
  const syncSkills=()=>{
    const current=bank.hidden?-1:skillCards.findIndex(d=>d.open)
    icons.forEach(icon=>icon.setAttribute('aria-expanded',String(+icon.dataset.tool===current)))
    skillMenu.setAttribute('aria-expanded',String(!bank.hidden))
    qs('span',skillMenu).textContent=bank.hidden?'See my skills':'Close skills'
  }
  skillMenu.addEventListener('click',()=>{
    bank.hidden=!bank.hidden
    syncSkills()
  })
  bank.addEventListener('toggle',syncSkills,true)
  belt.addEventListener('click',e=>{
    const icon=e.target.closest('[data-tool]')
    if(!icon)return
    const skill=skillCards[Number(icon.dataset.tool)]
    bank.hidden=false
    skill.open=true
    syncSkills()
    qs('summary',skill).focus({preventScroll:true})
    const rect=skill.getBoundingClientRect()
    if(rect.bottom>innerHeight-32 || rect.top<95){
      skill.scrollIntoView({block:rect.height>innerHeight-140?'start':'center'})
    }
  })
  const toolBelt=qs('.tool-belt')
  toolBelt.addEventListener('focusin',e=>{
    if(!reduce.matches && e.target.matches('[data-tool]')&&e.target.matches(':focus-visible')){
      toolBelt.classList.add('key-belt')
      e.target.scrollIntoView({block:'nearest',inline:'center',behavior:'instant'})
    }
  })
  toolBelt.addEventListener('focusout',e=>{
    if(!toolBelt.contains(e.relatedTarget)){
      toolBelt.classList.remove('key-belt')
      if(!reduce.matches)toolBelt.scrollLeft=0
    }
  })
  const reportButtons = all('.switch-report button')
  const reportLinks = all('.report-links a')
  function showReport(idx){
    reportButtons.forEach((btn,i)=>{
      btn.setAttribute('aria-pressed',String(i===idx))
      document.getElementById(btn.getAttribute('aria-controls')).hidden=i!==idx
      reportLinks[i].hidden=i!==idx
    })
  }
  reportButtons.forEach((btn,i)=>{
    btn.addEventListener('click',()=>showReport(i))
    btn.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key))return
      e.preventDefault()
      const j=(i+(e.key==='ArrowLeft'?-1:1)+reportButtons.length)%reportButtons.length
      showReport(j)
      reportButtons[j].focus({preventScroll:true})
    })
  })


  const time = qs('[data-local]')
  const indiaTime = new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Kolkata',hour:'numeric',minute:'2-digit'})
  function updateTime(){
    const now = new Date()
    time.dateTime = now.toISOString()
    time.textContent = indiaTime.format(now)
  }
  updateTime()
  setInterval(updateTime, 30000)
  const speech = qs('#speech'), hello = qs('.hello'), portrait = qs('.portrait')
  const layer = qs('.aurora')
  const greetings = ['Hey, I’m Bilal!', 'Namaste!', 'Marhaba!', 'Glad you’re here!']
  let speaking, nextGreeting = 0
  let inView = true
  const sprite = qs('#iris-art')
  const avatar = qs('.avatar',portrait)
  const numbers = values => values.split(' ').map(Number)
  const eyes = Array.from(portrait.querySelectorAll('.lids'), lids => {
    const gradient = qs('#'+lids.dataset.shade,portrait)
    return {
      top:numbers(lids.dataset.top), base:numbers(lids.dataset.base),
      seam:numbers(lids.dataset.seam), gradient,
      gradientOrigin:gradient.getAttribute('gradientTransform'),
      opening:qs('.opening',gradient.parentNode),
      gaze:qs('.gaze',lids), shade:qs('.shade',lids), upper:qs('.upper',lids),
      rim:qs('.rim',lids), shadow:qs('.lash-shadow',lids),
      lower:qs('.lower',lids), lash:qs('.lash',lids), socket:qs('.socket',lids)
    }
  })

  // A single opening clips the sclera and iris. The two curves use the same
  // corners and finish on the same seam, including on dropped animation frames.
  const line = p => 'M'+p.slice(0,2).join(' ')+' C'+p.slice(2).join(' ')
  function eyelids(t) {
    for (const eye of eyes) {
      const toSeam = points => points.map((n,i)=>n+(eye.seam[i]-n)*t)
      const top = toSeam(eye.top), base = toSeam(eye.base)
      const lash = line(top)
      const closingEdge = [base[10],base[11],base[8],base[9],base[6],base[7],
        base[4],base[5],base[2],base[3],base[0],base[1]]
      const aperture = lash+' C'+closingEdge.join(' ')+' Z'
      eye.upper.setAttribute('d',lash+' l55 0 v-150 h-300 v150 Z')
      eye.shadow.setAttribute('d',lash)
      eye.rim.setAttribute('d',line(base))
      eye.lash.setAttribute('d',lash)
      eye.lower.setAttribute('d',line(base))
      eye.opening.setAttribute('d',aperture)
      eye.shade.setAttribute('d',aperture)
      eye.socket.setAttribute('visibility',t===1?'hidden':'visible')
      eye.gradient.setAttribute('gradientTransform','translate(0 '+t*28+') '+eye.gradientOrigin+' scale(1 '+(1+t*.55)+')')
    }
  }
  let ready = false, blinkTimer = 0, blinkFrame = 0
  const canAnimate = () => ready && !reduce.matches && !document.hidden && inView
  function stopBlink() {
    clearTimeout(blinkTimer)
    if (blinkFrame) {
      cancelAnimationFrame(blinkFrame)
      blinkFrame=0
      eyelids(0)
    }
  }
  function nextBlink() {
    clearTimeout(blinkTimer)
    if (!canAnimate() || portrait.classList.contains('greeting') || blinkFrame) return
    blinkTimer = setTimeout(()=>{
      if (!canAnimate()) return
      let start
      function draw(now) {
        if (start===undefined) start=now
        const elapsed = now-start
        const t = Math.max(0,Math.min(1, elapsed/92, (260-elapsed)/132))
        eyelids(t*t*(3-2*t))
        if (elapsed<260) blinkFrame=requestAnimationFrame(draw)
        else { blinkFrame=0; nextBlink() }
      }
      blinkFrame = requestAnimationFrame(draw)
    }, 4200 + Math.random()*3600)
  }
  // Keep the painted portrait as a fallback. Switch on the rendered eyes once,
  // only when both assets are available. Their opacity never depends on gaze.
  const art = new Image()
  function showEyes(){
    if (ready || !art.naturalWidth || !avatar.naturalWidth) return
    ready=true
    portrait.classList.add('eyes-ready')
    nextBlink()
    if (lastPointer) requestTracking()
  }
  avatar.addEventListener('load',showEyes,{once:true})
  art.onload=showEyes
  function quiet(){
    clearTimeout(speaking)
    hello.setAttribute('aria-expanded','false')
    speech.textContent = ''
    portrait.classList.remove('greeting')
    nextBlink()
  }
  function greet(){
    clearTimeout(speaking)
    clearTimeout(blinkTimer)
    speech.textContent = greetings[nextGreeting++ % greetings.length]
    hello.setAttribute('aria-expanded','true')
    portrait.classList.add('greeting')
    speaking = setTimeout(quiet,2700)
  }
  hello.addEventListener('click',greet)
  hello.addEventListener('keydown', event=>{if(event.key === 'Escape')quiet()})
  // One gaze vector for both eyes, measured from a fixed point between them.
  // All distances are in portrait units. The eyelids never follow the pointer.
  let frame=0, previousTime, lastPointer=null, targetX=0, targetY=0, x=0, y=0
  function aim(a,b){
    targetX=a
    targetY=b
    portrait.style.setProperty('--ax',a*7+'px')
    portrait.style.setProperty('--ay',b*4+'px')
    layer.style.setProperty('--sx',a*-21+'px')
    layer.style.setProperty('--sy',b*-14+'px')
  }
  function paintGaze(){
    const dx=x*24, dy=y*(y>0 ? 16 : 10)
    const transform='translate('+dx+' '+dy+') scale('+(1-.04*Math.abs(x))+' 1)'
    for (const eye of eyes) eye.gaze.setAttribute('transform',transform)
  }
  function requestTracking(){
    if (!frame && canAnimate()) frame=requestAnimationFrame(track)
  }
  function track(now){
    frame=0
    if (!canAnimate()) return
    if (lastPointer) {
      const b=portrait.getBoundingClientRect()
      const dx=lastPointer.x-(b.left+b.width*.52)
      const dy=lastPointer.y-(b.top+b.width*.528)
      const length=Math.hypot(dx,dy,Math.max(92,b.width*.36))
      aim(dx/length,dy/length)
      lastPointer=null
    }
    // A single time-based ease continues from the current position on rapid
    // enter/leave events, with no threshold at the middle of the face.
    const dt=previousTime===undefined ? 16 : Math.min(40,Math.max(0,now-previousTime))
    const follow=1-Math.exp(-dt/62)
    x+=(targetX-x)*follow
    y+=(targetY-y)*follow
    if (Math.abs(targetX-x)+Math.abs(targetY-y)<.001) {
      x=targetX
      y=targetY
      previousTime=undefined
    } else {
      previousTime=now
      requestTracking()
    }
    paintGaze()
  }
  function point(event){
    if (reduce.matches || !inView || document.hidden || !pointer.matches || event.pointerType==='touch') return
    lastPointer={x:event.clientX,y:event.clientY}
    requestTracking()
  }
  function neutral(){
    lastPointer=null
    aim(0,0)
    if (canAnimate()) requestTracking()
    else {
      cancelAnimationFrame(frame)
      frame=0
      previousTime=undefined
      x=y=0
      paintGaze()
    }
  }
  hero.addEventListener('pointerenter',point,{passive:true})
  hero.addEventListener('pointermove',point,{passive:true})
  hero.addEventListener('pointerleave',neutral)
  hero.addEventListener('pointercancel',neutral)
  window.addEventListener('blur',neutral)
  pointer.addEventListener('change',neutral)
  function syncMotion(){
    if (!canAnimate()) { stopBlink(); neutral() }
    else nextBlink()
  }
  document.addEventListener('visibilitychange',syncMotion)
  reduce.addEventListener('change',()=>{syncMotion();checkStack()})
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry])=>{
      inView=entry.isIntersecting
      portrait.classList.toggle('offstage',!inView)
      if (!inView) quiet()
      syncMotion()
    }).observe(hero)
  }
  art.src = sprite.getAttribute('href')
})()
