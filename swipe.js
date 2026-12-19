// A swipe changes frames only after a horizontal gesture wins. Leave pinch
// and vertical scroll to the browser, and keep ordinary taps and keys intact.
export function swipeFrames(node, change) {
  let start, dragged = false
  node.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) { start = null; return }
    dragged = false
    start = e
  })
  node.addEventListener('pointermove', e => {
    if (!start || start.pointerId !== e.pointerId || dragged) return
    const x = Math.abs(e.clientX-start.clientX), y = Math.abs(e.clientY-start.clientY)
    if (Math.max(x,y) < 10) return
    if (x < y*1.35) { start=null; return }
    dragged = true
    node.setPointerCapture(e.pointerId)
  })
  node.addEventListener('pointerup', e => {
    if (!start || start.pointerId !== e.pointerId) return
    const dx=e.clientX-start.clientX, dy=e.clientY-start.clientY
    const speed=Math.abs(dx)/Math.max(1,e.timeStamp-start.timeStamp)
    start=null
    if (Math.abs(dx)>Math.abs(dy)*1.35 && (Math.abs(dx)>44 || (Math.abs(dx)>22 && speed>.45))) {
      dragged=true
      change(dx<0?1:-1)
    }
  })
  node.addEventListener('pointercancel', () => {start=null})
  node.addEventListener('click', e => {
    if (dragged && e.detail) { e.preventDefault(); e.stopImmediatePropagation() }
  },true)
  node.addEventListener('keydown', e => {
    if(e.key==='ArrowLeft' || e.key==='ArrowRight') {
      e.preventDefault()
      change(e.key==='ArrowLeft'?-1:1)
    }
  })
}
