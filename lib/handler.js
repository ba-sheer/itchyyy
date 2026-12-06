import { analyze } from "./itch.js";
import { parseLink } from "./parse-url.js";

const send = (res,code ,body)=>{
    res.statusCode = code;
    res.setHeader("content-type","application/json");
    res.end(JSON.stringify(body));
};

export async function handleAnalyze(req,res) {
    const u = new URL(req.url,"http://localhost");
    const p = parseLink(u.searchParams.get("url"));
    if(!p.ok) return send(res,400,{error: p.message,steps:p.steps});
    try{
        send(res,200,await analyze(p.slug,p.id));
    }catch(e){
        send(res,502,{error:e.message});
    }
}