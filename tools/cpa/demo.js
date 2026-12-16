(() => {
  const piece = (type,x,y) => ({type,x,y});
  const scenes = [
    {storageKey:'demo.free',cols:10,rows:5,outside:true,initial:[
      piece('child1',1,1),piece('apple',3,1),piece('ball',5,1),piece('apple',8,1),
      piece('ball',1,3),piece('apple',4,3),piece('child2',7,3)
    ]},
    {storageKey:'demo.share',cols:12,rows:6,grid:false,allowAdd:false,allowDelete:false,
      allowed:['apple','child1','child2','child3'],initial:[
        piece('child1',1.5,0),piece('child2',5.5,0),piece('child3',9.5,0),
        ...Array.from({length:12},(_,x)=>piece('apple',x,5))
      ]},
    {storageKey:'demo.area',cols:4,rows:3,snap:true,lockSnap:true,overlap:false,allowed:['square']}
  ];
  const tabs = document.querySelectorAll('.choices button');
  const panels = document.querySelectorAll('main section');
  panels.forEach((panel,index)=>{
    MathLabCPA.create(panel.querySelector('div'),scenes[index]);
    tabs[index].onclick=()=>panels.forEach((p,i)=>{
      p.hidden=i!==index;
      tabs[i].setAttribute('aria-pressed',i===index);
    });
  });
})();
