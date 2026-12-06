<script>
    import{n} from './format'
    let {rows,unit='',scale=0}=$props();
    const max =$derived(scale || Math.max(...rows.map((r)=>r.n),1));
</script>

<ul>
    {#each rows as r,i}
        <li class:you={r.you}>
            <span>{r.label}</span>
            <i style="--w:{(r.n / max) * 100}%;--c:{r.you ? 'var(--salmon)' : `var(--c${(i % 5) + 1})`}"></i>
            <b>{r.text ?? n(r.n,unit ? 1:0)+unit}</b>
        </li>
    {/each}
</ul>

<style>
  ul { list-style: none; margin: 0 auto; padding: 0; max-width: 720px; }
  li { display: grid; grid-template-columns: 190px 1fr 150px; gap: 14px; align-items: center; padding: 4px 0; }
  i  { display: block; height: 22px; width: var(--w); min-width: 6px; background: var(--c);box-shadow: 4px 4px 0 #00000055;}
  b { font-weight: 400; text-align: right; }
  li.you { background: #ffffff10; outline: 4px solid var(--frame); }
  li.you span, li.you b { color: var(--salmon); }
  @media (max-width: 760px) { ul { max-width: 100%; } li { grid-template-columns: 120px 1fr 90px; gap: 8px; } }
</style>