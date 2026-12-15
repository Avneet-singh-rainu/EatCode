// Rehype transform for custom coloured-text tokens.
const COLORS = new Set(["yellow","green","blue","pink","orange","red","emerald","purple","teal","indigo","lime","rose"]);
const TOKEN = /(==|\\+\\+)(?:([a-zA-Z]+):)?([\\s\\S]+?)\\1/g;
function splitText(value) {
  const out=[]; let cursor=0, match; TOKEN.lastIndex=0;
  while ((match=TOKEN.exec(value))) {
    const [whole, delimiter, named, body]=match;
    const color=named?.toLowerCase(), known=Boolean(color && COLORS.has(color));
    if(match.index>cursor) out.push({type:"text",value:value.slice(cursor,match.index)});
    const hi=delimiter==="==", text=known?body:named?`${named}:${body}`:body;
    out.push({type:"element",tagName:hi?"mark":"span",properties:{className:[`${hi?"hl":"ink"}-${known?color:hi?"yellow":"emerald"}`]},children:[{type:"text",value:text}]});
    cursor=match.index+whole.length;
  }
  if(!out.length)return null;
  if(cursor<value.length)out.push({type:"text",value:value.slice(cursor)});
  return out;
}
function walk(node,code=false) {
  if(!Array.isArray(node.children))return;
  const skip=code||node.tagName==="pre"||node.tagName==="code", next=[];
  for(const child of node.children) {
    if(!skip&&child.type==="text"){const parts=splitText(child.value);if(parts){next.push(...parts);continue;}}
    if(child.type==="element")walk(child,skip);
    next.push(child);
  }
  node.children=next;
}
export default function rehypeColorText(){return tree=>walk(tree);}
