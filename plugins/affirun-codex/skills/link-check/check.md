# The page script

One script, two uses. It runs in a tab that is on `https://www.coupang.com` (any page of that host), through the browser tool that runs JavaScript in the page (`javascript_tool` with Claude in Chrome, `evaluate_script` with chrome-devtools). Product pages are read with the page's own `fetch`, so nothing is opened or clicked, and an affiliate link is never followed.

Paste the block exactly as it is and add the call from the part you are in after its last line. Do not rewrite it, shorten it or split it.

```js
(({ api, token, paths }) => {
  const sleep = (ms) => new Promise((done) => setTimeout(done, ms))
  const meta = (html, property) =>
    (html.match(new RegExp(`<meta[^>]+property="${property}"[^>]+content="([^"]*)"`)) || [])[1] || null
  const text = (value) => {
    if (!value) return null
    const box = document.createElement('textarea')
    box.innerHTML = value
    return box.value.replace(/\s+/g, ' ').trim().slice(0, 200) || null
  }
  const classify = (status, html, path) => {
    if (status === 403 || status === 429) return { s: 'blocked' }
    if (status !== 200 || html.length < 20000) return { s: 'unknown' }
    const title = meta(html, 'og:title')
    if (title === null) return { s: 'unknown' }
    if (/^null\b/.test(title)) return { s: 'ended' }
    const items = [...html.matchAll(/\\?"itemId\\?":(\d+),\\?"soldOut\\?":(true|false)/g)].map((m) => ({
      id: m[1],
      out: m[2] === 'true',
    }))
    const gone = /\\?"invalid\\?":true/.test(html) || html.includes('prod-not-find-known__buy__button')
    const linked = (path.match(/[?&]itemId=(\d+)/) || [])[1]
    let s = 'ok'
    if (gone || (items.length > 0 && items.every((item) => item.out))) s = 'sold_out'
    else if (items.length === 0) s = 'unknown'
    else if (linked && items.some((item) => item.id === linked && item.out)) s = 'option_out'
    const price = (html.match(/\\?"finalPrice\\?":\\?"([\d,]+)\\?"/) || [])[1]
    const image = meta(html, 'og:image')
    return {
      s,
      t: text(title.replace(/\s*\|\s*쿠팡\s*$/, '')),
      i: image && image.includes('thumbnail') ? image : null,
      p: price ? Number(price.replace(/,/g, '')) : null,
    }
  }
  const read = async (path) => {
    try {
      const res = await fetch(path, { credentials: 'include' })
      return classify(res.status, await res.text(), path)
    } catch {
      return { s: 'unknown' }
    }
  }
  if (paths) {
    return (async () => {
      const out = []
      for (const path of paths) {
        out.push(await read(path))
        await sleep(300)
      }
      return JSON.stringify(out)
    })()
  }
  const state = (window.__affirunLinkCheck = { phase: 'targets', total: 0, checked: 0, saved: 0, counts: {}, error: null })
  const post = async (name, body) => {
    const res = await fetch(`${api}/link-checks/runs/${name}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, ...body }),
    })
    if (!res.ok) throw new Error(`${name} ${res.status}`)
    return res.json()
  }
  const run = async () => {
    const { targets } = await post('targets', {})
    state.total = targets.length
    state.phase = 'checking'
    const queue = [...targets]
    let pending = []
    let blockedInARow = 0
    const flush = async (force) => {
      if (pending.length === 0 || (!force && pending.length < 50)) return
      const batch = pending
      pending = []
      state.saved = (await post('results', { results: batch })).saved
    }
    const worker = async () => {
      while (queue.length > 0 && blockedInARow < 5) {
        const target = queue.shift()
        const result = await read(target.u)
        if ((result.s === 'ended' || result.s === 'sold_out') && target.u.includes('?')) {
          await sleep(300)
          const product = await read(target.u.split('?')[0])
          result.b = product.s
          if (!result.t) Object.assign(result, { t: product.t, i: product.i, p: product.p })
        }
        blockedInARow = result.s === 'blocked' ? blockedInARow + 1 : 0
        state.counts[result.s] = (state.counts[result.s] || 0) + 1
        state.checked += 1
        pending.push({ k: target.k, ...result })
        await flush(false)
        await sleep(300)
      }
    }
    await Promise.all([worker(), worker(), worker()])
    await flush(true)
    if (state.total === 0) state.saved = (await post('results', { results: [] })).saved
    state.phase = blockedInARow >= 5 ? 'blocked' : 'done'
  }
  run().catch((error) => {
    state.error = String(error && error.message ? error.message : error).slice(0, 200)
    state.phase = 'failed'
  })
  return 'started'
})
```

## Check every link (step 2)

Add this call after the block, with the `api` and `token` that `start_link_check` returned:

```js
({ api: '<api>', token: '<token>' })
```

It answers `started` at once and keeps working in the page: it asks Affirun for the list, reads each product page three at a time, and uploads what it saw in parts. Do not navigate or close that tab until it has finished. About 3 links a second; 300 links take under two minutes.

Then wait for it with this, as its own call, and repeat the call while `phase` is `targets` or `checking` (one call waits up to 40 seconds):

```js
await new Promise((done) => { const t0 = Date.now(); const timer = setInterval(() => { const s = window.__affirunLinkCheck; if (!s || !['targets', 'checking'].includes(s.phase) || Date.now() - t0 > 40000) { clearInterval(timer); done() } }, 500) }); JSON.stringify(window.__affirunLinkCheck ?? null)
```

- `phase: "done"`: everything was read and uploaded. Go on.
- `phase: "blocked"`: Coupang refused five pages in a row and the script stopped. What it had read is uploaded. Go on to step 3 with that; do not start the script again in this run, and do not solve a puzzle or a CAPTCHA.
- `phase: "failed"`: `error` says which call failed. `targets 401` or `results 401` means the token is used up or older than 30 minutes: start again from `start_link_check`, once. Anything else: stop and report the error.
- `null`: the tab was reloaded or navigated. Start again from `start_link_check`, once.

`counts` is what the script saw (`ok`, `option_out`, `sold_out`, `ended`, `unknown`, `blocked`). The server decides what to do with it, not these numbers.

## Check a candidate before replacing (step 4)

Add this call after the block, with `await` in front of the whole expression, and the candidates' paths (the part of the clean product address from `/vp/products/` on):

```js
await (/* the block */)({ paths: ['/vp/products/<id>', '/vp/products/<id>?itemId=<id>&vendorItemId=<id>'] })
```

It returns one entry per path, in order: `s` (`ok`, `option_out`, `sold_out`, `ended`, `blocked`, `unknown`), `t` the product name, `p` the price in won, `i` its photo. Only a candidate that comes back `ok` may be given to `replace_link`. Use `t` as its `productTitle` and `i` as its `imageUrl` (put `https:` in front when it starts with `//`).

## What the statuses mean

Read from the product page's own data (tested 2026-12-10 on 72 links of one page: 5 dead ones found, no challenge):

- `ended`: Coupang shows the "no longer sold" page for that address.
- `sold_out`: the page exists and nothing on it can be bought.
- `option_out`: the option the link points at is sold out, other options are on sale.
- `unknown`: the page did not have the expected data (Coupang changed its page, or the request failed). Counted as not read.
- `blocked`: Coupang answered 403 or 429.

A link that points at one option can be `ended` while the product itself is still sold under another option. The script reads the product address without the option for every dead link, and the server turns that into `sameProductUrl`.
