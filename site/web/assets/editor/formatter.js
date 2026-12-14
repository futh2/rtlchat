// Markdown in, bounded and sanitized document fragment out. No external embeds.
(() => {
  const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const language=/[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Thaana}\p{Script=Syriac}]/u;
  const direction=text=>{
    const chars=[...text.replace(/https?:\/\/\S+/gi,'')].filter(x=>/\p{L}/u.test(x));
    const n=chars.filter(x=>language.test(x)).length;
    return n && (language.test(chars[0]) || n*2>=chars.length) ? 'rtl':'ltr';
  };
  const parser=new marked.Marked({
    gfm:true, breaks:true,
    renderer:{
      html({text}) { return escape(text); },
      image({text}) { return escape(text); }
    }
  });
  const codeLine=/^(?:(?:npm|pnpm|yarn|git|pip|docker|curl|cd|node|python|php)\s+[\w./-]+|(?:const|let|var)\s+[$\w]+\s*=|(?:function|class|def)\s+\w+[( {:]|(?:from|import|export|return)\s+[\w{(].*[;)}'"]$|(?:console\.log|print|alert)\(|[$\w.]+\s*=[^;]+;|[{}][;,]?$)/;
  function protectCode(s) {
    let fence=null, lines=[], result=[];
    function flush() {
      if (!lines.length) return;
      result.push('', '~~~', ...lines,'~~~','');
      lines=[];
    }
    for (const line of s.split('\n')) {
      const match=line.match(/^ {0,3}(\x60{3,}|~{3,})(.*)$/);
      if (fence) {
        result.push(line);
        if (match && match[1][0]===fence[0] && match[1].length>=fence.length && !match[2].trim()) fence=null;
      } else if (match) { flush(); fence=match[1]; result.push(line); }
      else if (codeLine.test(line.trim()) && !language.test(line.trim().split(/\s/)[0])) lines.push(line);
      else { flush(); result.push(line); }
    }
    flush();
    return result.join('\n');
  }
  // Preserve literal LaTeX before Markdown consumes escape sequences.
  function extractMath(s,formulas) {
    const pattern=/^ {0,3}(\x60{3,}|~{3,})[^\n]*\n[\s\S]*?(?:^ {0,3}\1\s*$|(?![\s\S]))|\x60+[^\n\x60]*\x60+|\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([^\n]+?\\\)|(?<![\\\w])\$[^\s$\n][^$\n]*?\$(?!\d)/gm;
    return s.replace(/[\ue000\ue001]/g,'').replace(pattern,m=>{
      if (/^\s*[\x60~]/.test(m)) return m;
      const display=m.startsWith('$$')||m.startsWith('\\[');
      const len=m[0]==='$'&&!display?1:2;
      formulas.push({tex:m.slice(len,-len),display});
      return '\ue000'+(formulas.length-1)+'\ue001';
    });
  }
  function render(source,mode='smart',clean=true) {
    const formulas=[];
    let text=source.replace(/\r\n?/g,'\n');
    if (clean) text=text.replace(/^\s*(?:ChatGPT|Gemini|Claude)\s*(?:said|قال)?\s*[:：]\s*/i,'');
    const input=extractMath(protectCode(text),formulas);
    const fragment=DOMPurify.sanitize(parser.parse(input),{
      RETURN_DOM_FRAGMENT:true,
      ALLOWED_TAGS:['a','strong','em','del','b','i','ul','ol','li','blockquote','br','hr','p','h1','h2','h3','h4','h5','h6','table','thead','tbody','tr','th','td','pre','code'],
      ALLOWED_ATTR:['href','start'], ALLOW_DATA_ATTR:false, ALLOW_ARIA_ATTR:false, ALLOWED_URI_REGEXP:/^https?:\/\//i
    });
    for (const br of fragment.querySelectorAll('p > br')) {
      const p=br.parentElement, tail=document.createElement('p');
      while(br.nextSibling) tail.append(br.nextSibling);
      br.remove(); p.after(tail);
    }
    for(const el of fragment.querySelectorAll('p,h1,h2,h3,h4,h5,h6,li,blockquote,th,td,ul,ol,table')) {
      const dir=mode==='smart'?direction(el.textContent):mode;
      el.dir=dir;
      el.style.textAlign=dir==='rtl'?'right':'left';
      el.style.direction=dir;
      if(el.matches('th,td')) el.style.cssText+=';border:1px solid #98b3ad;padding:6px';
      if(el.matches('table')) el.style.borderCollapse='collapse';
    }
    for(const el of fragment.querySelectorAll('pre,code,a')) {
      if(el.matches('a') && !/^https?:\/\//i.test(el.getAttribute('href')||'')) el.removeAttribute('href');
      el.dir=el.matches('a') && language.test(el.textContent)?direction(el.textContent):'ltr';
      el.style.direction=el.dir;
      el.style.unicodeBidi='isolate';
      if(el.matches('pre')) { el.style.textAlign='left'; el.style.whiteSpace='pre-wrap'; }
      if(el.matches('a')) { el.rel='noopener noreferrer'; el.target='_blank'; }
    }
    if (formulas.length) {
      const walker=document.createTreeWalker(fragment,NodeFilter.SHOW_TEXT);
      const nodes=[];
      while(walker.nextNode()) if(walker.currentNode.data.includes('\ue000')) nodes.push(walker.currentNode);
      for(const node of nodes) {
        const parts=node.data.split(/\ue000(\d+)\ue001/g);
        node.replaceWith(...parts.map((chunk,i)=>{
          if(i%2===0) return chunk;
          const f=formulas[+chunk];
          if(!f) return '';
          const el=document.createElement('span');
          el.dir='ltr'; el.dataset.formula=f.tex;
          try {
            if(f.tex.length>2048) throw Error();
            katex.render(f.tex,el,{displayMode:f.display,throwOnError:true,trust:false,maxExpand:200,maxSize:12,strict:'ignore'});
          } catch {el.textContent=f.tex;}
          return el;
        }));
      }
    }
    return fragment;
  }
  function plain(node) {
    if(node.nodeType===3) return node.data;
    if(node.hasAttribute?.('data-formula')) return node.dataset.formula;
    const text=[...node.childNodes].map(plain);
    if(node.tagName==='TR') return text.join('\t')+'\n';
    const s=text.join('');
    if(node.tagName==='LI') return (node.parentElement.tagName==='OL'?
       ([...node.parentElement.children].indexOf(node)+node.parentElement.start)+'. ':'• ')+s.trimEnd()+'\n';
    return /^(BR|PRE|P|H[1-6]|BLOCKQUOTE|UL|OL|TABLE)$/.test(node.tagName)?s+'\n':s;
  }
  function printable(root) {
    const copy=root.cloneNode(true);
    for(const el of copy.querySelectorAll('[data-formula]')) el.textContent=el.dataset.formula;
    return copy.innerHTML;
  }
  window.RTLFormat={render,plain:el=>plain(el).trimEnd(),printable,direction};
})();
