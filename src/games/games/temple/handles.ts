/** Keep the three side-storey handles separately tappable even when their projected
 * points coincide. Uses the same UI-safe rectangle as the camera, with 44px targets. */
export function templeHandlePositions(count: number, safe: {left:number;top:number;right:number;bottom:number}, width:number, height:number) {
    const left=safe.left+12, top=safe.top+8, available=height-safe.bottom-top-8;
    const w=Math.min(180,width-safe.right-left-12), gap=8, total=count*44+Math.max(0,count-1)*gap;
    const start=top+Math.max(0,(available-total)/2);
    return Array.from({length:count},(_,i)=>({x:left+w/2,y:start+22+i*(44+gap),width:w,height:44}));
}
