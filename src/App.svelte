
<script>
    import { analyze } from './lib/api';
    import { explain } from './lib/explain';
    import { n,ord } from './lib/format';
    import { reveal } from './lib/reveal';
    import { parseLink,HELP_STEPS } from '../lib/parse-url';
    import Strip from './lib/Strip.svelte';
    import Bars from './lib/Bars.svelte';


    let url = $state('');
    let data = $state(null);
    let error = $state('');
    let loading = $state(false);
    let helpOpen = $state(false);
    const info = $derived(data&&explain(data));

    const ladderRows = $derived.by(()=>{
        if(!data) return [];
        const rows = data.ladder.map((r)=>({...r,text:n(r.n)+(r.more ? ' or more':'')}));
        rows.push({label:`your game`,n:data.game.ratings,text:`${n(data.game.ratings)} · ${ord(data.you.rank)}`,you:true});
        return rows.sort((a,b)=>b.n -a.n||(b.you ? 1:0)-(a.you ? 1: 0));
    });

    let now = $state(Date.now());
    $effect(() => {
        const t = setInterval(() => (now = Date.now()), 1000);
        return () => clearInterval(t);
    });

    const left = $derived(data ? Math.max(0, Math.ceil((data.jam.nextRefreshAt - now) / 1000)) : 0);
    const clock = (s) => {
        const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
        return h ? `${h}h ${m}m` : `${m}m ${String(s % 60).padStart(2, '0')}s`;
    };
    const at = (ms) => new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

    async function run() {
        const p = parseLink(url);
        if (!p.ok) {
            error = p.message;
            helpOpen = true;
            return;
        }
        url = p.clean;
        error = '';
        loading = true;
        try {
            data = await analyze(p.clean);
            history.replaceState(null, '', '?game=' + encodeURIComponent(p.clean));
            document.title = `${data.game.title} · itch analytics`;
            document.documentElement.style.setProperty('--jam', data.jam.color);
        } catch (e) {
            error = e.message;
        } finally {
            loading = false;
        }
    }

    const start = new URLSearchParams(location.search).get('game');
    if (start) { url = start; run(); }

</script>
<header class="hero">
<h1>itchyyy</h1>
<p class="lead">paste your game's jam rating link and we explain how it is doing, in plain words</p>
<form onsubmit={(e)=>{
    e.preventDefault();
    run();
}}>
<label for="url">your jam rating link</label>
<input id="url" required bind:value={url} placeholder="paste link here" autocomplete="off" spellcheck="false"/>
<button class="btn" disabled={loading}>{loading ? 'loading...':'check my game'}</button>
</form>
<p class="msg" class:err={error} role="status" aria-live="polite">
    {error ||(loading ? 'fetching entries from itch.io...':'')}
</p>
<details class="help" bind:open={helpOpen}>
    <summary>where do i find my link?</summary>
    <ol>
        {#each HELP_STEPS as step}<li>{step}</li>{/each}
    </ol>
    <p>we ignore extra bits like ?query or #comments, and add https:// for you.</p>
</details>

{#if data}
    <main>
        <h2>{data.game.title}</h2>
        <p class="sub">in {data.jam.title}</p>
        <p class="links">
            {#if data.links.game}<a href={data.links.game} target="_blank" rel="noopener noreferrer">your game</a>
            {/if}
            <a href={data.links.rate} target="_blank" rel="noopener noreferrer">rating pages</a>
            <a href={data.links.submissions} target="_blank" rel="noopener noreferrer">all submissions</a>
            <a href={data.links.results} target="_blank" rel="noopener noreferrer">jam results</a>
        </p>
        <div class="chart rv" use:reveal>
            <Strip ratings={data.ratings} mine={data.game.ratings} median={n(data.stats.median)}/>
        </div>
        <p class="how">each bar is one game (or the average of a few neighbours in big jams),from fewest to most yours is pink one</p>
        <p class="fresh">
            data read from itch.io at {at(data.jam.fetchedAt)} · 
            {#if left >0}
                next refresh in {clock(left)} (about {at(data.jam.nextRefreshAt)})
                {:else}
                newer data is ready <button class="linkbtn" onclick={run} disabled={loading}>refresh now</button>
            {/if}
        </p>
            <p class="verdict rv" use:reveal>{info.verdict}</p>

    <section class="facts rv" use:reveal>
      <div style="--c:#d6e4fa;--r:-3deg"><b>{n(data.stats.games)}</b>games</div>
      <div style="--c:#f9d9e6;--r:2deg"><b>{n(data.you.percentile)}%</b>got fewer ratings</div>
      <div style="--c:#e3dcfa;--r:-3deg"><b>{n(data.stats.median)}</b>median ratings</div>
    </section>
    {#each info.cards as c,i }
        <article class="ch rv" use:reveal>
            <div class="num" style="color:{c.color}">{c.value}</div>
            <div class="txt">
                <small style="color:{c.color}">stat 0{i+1}</small>
                <h3>{c.title}</h3>
                <p>{c.text}</p>
            </div>
        </article>
    {/each}

    <h2>final results</h2>
    {#if data.result}
        {#if data.result.rank != null}<p class="sub">overall {ord(data.result.rank)} · score {n(data.result.score, 2)}</p>{/if}
        <table class="results">
            <thead><tr><th>criteria</th><th>rank</th><th>score*</th><th>raw score</th></tr></thead>
            <tbody>
                {#each data.result.criteria as c}
                    <tr><td>{c.name}</td><td>#{n(c.rank)}</td><td>{Number(c.score).toFixed(3)}</td><td>{Number(c.rawScore).toFixed(3)}</td></tr>
                {/each}
            </tbody>
        </table>
        <p class="how">ranked from <b>{n(data.result.ratings)} ratings</b>. raw score is the plain average of what people gave you. score* is that average adjusted down if you got fewer ratings than the middle game ({n(data.stats.median)}).</p>
        {#if data.distribution}
            <h3>rating distribution</h3>
            <Bars rows={data.distribution} unit="%" scale={100}/>
            <p class="how">how the stars people gave your game were split.</p>
        {/if}
    {:else if data.jam.resultsReady}
        <p class="how">the jam results are out, but we could not read your game's results here. open <a href={data.links.rate} target="_blank" rel="noopener noreferrer">your rating page</a> or the <a href={data.links.results} target="_blank" rel="noopener noreferrer">jam results page</a> to see them.</p>
    {:else}
        <p class="how">voting is still open, or itch has not published results yet. when it does, press the button to see your final rank and score for each category.</p>
        <button class="btn" onclick={run} disabled={loading}>check again</button>
    {/if}

    <h2>how many ratings games got</h2>
    <p class="how">all {n(data.stats.games)} games lined up from most ratings to fewest. "top 10%" shows how many ratings it takes to be in the best 10%. your game is the pink row.</p>
    <p class="verdict rv" use:reveal>you got more ratings than {n(data.you.percentile)}% of games, and rank {ord(data.you.rank)} of {n(data.stats.games)} for ratings.</p>
    <Bars rows={ladderRows} scale={Math.max(data.stats.max, data.game.ratings, 1)}/>

    <h2>platforms</h2>
    <p class="how">how many games can be played on each.</p>
    <Bars rows={data.platforms}/>

    <h2>team sizes</h2>
    <p class="how">how many people made each game.</p>
    <Bars rows={data.teams}/>
    </main>
{/if}
</header>
