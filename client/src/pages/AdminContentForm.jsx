import React,{useEffect,useState} from "react";
import {markdownToHtml} from "../utils/markdownToHtml";
import {normalizePastedHtml} from "../utils/clipboardHtml";
import {Link,useNavigate,useParams,useSearchParams} from "react-router-dom";
import {useSelector} from "react-redux";
import TipTapEditor from "../components/TipTapEditor";
import CreatableCombobox from "../components/CreatableCombobox";
import api from "../utils/authApi";
import {API_BASE} from "../utils/apiBase";
import {fetchTopicById,invalidateTopicCache} from "../utils/api";
import {toast} from "../utils/toast";
import {ContentFormSkeleton} from "../components/LoadingSkeletons";
const EMPTY={track:"",kind:"article",name:"",title:"",difficulty:"Medium",desc:"",content:"",tags:"",link:"",videoUrl:"",examples:"[]",exampleImages:[]};
function getUser(){try{const u=JSON.parse(sessionStorage.getItem("user")||"null");return Array.isArray(u)?u[0]:u;}catch{return null;}}
export default function AdminContentForm(){
 const {id}=useParams(),navigate=useNavigate(),[searchParams]=useSearchParams(),reduxUser=useSelector(s=>s.userSlice.data),me=reduxUser||getUser();
 const requestedTrack=searchParams.get("track")||"",requestedTopic=searchParams.get("topic")||"";
 const [form,setForm]=useState(EMPTY),[tracks,setTracks]=useState([]),[topics,setTopics]=useState([]),[optionsLoading,setOptionsLoading]=useState(true),[topicsLoading,setTopicsLoading]=useState(false),[itemLoading,setItemLoading]=useState(Boolean(id)),[saving,setSaving]=useState(false),[reading,setReading]=useState(0),[error,setError]=useState(""),[editorVersion,setEditorVersion]=useState(0);
 const field="ec-content-field",label="ec-content-label";
 const set=(key)=>(e)=>setForm(p=>({...p,[key]:e.target.value}));
 useEffect(()=>{let live=true;api.get(`${API_BASE}/api/topics/admin/options`).then(({data})=>{if(live){const list=Array.isArray(data.tracks)?data.tracks:[];setTracks(list);setForm(p=>({...p,track:p.track||(list.includes(requestedTrack)?requestedTrack:list[0]||"")}));}}).catch(()=>setError("Could not load track options.")).finally(()=>{if(live)setOptionsLoading(false);});return()=>{live=false;};},[requestedTrack]);
 useEffect(()=>{if(!form.track){setTopics([]);setTopicsLoading(false);return;}let live=true;setTopicsLoading(true);api.get(`${API_BASE}/api/topics/admin/options`,{params:{track:form.track}}).then(({data})=>{if(live){const list=Array.isArray(data.topics)?data.topics:[];setTopics(list);setForm(p=>({...p,name:p.name||(p.track===requestedTrack&&list.includes(requestedTopic)?requestedTopic:"")}));}}).catch(()=>{if(live)setError("Could not load topics.");}).finally(()=>{if(live)setTopicsLoading(false);});return()=>{live=false;};},[form.track,requestedTrack,requestedTopic]);
 useEffect(()=>{if(!id)return;let live=true;fetchTopicById(id,{force:true}).then(x=>{if(live)setForm({id:x.id||x._id,track:x.track||"",kind:x.kind||"problem",name:x.name||"",title:x.title||"",difficulty:x.difficulty||"Medium",desc:x.desc||"",content:x.content||"",tags:(x.tags||[]).join(", "),link:x.link||"",videoUrl:x.videoUrl||"",examples:JSON.stringify(x.examples||[],null,2),exampleImages:x.exampleImages||[]});}).catch(()=>setError("Could not load this content item.")).finally(()=>{if(live)setItemLoading(false);});return()=>{live=false;};},[id]);
 const importArticleFile=file=>{
  if(!file)return;
  const isMarkdown=/\.(md|markdown)$/i.test(file.name);
  const isHtml=/\.(html?|htm)$/i.test(file.name);
  if(!isMarkdown&&!isHtml){setError("Choose a Markdown (.md) or HTML (.html, .htm) file.");return;}
  if(file.size>8*1024*1024){setError(`${file.name} exceeds the 8 MB import limit.`);return;}
  if(form.content.trim()&&!window.confirm("Replace the current article body with this file?"))return;
  const reader=new FileReader();
  reader.onload=()=>{
   const source=String(reader.result||"");
   if(!source.trim()){setError("The selected article is empty.");return;}
   const html=normalizePastedHtml(isMarkdown?markdownToHtml(source):source,{allowDataImages:true});
   setForm(p=>({...p,content:html}));setEditorVersion(v=>v+1);setError("");
   toast(`Imported ${file.name}. Review the article before saving.`,{tone:"success"});
  };
  reader.onerror=()=>setError("Could not read the selected article.");
  reader.readAsText(file);
 };
 const addImages=files=>[...(files||[])].forEach(file=>{if(!file.type.startsWith("image/"))return;if(file.size>2*1024*1024){setError(`${file.name} exceeds 2 MB and was skipped.`);return;}setReading(n=>n+1);const reader=new FileReader();reader.onload=()=>{if(reader.result)setForm(p=>({...p,exampleImages:[...p.exampleImages,reader.result]}));setReading(n=>n-1);};reader.onerror=()=>setReading(n=>n-1);reader.readAsDataURL(file);});
 const save=async e=>{e.preventDefault();if(!form.track||!form.name){setError("Choose a track and topic.");return;}setSaving(true);setError("");try{let examples=[];try{examples=form.examples.trim()?JSON.parse(form.examples):[];}catch{throw Error("Examples must be valid JSON.");}if(!Array.isArray(examples))throw Error("Examples must be a JSON array.");const payload={track:form.track,kind:form.kind,name:form.name,title:form.title.trim(),difficulty:form.difficulty,desc:form.desc,content:form.content,tags:form.tags.split(",").map(x=>x.trim()).filter(Boolean),link:form.link.trim(),videoUrl:form.videoUrl.trim(),examples,exampleImages:form.exampleImages.filter(Boolean)};if(!payload.title)throw Error("A title is required.");if(id)await api.put(`${API_BASE}/api/topics/id/${id}`,payload);else await api.post(`${API_BASE}/api/topics`,payload);invalidateTopicCache(id);toast(id?"Content updated.":"Content created.",{tone:"success"});navigate("/admin",{replace:true});}catch(err){const msg=err?.response?.data?.message||err?.message||"Could not save content.";setError(msg);toast(msg,{tone:"error",duration:7000});}finally{setSaving(false);}};
 if(!me)return <div className="ec-admin-gate"><Link to="/login">Log in to continue →</Link></div>;
 if(me.role!=="admin")return <div className="ec-admin-gate">Admin access required.</div>;
 if(itemLoading)return <ContentFormSkeleton />;
 return <main className="ec-content-page">
  <header className="ec-content-header"><Link to="/admin" className="ec-content-back">← Back to content library</Link><span className="ec-admin-eyebrow">CONTENT STUDIO</span><h1>{id?"Edit content":"Create something useful"}<span>.</span></h1><p>Choose a matching track and topic, then build the learning material.</p></header>
  {error&&<div className="ec-content-error" role="alert">{error}</div>}
  <form id="ec-content-form" className="ec-content-form" onSubmit={save}>
   <section className="ec-content-section"><div className="ec-content-section-heading"><span>01</span><div><h2>Placement</h2><p>Choose an existing destination or create a new track and topic as you go.</p></div></div><div className="ec-content-grid">
    <label className={label}>Learning track{optionsLoading?<div className="ec-form-select-skeleton" role="status" aria-label="Loading learning tracks"><span/></div>:<CreatableCombobox label="Learning track" value={form.track} options={tracks} placeholder="Search or create a track…" onChange={value=>{setForm(p=>({...p,track:value,name:""}));if(value&&!tracks.some(x=>x.toLocaleLowerCase()===value.toLocaleLowerCase()))setTracks(p=>[...p,value]);}} />}</label>
    <label className={label}>Topic{topicsLoading?<div className="ec-form-select-skeleton" role="status" aria-label="Loading topics"><span/></div>:<CreatableCombobox label="Topic" value={form.name} options={topics} placeholder={form.track?"Search or create a topic…":"Select a track first"} disabled={!form.track} onChange={value=>{setForm(p=>({...p,name:value}));if(value&&!topics.some(x=>x.toLocaleLowerCase()===value.toLocaleLowerCase()))setTopics(p=>[...p,value]);}} />}</label>
    <label className={label}>Content type<select className={field} value={form.kind} onChange={set("kind")}><option value="article">Article / Guide</option><option value="problem">Coding problem</option></select></label>
    <label className={label}>Difficulty<select className={field} value={form.difficulty} onChange={set("difficulty")}><option>Easy</option><option>Medium</option><option>Hard</option></select></label>
   </div></section>
   <section className="ec-content-section"><div className="ec-content-section-heading"><span>02</span><div><h2>Content details</h2><p>Give the content a clear title and useful context.</p></div></div>
    <label className={label}>Title<input className={field} required value={form.title} onChange={set("title")} placeholder="e.g. Understanding Binary Search"/></label>
    <label className={label}>Short description<textarea className={field} rows={3} value={form.desc} onChange={set("desc")} placeholder="What will a learner understand or practise?"/></label>
    {form.kind==="article"?<><div className={label}>Import article file<input className={field} type="file" accept=".md,.markdown,.html,.htm,text/markdown,text/html" onChange={e=>{importArticleFile(e.target.files?.[0]);e.target.value="";}}/><small>Upload a Markdown or HTML file (max 8 MB). Inline SVG diagrams are sanitized and converted to images so their animations can play. Importing replaces the current article text.</small></div><div className={label}>Article body<div className="ec-content-editor"><TipTapEditor key={`${id||"new-article"}-${editorVersion}`} initialContent={form.content} onChange={content=>setForm(p=>({...p,content}))} onAddImages={images=>setForm(p=>({...p,exampleImages:[...p.exampleImages,...images]}))} resolveImageSrc={src=>{const m=/^image:(\d+)$/.exec(src||"");return m?form.exampleImages[Number(m[1])]||src:src;}} toolbarOffset={72}/></div></div></>:<label className={label}>Examples (JSON array)<textarea className={field+" ec-content-code"} rows={7} value={form.examples} onChange={set("examples")}/></label>}
   </section>
   <section className="ec-content-section"><div className="ec-content-section-heading"><span>03</span><div><h2>Resources</h2><p>Optional references, tags and supporting diagrams.</p></div></div><div className="ec-content-grid">
    <label className={label}>Tags<input className={field} value={form.tags} onChange={set("tags")} placeholder="arrays, algorithms"/></label><label className={label}>Reference URL<input className={field} value={form.link} onChange={set("link")} placeholder="https://"/></label><label className={label}>Video URL<input className={field} value={form.videoUrl} onChange={set("videoUrl")} placeholder="https://"/></label>
   </div><label className={label}>Diagrams and images<input className={field} type="file" accept="image/*" multiple onChange={e=>addImages(e.target.files)}/><small>Images up to 2 MB each are stored with this content.</small></label>
   {!!form.exampleImages.length&&<div className="ec-content-images">{form.exampleImages.map((src,i)=><div key={i}><img src={src} alt={`Attachment ${i+1}`}/><button type="button" onClick={()=>setForm(p=>({...p,exampleImages:p.exampleImages.filter((_,j)=>j!==i)}))}>Remove</button></div>)}</div>}</section>
  </form>
  <footer className="ec-content-actionbar"><div><span>{reading?`Reading ${reading} image(s)…`:"Unsaved changes"}</span><b>{form.track||"No track"}{form.name?` / ${form.name}`:""}</b></div><div><button type="button" className="ec-content-cancel" onClick={()=>navigate("/admin")} disabled={saving}>Cancel</button><button type="submit" form="ec-content-form" className="ec-content-submit" disabled={saving||reading>0}>{saving?"Saving…":id?"Save changes":"Create content"}</button></div></footer>
 </main>;
}
