// Start independent module downloads together on direct learning links.
if (['path','case','market','classrooms','join'].includes(new URLSearchParams(location.search).get('view'))) {
  const base = new URL('.', document.currentScript.src);
  for (const name of ['learning-bundle','curriculum','applied-cases','expanded-cases','beginner-cases','classrooms']) {
    const link=document.createElement('link');
    link.rel='modulepreload';
    link.href=new URL(name+'.js',base).href;
    document.head.append(link);
  }
}
