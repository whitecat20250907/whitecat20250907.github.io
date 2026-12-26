// Butterfly owns the navigation, sidebar, local search, theme and article markup.
(() => {
  'use strict'
  const home = document.getElementById('p-index')
  const nav = document.getElementById('nav')
  const menu = document.querySelector('#toggle-menu .site-page')
  const open = document.querySelector('#search-button .search')
  const sidebar = document.getElementById('sidebar-menus')
  const mask = document.getElementById('menu-mask')
  const dialog = document.querySelector('#local-search .search-dialog')

  function button(element, name) {
    if (!element) return
    element.setAttribute('role', 'button')
    element.setAttribute('tabindex', '0')
    element.setAttribute('aria-label', name)
    element.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        element.click()
      }
    })
  }

  button(open, '搜索文章')
  button(menu, '打开导航')
  const more = nav?.querySelector('.site-page.group')
  if (more) {
    more.tabIndex = 0
    more.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        more.nextElementSibling?.querySelector('a')?.focus()
      }
    })
    more.parentElement.addEventListener('keydown', e => {
      if (e.key === 'Escape') open?.focus()
    })
  }
  if (sidebar && mask && menu) {
    // The theme only closes its drawer on external navigation.
    sidebar.addEventListener('click', e => {
      if (e.target.closest('a[href]') && sidebar.classList.contains('open')) mask.click()
    })
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && sidebar.classList.contains('open')) {
        mask.click()
        menu.focus({preventScroll: true})
      }
    })
  }

  if (open && dialog) setupSearch()
  if (home) {
    setupLibrary()
  } else {
    const section = document.getElementById('post') ? '/#articles' : location.pathname
    for (const link of document.querySelectorAll('.menus_item > a[href]')) {
      const target = link.getAttribute('href')
      if (target !== '/' && section.startsWith(target)) link.setAttribute('aria-current', 'location')
    }
  }
  if (document.querySelector('#post #article-container')) setupProgress()

  function setupSearch() {
    const close = dialog.querySelector('.search-close-button')
    const handle = dialog.querySelector('.search-nav')
    const field = dialog.querySelector('input')
    if (!close || !field || !handle) return
    dialog.setAttribute('role', 'dialog')
    dialog.setAttribute('aria-modal', 'true')
    dialog.setAttribute('aria-label', '搜索文章')
    close.setAttribute('aria-label', '关闭搜索')
    field.setAttribute('aria-label', '搜索文章或标签')
    field.enterKeyHint = 'search'
    handle.querySelector('.search-dialog-title').textContent = '搜索文章'
    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !sidebar?.classList.contains('open')) {
        e.preventDefault()
        if (dialog.offsetWidth) close.click()
        else open.click()
      }
      if (e.key !== 'Tab' || !dialog.offsetWidth) return
      const end = [...dialog.querySelectorAll('a[href]')].pop() || field
      if (e.shiftKey && document.activeElement === close) {
        e.preventDefault()
        end.focus()
      } else if (!e.shiftKey && document.activeElement === end) {
        e.preventDefault()
        close.focus()
      }
    })
    let previous
    open.addEventListener('click', () => { previous = document.activeElement })
    dialog.addEventListener('animationend', e => {
      if (e.target !== dialog || e.animationName !== 'search_close') return
      field.blur()
      if (previous && previous !== document.body) previous.focus({preventScroll: true})
      else open.focus({preventScroll: true})
    })
    // Mobile Safari can resize the visible area without changing CSS viewport units.
    const viewport = window.visualViewport
    if (viewport) {
      const fit = () => {
        if (viewport.scale !== 1 || !dialog.offsetWidth) return
        dialog.style.setProperty('--visible-height', viewport.height + 'px')
        dialog.style.setProperty('--keyboard', Math.max(0, innerHeight - viewport.offsetTop - viewport.height) + 'px')
      }
      viewport.addEventListener('resize', fit)
      viewport.addEventListener('scroll', fit)
      open.addEventListener('click', () => requestAnimationFrame(fit))
    }
    let drag
    handle.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'touch' || e.target.closest('button') || !matchMedia('(max-width:768px)').matches) return
      drag = {id:e.pointerId, x:e.clientX, y:e.clientY}
      handle.setPointerCapture(e.pointerId)
    })
    handle.addEventListener('pointerup', e => {
      if (drag?.id !== e.pointerId) return
      const dy = e.clientY - drag.y
      if (dy > 58 && dy > Math.abs(e.clientX - drag.x) * 1.5) close.click()
      drag = null
    })
    handle.addEventListener('pointercancel', () => { drag = null })
  }

  function setupLibrary() {
    const posts = document.getElementById('recent-posts')
    const input = home.querySelector('input')
    const groups = [...home.querySelectorAll('[data-group]')]
    const captions = groups.map(b => b.textContent)
    const entries = [...home.querySelectorAll('[data-kind]')].map(card => ({
      card, kind: card.dataset.kind,
      text: (card.textContent + ' ' + captions[Number(card.dataset.kind) + 1]).toLowerCase()
    }))
    const grid = home.querySelector('.p-grid')
    const notes = home.querySelector('.p-notes')
    const reset = home.querySelector('.p-none')
    const count = home.querySelector('output')
    const articles = [...posts.querySelectorAll('.recent-post-item')]
    const categories = articles.map(card => card.querySelector('.article-meta__categories')?.textContent.trim() || '')
    const options = [...new Set(categories.filter(Boolean))]
    const tabs = document.createElement('div')
    tabs.className = 'journal-segments'
    tabs.setAttribute('role', 'group')
    tabs.setAttribute('aria-label', '筛选文章')
    const names = {'竞赛算法':'竞赛', '比赛与工程':'工程', '软件与工具':'工具', '研究论文':'论文'}
    for (const name of ['', ...options]) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.dataset.category = name
      btn.textContent = names[name] || name || '全部'
      btn.addEventListener('click', () => {
        const url = new URL(location.href)
        if (name) url.searchParams.set('category', name)
        else url.searchParams.delete('category')
        url.hash = 'articles'
        if (url.href !== location.href) history.pushState(history.state, '', url)
        render()
      })
      tabs.append(btn)
    }
    if (options.length) posts.querySelector('.journal-filters').append(tabs)

    const compact = matchMedia('(max-width: 800px)')
    function labels() {
      input.placeholder = compact.matches ? '搜索项目' : '搜索项目或技术'
      groups.forEach((b, i) => {
        b.setAttribute('aria-label', captions[i])
        b.textContent = compact.matches ? ['全部','硬件','视觉','科研','编程'][i] : captions[i]
      })
    }
    labels()
    compact.addEventListener('change', labels)

    let selected = '-1'
    function filter() {
      const words = input.value.trim().toLowerCase().split(/\s+/)
      let n = 0
      for (const {card, kind, text} of entries) {
        card.hidden = (selected !== '-1' && selected !== kind) || !words.every(k => text.includes(k))
        if (!card.hidden) n++
      }
      groups.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.group === selected)))
      grid.hidden = !grid.querySelector('article:not([hidden])')
      notes.hidden = !notes.querySelector('details:not([hidden])')
      count.textContent = n + ' 个项目'
      reset.hidden = n > 0
    }
    function remember() {
      filter()
      // A browser may throttle replaceState during rapid typing. Filtering must still work.
      try {
        history.replaceState({...history.state, library: {selected, query: input.value}}, '')
      } catch (error) {
        if (error.name !== 'SecurityError') throw error
      }
    }
    groups.forEach(b => b.addEventListener('click', () => { selected = b.dataset.group; remember() }))
    input.addEventListener('input', remember)
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.isComposing) input.blur()
    })
    reset.querySelector('button').addEventListener('click', () => {
      selected = '-1'
      input.value = ''
      remember()
      input.focus()
    })

    const links = [...document.querySelectorAll('.menus_item > a[href="/"], .menus_item > a[href^="/#"]')]
    const hero = document.getElementById('page-header')
    let atHome = true
    function highlight() {
      const current = atHome ? '/' : home.hidden ? '/#articles' : '/#projects'
      for (const link of links) {
        if (link.getAttribute('href') === current) link.setAttribute('aria-current', 'location')
        else link.removeAttribute('aria-current')
      }
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        atHome = entry.isIntersecting
        highlight()
      }, {rootMargin: '-100px 0px 0px'}).observe(hero)
    }
    function render() {
      const query = new URL(location.href).searchParams.get('category')
      const showArticles = location.hash === '#articles' || (!location.hash && query !== null)
      posts.classList.toggle('portfolio-view', !showArticles)
      home.hidden = showArticles
      const active = options.includes(query) ? query : ''
      articles.forEach((card, i) => { card.hidden = Boolean(active && categories[i] !== active) })
      for (const btn of tabs.children) btn.setAttribute('aria-pressed', String(btn.dataset.category === active))
      highlight()
    }
    function restore() {
      const saved = history.state?.library
      if (saved) {
        selected = saved.selected
        input.value = saved.query
      }
      render()
      filter()
    }
    function jump() {
      render()
      if (location.hash === '#articles' || location.hash === '#projects') {
        document.getElementById(location.hash.slice(1)).scrollIntoView({block: 'start'})
      }
    }
    window.addEventListener('hashchange', jump)
    window.addEventListener('pageshow', restore)
    window.addEventListener('popstate', restore)
    restore()
  }

  function setupProgress() {
    const progress = document.createElement('div')
    progress.className = 'journal-progress'
    progress.setAttribute('aria-hidden', 'true')
    document.body.append(progress)
    let frame = 0
    const update = () => {
      frame = 0
      const el = document.scrollingElement
      const fraction = el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight)
      progress.style.transform = 'scaleX(' + Math.min(1, Math.max(0, fraction)) + ')'
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
    window.addEventListener('scroll', schedule, {passive:true})
    window.addEventListener('resize', schedule)
    window.addEventListener('pageshow', schedule)
    update()
  }
})()
