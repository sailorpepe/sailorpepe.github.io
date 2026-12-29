// Pick one like in a fighting game: the new one breaks out of its tile, fills the screen with its color and comes at you.
{
  const $ = s => document.querySelector(s), box = $("#pick"), scenes = $("#scenes"), bolt = $("#bolt"), tiles = [...document.querySelectorAll(".tile")], still = matchMedia("(prefers-reduced-motion:reduce)")
  const all = [...document.querySelectorAll("#all article")], ids = all.map(a => a.dataset.id), of = id => all[ids.indexOf(id)], RUSH = "cubic-bezier(.16,1.25,.35,1)"
  let now = ids[0], shown = scenes.firstElementChild, changed = 0, later = 0, self = 0, lastBolt = 0, running = false

  // the moving picture lies over the still one and only shows once it really plays
  const move = s => {
    if (still.matches) return
    const v = document.createElement("video"); v.muted = v.loop = v.playsInline = true; v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.preload = "auto"; v.src = `clips/${s.dataset.id}.mp4`
    v.addEventListener("playing", () => v.classList.add("on"), { once: true }); s.querySelector(".pic").append(v); v.play().catch(() => {})
  }
  const make = id => {
    const a = of(id), s = document.createElement("section"); s.className = "scene"; s.dataset.id = id; s.style.cssText = a.style.cssText
    const pic = document.createElement("div"), img = new Image(960, 768), txt = document.createElement("div"); pic.className = "pic"; img.alt = ""; img.src = `pics/${id}.jpg`; pic.append(img); txt.className = "txt"
    for (const n of a.children) txt.append(n.cloneNode(true)); for (const x of [...txt.querySelectorAll(".go a")].slice(2)) x.remove(); s.append(pic, txt); return s
  }
  // a short bolt from the tile to the name; never more than two a second
  const zap = (x, y) => {
    const t = performance.now(); if (t - lastBolt < 550) return; lastBolt = t
    const b = box.getBoundingClientRect(), n = shown.querySelector(".name").getBoundingClientRect(), X = n.left - b.left + Math.min(n.width, 300) * .5, Y = n.top - b.top + n.height * .6, line = () => { let d = `M${x} ${y}`; for (let i = 1; i < 9; i++) { const k = i / 9; d += `L${x + (X - x) * k + (Math.random() - .5) * 58} ${y + (Y - y) * k + (Math.random() - .5) * 26}` } return d + `L${X} ${Y}` }
    const hot = getComputedStyle(box).getPropertyValue("--hot"); bolt.replaceChildren(...[[hot, 11, line()], ["#fff", 4]].map(([c, w, d], i, L) => { const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", d || L[0][2]); p.setAttribute("stroke", c); p.setAttribute("stroke-width", w); return p }))
    bolt.animate([{ opacity: 1 }, { opacity: 1, offset: .45 }, { opacity: 0 }], { duration: 300, fill: "forwards" })
  }
  const pick = (id, from) => {
    clearTimeout(later); const left = 260 - (performance.now() - changed); if (changed && left > 0) { later = setTimeout(pick, left, id, from); return }      // however wildly somebody taps: never more than 4 changes a second, so it can't flicker
    if (id === now && shown.dataset.id === id) return
    const old = shown, a = of(id), t = tiles.find(x => x.dataset.id === id), b = box.getBoundingClientRect(), r = (from || t).getBoundingClientRect?.() || from, x = from?.x0 ?? r.left + r.width / 2 - b.left, y = from?.y0 ?? r.top + r.height / 2 - b.top
    now = id; changed = performance.now(); shown = make(id); scenes.append(shown); box.style.cssText = a.style.cssText; document.querySelector('meta[name="theme-color"]').content = a.style.getPropertyValue("--bg")
    for (const q of tiles) q === t ? q.setAttribute("aria-current", "true") : q.removeAttribute("aria-current")
    $("#say").textContent = a.querySelector("h2").textContent
    if (still.matches) { old.remove(); return }
    const far = Math.hypot(Math.max(x, b.width - x), Math.max(y, b.height - y)) + 10
    shown.animate([{ clipPath: `circle(28px at ${x}px ${y}px)` }, { clipPath: `circle(${far}px at ${x}px ${y}px)` }], { duration: 430, easing: "cubic-bezier(.3,.1,.2,1)" })
    shown.querySelector(".pic").animate([{ transform: "scale(.45)" }, { transform: "scale(1)" }], { duration: 560, easing: RUSH })
    shown.querySelector(".name").animate([{ transform: "scale(.12)", opacity: 0 }, { transform: "scale(.3)", opacity: 1, offset: .15 }, { transform: "scale(1)", opacity: 1 }], { duration: 480, delay: 90, fill: "backwards", easing: RUSH })
    for (const [i, n] of [...shown.querySelectorAll(".txt p, .go")].entries()) n.animate([{ transform: "translateY(22px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 300, delay: 190 + i * 60, fill: "backwards", easing: "ease-out" })
    old.animate([{ transform: "none" }, { transform: "scale(1.35)" }], { duration: 430, easing: "ease-in" }); for (const v of old.querySelectorAll("video")) v.pause()
    setTimeout(() => old.remove(), 440); zap(x, y); move(shown)
  }
  const step = (d, x0) => { const b = box.getBoundingClientRect(); pick(ids[(ids.indexOf(now) + d + ids.length) % ids.length], x0 == null ? null : { x0, y0: b.height * .3 }) }
  // the ? runs over the tiles and stops on one you haven't just seen
  const any = async () => {
    if (running) return; running = true; const others = ids.filter(i => i !== now), end = others[Math.floor(Math.random() * others.length)]
    if (!still.matches) for (let i = 0; i < 11; i++) { const t = tiles[i < 10 ? (i * 7 + 3) % 9 : ids.indexOf(end)]; t.classList.add("run"); await new Promise(r => setTimeout(r, 45 + i * 9)); t.classList.remove("run") }
    running = false; pick(end); name(end)
  }
  const name = id => { try { history.replaceState(null, "", "#" + id) } catch { } }
  const mine = () => { clearInterval(self); self = 0 }            // from the first touch on, only the visitor decides

  $("#tiles").addEventListener("click", ev => { const t = ev.target.closest(".tile"); if (!t || ev.metaKey || ev.ctrlKey) return; ev.preventDefault(); mine(); if (t.dataset.id === "any") any(); else { pick(t.dataset.id); name(t.dataset.id) } })
  addEventListener("keydown", ev => { if (ev.metaKey || ev.ctrlKey || ev.altKey || scrollY > box.offsetHeight / 2) return; const d = { ArrowRight: 1, ArrowLeft: -1 }[ev.key]; if (d) { mine(); step(d); name(now); ev.preventDefault() } else if (ev.key === "Tab") mine() })
  // a finger (or the mouse) can throw the picture away to either side
  let g = null
  scenes.addEventListener("pointerdown", ev => { mine(); if (ev.button) return; g = { x: ev.clientX, y: ev.clientY, d: 0, id: ev.pointerId } })
  addEventListener("pointermove", ev => {
    if (!g || ev.pointerId !== g.id) return; g.d = ev.clientX - g.x; if (!g.on && Math.abs(g.d) > 9 && Math.abs(g.d) > Math.abs(ev.clientY - g.y)) { g.on = true; try { scenes.setPointerCapture(g.id) } catch { } }
    if (g.on) { shown.querySelector(".pic").style.transform = `translateX(${g.d * .55}px)`; shown.querySelector(".txt").style.transform = `translateX(${g.d * .3}px)` }
  })
  const drop = ev => {
    if (!g || ev.pointerId !== g.id) return; const { d, on } = g; g = null; if (!on) return; const s = shown, back = () => { for (const q of [".pic", ".txt"]) { const n = s.querySelector(q), t = n.style.transform; n.style.transform = ""; if (!still.matches) n.animate([{ transform: t }, { transform: "none" }], { duration: 220, easing: RUSH }) } }
    const eat = c => { c.preventDefault(); c.stopPropagation() }; addEventListener("click", eat, true); setTimeout(() => removeEventListener("click", eat, true), 60)      // the end of a throw is not a tap
    if (ev.type === "pointerup" && Math.abs(d) > 46) { step(d < 0 ? 1 : -1, d < 0 ? box.clientWidth - 6 : 6); name(now) } else back()
  }
  addEventListener("pointerup", drop); addEventListener("pointercancel", drop); scenes.addEventListener("dragstart", ev => ev.preventDefault())
  // a link that only just slid under the finger doesn't count
  scenes.addEventListener("click", ev => { if (ev.target.closest("a") && performance.now() - changed < 450) ev.preventDefault() }, true)
  document.addEventListener("visibilitychange", () => { const v = shown.querySelector("video"); if (v) document.hidden ? v.pause() : v.play().catch(() => {}) })
  addEventListener("hashchange", () => { const id = location.hash.slice(1); if (ids.includes(id)) { mine(); pick(id) } })

  const want = location.hash.slice(1); if (ids.includes(want) && want !== now) { shown.remove(); shown = make(want); scenes.append(shown); now = want; box.style.cssText = of(want).style.cssText; for (const q of tiles) q.dataset.id === want ? q.setAttribute("aria-current", "true") : q.removeAttribute("aria-current") }
  move(shown)
  // nobody touches it? then it shows one after the other, like a game waiting for a coin
  if (!still.matches && !ids.includes(want)) self = setInterval(() => { if (!document.hidden && scrollY < 60) step(1) }, 5200)
  addEventListener("scroll", () => { if (scrollY > 60) mine() }, { passive: true })
}
