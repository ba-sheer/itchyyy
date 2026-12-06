<script>
    let {ratings,mine,median}=$props();
    const H = 360;
    let wrapW = $state(960);

    const n = $derived(ratings.length);
    const max = $derived(Math.max(...ratings,1));
    const cols = $derived(Math.max(1,Math.min(n,Math.floor(wrapW/4))));

    const px = $derived(Math.max(1,Math.floor(wrapW/cols)));
    const bw = $derived(px > 1? px-1:1);
    const width = $derived(cols * px);
    const mid = $derived(Math.round(width /2));

    const myIndex = $derived.by(()=>{
        const first = ratings.indexOf(mine);
        if(first === -1) return Math.min(n-1,ratings.filter((r)=>r<mine).length);
        return Math.floor((first + ratings.lastIndexOf(mine))/2);
    });

    const bars = $derived.by(()=>{
        return Array.from({length:cols},(_,i)=>{
            const lo = Math.floor((i* n)/cols);
            const hi = Math.floor(lo + 1,Math.floor(((i+1)*n)/cols));
            let sem = 0;
            for(let k = lo;k<hi;k++)sum += ratings[k];
            const v = sum / (hi- lo);
            const h = v <= 0 ? 1: Math.max(2,Math.round((v/max)*(H-10)));
            return {h, me:myIndex >= lo && myIndex <hi};
        });

    });
</script>


<div class="wrap" bind:clientWidth={wrapW}>
  <div class="box" style="width:{width}px">
    <svg {width} height={H} shape-rendering="crispEdges" role="img" aria-label="rating counts of all {n} entries, sorted from fewest to most">
      {#each bars as b, i}
        <rect class:me={b.me} x={i * px} y={H - b.h} width={bw} height={b.h} />
      {/each}
      <line x1={mid} x2={mid} y1="0" y2={H} />
    </svg>
    <div class="axis">
      <span>fewest ratings</span>
      <span class="mid">dashed line = middle game ({median})</span>
      <span>most ({max})</span>
    </div>
  </div>
</div>

<style>
  .wrap { width: 100%; }
  .box { margin: 0 auto; max-width: 100%; }
  svg { display: block; }
  rect { fill: #5b5870; }
  rect.me { fill: var(--c1); }
  line { stroke: var(--ink); stroke-width: 4; stroke-dasharray: 12 8; }
  .axis { display: flex; justify-content: space-between; gap: 12px; margin-top: 8px; color: var(--soft); font-size: 22px; }
  .mid { color: var(--ink); }
</style>