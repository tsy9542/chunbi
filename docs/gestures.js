'use strict';

// The full-screen writing board owns gestures, including its margins. Dialogs
// are siblings of the board, so zoom, scroll and long-press still work there.
function bindWritingGestures(board, paper, isWriting){
  const active={capture:true,passive:false};
  const cancel=e=>{if(e.cancelable)e.preventDefault()};
  const listen=(type,handler)=>board.addEventListener(type,handler,active);

  // Safari can start a native gesture before a second pointer reaches the ink.
  for(const type of ['gesturestart','gesturechange','gestureend'])listen(type,cancel);
  function blockPinch(e){
    if(e.touches.length>1 || (isWriting()&&!paper.contains(e.target)))cancel(e);
  }
  listen('touchstart',blockPinch);
  listen('touchmove',blockPinch);
  listen('dblclick',cancel);

  // Older touch browsers can zoom on two taps near a clipped corner of the
  // diamond. Strokes use Pointer Events, so no ink relies on the fallback click.
  let previousTap=-Infinity;
  listen('touchend',e=>{
    if(e.touches.length||e.target.closest('button,input,label')){
      previousTap=-Infinity;
      return;
    }
    if(e.timeStamp-previousTap<350)cancel(e);
    previousTap=e.timeStamp;
  });

  // Trackpad pinch is reported as Ctrl+wheel by some desktop browsers.
  listen('wheel',e=>{
    if(e.ctrlKey&&(isWriting()||paper.contains(e.target)))cancel(e);
  });
  paper.addEventListener('contextmenu',cancel);

  // Keep a second contact on the controls from changing paper, mode or colour
  // mid-stroke. Preserve ordinary button clicks and keyboard activation.
  listen('click',e=>{
    if(!isWriting()||!e.detail)return;
    cancel(e);e.stopPropagation();
  });
}
