<script>
    import {analze}from './lib/api';
    import {explain}from './lib/explain';
    import {n,ord} from './lib/format';
    import {reveal}from './lib/reveal';
    import{parseLink,HELP_STEPS} from '../lib/parse-url';


    let url = $state('');
    let data = $state(null);
    let error = $state('');
    let loading = $state(false);
    let helpOpen = $state(false);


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
</header>