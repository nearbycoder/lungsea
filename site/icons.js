const art={
  play:'<path d="M6 3.5 20 12 6 20.5Z" fill="currentColor" stroke-width="1"/>',
  pause:'<path d="M7.5 5v14M16.5 5v14" stroke-width="4"/>',
  arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
  down:'<path d="M12 3v18m-6-6 6 6 6-6"/>',
  back:'<path d="M20 12H4m6-6-6 6 6 6"/>',
  exit:'<path d="m5 19 14-14M6 5h13v13"/>',
  close:'<path d="m5 5 14 14M5 19 19 5"/>',
  plus:'<path d="M4 12h16m-8-8v16"/>',
  minus:'<path d="M4 12h16"/>',
  check:'<path d="m4 13 5 5 11-12"/>',
  sound:'<path d="M3 9h4l5-5v16l-5-5H3zm13-2q5 5 0 10m3-13q7 8 0 16"/>',
  mute:'<path d="M3 9h4l5-5v16l-5-5H3zm13 0 6 6m0-6-6 6"/>',
  volume:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9q3 3 0 6"/>',
  compass:'<circle cx="12" cy="12" r="9"/><path d="m16 7-2.5 6.5-6 3.5L10 10zm-4-6v3m0 16v3M1 12h3m16 0h3"/>',
  map:'<path d="M2 5l7-2 6 3 7-2v15l-7 2-6-3-7 2zM9 3v15m6-12v15"/>',
  settings:'<path d="M3 6h9m5 0h4M3 12h3m5 0h10M3 18h11m5 0h2"/><circle cx="14.5" cy="6" r="2.2"/><circle cx="8.5" cy="12" r="2.2"/><circle cx="16.5" cy="18" r="2.2"/>',
  book:'<path d="M12 6Q7 2 2 5v14q5-3 10 1 5-4 10-1V5q-5-3-10 1v14"/>',
  gear:'<path d="m10 2-.5 2.4L7 5.5 5 4 2.7 7 4 9l-.8 2H1.5v3H4l1.1 2.5L4 19l3 2 2-1.5 2 .6.8 2.2H15l.5-2.5 2-1 2 1 2-3-1.5-2 .6-2H23V10l-2.6-.8-.9-2.1 1-2.1-3-1.9-1.9 1.4L14 4l-1-2Z"/><circle cx="12" cy="12" r="4"/>',
  valve:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.6"/><path d="M12 3v6M3.6 9l5.8 2m-2.7 8.2 3.8-5.1m6.8 5.1-3.8-5.1M20.4 9l-5.9 2"/>',
  hook:'<circle cx="12" cy="4.5" r="2.5"/><path d="M12 7v5m-4-3h8m-5 1-6 4v4l4 3-1-4 2-2m3-5 6 4v4l-4 3 1-4-2-2"/>',
  flash:'<path d="m12 3 2 7 7 2-7 2-2 7-2-7-7-2 7-2Z"/><path d="m5 5 1 1m12 0 1-1m-1 13 1 1M5 19l1-1"/>',
  surge:'<path d="m5 4 8 8-8 8m8-16 8 8-8 8" stroke-width="3"/>',
  brake:'<circle cx="12" cy="12" r="7"/><path d="M4 5Q-2 12 4 19M20 5q6 7 0 14M10 9h4v6h-4Z"/>',
  upgrade:'<path d="m12 3 9 7h-5v8H8v-8H3ZM7 22h10"/>',
  lamp:'<path d="M4 7h7l5-3v16l-5-3H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Zm6 0v10m9-9 2-2m-2 6h3m-3 4 2 2"/>',
  tank:'<rect x="6" y="5" width="12" height="17" rx="5"/><path d="M9 2h6m-3 0v3m-6 5h12M6 17h12"/>',
  anchor:'<circle cx="12" cy="4" r="2.5"/><path d="M12 7v15M7 10h10M3 14q0 5 9 8 9-3 9-8m-19 4 1-4 4 1m10 0 4-1 1 4"/>',
  reef:'<path d="M11 22Q11 8 20 6q2 12-9 13M11 18Q1 17 3 8q6 1 8 7m0-5Q7 6 12 2q6 4-1 8Z"/>',
  shell:'<path d="M11 21Q2 19 2 11C2-1 21-1 21 11c0 10-14 9-14 0 0-6 9-6 9 0 0 4-5 4-5 1"/><path d="m19 16 3 5H12"/>',
  radio:'<path d="M2 10v4m4-8v12m4-16v20m4-15v10m4-13v16m4-10v4"/>',
  repeat:'<path d="M5 5a9 9 0 1 1-1.8 11M4 2v6h6"/>',
  expand:'<path d="M9 3H3v6M15 3h6v6M9 21H3v-6m12 6h6v-6"/>',
  home:'<path d="m2 11 10-8 10 8m-18-1v11h6v-6h4v6h6V10"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4.7 2.5Q12 12.5 12 14m0 3v.01"/>',
  cup:'<path d="M3 8h14v6a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6Zm14 1h2a3 3 0 1 1 0 6h-2M6 2v2m4-2v2m4-2v2"/>',
  code:'<path d="m7 6-5 6 5 6m10-12 5 6-5 6M14 3l-4 18"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3"/>',
  heart:'<path d="M12 21C7.5 16 1 14 2 8 3 2 9 2 12 6 15 2 21 2 22 8c1 6-5.5 8-10 13Z"/>',
  current:'<path d="M2 8q3-4 6 0t6 0 6 0m-18 5q3-4 6 0t6 0 6 0m-18 5q3-4 6 0t6 0 6 0"/>'
}

export const icon = (name, size=20) => '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(art[name]||art.shell)+'</svg>'

export const crest = `<svg viewBox="0 0 72 72" aria-hidden="true" class="crest" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">
<circle cx="36" cy="36" r="29"/><circle cx="36" cy="36" r="33" stroke-width=".7"/>
<path d="M36 0v11m0 50v11M0 36h11m50 0h11M15 15l4 4m34 34 4 4m0-42-4 4M19 53l-4 4"/>
<path d="M36 13c0 17-19 16-19 29 0 10 10 15 15 8 6-9-7-13-7-6 0 3 4 3 4 1m7-32c0 17 19 16 19 29 0 10-10 15-15 8-6-9 7-13 7-6 0 3-4 3-4 1M36 13v41"/>
<path fill="currentColor" d="m35.8 26 3 8-3 7-3-7z"/></svg>`

export function decorate(root=document) {
  root.querySelectorAll('[data-icon]').forEach(el=>{el.innerHTML=icon(el.dataset.icon,Number(el.dataset.size)||20)})
  root.querySelectorAll('[data-crest]').forEach(el=>{el.innerHTML=crest})
}
