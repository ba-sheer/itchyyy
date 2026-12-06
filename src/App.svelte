<script>
    import {analze}from './lib/api';
    import {explain}from './lib/explain';
    import {n,ord} from './lib/format';
    import {reveal}from './lib/reveal';
    import{parseLink,HELP_STEPS} from '../lib/parse-url';
    import Strip from './lib/Strip.svelte';


    let url = $state('');
    let data = $state(null);
    let error = $state('');
    let loading = $state(false);
    let helpOpen = $state(false);
    const info = $derived(data&&explain(data));

    const ladderRows = $derived.by(()=>{
        if(!data) return [];
        const rows = data.ladder.map((r)=>({...r,text:n(r.n)+(r.more ? 'or more':'')}));
        rows.push({label:`your game`,n:data.game.ratings,text:`${n(data.game.ratings)}· ${ord(data.you.rank)}`,you:true});
        return rows.sort((a,b)=>b.n -a.n||(b.you ? 1:0)-(a.you ? 1: 0));
    });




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
            
        </p>
    </main>
{/if}
</header>