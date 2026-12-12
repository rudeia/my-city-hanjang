import type {BoardBlockId,BoardLayout} from "./model";
import type {BoardBlock} from "./svg-text";

// Reflow only the document blocks. Existing stickers remain editable at their saved positions.
export function suggestLayout(blocks:BoardBlock[],mode:string):BoardLayout|null {
  const order=mode==="map"?["identity","map","declaration","criteria","definition"]:
    mode==="brand"?["identity","declaration","meaning","reference-photo","map","definition","criteria"]:
    ["identity","definition","criteria","reference","reference-photo","declaration","map"];
  const layout:BoardLayout={};
  let y=135;
  const content=blocks.filter(b=>!b.id.startsWith("sticker-") && b.id!=="symbol");
  const rank=(b:BoardBlock)=>order.includes(b.id)?order.indexOf(b.id):order.length;
  const symbol=blocks.find(b=>b.id==="symbol");
  if(symbol)layout.symbol={x:0,y:135-symbol.baseY};
  const sorted=content.sort((a,b)=>rank(a)-rank(b));
  for(let i=0;i<sorted.length;i++) {
    const b=sorted[i],next=sorted[i+1];
    const pair=b.id!=="identity" && b.id!=="map" && b.id!=="meaning" && b.baseWidth<=732 && next &&
      next.baseWidth<=732 && next.id!=="map" && next.id!=="sources";
    const maxWidth=pair?700:b.id==="identity" && symbol?1260:1456;
    const factor=b.id==="map"?(mode==="map"?1.8:1.28):mode==="brand" && (b.id==="identity"||b.id==="meaning")?1.25:1;
    const scale=Math.min(factor,maxWidth/b.baseWidth);
    const x=pair || (symbol && b.id==="identity") || mode==="inquiry"?72:(1600-b.baseWidth*scale)/2;
    layout[b.id as BoardBlockId]={x:x-b.baseX,y:y-b.baseY,scale};
    let height=b.baseHeight*scale;
    if(pair) {
      const second=Math.min(1,700/next.baseWidth);
      layout[next.id as BoardBlockId]={x:828-next.baseX,y:y-next.baseY,scale:second};
      height=Math.max(height,next.baseHeight*second);
      i++;
    }
    y+=height+34;
  }
  return Object.values(layout).some(item=>item && Math.abs(item.y)>10000)?null:layout;
}
