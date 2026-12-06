export async function analyze(url) {
    let res;
    try{
        res = await fetch('/api/analyze?url=' + encodeURIComponent(url));
    }catch{
        throw new Error("can't reach the server. is it running? (npm run dev)");
    }
    if(!(res.headers.get('content-type')||'').includes('json')){
        throw new Error('the server answered with a web page instead of data.run the site with npm run dev or npm run build && npm start) so the api is included.');
    }
    const data = await res.json();
    if(!res.ok) throw new Error(data.error ||'something went wrong');
    return data;
}