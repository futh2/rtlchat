// Generate an OOXML package locally. Never embed HTML, macros, or remote resources.
(() => {
  const xml=s=>String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const decl='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  // KaTeX has already parsed the input. Only convert supported structures,
  // otherwise retain the original formula instead of guessing its meaning.
  function equation(node) {
    const base=node.querySelector('math semantics')?.firstElementChild;
    if(!base) return '';
    function convert(el) {
      const parts=[...el.children].map(convert);
      const arg=(tag,i)=>'<m:'+tag+'>'+parts[i]+'</m:'+tag+'>';
      switch(el.localName) {
        case 'mi': case 'mo': case 'mn': case 'mtext':
          return '<m:r><m:t xml:space="preserve">'+xml(el.textContent)+'</m:t></m:r>';
        case 'mspace': return '<m:r><m:t xml:space="preserve"> </m:t></m:r>';
        case 'mrow': case 'mstyle': return parts.join('');
        case 'mfrac': return '<m:f>'+arg('num',0)+arg('den',1)+'</m:f>';
        case 'msup': return '<m:sSup>'+arg('e',0)+arg('sup',1)+'</m:sSup>';
        case 'msub': return '<m:sSub>'+arg('e',0)+arg('sub',1)+'</m:sSub>';
        case 'msubsup': return '<m:sSubSup>'+arg('e',0)+arg('sub',1)+arg('sup',2)+'</m:sSubSup>';
        case 'msqrt': return '<m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/><m:e>'+parts.join('')+'</m:e></m:rad>';
        case 'mroot': return '<m:rad>'+arg('deg',1)+arg('e',0)+'</m:rad>';
        default: throw new Error('Keep TeX source');
      }
    }
    try {return '<m:oMath>'+convert(base)+'</m:oMath>';} catch {return '';}
  }
  function create(root) {
    const links=[];
    const run=(text,opt={})=>{
      const font=opt.code?'Consolas':'Arial';
      const size=opt.size || (opt.code?21:24);
      const props='<w:rFonts w:ascii="'+font+'" w:hAnsi="'+font+'" w:cs="Arial"/>'+
        (opt.bold?'<w:b/><w:bCs/>':'')+(opt.italic?'<w:i/><w:iCs/>':'')+
        (opt.link?'<w:color w:val="096F6B"/><w:u w:val="single"/>':'')+
        '<w:sz w:val="'+size+'"/><w:szCs w:val="'+size+'"/>';
      return String(text).split(/(\n|\t|[\p{Script=Arabic}\p{Script=Hebrew}\p{M}]+)/u).filter(Boolean).map(s=>{
        const rtl=/[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(s);
        return '<w:r><w:rPr>'+props+(rtl?'<w:rtl/>':'<w:rtl w:val="0"/>')+'</w:rPr>'+
          (s==='\n'?'<w:br/>':s==='\t'?'<w:tab/>':'<w:t xml:space="preserve">'+xml(s)+'</w:t>')+'</w:r>';
      }).join('');
    };
    function inline(n,opt) {
      if(n.nodeType===3) return run(n.data,opt);
      if(n.nodeType!==1) return '';
      if(n.tagName==='BR') return '<w:r><w:br/></w:r>';
      if(n.matches('ol,ul')) return '';
      if(n.hasAttribute('data-formula')) return equation(n)||run(n.dataset.formula,{italic:true});
      const link=n.tagName==='A' && /^https?:\/\//i.test(n.getAttribute('href')||'');
      const next={...opt,bold:opt.bold||n.matches('strong,b'),italic:opt.italic||n.matches('em,i'),
        code:opt.code||n.matches('pre,code'),link:link||opt.link};
      const s=[...n.childNodes].map(child=>inline(child,next)).join('');
      if(!link) return s;
      links.push(n.href);
      return '<w:hyperlink r:id="url'+links.length+'">'+s+'</w:hyperlink>';
    }
    function paragraph(el,prefix='') {
      const rtl=el.dir==='rtl';
      const level=/^H[1-6]$/.test(el.tagName)?Number(el.tagName[1]):0;
      // Word interprets left as the leading edge when w:bidi is set.
      const props=(level?'<w:keepNext/>':'')+(rtl?'<w:bidi/>':'<w:bidi w:val="0"/>')+
        '<w:spacing w:after="120" w:line="360" w:lineRule="auto"/><w:jc w:val="left"/>'+
        (level?'<w:outlineLvl w:val="'+(level-1)+'"/>':'');
      const content=inline(el,{bold:!!level||el.matches('th'),size:level?Math.max(26,40-level*3):undefined});
      return '<w:p><w:pPr>'+props+'</w:pPr>'+run(prefix)+content+'</w:p>';
    }
    function block(el) {
      if(el.matches('ul,ol')) return [...el.children].map((li,i)=>
        paragraph(li,el.matches('ol')?(i+el.start)+'. ':'• ')+[...li.querySelectorAll(':scope > ul,:scope > ol')].map(block).join('')).join('');
      if(el.matches('blockquote')) return [...el.children].map(block).join('');
      if(!el.matches('table')) return paragraph(el);
      const edges=['top','left','bottom','right','insideH','insideV'].map(e=>'<w:'+e+' w:val="single" w:sz="5" w:color="86A8A3"/>').join('');
      const rows=[...el.rows];
      const cols=rows[0]?.cells.length||1;
      const width=Math.floor(9000/cols);
      return '<w:tbl><w:tblPr>'+(el.dir==='rtl'?'<w:bidiVisual/>':'')+'<w:tblW w:w="5000" w:type="pct"/><w:tblBorders>'+edges+'</w:tblBorders></w:tblPr>'+
        '<w:tblGrid>'+('<w:gridCol w:w="'+width+'"/>').repeat(cols)+'</w:tblGrid>'+
        rows.map(row=>'<w:tr>'+[...row.cells].map(cell=>'<w:tc><w:tcPr><w:tcW w:w="'+width+'" w:type="dxa"/>'+
        (cell.matches('th')?'<w:shd w:fill="DCF4EF"/>':'')+'</w:tcPr>'+paragraph(cell)+'</w:tc>').join('')+'</w:tr>').join('')+'</w:tbl>';
    }
    const body=[...root.children].map(block).join('');
    const types='<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>';
    const relations=s=>'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+s+'</Relationships>';
    const doc='<w:document xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="'+rel+'"><w:body>'+body+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1275" w:right="1275" w:bottom="1275" w:left="1275" w:header="680" w:footer="680" w:gutter="0"/></w:sectPr></w:body></w:document>';
    const bytes=s=>fflate.strToU8(decl+s);
    return fflate.zipSync({
      '[Content_Types].xml':bytes(types),
      '_rels/.rels':bytes(relations('<Relationship Id="main" Type="'+rel+'/officeDocument" Target="word/document.xml"/>')),
      'word/document.xml':bytes(doc),
      'word/_rels/document.xml.rels':bytes(relations(links.map((href,i)=>'<Relationship Id="url'+(i+1)+'" Type="'+rel+'/hyperlink" Target="'+xml(href)+'" TargetMode="External"/>').join('')))
    });
  }
  window.RTLDocx={create};
})();
