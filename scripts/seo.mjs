import fs from 'node:fs';
const site='https://malavika-build-notes.statelytoast16.chatgpt.site';
const author='Malavika M Pillai';
const linkedin='https://www.linkedin.com/in/malavika-m-pillai-581bb12bb/';
const pages={
 'index':['/','Build Notes by Malavika M Pillai | Tech, News & Education','Read Malavika’s notes on software and SAP, follow topic-filtered news and gold prices, explore college admissions, or share an idea.'],
 'writing':['/writing','Technical Articles | Build Notes by Malavika','Explore Malavika M Pillai’s technical articles on backend development, enterprise systems, and building a modern HR app with optional SAP integration.'],
 'modern-hr-sap':['/modern-hr-sap','How to Build a Modern HR App That Can Connect to SAP Later','Malavika M Pillai explains how a Next.js, FastAPI, and PostgreSQL HR app can run independently and add a read-only SAP connector when needed.'],
 'about':['/about','About Malavika M Pillai | Build Notes','Meet Malavika M Pillai, a B.Tech Computer Science and Engineering student writing about FastAPI, PostgreSQL, and learning SAP ABAP.'],
 'community':['/community','Community Ideas & Participation | Build Notes','Share an idea without an account and see how participation on Build Notes is growing across countries, states, and regions.'],
 'news':['/news','News & Markets: Headlines and Gold Prices | Build Notes','Browse source-linked headlines by topic, track supply-chain and government updates, and see timestamped gold prices and the move versus the previous close.'],
 'exams':['/exams','Exams & College Admissions by Country | Build Notes','Explore undergraduate and postgraduate admissions guides for 12 study destinations, entrance exam information, official notices, and a worldwide university directory.']
};
const pageKeys=Object.keys(pages);
const escape=v=>v.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const person={'@type':'Person','@id':site+'/about#malavika',name:author,url:site+'/about',sameAs:[linkedin]};
const website={'@type':'WebSite','@id':site+'/#website',name:'Build Notes by Malavika',alternateName:'Build Notes',url:site+'/',inLanguage:'en',author:{'@id':person['@id']}};
for(const [name,[path,title,desc]] of Object.entries(pages)){
 const f='web/'+name+'.html',url=site+path;
 const article=name==='modern-hr-sap',home=name==='index';
 const image=site+(article?'/architecture.png':'/share-card.png');
 const imageAlt=article?'Architecture diagram showing a standalone HR app and an optional SAP connector.':'Build Notes by Malavika M Pillai. Technology, news, and education.';
 const page={'@type':article?'BlogPosting':name==='about'?'ProfilePage':'WebPage','@id':url+'#page',url,name:title,description:desc,isPartOf:{'@id':website['@id']},inLanguage:'en',primaryImageOfPage:image};
 if(article)Object.assign(page,{headline:title,image:[image],datePublished:'2026-12-14',author:{'@id':person['@id']},mainEntityOfPage:url});
 if(name==='about')page.mainEntity={'@id':person['@id']};
 const metas={ 'og:site_name':'Build Notes by Malavika','og:title':title,'og:description':desc,'og:url':url,'og:type':article?'article':'website','og:image':image,'og:image:alt':imageAlt,'og:image:width':article?'1600':'1200','og:image:height':article?'900':'630'};
 const twitter={'twitter:card':'summary_large_image','twitter:title':title,'twitter:description':desc,'twitter:image':image,'twitter:image:alt':imageAlt};
 const generated='<link rel="canonical" href="'+url+'">'+
  Object.entries(metas).map(([k,v])=>'<meta property="'+k+'" content="'+escape(v)+'">').join('')+
  Object.entries(twitter).map(([k,v])=>'<meta name="'+k+'" content="'+escape(v)+'">').join('')+
  '<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@graph':[website,person,page]}).replaceAll('<','\\u003c')+'</script>';
 let html=fs.readFileSync(f,'utf8').replace(/<!-- SEO START -->[\s\S]*?<!-- SEO END -->/g,'').replace(/<title>[\s\S]*?<\/title>/,'<title>'+escape(title)+'</title>').replace(/<meta name="description"[^>]*>/g,'');
 html=html.replace('</head>','<!-- SEO START --><meta name="description" content="'+escape(desc)+'">'+generated+'<!-- SEO END --></head>');
 fs.writeFileSync(f,html);
}
fs.writeFileSync('web/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+pageKeys.map(k=>'  <url><loc>'+site+pages[k][0]+'</loc></url>').join('\n')+'\n</urlset>\n');
fs.writeFileSync('web/robots.txt','User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: '+site+'/sitemap.xml\n');
