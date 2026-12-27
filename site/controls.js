// The field guide and the pilot's manual share this table and order.
export const schemes={
  key:['Keyboard','WASD / arrows','Space or E','F','Shift','Hold C','M / U / L','Esc or P','Arrows · Enter · Esc'],
  mouse:['Mouse','Hold in the water','Click target or right-click','Flash','Surge','Hold Brake','Chart / Outfit / Pause','Pause','Click any button'],
  touch:['Touch','Drag in the water','Tap Winch','Tap Flash','Tap Surge','Hold Brake','Chart / Outfit / Pause','Pause','Tap any button'],
  pad:['Gamepad','Left stick / D-pad','A','X','B or RT','Hold Y or LT','View / RB / LB','Menu','D-pad · A · B']
}
export const actions=['Steer the sub','Winch, graft or rig','Flash the lamp','Surge with the tide','Brake against drift','Chart, outfit, journal','Pause or resume','Browse, select, back']
export function controls(method) {
  const rows=schemes[method]||schemes.key
  return '<dl class="controls-list">'+actions.map((name,i)=>
    '<div><dt>'+name+'</dt><dd>'+rows[i+1]+'</dd></div>').join('')+'</dl>'
}
