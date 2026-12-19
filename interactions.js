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
  // Read untransformed headings once per frame. Only words inside the entry band move.
  // Short pages finish the reveal at the last available scroll position.
  const titles = [...document.querySelectorAll('.scroll-title')]
  let titleFrame
  function paintTitles() {
    titleFrame = 0
    const height = window.innerHeight
    const remaining = Math.max(0, document.documentElement.scrollHeight - height - window.scrollY)
    const progress = titles.map(title => {
      if (reduce.matches) return 1
      const top = title.getBoundingClientRect().top
      const distance = height - top
      const range = Math.min(height * .25, distance + remaining)
      return range > 0 ? Math.min(1, Math.max(0, distance / range)) : 1
    })
    titles.forEach((title, i) => {
      const value = progress[i]
      const entering = value > 0 && value < 1
      title.classList.toggle('entering', entering)
      if (entering) title.style.setProperty('--entry', value.toFixed(4))
      else if (title.style.getPropertyValue('--entry')) title.style.removeProperty('--entry')
    })
  }
  function scheduleTitles() {
    if (!titleFrame) titleFrame = requestAnimationFrame(paintTitles)
  }
  window.addEventListener('scroll', scheduleTitles, { passive:true })
  window.addEventListener('resize', scheduleTitles, { passive:true })
  window.addEventListener('pageshow', scheduleTitles)
  reduce.addEventListener('change', scheduleTitles)
  if ('ResizeObserver' in window) new ResizeObserver(scheduleTitles).observe(document.body)
  scheduleTitles()

  const contact = qs('#contact')
  contact.addEventListener('pointermove', event => {
    if (reduce.matches || !pointer.matches || event.pointerType === 'touch') return
    const box = contact.getBoundingClientRect()
    contact.style.setProperty('--glow-x', (event.clientX - box.left) + 'px')
    contact.style.setProperty('--glow-y', (event.clientY - box.top) + 'px')
  }, { passive:true })

  html.classList.add('js')
  const hero = qs('.hero')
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
    deck.style.removeProperty('--job-size')
    const reading = deck.querySelector('details[open],summary:focus-visible')
    if (reading || reduce.matches || !desktopStack.matches) {
      deck.classList.remove('can-stack')
      return
    }
    // Give closed cards the same height, so the preceding role never shows
    // under the active one. Recalculate after font loading and resizes.
    const maxHeight = Math.max(...jobs.map(card=>card.offsetHeight))
    const enoughSpace = window.innerHeight > maxHeight + Math.max(148,window.innerHeight*.22)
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
  if (document.fonts) document.fonts.ready.then(checkStack)
  // Sections below the campaign cards: the pinned About message, drawn lines, flip cards and the swipe row.
  {
    const about = qs('.about'), message = qs('.about-content')
    const rows = Array.from(document.querySelectorAll('.service-row'))
    const steps = Array.from(document.querySelectorAll('.timeline article'))
    const clamp = n => Math.min(1,Math.max(0,n))
    let queued = 0
    function paint() {
      queued = 0
      const height = window.innerHeight
      if (about.classList.contains('can-pin')) {
        // 0 as the title rises into view, 1 just before Services starts to cover it.
        const box = about.getBoundingClientRect()
        const from = height*.75, to = 2*height-box.height
        const progress = clamp((from-box.top)/(from-to))
        const action = clamp((progress-.84)/.12)
        about.style.setProperty('--fill',clamp((progress-.24)/.24).toFixed(3))
        about.style.setProperty('--reveal',clamp((progress-.46)/.36).toFixed(4))
        about.style.setProperty('--action',action.toFixed(3))
        about.toggleAttribute('data-waiting',action<.5)
      }
      for (const row of rows) {
        const drawn = reduce.matches ? 1 : clamp((height*.92-row.getBoundingClientRect().top)/(height*.45))
        row.style.setProperty('--line',drawn.toFixed(3))
      }
      steps.slice(0,-1).forEach((step,i) => {
        const box = step.getBoundingClientRect()
        const drawn = reduce.matches ? 1 : clamp((height*.62-box.top-40)/(box.height||1))
        step.style.setProperty('--draw',drawn.toFixed(3))
        steps[i+1].classList.toggle('reached',drawn>.97)
      })
    }
    const schedule = () => { if (!queued) queued = requestAnimationFrame(paint) }
    function fit() {
      about.classList.toggle('can-pin',!reduce.matches && message.offsetHeight < window.innerHeight-48)
      schedule()
    }
    window.addEventListener('scroll',schedule,{passive:true})
    window.addEventListener('resize',fit,{passive:true})
    reduce.addEventListener('change',fit)
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(message)
    fit()

    for (const card of document.querySelectorAll('.skill-card')) {
      const [front,back] = card.querySelectorAll('.skill-face')
      back.inert = true
      const turn = open => {
        card.classList.toggle('open',open)
        front.inert = open
        back.inert = !open
        qs('.flip',open ? back : front).focus({preventScroll:true})
      }
      qs('.flip',front).addEventListener('click',() => turn(true))
      qs('.flip',back).addEventListener('click',() => turn(false))
    }

    const row = qs('.skills-grid'), controls = qs('.swipe-controls')
    const [previous,next] = controls.querySelectorAll('button')
    const stride = () => row.children[1].offsetLeft-row.children[0].offsetLeft
    function position() {
      const room = row.scrollWidth-row.clientWidth, last = row.children.length-1
      if (room > 2) row.tabIndex = 0
      else row.removeAttribute('tabindex')
      const at = room <= 2 ? 0 : row.scrollLeft >= room-2 ? last : Math.round(row.scrollLeft/stride())
      qs('b',controls).textContent = at+1
      previous.disabled = at === 0
      next.disabled = at === last
    }
    const move = by => row.scrollBy({left:by*stride(),behavior:reduce.matches ? 'auto' : 'smooth'})
    previous.addEventListener('click',() => move(-1))
    next.addEventListener('click',() => move(1))
    row.addEventListener('scroll',position,{passive:true})
    window.addEventListener('resize',position,{passive:true})
    position()
  }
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
